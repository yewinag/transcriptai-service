export interface EnglishCaptions {
  manual: string[];
  automatic: string[];
}

export interface VideoDetails {
  videoId: string;
  url: string;
  title: string | null;
  channelName: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  liveStatus: string | null;
  // null: the video is stored but its captions were never checked.
  hasEnglishCaptions: boolean | null;
  englishCaptions: EnglishCaptions;
}

export type VideoCheck = VideoDetails & { source: 'database' | 'youtube' };

export const watchUrl = (videoId: string) =>
  `https://www.youtube.com/watch?v=${videoId}`;
