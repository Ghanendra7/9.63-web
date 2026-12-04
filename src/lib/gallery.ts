import { sanityClient } from "./sanity";
import type { GalleryDocument, GalleryImage } from "../types/gallery";
import type { Project } from "../types/project";

export const GALLERY_QUERY = `*[_type == "gallery" && !(_id in path('drafts.**'))][0] {
  _id,
  _type,
  images[] {
    _key,
    _type,
    title,
    alt,
    asset-> {
      _id,
      url,
      metadata {
        dimensions
      }
    },
    hotspot,
    crop,
    file {
      asset-> {
        _id,
        url,
        mimeType,
        originalFilename
      }
    },
    poster {
      asset-> {
        _id,
        url
      },
      hotspot,
      crop,
      alt
    }
  }
}`;

export async function getGallery(fallbackProjects: Project[] = []): Promise<GalleryImage[]> {
  try {
    const doc = await sanityClient.fetch<GalleryDocument | null>(GALLERY_QUERY);
    if (doc?.images && doc.images.length > 0) {
      return doc.images;
    }
  } catch (error) {
    console.warn("Failed to fetch gallery from Sanity:", error);
  }

  // Fallback to existing project cover images until Gallery is populated in Sanity
  if (fallbackProjects.length > 0) {
    return fallbackProjects.map((p, index) => {
      const firstImg =
        p.images && p.images.length > 0
          ? p.images[0]
          : p.coverImage || {
              asset: { url: `/placeholders/pd${(index % 8) + 1}.png` },
              alt: p.title,
            };

      return {
        ...firstImg,
        title: p.title,
        alt: firstImg.alt || p.title,
      };
    });
  }

  return Array.from({ length: 14 }, (_, index) => ({
    asset: { url: `/placeholders/pd${(index % 8) + 1}.png` },
    alt: `Gallery image ${index + 1}`,
  }));
}
