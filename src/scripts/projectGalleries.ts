interface GalleryController {
  wrapper: HTMLElement;
  onDocumentVisibilityChange: () => void;
}

const galleryControllers = new Set<GalleryController>();
let visibilityListenerBound = false;

function ensureVisibilityListener() {
  if (visibilityListenerBound) return;
  visibilityListenerBound = true;
  document.addEventListener("visibilitychange", () => {
    galleryControllers.forEach((ctrl) => {
      if (!ctrl.wrapper.isConnected) {
        galleryControllers.delete(ctrl);
        return;
      }
      ctrl.onDocumentVisibilityChange();
    });
  });
}

export function initProjectGalleries() {
  ensureVisibilityListener();

  const wrappers = document.querySelectorAll<HTMLElement>(
    "[data-project-media]",
  );

  wrappers.forEach((wrapper) => {
    if ((wrapper as any).__galleryInit) return;
    (wrapper as any).__galleryInit = true;

    const scope = wrapper.closest<HTMLElement>(".project-card") || wrapper;
    const track = wrapper.querySelector<HTMLElement>(".media-track");
    const slides = wrapper.querySelectorAll<HTMLElement>(".slide-image");
    const dotsContainer = scope.querySelector<HTMLElement>(
      ".media-dots-indicator",
    );
    const dots =
      scope.querySelectorAll<HTMLButtonElement>(".indicator-dot");
    const total = slides.length;
    const AUTOPLAY_MS = 4500;

    let currentIdx = 0;
    let autoplayTimer: number | null = null;
    let slideStartTime = 0;
    let remainingMs = AUTOPLAY_MS;
    let isVisible = false;
    let hasStartedProgress = false;

    function clearAutoplay(saveRemaining = false) {
      if (saveRemaining && autoplayTimer !== null && slideStartTime > 0) {
        const elapsed = Date.now() - slideStartTime;
        remainingMs = Math.max(0, remainingMs - elapsed);
      }
      if (autoplayTimer !== null) {
        window.clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }
      slideStartTime = 0;
    }

    function scheduleAutoplay(delayMs = remainingMs) {
      clearAutoplay(false);
      if (total <= 1 || !isVisible || document.hidden) return;
      remainingMs = Math.max(0, delayMs);
      slideStartTime = Date.now();
      autoplayTimer = window.setTimeout(() => {
        autoplayTimer = null;
        slideStartTime = 0;
        remainingMs = AUTOPLAY_MS;
        setSlide((currentIdx + 1) % total);
      }, remainingMs);
    }

    function hydrateSlide(idx: number) {
      const slide = slides[idx];
      if (!slide) return;

      if (slide instanceof HTMLImageElement) {
        const dataSizes = slide.dataset.sizes;
        const dataSrcSet = slide.dataset.srcset;
        const dataSrc = slide.dataset.src;
        if (dataSizes && !slide.getAttribute("sizes")) {
          slide.setAttribute("sizes", dataSizes);
          delete slide.dataset.sizes;
        }
        if (dataSrcSet && !slide.getAttribute("srcset")) {
          slide.setAttribute("srcset", dataSrcSet);
          delete slide.dataset.srcset;
        }
        if (dataSrc && !slide.getAttribute("src")) {
          slide.setAttribute("src", dataSrc);
          delete slide.dataset.src;
        }
      } else if (slide instanceof HTMLVideoElement) {
        const dataSrc = slide.dataset.src;
        if (dataSrc && !slide.getAttribute("src")) {
          slide.setAttribute("src", dataSrc);
          slide.preload = "metadata";
          delete slide.dataset.src;
          slide.load();
        }
      }
    }

    function preloadAdjacentSlides(idx: number) {
      if (total <= 1) return;
      hydrateSlide(idx);
      hydrateSlide((idx + 1) % total);
      hydrateSlide((idx - 1 + total) % total);
    }

    function syncSlideVideos() {
      const allowPlay = isVisible && !document.hidden;
      for (let i = 0; i < total; i++) {
        const slide = slides[i];
        if (!(slide instanceof HTMLVideoElement)) continue;
        if (allowPlay && i === currentIdx) {
          if (slide.paused && slide.getAttribute("src")) {
            slide.play().catch(() => {});
          }
        } else if (!slide.paused) {
          slide.pause();
        }
      }
    }

    function setSlide(idx: number) {
      currentIdx = idx;
      remainingMs = AUTOPLAY_MS;
      hasStartedProgress = true;
      preloadAdjacentSlides(idx);
      syncSlideVideos();
      if (track) {
        track.style.transform = `translate3d(calc(-${idx} * (100% + 6px)), 0, 0)`;
      }
      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === idx);
      });
      dots.forEach((dot, i) => {
        dot.classList.remove("is-active");
        if (i === idx) {
          dot.setAttribute("aria-disabled", "true");
          // Restart CSS progress animation without forced synchronous layout
          window.requestAnimationFrame(() => {
            if (currentIdx === idx) {
              dot.classList.add("is-active");
            }
          });
        } else {
          dot.removeAttribute("aria-disabled");
        }
      });
      scheduleAutoplay(AUTOPLAY_MS);
    }

    let observer: IntersectionObserver | null = null;

    function setVisibility(
      nextVisible: boolean,
      externalControl = false,
      shouldPreloadAdjacent = true,
    ) {
      if (externalControl && observer) {
        observer.disconnect();
        observer = null;
      }
      if (isVisible === nextVisible) {
        dotsContainer?.classList.toggle("is-paused", !nextVisible || document.hidden);
        syncSlideVideos();
        if (nextVisible && !document.hidden && shouldPreloadAdjacent) {
          preloadAdjacentSlides(currentIdx);
        }
        if (nextVisible && !document.hidden && autoplayTimer === null) {
          scheduleAutoplay(remainingMs);
        }
        return;
      }
      isVisible = nextVisible;
      dotsContainer?.classList.toggle("is-paused", !isVisible || document.hidden);
      syncSlideVideos();
      if (isVisible && !document.hidden) {
        if (shouldPreloadAdjacent) {
          preloadAdjacentSlides(currentIdx);
        }
        if (!hasStartedProgress) {
          hasStartedProgress = true;
          remainingMs = AUTOPLAY_MS;
        }
        scheduleAutoplay(remainingMs);
      } else {
        clearAutoplay(true);
      }
    }

    (wrapper as any).__setGalleryVisible = (
      nextVisible: boolean,
      shouldPreloadAdjacent = true,
    ) => {
      setVisibility(nextVisible, true, shouldPreloadAdjacent);
    };

    const controller: GalleryController = {
      wrapper,
      onDocumentVisibilityChange: () => {
        const paused = document.hidden || !isVisible;
        dotsContainer?.classList.toggle("is-paused", paused);
        syncSlideVideos();
        if (paused) {
          clearAutoplay(true);
        } else {
          scheduleAutoplay(remainingMs);
        }
      },
    };
    galleryControllers.add(controller);

    if (total <= 1) return;

    dots.forEach((dot) => {
      const dotIdx = Number(dot.dataset.dotIndex ?? 0);

      dot.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (dotIdx === currentIdx) return;
        isVisible = true;
        dotsContainer?.classList.remove("is-paused");
        setSlide(dotIdx);
      });
    });

    const isGpuItem = Boolean(
      wrapper.closest(".is-gpu-item") || wrapper.closest("#feed-1col"),
    );

    if (!isGpuItem) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setVisibility(entry.isIntersecting);
        },
        { threshold: 0.2 },
      );
      observer.observe(wrapper);
    } else {
      // Controlled directly by feed1ColLoop.ts; sync immediately if already visible
      const card = wrapper.closest<HTMLElement>(".project-card");
      if (card && card.style.visibility === "visible") {
        setVisibility(true, true);
      } else {
        dotsContainer?.classList.add("is-paused");
      }
    }

    // Touch: Swipe left/right to navigate images
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    let isSwiping = false;

    wrapper.addEventListener(
      "touchstart",
      (e: TouchEvent) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchEndX = touchStartX;
        touchEndY = touchStartY;
        isSwiping = false;
      },
      { passive: true },
    );

    wrapper.addEventListener(
      "touchmove",
      (e: TouchEvent) => {
        if (e.touches.length !== 1) return;
        touchEndX = e.touches[0].clientX;
        touchEndY = e.touches[0].clientY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;

        // Flag as swiping if horizontal intent is clear
        if (Math.abs(diffX) > 10 && Math.abs(diffX) > Math.abs(diffY)) {
          isSwiping = true;
        }
      },
      { passive: true },
    );

    wrapper.addEventListener(
      "touchend",
      () => {
        if (!isSwiping) return;

        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        const minSwipeDistance = 30; // px threshold

        if (
          Math.abs(diffX) > minSwipeDistance &&
          Math.abs(diffX) > Math.abs(diffY)
        ) {
          if (diffX < 0) {
            // Swipe left -> next image (wrap around)
            setSlide((currentIdx + 1) % total);
          } else {
            // Swipe right -> previous image (wrap around)
            setSlide((currentIdx - 1 + total) % total);
          }
        }

        isSwiping = false;
      },
      { passive: true },
    );
  });
}
