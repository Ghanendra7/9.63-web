export function initJournalPage() {
  const feed = document.getElementById("journal-feed");
  if (!feed) return;

  const cards = Array.from(feed.querySelectorAll<HTMLElement>("[data-journal-card]"));

  // Reset filter UI to All when entering the Journal page
  if (typeof window !== "undefined" && (window as any).syncJournalFilterState) {
    (window as any).syncJournalFilterState([]);
  }

  function applyFilter(categories: string[]) {
    const selected = new Set(categories);
    const hasSelection = selected.size > 0;

    const getCardCategories = (card: HTMLElement) =>
      (card.dataset.categories || "").split("||").filter(Boolean);

    const isMatch = (card: HTMLElement) =>
      hasSelection && getCardCategories(card).some((cat) => selected.has(cat));

    const sortedCards = [...cards].sort((a, b) => {
      const aMatch = isMatch(a) ? 0 : 1;
      const bMatch = isMatch(b) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return Number(a.dataset.orderIndex ?? 0) - Number(b.dataset.orderIndex ?? 0);
    });

    sortedCards.forEach((card) => {
      const badges = card.querySelectorAll<HTMLElement>("[data-category-badge]");
      badges.forEach((badge) => {
        const badgeCat = badge.dataset.badgeCategory || "";
        badge.classList.toggle("is-active-filter", hasSelection && selected.has(badgeCat));
      });
      feed?.appendChild(card);
    });
  }

  // Bind filter listener to the currently mounted feed (safe across Barba navigations)
  if ((window as any).__journalFilterHandler) {
    window.removeEventListener("journal-filter-change", (window as any).__journalFilterHandler);
  }
  const filterHandler = ((e: CustomEvent<{ categories: string[] }>) => {
    applyFilter(e.detail?.categories || []);
  }) as EventListener;
  (window as any).__journalFilterHandler = filterHandler;
  window.addEventListener("journal-filter-change", filterHandler);

  // Initialize infinite carousel for each journal card
  cards.forEach((card) => {
    if ((card as any).__journalCarouselInit) return;
    (card as any).__journalCarouselInit = true;

    const activeFrame = card.querySelector<HTMLElement>("[data-active-frame]");
    const slidesTrack = card.querySelector<HTMLElement>("[data-slides-track]");
    const slides = Array.from(card.querySelectorAll<HTMLImageElement>(".journal-slide-img"));
    const activeCounter = card.querySelector<HTMLElement>("[data-active-counter]");
    const thumbItems = Array.from(card.querySelectorAll<HTMLElement>("[data-thumb-offset]"));
    const dotsContainer = card.querySelector<HTMLElement>(".journal-mobile-dots");
    const dots = Array.from(card.querySelectorAll<HTMLButtonElement>(".journal-dot"));

    const total = slides.length;
    if (total <= 1) return;

    const AUTOPLAY_MS = 4500;
    const mobileQuery = window.matchMedia("(max-width: 768px)");

    const slideData = slides.map((img) => ({
      src: img.getAttribute("data-thumb-src") || img.getAttribute("src") || "",
      alt: img.getAttribute("alt") || "",
      objectPosition: img.style.objectPosition || "50% 50%",
    }));

    let activeIdx = 0;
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
      if (!mobileQuery.matches || !isVisible || document.hidden) return;
      autoplayTimer = window.setTimeout(() => {
        syncUI(activeIdx + 1);
      }, AUTOPLAY_MS);
    }

    function syncUI(nextIdx: number) {
      activeIdx = ((nextIdx % total) + total) % total;

      if (slidesTrack) {
        slidesTrack.style.transform = `translate3d(calc(-${activeIdx} * (100% + 6px)), 0, 0)`;
      }

      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === activeIdx);
      });

      dots.forEach((dot, i) => {
        dot.classList.remove("is-active");
        if (i === activeIdx) {
          void dot.offsetWidth;
          dot.classList.add("is-active");
          dot.setAttribute("aria-disabled", "true");
        } else {
          dot.removeAttribute("aria-disabled");
        }
      });

      if (activeCounter) {
        activeCounter.textContent = `${activeIdx + 1}/${total}`;
      }

      thumbItems.forEach((item, slotIdx) => {
        const offset = slotIdx + 1;
        const targetIdx = (activeIdx + offset) % total;
        const data = slideData[targetIdx];
        const thumbImg = item.querySelector<HTMLImageElement>(".journal-thumb-img");
        const thumbCounter = item.querySelector<HTMLElement>("[data-thumb-counter]");
        const thumbBtn = item.querySelector<HTMLButtonElement>(".journal-thumb-btn");

        if (thumbImg && data) {
          thumbImg.src = data.src;
          thumbImg.alt = data.alt;
          thumbImg.style.objectPosition = data.objectPosition;
        }
        if (thumbCounter) {
          thumbCounter.textContent = `${targetIdx + 1}/${total}`;
        }
        if (thumbBtn) {
          thumbBtn.setAttribute("aria-label", `View image ${targetIdx + 1} of ${total}`);
        }
      });

      scheduleAutoplay();
    }

    // Desktop: click any small inactive thumbnail to replace the active image
    thumbItems.forEach((item, slotIdx) => {
      const btn = item.querySelector<HTMLButtonElement>(".journal-thumb-btn");
      if (!btn) return;
      btn.addEventListener("click", () => {
        syncUI(activeIdx + slotIdx + 1);
      });
    });

    // Mobile: dot clicks
    dots.forEach((dot) => {
      dot.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = Number(dot.dataset.dotIndex ?? 0);
        syncUI(target);
      });
    });

    if (activeFrame) {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          const paused = !isVisible || !mobileQuery.matches || document.hidden;
          dotsContainer?.classList.toggle("is-paused", paused);
          if (!paused) {
            scheduleAutoplay();
          } else {
            clearAutoplay();
          }
        },
        { threshold: 0.2 }
      );
      observer.observe(activeFrame);

      const updatePlayState = () => {
        const paused = !isVisible || !mobileQuery.matches || document.hidden;
        dotsContainer?.classList.toggle("is-paused", paused);
        if (!paused) {
          scheduleAutoplay();
        } else {
          clearAutoplay();
        }
      };

      document.addEventListener("visibilitychange", updatePlayState);
      mobileQuery.addEventListener("change", updatePlayState);
    }

    // Mobile: infinite horizontal touch swipe on active frame
    if (activeFrame) {
      let touchStartX = 0;
      let touchStartY = 0;
      let touchEndX = 0;
      let touchEndY = 0;
      let isSwiping = false;

      activeFrame.addEventListener(
        "touchstart",
        (e: TouchEvent) => {
          if (e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
          touchEndX = touchStartX;
          touchEndY = touchStartY;
          isSwiping = false;
        },
        { passive: true }
      );

      activeFrame.addEventListener(
        "touchmove",
        (e: TouchEvent) => {
          if (e.touches.length !== 1) return;
          touchEndX = e.touches[0].clientX;
          touchEndY = e.touches[0].clientY;
          const diffX = touchEndX - touchStartX;
          const diffY = touchEndY - touchStartY;
          if (Math.abs(diffX) > 10 && Math.abs(diffX) > Math.abs(diffY)) {
            isSwiping = true;
          }
        },
        { passive: true }
      );

      activeFrame.addEventListener(
        "touchend",
        () => {
          if (!isSwiping) return;
          const diffX = touchEndX - touchStartX;
          const diffY = touchEndY - touchStartY;
          if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY)) {
            if (diffX < 0) {
              syncUI(activeIdx + 1);
            } else {
              syncUI(activeIdx - 1);
            }
          }
          isSwiping = false;
        },
        { passive: true }
      );
    }
  });
}
