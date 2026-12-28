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

  let rafId: number | null = null;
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
    const focusRange = Math.max(300, vh * 0.55);

    // Batch all layout reads before any writes to avoid layout thrashing
    const rects = cards.map((card) => card.getBoundingClientRect());
    const safeAnchorIdx =
      anchorIdx !== undefined ? anchorIdx : findClosestCardIndex();
    const anchorTopBefore = rects[safeAnchorIdx].top;

    let closestIdx = 0;
    let closestDist = Infinity;
    const nextProgress = new Array<number>(cards.length);

    for (let i = 0; i < cards.length; i++) {
      const rect = rects[i];
      const cardCenter = rect.top + rect.height / 2;
      const dist = Math.abs(cardCenter - centerY);

      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }

      nextProgress[i] = smoothstep(1 - dist / focusRange);
    }

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const progressStr = nextProgress[i].toFixed(4);
      if (card.style.getPropertyValue("--focus-progress") !== progressStr) {
        card.style.setProperty("--focus-progress", progressStr);
      }
      card.classList.toggle("is-focused", i === closestIdx);
    }

    // Keep the anchor card visually locked so resizing cards above never jump scroll
    const anchorTopAfter = cards[safeAnchorIdx].getBoundingClientRect().top;
    const diff = anchorTopAfter - anchorTopBefore;
    if (Math.abs(diff) > 0.5) {
      setScrollTopInstant(window.scrollY + diff);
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
        // Mirror focus progress into the origin set so heights match identically during the jump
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
        // Mirror focus progress into the origin set so heights match identically during the jump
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
    if (!feed1Col) return;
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
    scheduleUpdate();
  }

  function scheduleUpdate() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(update);
  }

  function centerOnCard(card: HTMLElement, smooth = false) {
    if (!smooth) {
      // Pre-set focus so the measured height matches the centered large size
      cards.forEach((c) => {
        const isTarget = c === card;
        c.style.setProperty("--focus-progress", isTarget ? "1" : "0");
        c.classList.toggle("is-focused", isTarget);
      });
    }

    const rect = card.getBoundingClientRect();
    let targetCenterOffset = rect.height / 2;

    if (smooth) {
      // Account for the card expanding to its max focused height once centered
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
    if (card.classList.contains("is-focused")) return;

    e.preventDefault();
    centerOnCard(card, true);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  inner.addEventListener("click", onClick);

  // If 1-column feed is currently active, start centered on the first project (index 0 in origin set)
  if (feed1Col.classList.contains("is-active")) {
    centerOnCard(cards[originCount], false);
  }

  activeCleanup = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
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
