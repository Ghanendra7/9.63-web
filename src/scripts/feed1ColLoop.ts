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

  // Wrap existing cards once inside a sticky 100dvh GPU viewport stage (zero clones!)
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
  const infos = cards.map((c) => c.querySelector<HTMLElement>(".card-info")!);

  const LOOPS = 40;
  const CENTER_LOOP = LOOPS / 2;

  let isMobile = window.matchMedia("(max-width: 768px)").matches;
  let vh = window.innerHeight;
  let minW = 190;
  let maxW = 360;
  let maxH = 480;
  let gap = 12;
  let infoGap = 20;
  let infoH = 30;
  let minScale = minW / maxW;
  let slotStep = 320;
  let cycleHeight = count * slotStep;
  let initialScrollY = CENTER_LOOP * cycleHeight;

  let rafId: number | null = null;
  let initRafId: number | null = null;

  function measure() {
    isMobile = window.matchMedia("(max-width: 768px)").matches;
    vh = window.innerHeight;

    minW = isMobile ? 109 : 190;
    maxW = isMobile ? Math.min(190, inner!.clientWidth || 190) : 360;
    maxH = (maxW * 4) / 3;
    minScale = minW / maxW;
    gap = isMobile ? 14 : 12;
    infoGap = isMobile ? 6 : 20;

    // Measure actual info pill height once
    const measuredInfoH = infos[0]?.offsetHeight || 30;
    infoH = measuredInfoH > 0 ? measuredInfoH : 30;

    const minH = maxH * minScale;
    slotStep = isMobile ? minH + infoGap + infoH + gap : minH + gap + 36;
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
    if (!visible) {
      if (card.style.visibility !== "hidden") {
        card.style.visibility = "hidden";
      }
      if (card.classList.contains("is-focused")) {
        card.classList.remove("is-focused");
      }
      return;
    }

    if (card.style.visibility !== "visible") {
      card.style.visibility = "visible";
    }

    card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    media.style.transform = `scale(${scale.toFixed(4)}) translateZ(0)`;

    const infoX = isMobile ? 0 : maxW * scale + infoGap;
    const infoY = isMobile ? mediaH + infoGap : mediaH - infoH - 2;
    info.style.transform = `translate3d(${infoX.toFixed(2)}px, ${infoY.toFixed(2)}px, 0)`;

    card.classList.toggle("is-focused", isFocused);
  }

  function render() {
    rafId = null;
    if (!feed1Col || !feed1Col.classList.contains("is-active")) return;

    const centerY = vh / 2;
    const focusRange = Math.max(isMobile ? 220 : 280, vh * 0.55);

    let scrollY = window.scrollY;
    // Keep scrollY deep in the middle silently if user ever scrolls 10 full loops
    if (
      scrollY < cycleHeight * 4 ||
      scrollY > cycleHeight * (LOOPS - 4)
    ) {
      const offsetInCycle = ((scrollY - initialScrollY) % cycleHeight + cycleHeight) % cycleHeight;
      scrollY = initialScrollY + offsetInCycle;
      window.scrollTo({ top: scrollY, behavior: "instant" });
    }

    const rawIdx = (scrollY - initialScrollY) / slotStep;
    const nearestRaw = Math.round(rawIdx);
    const frac = rawIdx - nearestRaw; // -0.5 .. +0.5
    const anchorIdx = ((nearestRaw % count) + count) % count;

    // 1. Place anchor card smoothly around viewport center
    const anchorDist = Math.abs(frac * slotStep);
    const anchorScale = cardScaleFromDist(anchorDist, focusRange);
    const anchorHeight = cardTotalHeight(anchorScale);
    const anchorY = centerY - frac * slotStep - anchorHeight / 2;

    const placed = new Set<number>([anchorIdx]);
    applyCard(anchorIdx, anchorY, anchorScale, true);

    const halfDown = Math.floor(count / 2);
    const halfUp = count - 1 - halfDown;

    // 2. Stack cards tightly BELOW anchor (zero gap, pure GPU)
    let cursorY = anchorY + anchorHeight + gap;
    for (let step = 1; step <= halfDown; step++) {
      const idx = (anchorIdx + step) % count;
      if (placed.has(idx)) break;
      placed.add(idx);

      const estCenter = cursorY + (maxH * minScale) / 2;
      const s = cardScaleFromDist(Math.abs(estCenter - centerY), focusRange);
      const h = cardTotalHeight(s);
      applyCard(idx, cursorY, s, false);
      cursorY += h + gap;
    }

    // 3. Stack cards tightly ABOVE anchor (zero gap, pure GPU)
    let topCursorY = anchorY - gap;
    for (let step = 1; step <= halfUp; step++) {
      const idx = (anchorIdx - step + count) % count;
      if (placed.has(idx)) break;
      placed.add(idx);

      const estCenter = topCursorY - (maxH * minScale) / 2;
      const s = cardScaleFromDist(Math.abs(estCenter - centerY), focusRange);
      const h = cardTotalHeight(s);
      const y = topCursorY - h;
      applyCard(idx, y, s, false);
      topCursorY = y - gap;
    }
  }

  function scheduleRender() {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(render);
    }
  }

  function onResize() {
    const prevRawIdx =
      cycleHeight > 0 ? (window.scrollY - initialScrollY) / slotStep : 0;
    measure();
    window.scrollTo({
      top: initialScrollY + prevRawIdx * slotStep,
      behavior: "instant",
    });
    scheduleRender();
  }

  function onClick(e: Event) {
    const target = e.target as HTMLElement | null;
    if (!target || target.closest(".indicator-dot")) return;

    const card = target.closest<HTMLElement>(".project-card");
    if (!card || !stage!.contains(card)) return;

    const clickedIdx = Number(card.dataset.loopIdx ?? -1);
    if (clickedIdx < 0) return;

    const rawIdx = (window.scrollY - initialScrollY) / slotStep;
    const currentWrapped = ((rawIdx % count) + count) % count;
    let delta = clickedIdx - currentWrapped;

    // Take the shortest loop direction around the circle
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
  stage.addEventListener("click", onClick);

  if (feed1Col.classList.contains("is-active")) {
    window.scrollTo({ top: initialScrollY, behavior: "instant" });
    render();
    initRafId = window.requestAnimationFrame(() => {
      initRafId = null;
      if (feed1Col.classList.contains("is-active")) {
        window.scrollTo({ top: initialScrollY, behavior: "instant" });
        render();
      }
    });
  }

  activeCleanup = () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (initRafId !== null) window.cancelAnimationFrame(initRafId);
    window.removeEventListener("scroll", scheduleRender);
    window.removeEventListener("resize", onResize);
    stage!.removeEventListener("click", onClick);
  };
}
