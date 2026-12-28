import { SITE_AUDIO_QUERY, normalizeSiteAudioTracks } from "../lib/audio";
import type { SanitySiteAudioDoc, SiteAudio } from "../types/audio";

const SANITY_PROJECT_ID = import.meta.env?.PUBLIC_SANITY_PROJECT_ID || "0jfix9cd";
const SANITY_DATASET = import.meta.env?.PUBLIC_SANITY_DATASET || "production";
const SANITY_API_VERSION = import.meta.env?.PUBLIC_SANITY_API_VERSION || "2024-03-01";

declare global {
  interface Window {
    __siteAudioElement?: HTMLAudioElement;
  }
}

let initialized = false;

function parseInitialTracks(header: HTMLElement): SiteAudio[] {
  const rawJson = header.dataset.audioTracks?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is SiteAudio =>
            Boolean(item && typeof item.url === "string" && item.url.trim())
        ).map((item) => ({
          url: item.url.trim(),
          title: (typeof item.title === "string" && item.title.trim()) || "Audio",
        }));
        if (valid.length > 0) return valid;
      }
    } catch {
      // Fall through to legacy single-track attributes
    }
  }

  const initialUrl = header.dataset.audioUrl?.trim() || "";
  const initialTitle = header.dataset.audioTitle?.trim() || "";
  if (initialUrl) {
    return [{ url: initialUrl, title: initialTitle || "Audio" }];
  }
  return [];
}

export function initAudioPlayer() {
  if (initialized) return;

  const header = document.getElementById("site-header");
  const navBar = document.getElementById("main-nav");
  const desktopBtnEl = document.getElementById("audio-toggle") as HTMLButtonElement | null;
  const desktopTitle = document.getElementById("audio-title");
  const desktopControls = document.getElementById("audio-controls-desktop");
  const desktopPrevBtn = document.getElementById("audio-prev-btn") as HTMLButtonElement | null;
  const desktopPlayPauseBtn = document.getElementById("audio-play-pause-btn") as HTMLButtonElement | null;
  const desktopNextBtn = document.getElementById("audio-next-btn") as HTMLButtonElement | null;

  const mobileBtnEl = document.getElementById("mobile-audio-toggle") as HTMLButtonElement | null;
  const mobileDrawer = document.getElementById("mobile-audio-drawer");
  const mobileTitle = document.getElementById("mobile-audio-title");
  const mobilePrevBtn = document.getElementById("mobile-audio-prev-btn") as HTMLButtonElement | null;
  const mobilePlayPauseBtn = document.getElementById("mobile-audio-play-pause-btn") as HTMLButtonElement | null;
  const mobileNextBtn = document.getElementById("mobile-audio-next-btn") as HTMLButtonElement | null;
  const mobileFilterBtn = document.getElementById("mobile-journal-filter-btn");
  const mobileFilterDrawer = document.getElementById("mobile-journal-filter-drawer");

  const playingLine = document.getElementById("audio-playing-line");

  if (!header || !desktopBtnEl || !mobileBtnEl) return;
  const desktopBtn = desktopBtnEl;
  const mobileBtn = mobileBtnEl;
  initialized = true;

  const audio = window.__siteAudioElement ?? (window.__siteAudioElement = new Audio());
  audio.preload = "none";

  let tracks: SiteAudio[] = parseInitialTracks(header);
  let currentIndex = 0;
  let isPlaying = !audio.paused && Boolean(audio.currentSrc || audio.src);
  let isControlsOpen = false;
  let fadeRaf: number | null = null;
  let progressRaf: number | null = null;
  let playbackToken = 0;

  if (audio.currentSrc || audio.src) {
    const activeSrc = audio.currentSrc || audio.src;
    const matchedIdx = tracks.findIndex((t) => t.url === activeSrc);
    if (matchedIdx >= 0) {
      currentIndex = matchedIdx;
    }
  }

  function getCurrentTrack(): SiteAudio | null {
    if (tracks.length === 0) return null;
    if (currentIndex < 0 || currentIndex >= tracks.length) {
      currentIndex = 0;
    }
    return tracks[currentIndex];
  }

  function syncLoopMode() {
    audio.loop = tracks.length <= 1;
  }

  function cancelFade() {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  let isSeekingLine = false;
  let activeSeekPointerId: number | null = null;
  let pendingSeekRatio: number | null = null;
  let unmuteTimer: number | null = null;

  function clearUnmuteTimer() {
    if (unmuteTimer !== null) {
      window.clearTimeout(unmuteTimer);
      unmuteTimer = null;
    }
  }

  function resetSeekingState() {
    clearUnmuteTimer();
    if (isSeekingLine) {
      isSeekingLine = false;
      activeSeekPointerId = null;
      pendingSeekRatio = null;
      document.body.classList.remove("is-seeking-audio");
    }
    audio.muted = false;
  }

  function updateProgressLine() {
    if (!playingLine || isSeekingLine) return;
    const duration = audio.duration;
    const ratio = Number.isFinite(duration) && duration > 0
      ? Math.min(Math.max(audio.currentTime / duration, 0), 1)
      : 0;
    playingLine.style.setProperty("--audio-progress", ratio.toFixed(5));
  }

  function stopProgressLoop() {
    if (progressRaf !== null) {
      cancelAnimationFrame(progressRaf);
      progressRaf = null;
    }
  }

  function startProgressLoop() {
    stopProgressLoop();
    function tick() {
      updateProgressLine();
      if (isPlaying) {
        progressRaf = requestAnimationFrame(tick);
      } else {
        progressRaf = null;
      }
    }
    progressRaf = requestAnimationFrame(tick);
  }

  function fadeVolumeIn(durationMs: number, token: number) {
    cancelFade();
    const start = performance.now();

    function step(now: number) {
      if (token !== playbackToken || !isPlaying) {
        fadeRaf = null;
        return;
      }
      const progress = Math.min((now - start) / durationMs, 1);
      try {
        audio.volume = progress;
      } catch {
        // Ignore on platforms where volume is read-only (e.g. iOS Safari)
      }
      if (progress < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
      }
    }

    fadeRaf = requestAnimationFrame(step);
  }

  function closeMobileFilterDrawer() {
    if (mobileFilterDrawer && mobileFilterDrawer.classList.contains("is-open")) {
      mobileFilterDrawer.classList.remove("is-open");
      mobileFilterDrawer.setAttribute("aria-hidden", "true");
      mobileFilterBtn?.setAttribute("aria-expanded", "false");
    }
  }

  function setControlsOpen(open: boolean) {
    const hasAudio = tracks.length > 0;
    const nextOpen = hasAudio ? open : false;
    isControlsOpen = nextOpen;

    if (nextOpen) {
      closeMobileFilterDrawer();
    }

    syncUI();
  }

  function syncUI() {
    const currentTrack = getCurrentTrack();
    const hasAudio = Boolean(currentTrack?.url);
    const hasMultiple = tracks.length > 1;
    const showOpen = hasAudio && isControlsOpen;
    const activePlaying = hasAudio && isPlaying;

    syncLoopMode();

    if (navBar) {
      navBar.classList.toggle("has-no-audio", !hasAudio);
    }

    desktopBtn.classList.toggle("is-hidden", !hasAudio);
    mobileBtn.classList.toggle("is-hidden", !hasAudio);
    desktopControls?.classList.toggle("is-hidden", !hasAudio);

    if (desktopTitle) {
      desktopTitle.textContent = currentTrack?.title || "";
    }
    if (mobileTitle) {
      mobileTitle.textContent = currentTrack?.title || "";
    }

    desktopBtn.classList.toggle("is-playing", activePlaying);
    desktopBtn.classList.toggle("is-expanded", showOpen);
    mobileBtn.classList.toggle("is-playing", activePlaying);
    mobileBtn.classList.toggle("is-expanded", showOpen);

    if (desktopControls) {
      desktopControls.classList.toggle("is-open", showOpen);
      desktopControls.setAttribute("aria-hidden", showOpen ? "false" : "true");
    }

    if (mobileDrawer) {
      mobileDrawer.classList.toggle("is-open", showOpen);
      mobileDrawer.classList.toggle("is-playing", activePlaying);
      mobileDrawer.setAttribute("aria-hidden", showOpen ? "false" : "true");
    }

    const playPauseButtons = [desktopPlayPauseBtn, mobilePlayPauseBtn].filter(
      (btn): btn is HTMLButtonElement => Boolean(btn)
    );
    playPauseButtons.forEach((btn) => {
      btn.classList.toggle("is-playing", activePlaying);
      btn.setAttribute("aria-pressed", activePlaying ? "true" : "false");
      btn.setAttribute("aria-label", activePlaying ? "Pause audio" : "Play audio");
    });

    [desktopPrevBtn, mobilePrevBtn, desktopNextBtn, mobileNextBtn].forEach((btn) => {
      if (!btn) return;
      btn.disabled = !hasMultiple;
    });

    if (playingLine) {
      playingLine.classList.toggle("is-playing", activePlaying);
    }

    if (activePlaying) {
      updateProgressLine();
      startProgressLoop();
    } else {
      stopProgressLoop();
      updateProgressLine();
    }

    const pressed = activePlaying ? "true" : "false";
    const expanded = showOpen ? "true" : "false";
    desktopBtn.setAttribute("aria-pressed", pressed);
    mobileBtn.setAttribute("aria-pressed", pressed);
    desktopBtn.setAttribute("aria-expanded", expanded);
    mobileBtn.setAttribute("aria-expanded", expanded);

    const bannerAction = !activePlaying && !showOpen
      ? "Play"
      : showOpen
        ? "Hide controls for"
        : "Show controls for";
    const labelText = currentTrack?.title ? `${bannerAction} ${currentTrack.title}` : `${bannerAction} audio`;
    desktopBtn.setAttribute("aria-label", labelText);
    mobileBtn.setAttribute("aria-label", labelText);
  }

  function pausePlayback(resetTime = false) {
    resetSeekingState();
    playbackToken++;
    cancelFade();
    isPlaying = false;
    audio.pause();
    if (resetTime) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if media isn't seekable yet
      }
    }
    try {
      audio.volume = 1;
    } catch {
      // Ignore on read-only volume platforms
    }
    syncUI();
  }

  async function startTrackPlayback(track: SiteAudio, restart = false) {
    resetSeekingState();
    const token = ++playbackToken;

    if (audio.src !== track.url || restart) {
      audio.src = track.url;
      if (restart) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore
        }
      }
    }

    cancelFade();
    try {
      audio.volume = 0;
    } catch {
      // Ignore on read-only volume platforms
    }

    isPlaying = true;
    syncUI();

    try {
      await audio.play();
      if (token !== playbackToken || !isPlaying) {
        audio.pause();
        try {
          audio.volume = 1;
        } catch {
          // Ignore
        }
        return;
      }
      fadeVolumeIn(220, token);
    } catch (error) {
      if (token !== playbackToken) return;
      console.warn("Audio playback failed:", error);
      pausePlayback(false);
    }
  }

  async function togglePlayback() {
    const currentTrack = getCurrentTrack();
    if (!currentTrack?.url) return;

    if (isPlaying || !audio.paused) {
      pausePlayback(false);
      return;
    }

    await startTrackPlayback(currentTrack, false);
  }

  async function switchTrack(delta: number) {
    if (tracks.length <= 1) return;
    currentIndex = (currentIndex + delta + tracks.length) % tracks.length;
    const nextTrack = getCurrentTrack();
    if (!nextTrack?.url) return;
    await startTrackPlayback(nextTrack, true);
  }

  function handleBannerClick() {
    const currentTrack = getCurrentTrack();
    if (!currentTrack?.url) return;

    if (!isPlaying && !isControlsOpen) {
      closeMobileFilterDrawer();
      isControlsOpen = true;
      startTrackPlayback(currentTrack, false);
      return;
    }

    setControlsOpen(!isControlsOpen);
  }

  function applyTracks(nextTracks: SiteAudio[]) {
    const prevTrack = getCurrentTrack();
    const prevUrl = prevTrack?.url || "";

    if (nextTracks.length === 0) {
      tracks = [];
      currentIndex = 0;
      isControlsOpen = false;
      if (isPlaying || !audio.paused || audio.src) {
        pausePlayback(true);
      } else {
        syncUI();
      }
      return;
    }

    tracks = nextTracks;
    const matchedIdx = prevUrl ? tracks.findIndex((t) => t.url === prevUrl) : -1;
    currentIndex = matchedIdx >= 0 ? matchedIdx : 0;

    const activeTrack = getCurrentTrack();
    if (activeTrack && prevUrl && matchedIdx === -1 && isPlaying) {
      startTrackPlayback(activeTrack, true);
      return;
    }

    syncUI();
  }

  async function refreshFromSanity() {
    try {
      const endpoint = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(SITE_AUDIO_QUERY)}`;
      const res = await fetch(endpoint);
      if (!res.ok) return;
      const data = (await res.json()) as { result?: SanitySiteAudioDoc | null };
      applyTracks(normalizeSiteAudioTracks(data.result));
    } catch {
      // Keep build-time track state if live refresh fails offline
    }
  }

  desktopBtn.addEventListener("click", handleBannerClick);
  mobileBtn.addEventListener("click", handleBannerClick);

  desktopPlayPauseBtn?.addEventListener("click", togglePlayback);
  mobilePlayPauseBtn?.addEventListener("click", togglePlayback);

  desktopPrevBtn?.addEventListener("click", () => switchTrack(-1));
  mobilePrevBtn?.addEventListener("click", () => switchTrack(-1));

  desktopNextBtn?.addEventListener("click", () => switchTrack(1));
  mobileNextBtn?.addEventListener("click", () => switchTrack(1));

  mobileFilterBtn?.addEventListener("click", () => {
    if (isControlsOpen) {
      setControlsOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isControlsOpen) {
      setControlsOpen(false);
    }
  });

  function previewSeekFromClientX(clientX: number) {
    if (!playingLine || window.innerWidth <= 0) return;
    const ratio = Math.min(Math.max(clientX / window.innerWidth, 0), 1);
    pendingSeekRatio = ratio;
    playingLine.style.setProperty("--audio-progress", ratio.toFixed(5));
  }

  function finishLineSeeking(commitSeek: boolean) {
    if (!isSeekingLine) return;
    const ratioToCommit = commitSeek ? pendingSeekRatio : null;
    isSeekingLine = false;
    activeSeekPointerId = null;
    pendingSeekRatio = null;
    document.body.classList.remove("is-seeking-audio");

    const duration = audio.duration;
    const canSeek = ratioToCommit !== null && Number.isFinite(duration) && duration > 0;

    if (canSeek) {
      clearUnmuteTimer();
      const targetTime = Math.min(ratioToCommit * duration, Math.max(duration - 0.1, 0));

      const unmuteAfterSeek = () => {
        clearUnmuteTimer();
        audio.muted = false;
        audio.removeEventListener("seeked", unmuteAfterSeek);
      };

      audio.addEventListener("seeked", unmuteAfterSeek, { once: true });
      unmuteTimer = window.setTimeout(unmuteAfterSeek, 180);

      try {
        audio.currentTime = targetTime;
      } catch {
        unmuteAfterSeek();
      }
    } else {
      clearUnmuteTimer();
      audio.muted = false;
    }

    if (isPlaying && getCurrentTrack()?.url) {
      if (audio.paused) {
        audio.play().catch(() => {});
      }
      startProgressLoop();
    } else {
      updateProgressLine();
    }
  }

  if (playingLine) {
    playingLine.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (!isPlaying || !getCurrentTrack()?.url) return;
      e.preventDefault();
      e.stopPropagation();

      clearUnmuteTimer();
      isSeekingLine = true;
      activeSeekPointerId = e.pointerId;
      document.body.classList.add("is-seeking-audio");
      stopProgressLoop();
      audio.muted = true;

      try {
        playingLine.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported
      }

      previewSeekFromClientX(e.clientX);
    });

    window.addEventListener("pointermove", (e) => {
      if (!isSeekingLine || e.pointerId !== activeSeekPointerId) return;
      e.preventDefault();
      previewSeekFromClientX(e.clientX);
    }, { passive: false });

    window.addEventListener("pointerup", (e) => {
      if (!isSeekingLine || e.pointerId !== activeSeekPointerId) return;
      try {
        playingLine.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      finishLineSeeking(true);
    });

    window.addEventListener("pointercancel", (e) => {
      if (!isSeekingLine || e.pointerId !== activeSeekPointerId) return;
      finishLineSeeking(true);
    });
  }

  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement | null;

    if (isControlsOpen) {
      const insideAudio = target?.closest(
        "#audio-toggle, #audio-controls-desktop, #mobile-audio-toggle, #mobile-audio-drawer"
      );
      if (!insideAudio) {
        setControlsOpen(false);
      }
    }
  });

  audio.addEventListener("loadedmetadata", updateProgressLine);
  audio.addEventListener("timeupdate", updateProgressLine);

  audio.addEventListener("play", () => {
    if (isSeekingLine) return;
    if (!isPlaying && getCurrentTrack()?.url) {
      isPlaying = true;
      syncUI();
    }
  });

  audio.addEventListener("pause", () => {
    if (isSeekingLine) return;
    if (isPlaying) {
      cancelFade();
      isPlaying = false;
      syncUI();
    }
  });

  audio.addEventListener("ended", () => {
    if (tracks.length > 1) {
      switchTrack(1);
    } else if (!audio.loop) {
      pausePlayback(false);
    }
  });

  syncUI();
  refreshFromSanity();
}
