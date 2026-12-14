import { User } from '../users/entities/user.entity.js';
import { GuestSession } from '../users/entities/guest-session.entity.js';
import { UserPlanChange } from '../users/entities/user-plan-change.entity.js';
import { Video } from '../videos/entities/video.entity.js';
import { VideoRequest } from '../videos/entities/video-request.entity.js';
import { TranscriptExtraction } from '../transcript/entities/transcript-extraction.entity.js';
import { VideoTranscript } from '../transcript/entities/video-transcript.entity.js';
import { TranscriptSegment } from '../transcript/entities/transcript-segment.entity.js';
import { TranscriptRawPayload } from '../transcript/entities/transcript-raw-payload.entity.js';
import { TranscriptWarning } from '../transcript/entities/transcript-warning.entity.js';
import { VideoTranscriptSelection } from '../transcript/entities/video-transcript-selection.entity.js';
import { VideoAiOutput } from '../ai/entities/video-ai-output.entity.js';
import { UserCollection } from '../collections/entities/user-collection.entity.js';
import { CollectionItem } from '../collections/entities/collection-item.entity.js';
import { BackgroundJob } from '../jobs/entities/background-job.entity.js';
import { RefreshToken } from '../auth/entities/refresh-token.entity.js';
import { AiUsageLog } from '../ai/entities/ai-usage-log.entity.js';
import { AiSavedResult } from '../ai/entities/ai-saved-result.entity.js';
import { AiConversation } from '../ai/entities/ai-conversation.entity.js';
import { AiConversationMessage } from '../ai/entities/ai-conversation-message.entity.js';
import { Feedback } from '../feedback/entities/feedback.entity.js';
import { SupportConversation } from '../support/entities/support-conversation.entity.js';
import { SupportMessage } from '../support/entities/support-message.entity.js';

// Registered together because the relations reference each other.
export const ENTITIES = [
  User,
  UserPlanChange,
  GuestSession,
  Video,
  VideoRequest,
  TranscriptExtraction,
  VideoTranscript,
  TranscriptSegment,
  TranscriptRawPayload,
  TranscriptWarning,
  VideoTranscriptSelection,
  VideoAiOutput,
  UserCollection,
  CollectionItem,
  BackgroundJob,
  RefreshToken,
  AiUsageLog,
  AiSavedResult,
  AiConversation,
  AiConversationMessage,
  Feedback,
  SupportConversation,
  SupportMessage,
];
