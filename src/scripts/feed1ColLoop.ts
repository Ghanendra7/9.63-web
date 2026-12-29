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

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  // Wrap existing cards once inside a sticky GPU viewport stage (zero clones!)
  let stage = inner.querySelector<HTMLElement>(".feed-1col-stage");
  if (!stage) {
    const cardsToMove = Array.from(
      inner.querySelectorAll<HTMLElement>(".project-card"),
    );
    if (cardsToMove.length === 0) return;

    stage = document.createElement("div");
    stage.className = "feed-1col-stage";

    cardsToMove.forEach((card, i) => {
      card.classList.add("is-gpu-item");
      card.dataset.loopIdx = String(i);
      stage!.appendChild(card);
    });

    inner.appendChild(stage);
    initProjectGalleries();
  }

  const cards = Array.from(
    stage.querySelectorAll<HTMLElement>(".project-card"),
  );
  const count = cards.length;
  if (count === 0) return;

  const medias = cards.map(
    (c) => c.querySelector<HTMLElement>(".card-media-wrapper")!,
  );
  const dotsByCard = cards.map((c) =>
    c.querySelector<HTMLElement>(".media-dots-indicator"),
  );
  const infos = cards.map((c) => c.querySelector<HTMLElement>(".card-info")!);
  const videosByCard = cards.map((c) =>
    Array.from(c.querySelectorAll<HTMLVideoElement>("video")),
  );

  function setCardGalleryVisible(i: number, isVis: boolean) {
    const fn = (medias[i] as any)?.__setGalleryVisible;
    if (typeof fn === "function") {
      fn(isVis);
    }
  }

  const LOOPS = 40;
  const CENTER_LOOP = LOOPS / 2;

  let lastWidth = window.innerWidth;
  let isMobile = lastWidth <= 768;
  let vh = window.innerHeight;
  let minW = 190;
  let maxW = 360;
  let maxH = 480;
  let gap = 12;
  let infoGap = 20;
  let infoH = 30;
  let minScale = minW / maxW;
  let slotStep = 340;
  let cycleHeight = count * slotStep;
  let initialScrollY = CENTER_LOOP * cycleHeight;

  let pointerDownX = 0;
  let pointerDownY = 0;
  let movedOnPointer = false;

  const cardVisible = new Array<boolean>(count).fill(false);
  const cardFocused = new Array<boolean>(count).fill(false);
  const cardVisibilityApplied = new Array<boolean>(count).fill(false);

  let rafId: number | null = null;
  let initRafId: number | null = null;
  let settleTimer: number | null = null;

  function syncMediaAndCarousels() {
    settleTimer = null;
    for (let i = 0; i < count; i++) {
      const isVis = cardVisible[i];
      const videos = videosByCard[i];
      for (let v = 0; v < videos.length; v++) {
        const video = videos[v];
        if (isVis) {
          if (video.paused) video.play().catch(() => {});
        } else {
          if (!video.paused) video.pause();
        }
      }
      setCardGalleryVisible(i, isVis);
    }
  }

  function scheduleMediaSync() {
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
    }
    settleTimer = window.setTimeout(syncMediaAndCarousels, 120);
  }

  function measure() {
    lastWidth = window.innerWidth;
    isMobile = lastWidth <= 768;
    const isTablet = !isMobile && lastWidth <= 900;
    vh = window.innerHeight;

    // Match CSS breakpoints in ProjectCard.astro exactly
    if (isMobile) {
      minW = Math.min(160, Math.max(100, lastWidth * 0.33));
      const clampedMaxW = Math.min(360, Math.max(220, lastWidth * 0.66));
      maxW = Math.min(clampedMaxW, inner!.clientWidth || clampedMaxW);
      gap = 14;
      infoGap = 6;
    } else if (isTablet) {
      minW = 150;
      maxW = 240;
      gap = 12;
      infoGap = 20;
    } else {
      minW = 190;
      maxW = 360;
      gap = 12;
      infoGap = 20;
    }

    maxH = (maxW * 4) / 3;
    minScale = minW / maxW;

    const measuredInfoH = infos[0]?.offsetHeight || 30;
    infoH = measuredInfoH > 0 ? measuredInfoH : 30;

    // Natural scroll pace proportional to average visual card height
    const minH = maxH * minScale;
    const avgH = minH + (maxH - minH) * 0.3;
    slotStep = isMobile ? avgH + infoGap + infoH + gap : avgH + gap;
    cycleHeight = count * slotStep;
    initialScrollY = CENTER_LOOP * cycleHeight;

    inner!.style.height = `${LOOPS * cycleHeight + vh}px`;
  }

  function cardScaleFromDist(dist: number, focusRange: number): number {
    const progress = smoothstep(1 - dist / focusRange);
    return minScale + (1 - minScale) * progress;
  }

  function cardTotalHeight(scale: number): number {
    const mediaH = maxH * scale;
    return isMobile ? mediaH + infoGap + infoH : mediaH;
  }

  function applyCard(
    i: number,
    y: number,
    scale: number,
    isFocused: boolean,
  ) {
    const card = cards[i];
    const media = medias[i];
    const info = infos[i];
    const mediaH = maxH * scale;
    const totalH = isMobile ? mediaH + infoGap + infoH : mediaH;

    const visible = y + totalH > -160 && y < vh + 160;
    cardVisible[i] = visible;

    if (!visible) {
      if (!cardVisibilityApplied[i] || card.style.visibility !== "hidden") {
        card.style.visibility = "hidden";
        cardVisibilityApplied[i] = true;
      }
      if (cardFocused[i]) {
        card.classList.remove("is-focused");
        cardFocused[i] = false;
      }
      return;
    }

    if (!cardVisibilityApplied[i] || card.style.visibility !== "visible") {
      card.style.visibility = "visible";
      cardVisibilityApplied[i] = true;
    }

    card.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    media.style.transform = `scale(${scale.toFixed(4)}) translateZ(0)`;

    const dots = dotsByCard[i];
    if (dots) {
      // Keep visual carousel dot size >= 4.5px (base size is 6px -> 4.5 / 6 = 0.75)
      const dotScale = scale < 0.75 ? 0.75 / scale : 1;
      dots.style.transform = `translateX(-50%) scale(${dotScale.toFixed(3)})`;
    }

    const infoX = isMobile ? 0 : maxW * scale + infoGap;
    const infoY = isMobile ? mediaH + infoGap : mediaH - infoH - 2;
    info.style.transform = `translate3d(${infoX.toFixed(1)}px, ${infoY.toFixed(1)}px, 0)`;

    if (cardFocused[i] !== isFocused) {
      card.classList.toggle("is-focused", isFocused);
      cardFocused[i] = isFocused;
    }
  }

  function render() {
    rafId = null;
    if (!feed1Col || !feed1Col.classList.contains("is-active")) return;

    const centerY = vh / 2;
    const focusRange = Math.max(isMobile ? 240 : 320, vh * 0.55);

    let scrollY = window.scrollY;
    // Keep scrollY safely in the middle silently if user ever scrolls 16+ full loops
    if (scrollY < cycleHeight * 4 || scrollY > cycleHeight * (LOOPS - 4)) {
      const offsetInCycle =
        (((scrollY - initialScrollY) % cycleHeight) + cycleHeight) % cycleHeight;
      scrollY = initialScrollY + offsetInCycle;
      window.scrollTo({ top: scrollY, behavior: "instant" });
    }

    const rawIdx = (scrollY - initialScrollY) / slotStep;

    if (count === 1) {
      const h = cardTotalHeight(1);
      applyCard(0, centerY - h / 2, 1, true);
      return;
    }

    // Continuous C1 pair interpolation between k and k+1 (ZERO jump at midpoint!)
    const k = Math.floor(rawIdx);
    const f = rawIdx - k; // [0, 1)
    const idxA = ((k % count) + count) % count;
    const idxB = (idxA + 1) % count;

    // 2-pass exact solve for scales & center-to-center distance D between A and B
    const infoExtra = isMobile ? infoGap + infoH : 0;
    let dAB = maxH * ((1 + minScale) / 2) + infoExtra + gap;
    let sA = 1;
    let sB = minScale;
    let hA = maxH + infoExtra;
    let hB = maxH * minScale + infoExtra;

    for (let pass = 0; pass < 2; pass++) {
      sA = cardScaleFromDist(f * dAB, focusRange);
      sB = cardScaleFromDist((1 - f) * dAB, focusRange);
      hA = cardTotalHeight(sA);
      hB = cardTotalHeight(sB);
      dAB = hA / 2 + gap + hB / 2;
    }

    const centerA = centerY - f * dAB;
    const yA = centerA - hA / 2;
    const yB = yA + hA + gap;

    const placed = new Set<number>([idxA, idxB]);
    applyCard(idxA, yA, sA, f < 0.5);
    applyCard(idxB, yB, sB, f >= 0.5);

    const remaining = count - 2;
    const belowCount = Math.floor(remaining / 2);
    const aboveCount = remaining - belowCount;

    // Stack cards tightly BELOW B (zero gap, pure GPU)
    let cursorY = yB + hB + gap;
    for (let step = 1; step <= belowCount; step++) {
      const idx = (idxB + step) % count;
      if (placed.has(idx)) break;
      placed.add(idx);

      let estH = cardTotalHeight(minScale);
      let s = minScale;
      for (let pass = 0; pass < 2; pass++) {
        const estCenter = cursorY + estH / 2;
        s = cardScaleFromDist(Math.abs(estCenter - centerY), focusRange);
        estH = cardTotalHeight(s);
      }

      applyCard(idx, cursorY, s, false);
      cursorY += estH + gap;
    }

    // Stack cards tightly ABOVE A (zero gap, pure GPU)
    let topCursorY = yA - gap;
    for (let step = 1; step <= aboveCount; step++) {
      const idx = (idxA - step + count) % count;
      if (placed.has(idx)) break;
      placed.add(idx);

      let estH = cardTotalHeight(minScale);
      let s = minScale;
      for (let pass = 0; pass < 2; pass++) {
        const estCenter = topCursorY - estH / 2;
        s = cardScaleFromDist(Math.abs(estCenter - centerY), focusRange);
        estH = cardTotalHeight(s);
      }

      const y = topCursorY - estH;
      applyCard(idx, y, s, false);
      topCursorY = y - gap;
    }
  }

  function scheduleRender() {
    scheduleMediaSync();
    if (rafId === null) {
      rafId = window.requestAnimationFrame(render);
    }
  }

  function onResize() {
    const nextWidth = window.innerWidth;
    vh = window.innerHeight;

    // Ignore iOS Safari toolbar height changes during momentum scroll!
    if (nextWidth === lastWidth) {
      scheduleRender();
      return;
    }

    const prevRawIdx =
      cycleHeight > 0 ? (window.scrollY - initialScrollY) / slotStep : 0;
    measure();
    window.scrollTo({
      top: initialScrollY + prevRawIdx * slotStep,
      behavior: "instant",
    });
    scheduleRender();
  }

  function onPointerDown(e: PointerEvent) {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    movedOnPointer = false;
  }

  function onPointerMove(e: PointerEvent) {
    if (
      Math.abs(e.clientX - pointerDownX) > 10 ||
      Math.abs(e.clientY - pointerDownY) > 10
    ) {
      movedOnPointer = true;
    }
  }

  function onClick(e: Event) {
    if (movedOnPointer) return;
    const target = e.target as HTMLElement | null;
    if (!target || target.closest(".indicator-dot")) return;

    const card = target.closest<HTMLElement>(".project-card");
    if (!card || !stage!.contains(card)) return;

    const clickedIdx = Number(card.dataset.loopIdx ?? -1);
    if (clickedIdx < 0) return;

    const rawIdx = (window.scrollY - initialScrollY) / slotStep;
    const currentWrapped = ((rawIdx % count) + count) % count;
    let delta = clickedIdx - currentWrapped;

    // Shortest circular loop path
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;

    if (Math.abs(delta) < 0.05) return;

    e.preventDefault();
    window.scrollTo({
      top: window.scrollY + delta * slotStep,
      behavior: "smooth",
    });
  }

  measure();

  window.addEventListener("scroll", scheduleRender, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  stage.addEventListener("pointerdown", onPointerDown, { passive: true });
  stage.addEventListener("pointermove", onPointerMove, { passive: true });
  stage.addEventListener("click", onClick);

  if (feed1Col.classList.contains("is-active")) {
    window.scrollTo({ top: initialScrollY, behavior: "instant" });
    render();
    syncMediaAndCarousels();
    initRafId = window.requestAnimationFrame(() => {
      initRafId = null;
      if (feed1Col.classList.contains("is-active")) {
        window.scrollTo({ top: initialScrollY, behavior: "instant" });
        render();
        syncMediaAndCarousels();
      }
    });
  }

  activeCleanup = () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (initRafId !== null) window.cancelAnimationFrame(initRafId);
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    for (let i = 0; i < count; i++) {
      setCardGalleryVisible(i, false);
    }
    window.removeEventListener("scroll", scheduleRender);
    window.removeEventListener("resize", onResize);
    stage!.removeEventListener("pointerdown", onPointerDown);
    stage!.removeEventListener("pointermove", onPointerMove);
    stage!.removeEventListener("click", onClick);
  };
}
