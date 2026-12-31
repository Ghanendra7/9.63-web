export function destroyJournalPage() {
  if (typeof window === "undefined") return;
  if ((window as any).__journalFilterHandler) {
    window.removeEventListener("journal-filter-change", (window as any).__journalFilterHandler);
    delete (window as any).__journalFilterHandler;
  }
  if ((window as any).__journalVisibilityCleanup) {
    (window as any).__journalVisibilityCleanup();
  }
  if ((window as any).__journalExcerptResizeHandler) {
    window.removeEventListener("resize", (window as any).__journalExcerptResizeHandler);
    delete (window as any).__journalExcerptResizeHandler;
  }
}

export function initJournalPage(root: ParentNode = document) {
  const scope =
    root && typeof (root as ParentNode).querySelector === "function"
      ? root
      : document;
  const feed = scope.querySelector<HTMLElement>("#journal-feed");
  if (!feed) return;

  const cards = Array.from(feed.querySelectorAll<HTMLElement>("[data-journal-card]"));
  let triggerVisibilitySync: (() => void) | null = null;

  // Reset filter UI to All when entering the Journal page
  if (typeof window !== "undefined" && (window as any).syncJournalFilterState) {
    (window as any).syncJournalFilterState([]);
  }

  function applyFilter(categories: string[]) {
    if (!feed?.isConnected) return;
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

    triggerVisibilitySync?.();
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

  // Initialize zoom-in carousel for each journal card
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visibilitySyncers: Array<{ card: HTMLElement; checkVisibility: () => void }> = [];

  cards.forEach((card, cardIdx) => {
    if ((card as any).__journalCarouselInit) return;
    (card as any).__journalCarouselInit = true;

    const mediaStage = card.querySelector<HTMLElement>("[data-media-stage]");
    const slidesTrack = card.querySelector<HTMLElement>("[data-slides-track]");
    const slides = Array.from(card.querySelectorAll<HTMLElement>(".journal-slide-item"));
    const dotsContainer = card.querySelector<HTMLElement>(".journal-mobile-dots");
    const dots = Array.from(card.querySelectorAll<HTMLButtonElement>(".journal-dot"));

    const total = slides.length;
    if (total <= 1 || !mediaStage || !slidesTrack) return;

    const MOBILE_AUTOPLAY_MS = 4500;
    const DESKTOP_AUTOPLAY_MS = 5000;
    const GHOST_CLEANUP_MS = 1550;
    const mobileQuery = window.matchMedia("(max-width: 768px)");

    let activeIdx = 0;
    let autoplayTimer: number | null = null;
    let isVisible = false;
    let isHovered = false;
    let hasScheduledOnce = false;
    let finalizeTimer: number | null = null;
    let pendingFinalize: (() => void) | null = null;

    function getSlotTransform(slot: number): string {
      if (slot < 0) {
        const extraSteps = Math.abs(slot) - 1;
        return extraSteps === 0
          ? "translate3d(calc(-1 * (var(--j-s1) * 0.5 + var(--j-gap))), 0, 0) scale(var(--j-scale-rest))"
          : `translate3d(calc(-1 * (var(--j-s1) * 0.5 + var(--j-gap) + (var(--j-s3) + var(--j-gap)) * ${extraSteps})), 0, 0) scale(var(--j-scale-rest))`;
      }
      if (slot === 0) {
        return "translate3d(0px, 0, 0) scale(1)";
      }
      if (slot === 1) {
        return "translate3d(calc(var(--j-s1) + var(--j-gap)), 0, 0) scale(var(--j-scale-2))";
      }
      const restCount = slot - 2;
      return restCount === 0
        ? `translate3d(calc(var(--j-s1) + var(--j-s2) + var(--j-gap) * ${slot}), 0, 0) scale(var(--j-scale-rest))`
        : `translate3d(calc(var(--j-s1) + var(--j-s2) + var(--j-s3) * ${restCount} + var(--j-gap) * ${slot}), 0, 0) scale(var(--j-scale-rest))`;
    }

    function clearPendingTransition(commit = false) {
      if (finalizeTimer !== null) {
        window.clearTimeout(finalizeTimer);
        finalizeTimer = null;
      }
      if (pendingFinalize) {
        const fn = pendingFinalize;
        pendingFinalize = null;
        if (commit) {
          fn();
        }
      }
      if (!commit) {
        slidesTrack?.classList.remove("is-switching");
        slidesTrack?.querySelectorAll(".journal-slide-ghost").forEach((el) => el.remove());
        slides.forEach((slide) => {
          slide.classList.remove("is-entering", "is-offstage", "is-exiting");
        });
      }
    }

    function clearAutoplay() {
      if (autoplayTimer !== null) {
        window.clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function shouldAutoplay(): boolean {
      if (!card.isConnected || !isVisible || document.hidden || prefersReducedMotion.matches) {
        return false;
      }
      if (!mobileQuery.matches && isHovered) {
        return false;
      }
      return true;
    }

    function scheduleAutoplay(useInitialStagger = false) {
      clearAutoplay();
      if (!shouldAutoplay()) return;
      const baseDelay = mobileQuery.matches ? MOBILE_AUTOPLAY_MS : DESKTOP_AUTOPLAY_MS;
      const stagger =
        !mobileQuery.matches && useInitialStagger ? (cardIdx % 3) * 900 : 0;
      autoplayTimer = window.setTimeout(() => {
        autoplayTimer = null;
        if (!shouldAutoplay()) return;
        syncUI(activeIdx + 1);
      }, baseDelay + stagger);
    }

    function updateSlideAccessibility() {
      slides.forEach((slide, i) => {
        const slot = ((i - activeIdx) % total + total) % total;
        const isActive = slot === 0;
        slide.dataset.slot = String(slot);
        slide.classList.toggle("is-active", isActive);
        if (!mobileQuery.matches && !isActive) {
          slide.setAttribute("role", "button");
          slide.setAttribute("tabindex", "0");
          slide.setAttribute("aria-label", `View image ${i + 1} of ${total}`);
        } else {
          slide.removeAttribute("role");
          slide.removeAttribute("tabindex");
          slide.removeAttribute("aria-label");
        }
      });
    }

    function applyDesktopStaticPositions() {
      clearPendingTransition(false);
      if (slidesTrack) {
        slidesTrack.style.transform = "";
      }
      slides.forEach((slide, i) => {
        const slot = ((i - activeIdx) % total + total) % total;
        slide.classList.add("is-entering");
        slide.classList.remove("is-offstage", "is-exiting");
        slide.style.transform = getSlotTransform(slot);
      });
      updateSlideAccessibility();
      void slidesTrack?.offsetWidth;
      slides.forEach((slide) => {
        slide.classList.remove("is-entering");
      });
    }

    function applyMobilePositions() {
      clearPendingTransition(false);
      slides.forEach((slide) => {
        slide.classList.remove("is-entering", "is-offstage", "is-exiting");
        slide.style.transform = "";
      });
      if (slidesTrack) {
        slidesTrack.style.transform = `translate3d(calc(-${activeIdx} * (100% + 6px)), 0, 0)`;
      }
      updateSlideAccessibility();
    }

    function syncDots() {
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
    }

    function syncUI(nextIdx: number) {
      const normalizedNext = ((nextIdx % total) + total) % total;
      const delta = ((normalizedNext - activeIdx) % total + total) % total;
      if (delta === 0) return;

      const prevActive = activeIdx;
      activeIdx = normalizedNext;

      if (mobileQuery.matches || prefersReducedMotion.matches) {
        if (mobileQuery.matches) {
          applyMobilePositions();
        } else {
          applyDesktopStaticPositions();
        }
      } else {
        // Commit any previous exiting slide before starting a new switch
        clearPendingTransition(true);

        // Desktop zoom-in conveyor transition:
        // 1. Keep the REAL exiting slide(s) live (zero clone/decode blink!)
        //    and spawn temporary entering clone(s) on the right starting at opacity 0.
        const exitingSlides: Array<{ slide: HTMLElement; newSlot: number }> = [];
        const enteringClones: Array<{ clone: HTMLElement; targetSlot: number }> = [];

        slides.forEach((slide, i) => {
          const oldSlot = ((i - prevActive) % total + total) % total;
          const newSlot = ((i - activeIdx) % total + total) % total;
          if (oldSlot < delta) {
            const clone = slide.cloneNode(true) as HTMLElement;
            const cloneImg = clone.querySelector("img");
            if (cloneImg) {
              cloneImg.loading = "eager";
              cloneImg.decoding = "sync";
            }
            clone.classList.remove("journal-slide-item", "is-active", "is-entering", "is-offstage", "is-exiting");
            clone.classList.add("journal-slide-ghost");
            clone.removeAttribute("data-slide-index");
            clone.removeAttribute("data-slot");
            clone.removeAttribute("role");
            clone.removeAttribute("tabindex");
            clone.removeAttribute("aria-label");
            clone.setAttribute("aria-hidden", "true");
            clone.style.transition = "none";
            clone.style.transform = getSlotTransform(total + oldSlot);
            clone.style.opacity = "0";
            slidesTrack!.appendChild(clone);

            exitingSlides.push({ slide, newSlot });
            enteringClones.push({ clone, targetSlot: newSlot });
          }
        });

        // Commit entering clone starting positions once
        void slidesTrack!.offsetWidth;

        // 2. Slide REAL exiting slides left & fade out; slide remaining slides into place;
        //    glide entering clones in from the right.
        slidesTrack!.classList.add("is-switching");
        slides.forEach((slide, i) => {
          const oldSlot = ((i - prevActive) % total + total) % total;
          const newSlot = ((i - activeIdx) % total + total) % total;
          if (oldSlot < delta) {
            slide.classList.remove("is-active");
            slide.classList.add("is-exiting");
            slide.removeAttribute("role");
            slide.removeAttribute("tabindex");
            slide.removeAttribute("aria-label");
            slide.style.transform = getSlotTransform(oldSlot - delta);
          } else {
            slide.dataset.slot = String(newSlot);
            slide.style.transform = getSlotTransform(newSlot);
            slide.classList.remove("is-offstage", "is-exiting");
            const isActive = newSlot === 0;
            slide.classList.toggle("is-active", isActive);
            if (!isActive) {
              slide.setAttribute("role", "button");
              slide.setAttribute("tabindex", "0");
              slide.setAttribute("aria-label", `View image ${i + 1} of ${total}`);
            } else {
              slide.removeAttribute("role");
              slide.removeAttribute("tabindex");
              slide.removeAttribute("aria-label");
            }
          }
        });

        enteringClones.forEach(({ clone, targetSlot }) => {
          clone.style.transition = "";
          clone.style.transform = getSlotTransform(targetSlot);
          clone.style.opacity = "0.5";
        });

        // 3. After transition finishes, swap real exiting slides silently to their tail slots
        //    and remove the temporary entering clones (exact same transform & opacity).
        const finalize = () => {
          exitingSlides.forEach(({ slide, newSlot }) => {
            slide.classList.add("is-entering");
            slide.classList.remove("is-exiting", "is-offstage", "is-active");
            slide.dataset.slot = String(newSlot);
            slide.style.transform = getSlotTransform(newSlot);
            slide.setAttribute("role", "button");
            slide.setAttribute("tabindex", "0");
            const slideIdx = Number(slide.dataset.slideIndex ?? 0);
            slide.setAttribute("aria-label", `View image ${slideIdx + 1} of ${total}`);
          });
          void slidesTrack!.offsetWidth;
          exitingSlides.forEach(({ slide }) => {
            slide.classList.remove("is-entering");
          });
          enteringClones.forEach(({ clone }) => clone.remove());
          slidesTrack!.classList.remove("is-switching");
        };

        pendingFinalize = finalize;
        finalizeTimer = window.setTimeout(() => {
          finalizeTimer = null;
          if (pendingFinalize === finalize) {
            pendingFinalize = null;
            finalize();
          }
        }, GHOST_CLEANUP_MS);
      }

      syncDots();
      scheduleAutoplay(false);
    }

    // Apply initial layout for current breakpoint
    if (mobileQuery.matches) {
      applyMobilePositions();
    } else {
      applyDesktopStaticPositions();
    }

    // Desktop: click or press Enter/Space on any inactive slide to zoom it into slot 0
    slides.forEach((slide, i) => {
      slide.addEventListener("click", () => {
        if (mobileQuery.matches) return;
        const slot = ((i - activeIdx) % total + total) % total;
        if (slot === 0) return;
        syncUI(i);
      });

      slide.addEventListener("keydown", (e: KeyboardEvent) => {
        if (mobileQuery.matches) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        const slot = ((i - activeIdx) % total + total) % total;
        if (slot === 0) return;
        e.preventDefault();
        syncUI(i);
      });
    });

    // Desktop: pause autoplay on real mouse hover only (avoid synthetic touch mouseenter)
    mediaStage.addEventListener("pointerenter", (e: PointerEvent) => {
      if (mobileQuery.matches || e.pointerType !== "mouse") return;
      isHovered = true;
      clearAutoplay();
    });

    mediaStage.addEventListener("pointerleave", (e: PointerEvent) => {
      if (mobileQuery.matches || e.pointerType !== "mouse") return;
      isHovered = false;
      if (autoplayTimer === null) {
        scheduleAutoplay(false);
      }
    });

    // Mobile: dot clicks
    dots.forEach((dot) => {
      dot.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        isVisible = true;
        dotsContainer?.classList.toggle("is-paused", !shouldAutoplay() || !mobileQuery.matches);
        const target = Number(dot.dataset.dotIndex ?? 0);
        syncUI(target);
      });
    });

    let wasConnected = card.isConnected;
    let wasPaused = true;

    const restartActiveDotAnimation = () => {
      const activeDot = dots[activeIdx];
      if (!activeDot) return;
      activeDot.classList.remove("is-active");
      void activeDot.offsetWidth;
      activeDot.classList.add("is-active");
    };

    const computeIsVisible = (): boolean => {
      if (!card.isConnected) return false;
      const rect = mediaStage.getBoundingClientRect();
      if (rect.height <= 0 || rect.width <= 0) return false;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const visiblePx = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
      if (visiblePx <= 0) return false;
      return visiblePx >= Math.min(rect.height * 0.2, vh * 0.2);
    };

    const updatePlayState = (restartDot = false) => {
      if (card.isConnected) {
        wasConnected = true;
      } else if (wasConnected) {
        clearAutoplay();
        clearPendingTransition(false);
        observer.disconnect();
        document.removeEventListener("visibilitychange", onEnvChange);
        mobileQuery.removeEventListener("change", handleBreakpointChange);
        prefersReducedMotion.removeEventListener("change", onEnvChange);
        return;
      } else {
        return;
      }

      const paused = !shouldAutoplay();
      dotsContainer?.classList.toggle("is-paused", paused || !mobileQuery.matches);

      if (!paused) {
        if ((wasPaused || restartDot) && mobileQuery.matches) {
          restartActiveDotAnimation();
        }
        // Only schedule if no timer is currently active (avoid resetting in-flight autoplay on scroll)
        if (autoplayTimer === null) {
          const useStagger = !hasScheduledOnce;
          hasScheduledOnce = true;
          scheduleAutoplay(useStagger);
        }
      } else {
        clearAutoplay();
      }
      wasPaused = paused;
    };

    const checkVisibility = () => {
      if (!card.isConnected) {
        updatePlayState();
        return;
      }
      const nextVisible = computeIsVisible();
      if (!nextVisible) {
        isHovered = false;
      }
      if (nextVisible !== isVisible) {
        isVisible = nextVisible;
        updatePlayState(nextVisible);
      } else if (isVisible && shouldAutoplay() && autoplayTimer === null) {
        updatePlayState(false);
      }
    };

    const onEnvChange = () => {
      isVisible = computeIsVisible();
      if (!isVisible) {
        isHovered = false;
      }
      updatePlayState();
    };

    const handleBreakpointChange = () => {
      isHovered = false;
      clearAutoplay();
      if (mobileQuery.matches) {
        applyMobilePositions();
      } else {
        applyDesktopStaticPositions();
      }
      isVisible = computeIsVisible();
      updatePlayState(true);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextVisible = entry.isIntersecting || computeIsVisible();
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          updatePlayState(nextVisible);
        } else if (isVisible && shouldAutoplay() && autoplayTimer === null) {
          updatePlayState(false);
        }
      },
      { threshold: [0, 0.2] }
    );
    observer.observe(mediaStage);

    document.addEventListener("visibilitychange", onEnvChange);
    mobileQuery.addEventListener("change", handleBreakpointChange);
    prefersReducedMotion.addEventListener("change", onEnvChange);

    // Sync visibility immediately (don't wait passively for IntersectionObserver)
    isVisible = computeIsVisible();
    updatePlayState(isVisible);
    window.requestAnimationFrame(() => {
      checkVisibility();
    });

    visibilitySyncers.push({ card, checkVisibility });

    // Mobile: infinite horizontal touch swipe on media stage
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    let isSwiping = false;

    mediaStage.addEventListener(
      "touchstart",
      (e: TouchEvent) => {
        if (!mobileQuery.matches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchEndX = touchStartX;
        touchEndY = touchStartY;
        isSwiping = false;
      },
      { passive: true }
    );

    mediaStage.addEventListener(
      "touchmove",
      (e: TouchEvent) => {
        if (!mobileQuery.matches || e.touches.length !== 1) return;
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

    mediaStage.addEventListener(
      "touchend",
      () => {
        if (!mobileQuery.matches || !isSwiping) return;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY)) {
          isVisible = true;
          dotsContainer?.classList.toggle("is-paused", !shouldAutoplay() || !mobileQuery.matches);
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

    mediaStage.addEventListener(
      "touchcancel",
      () => {
        isSwiping = false;
      },
      { passive: true }
    );
  });

  // Fallback visibility sync on scroll/pageshow/focus so autoplay never stalls on first frame
  if (visibilitySyncers.length > 0) {
    if ((window as any).__journalVisibilityCleanup) {
      (window as any).__journalVisibilityCleanup();
    }

    let visRafId: number | null = null;
    const syncAllVisibility = () => {
      visRafId = null;
      for (let i = visibilitySyncers.length - 1; i >= 0; i--) {
        if (!visibilitySyncers[i].card.isConnected) {
          visibilitySyncers.splice(i, 1);
          continue;
        }
        visibilitySyncers[i].checkVisibility();
      }
      if (visibilitySyncers.length === 0) {
        cleanupVisibilityListeners();
      }
    };

    const scheduleVisibilitySync = () => {
      if (visRafId !== null) return;
      visRafId = window.requestAnimationFrame(syncAllVisibility);
    };

    const cleanupVisibilityListeners = () => {
      if (visRafId !== null) {
        window.cancelAnimationFrame(visRafId);
        visRafId = null;
      }
      window.removeEventListener("scroll", scheduleVisibilitySync);
      window.removeEventListener("pageshow", scheduleVisibilitySync);
      window.removeEventListener("focus", scheduleVisibilitySync);
      if ((window as any).__journalVisibilityCleanup === cleanupVisibilityListeners) {
        delete (window as any).__journalVisibilityCleanup;
      }
    };

    (window as any).__journalVisibilityCleanup = cleanupVisibilityListeners;
    triggerVisibilitySync = scheduleVisibilitySync;
    window.addEventListener("scroll", scheduleVisibilitySync, { passive: true });
    window.addEventListener("pageshow", scheduleVisibilitySync, { passive: true });
    window.addEventListener("focus", scheduleVisibilitySync, { passive: true });
  }

  // Initialize Instagram-style inline "… more" expand for overflowing journal excerpts
  const excerptControls: Array<{ card: HTMLElement; sync: () => void }> = [];
  const excerptMobileQuery = window.matchMedia("(max-width: 768px)");

  cards.forEach((card) => {
    if ((card as any).__journalExcerptInit) return;
    (card as any).__journalExcerptInit = true;

    const excerpt = card.querySelector<HTMLElement>("[data-journal-excerpt]");
    if (!excerpt) return;

    const fullText = (excerpt.textContent || "").trim();
    if (!fullText) return;

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "journal-more-btn";
    moreBtn.textContent = "more";
    moreBtn.setAttribute("aria-label", "Show full description");
    moreBtn.setAttribute("aria-expanded", "false");

    let isExpanded = false;

    const formatPrefix = (endIdx: number): string => {
      let slice = fullText.slice(0, endIdx).trimEnd();
      if (endIdx < fullText.length && !/\s/.test(fullText[endIdx])) {
        const lastWs = slice.search(/\s\S*$/);
        if (lastWs > 0) {
          slice = slice.slice(0, lastWs);
        }
      }
      return slice.replace(/[\s.,;:!?…]+$/, "");
    };

    const sync = () => {
      if (!card.isConnected || excerpt.clientWidth <= 0) return;
      if (isExpanded) {
        excerpt.classList.remove("is-clamped");
        excerpt.textContent = fullText;
        return;
      }

      // Measure natural height without -webkit-line-clamp
      excerpt.classList.remove("is-clamped");
      excerpt.textContent = fullText;

      const maxLines = excerptMobileQuery.matches ? 4 : 6;
      const lineHeight = parseFloat(window.getComputedStyle(excerpt).lineHeight);
      if (!Number.isFinite(lineHeight) || lineHeight <= 0) return;

      const maxHeight = lineHeight * maxLines + 2;
      if (excerpt.scrollHeight <= maxHeight) {
        return;
      }

      // Binary search largest prefix that fits with inline "… more" on the last visible line
      let low = 1;
      let high = fullText.length;
      let best = 0;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const prefix = formatPrefix(mid);
        if (!prefix) {
          low = mid + 1;
          continue;
        }
        excerpt.replaceChildren(document.createTextNode(`${prefix}… `), moreBtn);
        if (excerpt.scrollHeight <= maxHeight) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      const finalPrefix =
        formatPrefix(best) || fullText.slice(0, Math.max(1, best)).trimEnd();
      excerpt.replaceChildren(document.createTextNode(`${finalPrefix}… `), moreBtn);
    };

    moreBtn.addEventListener("click", () => {
      isExpanded = true;
      moreBtn.setAttribute("aria-expanded", "true");
      sync();
    });

    sync();
    excerptControls.push({ card, sync });
  });

  if (excerptControls.length > 0) {
    const syncAllExcerpts = () => {
      for (let i = excerptControls.length - 1; i >= 0; i--) {
        if (!excerptControls[i].card.isConnected) {
          excerptControls.splice(i, 1);
          continue;
        }
        excerptControls[i].sync();
      }
    };

    if ((window as any).__journalExcerptResizeHandler) {
      window.removeEventListener("resize", (window as any).__journalExcerptResizeHandler);
    }

    let resizeTimer: number | null = null;
    let lastWidth = window.innerWidth;
    const onResize = () => {
      // Ignore iOS Safari toolbar height changes during momentum scroll
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        syncAllExcerpts();
      }, 120);
    };
    (window as any).__journalExcerptResizeHandler = onResize;
    window.addEventListener("resize", onResize, { passive: true });

    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      document.fonts.ready.then(syncAllExcerpts);
    }
  }
}
