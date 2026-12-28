import { initProjectGalleries } from "./projectGalleries";

let activeCleanup: (() => void) | null = null;

function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function destroyFeed1ColLoop() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export function initFeed1ColLoop() {
  destroyFeed1ColLoop();

  const feed1Col = document.getElementById("feed-1col");
  const inner = feed1Col?.querySelector<HTMLElement>(".feed-1col-inner");
  if (!feed1Col || !inner) return;

  // Prevent browser scroll restoration from pulling the user away from project 01 on load
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  // Clone once so the feed loops seamlessly in both directions
  if (inner.dataset.loopInit !== "true") {
    const originals = Array.from(
      inner.querySelectorAll<HTMLElement>(".project-card"),
    );
    if (originals.length === 0) return;

    inner.dataset.loopInit = "true";
    inner.dataset.originCount = String(originals.length);

    const beforeFrag = document.createDocumentFragment();
    const afterFrag = document.createDocumentFragment();

    originals.forEach((card) => {
      card.dataset.loopClone = "origin";

      const beforeClone = card.cloneNode(true) as HTMLElement;
      beforeClone.dataset.loopClone = "before";
      beforeClone.setAttribute("aria-hidden", "true");
      beforeClone.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
      });
      beforeFrag.appendChild(beforeClone);

      const afterClone = card.cloneNode(true) as HTMLElement;
      afterClone.dataset.loopClone = "after";
      afterClone.setAttribute("aria-hidden", "true");
      afterClone.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
      });
      afterFrag.appendChild(afterClone);
    });

    inner.prepend(beforeFrag);
    inner.append(afterFrag);

    // Initialize carousels/dots/swipe on cloned cards as well
    initProjectGalleries();
  }

  const originCount = Number(inner.dataset.originCount || 0);
  const cards = Array.from(
    inner.querySelectorAll<HTMLElement>(".project-card"),
  );
  if (originCount === 0 || cards.length < originCount * 3) return;

  const mobileQuery = window.matchMedia("(max-width: 768px)");
  let isMobile = mobileQuery.matches;

  let rafId: number | null = null;
  let initRafId: number | null = null;
  let scrollIdleTimer: number | null = null;
  let lastHandledScrollY = window.scrollY;

  function setScrollTopInstant(nextY: number) {
    lastHandledScrollY = nextY;
    window.scrollTo({ top: nextY, behavior: "instant" });
  }

  function findClosestCardIndex(): number {
    const centerY = window.innerHeight / 2;
    let bestIdx = originCount;
    let bestDist = Infinity;

    for (let i = 0; i < cards.length; i++) {
      const rect = cards[i].getBoundingClientRect();
      const cardCenter = rect.top + rect.height / 2;
      const dist = Math.abs(cardCenter - centerY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function syncFocusProfile(fromOffset: number, toOffset: number) {
    for (let i = 0; i < originCount; i++) {
      const src = cards[fromOffset + i];
      const dst = cards[toOffset + i];
      if (!src || !dst) continue;
      const progress = src.style.getPropertyValue("--focus-progress") || "0";
      if (dst.style.getPropertyValue("--focus-progress") !== progress) {
        dst.style.setProperty("--focus-progress", progress);
      }
      dst.classList.toggle("is-focused", src.classList.contains("is-focused"));
    }
  }

  function applyFocus(anchorIdx?: number) {
    const vh = window.innerHeight;
    const centerY = vh / 2;
    const focusRange = isMobile ? Math.max(240, vh * 0.45) : Math.max(300, vh * 0.55);
    const activeWindow = vh * 1.6;

    // Batch all layout reads before any writes to avoid layout thrashing
    const rects = cards.map((card) => card.getBoundingClientRect());
    const safeAnchorIdx =
      anchorIdx !== undefined ? anchorIdx : findClosestCardIndex();
    const anchorTopBefore = rects[safeAnchorIdx].top;

    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < cards.length; i++) {
      const rect = rects[i];
      const cardCenter = rect.top + rect.height / 2;
      const dist = Math.abs(cardCenter - centerY);

      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const rect = rects[i];
      const cardCenter = rect.top + rect.height / 2;
      const dist = Math.abs(cardCenter - centerY);

      // Skip DOM writes on cards far off-screen for smoother mobile Safari scrolling
      if (dist > activeWindow) {
        if (card.style.getPropertyValue("--focus-progress") !== "0") {
          card.style.setProperty("--focus-progress", "0");
        }
        if (card.classList.contains("is-focused")) {
          card.classList.remove("is-focused");
        }
        continue;
      }

      const progressStr = smoothstep(1 - dist / focusRange).toFixed(isMobile ? 3 : 4);
      if (card.style.getPropertyValue("--focus-progress") !== progressStr) {
        card.style.setProperty("--focus-progress", progressStr);
      }
      card.classList.toggle("is-focused", i === closestIdx);
    }

    // Only compensate scrollTop on desktop (mobile uses GPU-only transform scale with fixed layout height)
    if (!isMobile) {
      const anchorTopAfter = cards[safeAnchorIdx].getBoundingClientRect().top;
      const diff = anchorTopAfter - anchorTopBefore;
      if (Math.abs(diff) > 0.5) {
        setScrollTopInstant(window.scrollY + diff);
      }
    }
  }

  function wrapIfNeeded(): number {
    const vh = window.innerHeight;
    const viewportCenterDocY = window.scrollY + vh / 2;
    const originStartDocY =
      cards[originCount].getBoundingClientRect().top + window.scrollY;
    const afterStartDocY =
      cards[originCount * 2].getBoundingClientRect().top + window.scrollY;

    let closestIdx = findClosestCardIndex();

    if (viewportCenterDocY < originStartDocY) {
      const targetIdx = closestIdx + originCount;
      if (cards[targetIdx]) {
        syncFocusProfile(0, originCount);
        const srcRect = cards[closestIdx].getBoundingClientRect();
        const dstRect = cards[targetIdx].getBoundingClientRect();
        const srcCenter = srcRect.top + srcRect.height / 2;
        const dstCenter = dstRect.top + dstRect.height / 2;
        setScrollTopInstant(window.scrollY + (dstCenter - srcCenter));
        closestIdx = targetIdx;
      }
    } else if (viewportCenterDocY >= afterStartDocY) {
      const targetIdx = closestIdx - originCount;
      if (cards[targetIdx]) {
        syncFocusProfile(originCount * 2, originCount);
        const srcRect = cards[closestIdx].getBoundingClientRect();
        const dstRect = cards[targetIdx].getBoundingClientRect();
        const srcCenter = srcRect.top + srcRect.height / 2;
        const dstCenter = dstRect.top + dstRect.height / 2;
        setScrollTopInstant(window.scrollY + (dstCenter - srcCenter));
        closestIdx = targetIdx;
      }
    }

    return closestIdx;
  }

  function update() {
    rafId = null;
    if (!feed1Col || !feed1Col.classList.contains("is-active")) return;
    lastHandledScrollY = window.scrollY;
    const anchorIdx = wrapIfNeeded();
    applyFocus(anchorIdx);
  }

  function markScrolling() {
    if (isMobile || !feed1Col) return;
    feed1Col.dataset.scrolling = "true";
    if (scrollIdleTimer !== null) {
      window.clearTimeout(scrollIdleTimer);
    }
    scrollIdleTimer = window.setTimeout(() => {
      delete feed1Col.dataset.scrolling;
      scrollIdleTimer = null;
    }, 120);
  }

  function onScroll() {
    // Ignore programmatic scrollTo adjustments we just made
    if (Math.abs(window.scrollY - lastHandledScrollY) < 0.5) return;
    markScrolling();
    scheduleUpdate();
  }

  function onResize() {
    isMobile = mobileQuery.matches;
    scheduleUpdate();
  }

  function scheduleUpdate() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(update);
  }

  function centerOnCard(card: HTMLElement, smooth = false) {
    if (!smooth) {
      // Pre-set focus so desktop height matches the centered large size
      cards.forEach((c) => {
        const isTarget = c === card;
        c.style.setProperty("--focus-progress", isTarget ? "1" : "0");
        c.classList.toggle("is-focused", isTarget);
      });
    }

    const rect = card.getBoundingClientRect();
    let targetCenterOffset = rect.height / 2;

    if (smooth && !isMobile) {
      // On desktop, account for the card expanding to its max focused height once centered
      const computed = window.getComputedStyle(card);
      const maxW = parseFloat(computed.getPropertyValue("--card-media-max-width"));
      if (!Number.isNaN(maxW) && maxW > 0) {
        const containerW = inner.clientWidth || maxW;
        const clampedMaxW = Math.min(maxW, containerW);
        const estimatedFocusedH = (clampedMaxW * 4) / 3;
        targetCenterOffset = estimatedFocusedH / 2;
      }
    }

    const targetTop =
      window.scrollY + rect.top + targetCenterOffset - window.innerHeight / 2;

    if (smooth) {
      window.scrollTo({ top: targetTop, behavior: "smooth" });
    } else {
      setScrollTopInstant(targetTop);
      applyFocus(cards.indexOf(card));
    }
  }

  const onClick = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest(".indicator-dot")) return;

    const card = target.closest<HTMLElement>(".project-card");
    if (!card || !inner.contains(card)) return;

    const rect = card.getBoundingClientRect();
    const cardCenter = rect.top + rect.height / 2;
    const isAlreadyCentered = Math.abs(cardCenter - window.innerHeight / 2) < 12;
    if (card.classList.contains("is-focused") && isAlreadyCentered) return;

    e.preventDefault();
    centerOnCard(card, true);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  inner.addEventListener("click", onClick);

  // Start centered on the 1st project (index 0 in origin set) with last project visible above it
  if (feed1Col.classList.contains("is-active")) {
    centerOnCard(cards[originCount], false);
    // Re-center on next frame in case mobile Safari viewport/layout settles after script init
    initRafId = window.requestAnimationFrame(() => {
      initRafId = null;
      if (feed1Col.classList.contains("is-active")) {
        centerOnCard(cards[originCount], false);
      }
    });
  }

  activeCleanup = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (initRafId !== null) {
      window.cancelAnimationFrame(initRafId);
      initRafId = null;
    }
    if (scrollIdleTimer !== null) {
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = null;
    }
    delete feed1Col.dataset.scrolling;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    inner.removeEventListener("click", onClick);
  };
}
