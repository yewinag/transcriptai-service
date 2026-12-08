// Made-up development data. Emails use example.com, video ids start with
// "mockvideo" (they are not real YouTube videos). Jobs and requests are only
// completed or failed, so no worker will ever pick them up.
import { createHash, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import type { EntityManager } from 'typeorm';
import { VideoAiOutput } from '../../ai/entities/video-ai-output.entity.js';
import { CollectionItem } from '../../collections/entities/collection-item.entity.js';
import { UserCollection } from '../../collections/entities/user-collection.entity.js';
import { BackgroundJob } from '../../jobs/entities/background-job.entity.js';
import { TranscriptExtraction } from '../../transcript/entities/transcript-extraction.entity.js';
import { TranscriptRawPayload } from '../../transcript/entities/transcript-raw-payload.entity.js';
import { TranscriptSegment } from '../../transcript/entities/transcript-segment.entity.js';
import { TranscriptWarning } from '../../transcript/entities/transcript-warning.entity.js';
import { VideoTranscriptSelection } from '../../transcript/entities/video-transcript-selection.entity.js';
import { VideoTranscript } from '../../transcript/entities/video-transcript.entity.js';
import { GuestSession } from '../../users/entities/guest-session.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { VideoRequest } from '../../videos/entities/video-request.entity.js';
import { Video } from '../../videos/entities/video.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SEGMENT_MS = 4000;

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

const watchUrl = (video: Video) =>
  `https://www.youtube.com/watch?v=${video.youtubeVideoId}`;

function seedVideo(
  manager: EntityManager,
  youtubeVideoId: string,
  title: string,
  durationSeconds: number,
) {
  return manager.save(Video, {
    youtubeVideoId,
    title: `[Mock] ${title}`,
    channelName: 'Mock Channel',
    durationSeconds,
    metadataFetchedAt: new Date(),
  });
}

function seedRequest(
  manager: EntityManager,
  video: Video,
  owner: { userId: string } | { guestSessionId: string },
  failure?: { errorCode: string; errorMessage: string },
) {
  return manager.save(VideoRequest, {
    ...owner,
    ...failure,
    videoId: video.id,
    submittedUrl: watchUrl(video),
    status: failure ? 'failed' : 'completed',
    completedAt: new Date(),
  });
}

function seedExtraction(
  manager: EntityManager,
  request: VideoRequest,
  failure?: { errorCode: string; errorMessage: string },
) {
  return manager.save(TranscriptExtraction, {
    ...failure,
    videoId: request.videoId,
    videoRequestId: request.id,
    status: failure ? 'failed' : 'completed',
    extractorVersion: 'mock-seed',
    startedAt: new Date(),
    finishedAt: new Date(),
  });
}

async function seedTranscript(
  manager: EntityManager,
  extraction: TranscriptExtraction,
  lines: string[],
  version = 1,
) {
  const segments = lines.map((text, index) => ({
    sequenceNo: index + 1,
    startMs: index * SEGMENT_MS,
    endMs: (index + 1) * SEGMENT_MS,
    text,
  }));
  // Same format as content_hash() in Python reference: db/python/app/db/canonical.py.
  const body = JSON.stringify(
    segments.map((s) => [s.startMs, s.endMs, s.text]),
  );
  const transcript = await manager.save(VideoTranscript, {
    videoId: extraction.videoId,
    extractionId: extraction.id,
    language: 'en',
    languageCode: 'en',
    source: 'manual',
    provider: 'mock',
    version,
    segmentCount: segments.length,
    contentHash: sha256(body),
  });
  await manager.insert(
    TranscriptSegment,
    segments.map((s) => ({ ...s, transcriptId: transcript.id })),
  );
  const compressed = gzipSync(body);
  await manager.insert(TranscriptRawPayload, {
    transcriptId: transcript.id,
    format: 'json3',
    compression: 'gzip',
    payloadGz: compressed,
    sha256: sha256(body),
    uncompressedBytes: Buffer.byteLength(body),
    compressedBytes: compressed.length,
  });
  return transcript;
}

function selectDefault(manager: EntityManager, transcript: VideoTranscript) {
  return manager.insert(VideoTranscriptSelection, {
    videoId: transcript.videoId,
    language: transcript.language,
    role: 'original',
    transcriptId: transcript.id,
    selectedBy: 'policy',
  });
}

function seedOutput(
  manager: EntityManager,
  request: VideoRequest,
  transcript: VideoTranscript,
  outputType: VideoAiOutput['outputType'],
  content: object,
) {
  return manager.save(VideoAiOutput, {
    requestId: request.id,
    videoId: request.videoId,
    transcriptId: transcript.id,
    outputType,
    language: 'en',
    generationNo: 1,
    content,
    status: 'completed',
    modelName: 'mock-model',
    completedAt: new Date(),
  });
}

function seedJob(
  manager: EntityManager,
  request: VideoRequest,
  jobType: BackgroundJob['jobType'],
  options: { aiOutputId?: string; lastError?: string } = {},
) {
  return manager.insert(BackgroundJob, {
    ...options,
    requestId: request.id,
    jobType,
    status: options.lastError ? 'failed' : 'completed',
    attempts: 1,
    startedAt: new Date(),
    completedAt: new Date(),
  });
}

function seedGuest(manager: EntityManager) {
  const now = Date.now();
  // The token is discarded: nobody can sign in as a mock guest.
  return manager.save(GuestSession, {
    tokenHash: sha256(randomBytes(32).toString('hex')),
    lastSeenAt: new Date(now),
    expiresAt: new Date(now + 7 * DAY_MS),
  });
}

/** Returns false when the mock data is already there. Run in a transaction. */
export async function seedMockData(manager: EntityManager): Promise<boolean> {
  if (await manager.existsBy(Video, { youtubeVideoId: 'mockvideo01' })) {
    return false;
  }

  // No password hash yet: it is set once authentication exists.
  const alice = await manager.save(User, {
    email: 'alice@example.com',
    name: 'silent-fox',
  });
  const bob = await manager.save(User, {
    email: 'bob@example.com',
    name: 'jade-crane',
  });
  const guest = await seedGuest(manager);

  const python = await seedVideo(
    manager,
    'mockvideo01',
    'Python in 10 Minutes',
    600,
  );
  const sleep = await seedVideo(manager, 'mockvideo02', 'How Sleep Works', 900);
  const silent = await seedVideo(
    manager,
    'mockvideo03',
    'Video Without Captions',
    120,
  );

  const pythonRequest = await seedRequest(manager, python, {
    userId: alice.id,
  });
  const guestRequest = await seedRequest(manager, python, {
    guestSessionId: guest.id,
  });
  const sleepRequest = await seedRequest(manager, sleep, { userId: bob.id });
  const noCaptions = {
    errorCode: 'captions_not_available',
    errorMessage: 'English captions are not available for this video.',
  };
  const failedRequest = await seedRequest(
    manager,
    silent,
    { userId: alice.id },
    noCaptions,
  );

  const firstVersion = await seedTranscript(
    manager,
    await seedExtraction(manager, pythonRequest),
    ['Welcome to Python.', 'Python is easy to read.', 'Lets write a function.'],
  );
  const pythonTranscript = await seedTranscript(
    manager,
    await seedExtraction(manager, guestRequest),
    [
      'Welcome to Python.',
      'Python is easy to read.',
      "Let's write a function.",
      'Thanks for watching.',
    ],
    2,
  );
  const sleepTranscript = await seedTranscript(
    manager,
    await seedExtraction(manager, sleepRequest),
    [
      'Why do we sleep?',
      'Sleep helps the brain store memories.',
      'Adults need seven to nine hours.',
    ],
  );
  await seedExtraction(manager, failedRequest, noCaptions);
  await selectDefault(manager, pythonTranscript);
  await selectDefault(manager, sleepTranscript);
  await manager.insert(TranscriptWarning, {
    transcriptId: firstVersion.id,
    code: 'mock_warning',
    severity: 'info',
    detail: 'Example warning on the older version.',
  });

  const summary = await seedOutput(
    manager,
    pythonRequest,
    pythonTranscript,
    'summary',
    {
      text: 'A short introduction to Python and writing functions.',
    },
  );
  await seedOutput(manager, pythonRequest, pythonTranscript, 'key_insights', {
    items: ['Python is readable.', 'Functions group reusable code.'],
  });
  await seedOutput(manager, sleepRequest, sleepTranscript, 'structured_notes', {
    sections: [{ heading: 'Why sleep matters', points: ['Memory'] }],
  });

  for (const request of [pythonRequest, guestRequest, sleepRequest]) {
    await seedJob(manager, request, 'extract_metadata');
    await seedJob(manager, request, 'extract_transcript');
  }
  await seedJob(manager, pythonRequest, 'generate_summary', {
    aiOutputId: summary.id,
  });
  await seedJob(manager, failedRequest, 'extract_transcript', {
    lastError: noCaptions.errorMessage,
  });

  const learning = await manager.save(UserCollection, {
    userId: alice.id,
    name: 'Learning',
    description: 'Videos to study.',
  });
  const health = await manager.save(UserCollection, {
    userId: bob.id,
    name: 'Health',
  });
  await manager.insert(CollectionItem, [
    { collectionId: learning.id, videoId: python.id },
    { collectionId: learning.id, videoId: sleep.id },
    { collectionId: health.id, videoId: sleep.id },
  ]);
  return true;
}
