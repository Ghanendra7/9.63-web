export function initProjectGalleries() {
  const wrappers = document.querySelectorAll<HTMLElement>(
    "[data-project-media]",
  );
  const isTouchDevice = () =>
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!(window as any).__projectScaleOutsideInit) {
    (window as any).__projectScaleOutsideInit = true;
    document.addEventListener("click", (e) => {
      if (!isTouchDevice()) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-project-media]")) return;
      document
        .querySelectorAll<HTMLElement>("[data-project-media].is-scaled")
        .forEach((el) => el.classList.remove("is-scaled"));
    });
  }

  wrappers.forEach((wrapper) => {
    if ((wrapper as any).__galleryInit) return;
    (wrapper as any).__galleryInit = true;

    const track = wrapper.querySelector<HTMLElement>(".media-track");
    const slides = wrapper.querySelectorAll<HTMLElement>(".slide-image");
    const dotsContainer = wrapper.querySelector<HTMLElement>(
      ".media-dots-indicator",
    );
    const dots =
      wrapper.querySelectorAll<HTMLButtonElement>(".indicator-dot");
    const total = slides.length;
    const AUTOPLAY_MS = 4500;

    let currentIdx = 0;
    let lastSwipeAt = 0;
    let autoplayTimer: number | null = null;
    let isVisible = false;

    function clearAutoplay() {
      if (autoplayTimer !== null) {
        window.clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function scheduleAutoplay() {
      clearAutoplay();
      if (total <= 1 || !isVisible || document.hidden) return;
      autoplayTimer = window.setTimeout(() => {
        setSlide((currentIdx + 1) % total);
      }, AUTOPLAY_MS);
    }

    function setSlide(idx: number) {
      currentIdx = idx;
      if (track) {
        track.style.transform = `translate3d(calc(-${idx} * (100% + 6px)), 0, 0)`;
      }
      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === idx);
      });
      dots.forEach((dot, i) => {
        dot.classList.remove("is-active");
        if (i === idx) {
          // Force reflow so the CSS progress animation restarts cleanly from 0
          void dot.offsetWidth;
          dot.classList.add("is-active");
          dot.setAttribute("aria-disabled", "true");
        } else {
          dot.removeAttribute("aria-disabled");
        }
      });
      scheduleAutoplay();
    }

    // Touch / tablet: tap card to toggle scale
    wrapper.addEventListener("click", (e) => {
      if (!isTouchDevice()) return;
      if (Date.now() - lastSwipeAt < 350) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(".media-dots-indicator")) return;

      const willScale = !wrapper.classList.contains("is-scaled");
      document
        .querySelectorAll<HTMLElement>("[data-project-media].is-scaled")
        .forEach((el) => {
          if (el !== wrapper) el.classList.remove("is-scaled");
        });
      wrapper.classList.toggle("is-scaled", willScale);
    });

    if (total <= 1) return;

    dots.forEach((dot) => {
      const dotIdx = Number(dot.dataset.dotIndex ?? 0);

      dot.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setSlide(dotIdx);
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        dotsContainer?.classList.toggle("is-paused", !isVisible);
        if (isVisible) {
          scheduleAutoplay();
        } else {
          clearAutoplay();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(wrapper);

    document.addEventListener("visibilitychange", () => {
      const paused = document.hidden || !isVisible;
      dotsContainer?.classList.toggle("is-paused", paused);
      if (paused) {
        clearAutoplay();
      } else {
        scheduleAutoplay();
      }
    });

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
        lastSwipeAt = Date.now();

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
