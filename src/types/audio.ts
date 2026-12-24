export interface SiteAudio {
  title: string;
  url: string;
}

export interface SanityAudioFile {
  asset?: {
    _id: string;
    url?: string;
    originalFilename?: string;
    mimeType?: string;
  };
}

export interface SanitySiteAudioTrack {
  _key?: string;
  title?: string;
  audioFile?: SanityAudioFile;
}

export interface SanitySiteAudioDoc {
  _id: string;
  enabled?: boolean;
  tracks?: SanitySiteAudioTrack[];
}
