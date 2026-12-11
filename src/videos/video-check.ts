// Language codes as YouTube reports them, of every language with usable captions.
export interface CaptionTracks {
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
  hasCaptions: boolean | null;
  captions: CaptionTracks;
}

export type VideoCheck = VideoDetails & { source: 'database' | 'youtube' };

export const watchUrl = (videoId: string) =>
  `https://www.youtube.com/watch?v=${videoId}`;
