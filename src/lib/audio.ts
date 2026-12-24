import { sanityClient } from "./sanity";
import type { SanityAudioFile, SanitySiteAudioDoc, SiteAudio } from "../types/audio";

export const SITE_AUDIO_QUERY = `*[_type == "siteAudio" && !(_id in path('drafts.**'))] | order(_updatedAt desc)[0] {
  _id,
  enabled,
  tracks[] {
    _key,
    title,
    audioFile {
      asset-> {
        _id,
        url,
        originalFilename,
        mimeType
      }
    }
  }
}`;

function normalizeTrackEntry(rawTitle: string | undefined, audioFile: SanityAudioFile | undefined): SiteAudio | null {
  const url = audioFile?.asset?.url?.trim();
  if (!url) {
    return null;
  }

  const fallbackName = audioFile?.asset?.originalFilename?.replace(/\.[^.]+$/, "") || "Audio";
  const title = (rawTitle || fallbackName).trim() || "Audio";

  return { title, url };
}

export function normalizeSiteAudioTracks(doc: SanitySiteAudioDoc | null | undefined): SiteAudio[] {
  if (!doc || doc.enabled === false || !Array.isArray(doc.tracks)) {
    return [];
  }

  return doc.tracks
    .map((track) => normalizeTrackEntry(track?.title, track?.audioFile))
    .filter((track): track is SiteAudio => Boolean(track));
}

export function normalizeSiteAudio(doc: SanitySiteAudioDoc | null | undefined): SiteAudio | null {
  const tracks = normalizeSiteAudioTracks(doc);
  return tracks[0] ?? null;
}

export async function getSiteAudioTracks(): Promise<SiteAudio[]> {
  try {
    const doc = await sanityClient.fetch<SanitySiteAudioDoc | null>(SITE_AUDIO_QUERY);
    return normalizeSiteAudioTracks(doc);
  } catch (error) {
    console.warn("Failed to fetch site audio from Sanity:", error);
    return [];
  }
}

export async function getSiteAudio(): Promise<SiteAudio | null> {
  const tracks = await getSiteAudioTracks();
  return tracks[0] ?? null;
}
