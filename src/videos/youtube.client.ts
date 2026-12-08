// Every request to YouTube goes through here, so the rate-limit pause covers
// them all.
import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { watchUrl } from './video-check.js';
import {
  FETCH_VIDEO_INFO,
  type FetchVideoInfo,
  type VideoInfo,
} from './yt-dlp.js';

const UNAVAILABLE =
  /video unavailable|video is unavailable|private video|video is private|been removed|age-restricted|confirm your age|members-only|does not exist/i;
// YouTube is throttling this server's address, not one particular video.
const RATE_LIMITED = /http error 429|too many requests|not a bot/i;
const DOWNLOAD_TIMEOUT_MS = 20_000;

export const COOLDOWN_MS = 15 * 60 * 1000;

const failed = () =>
  new BadGatewayException(
    'Could not read the video from YouTube. Please try again later.',
  );

@Injectable()
export class YouTubeClient {
  private readonly logger = new Logger(YouTubeClient.name);
  private blockedUntil = 0;

  constructor(
    @Inject(FETCH_VIDEO_INFO) private readonly fetchInfo: FetchVideoInfo,
  ) {}

  async getInfo(videoId: string): Promise<VideoInfo> {
    this.assertNotCoolingDown();
    try {
      // Only this rebuilt URL reaches yt-dlp, never the caller's text.
      return await this.fetchInfo(watchUrl(videoId));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`yt-dlp failed for ${videoId}: ${message}`);
      if (RATE_LIMITED.test(message)) this.startCooldown();
      if (UNAVAILABLE.test(message)) {
        throw new NotFoundException('This video is unavailable.');
      }
      throw failed();
    }
  }

  /** Downloads a caption file listed by yt-dlp, byte for byte. */
  async download(url: string): Promise<Buffer> {
    this.assertNotCoolingDown();
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'https:' || !hostname.endsWith('.youtube.com')) {
      this.logger.warn(`Refusing a caption download from ${hostname}`);
      throw failed();
    }

    let response: Response;
    let body: Buffer;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      });
      body = Buffer.from(await response.arrayBuffer());
    } catch (error) {
      this.logger.warn(`Caption download failed: ${String(error)}`);
      throw failed();
    }
    if (response.status === 429) this.startCooldown();
    if (!response.ok || body.length === 0) {
      this.logger.warn(
        `Caption download: HTTP ${response.status}, ${body.length} bytes`,
      );
      throw failed();
    }
    return body;
  }

  private startCooldown(): never {
    this.blockedUntil = Date.now() + COOLDOWN_MS;
    this.assertNotCoolingDown();
    throw failed(); // unreachable: the line above always throws here
  }

  // More calls while blocked would only prolong the block.
  private assertNotCoolingDown(): void {
    const waitMs = this.blockedUntil - Date.now();
    if (waitMs > 0) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: 'Service Unavailable',
        message: 'YouTube is limiting requests. Please try again later.',
        retryAfterSeconds: Math.ceil(waitMs / 1000),
      });
    }
  }
}
