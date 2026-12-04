import type { ProjectImage } from "./project";

export interface GalleryVideoAsset {
  _ref?: string;
  _id?: string;
  url?: string;
  mimeType?: string;
  originalFilename?: string;
}

export interface GalleryImage extends ProjectImage {
  title?: string;
  file?: {
    asset?: GalleryVideoAsset;
  };
  poster?: ProjectImage;
}

export interface GalleryDocument {
  _id: string;
  _type?: "gallery";
  images?: GalleryImage[];
}
