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

  // Clone once for seamless infinite scrolling in both directions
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
      beforeClone.classList.remove("is-focused");
      beforeClone.style.setProperty("--focus-progress", "0");
      beforeClone.setAttribute("aria-hidden", "true");
      beforeClone.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
      });
      beforeFrag.appendChild(beforeClone);

      const afterClone = card.cloneNode(true) as HTMLElement;
      afterClone.dataset.loopClone = "after";
      afterClone.classList.remove("is-focused");
      afterClone.style.setProperty("--focus-progress", "0");
      afterClone.setAttribute("aria-hidden", "true");
      afterClone.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
      });
      afterFrag.appendChild(afterClone);
    });

    inner.prepend(beforeFrag);
    inner.append(afterFrag);

    initProjectGalleries();
  }

  const originCount = Number(inner.dataset.originCount || 0);
  const cards = Array.from(
    inner.querySelectorAll<HTMLElement>(".project-card"),
  );
  if (originCount === 0 || cards.length < originCount * 3) return;

  let rafId: number | null = null;
  let initRafId: number | null = null;
  let scrollIdleTimer: number | null = null;
  let lastWrapTime = 0;

  function mirrorFocus(fromOffset: number, toOffset: number) {
    for (let i = 0; i < originCount; i++) {
      const src = cards[fromOffset + i];
      const dst = cards[toOffset + i];
      const progress = src.style.getPropertyValue("--focus-progress") || "0";
      if (dst.style.getPropertyValue("--focus-progress") !== progress) {
        dst.style.setProperty("--focus-progress", progress);
      }
      dst.classList.toggle("is-focused", src.classList.contains("is-focused"));
    }
  }

  function update() {
    rafId = null;
    if (!feed1Col || !feed1Col.classList.contains("is-active")) return;

    const vh = window.innerHeight;
    const centerY = vh / 2;
    const focusRange = Math.max(280, vh * 0.6);

    // 1. Read all rects once
    let rects = cards.map((card) => card.getBoundingClientRect());

    // 2. Wrap with hysteresis buffer so boundary can NEVER oscillate in Safari
    const originTop = rects[originCount].top + window.scrollY;
    const afterTop = rects[originCount * 2].top + window.scrollY;
    const setHeight = afterTop - originTop;
    const centerDocY = window.scrollY + centerY;
    const now = performance.now();

    if (setHeight > 0 && now - lastWrapTime > 180) {
      const wrapThreshold = setHeight * 0.25;
      let wrapped = false;

      if (centerDocY < originTop - wrapThreshold) {
        mirrorFocus(0, originCount);
        for (let i = 0; i < originCount; i++) {
          cards[i].style.setProperty("--focus-progress", "0");
          cards[i].classList.remove("is-focused");
        }
        const beforeRect = cards[0].getBoundingClientRect();
        const originRect = cards[originCount].getBoundingClientRect();
        window.scrollTo({
          top: window.scrollY + (originRect.top - beforeRect.top),
          behavior: "instant",
        });
        lastWrapTime = now;
        wrapped = true;
      } else if (centerDocY > afterTop + wrapThreshold) {
        mirrorFocus(originCount * 2, originCount);
        for (let i = 0; i < originCount; i++) {
          const card = cards[originCount * 2 + i];
          card.style.setProperty("--focus-progress", "0");
          card.classList.remove("is-focused");
        }
        const afterRect = cards[originCount * 2].getBoundingClientRect();
        const originRect = cards[originCount].getBoundingClientRect();
        window.scrollTo({
          top: window.scrollY - (afterRect.top - originRect.top),
          behavior: "instant",
        });
        lastWrapTime = now;
        wrapped = true;
      }

      if (wrapped) {
        rects = cards.map((card) => card.getBoundingClientRect());
      }
    }

    // 3. Smoothly update only cards in/near the viewport
    let closestIdx = -1;
    let closestDist = Infinity;

    for (let i = 0; i < rects.length; i++) {
      const cardCenter = rects[i].top + rects[i].height / 2;
      const dist = Math.abs(cardCenter - centerY);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cardCenter = rects[i].top + rects[i].height / 2;
      const dist = Math.abs(cardCenter - centerY);

      if (dist > focusRange * 1.4) {
        if (card.style.getPropertyValue("--focus-progress") !== "0") {
          card.style.setProperty("--focus-progress", "0");
        }
        card.classList.remove("is-focused");
        continue;
      }

      const progress = smoothstep(1 - dist / focusRange).toFixed(3);
      if (card.style.getPropertyValue("--focus-progress") !== progress) {
        card.style.setProperty("--focus-progress", progress);
      }
      card.classList.toggle("is-focused", i === closestIdx);
    }
  }

  function scheduleUpdate() {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(update);
    }
  }

  function onScroll() {
    if (feed1Col) {
      feed1Col.dataset.scrolling = "true";
      if (scrollIdleTimer !== null) window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        delete feed1Col.dataset.scrolling;
        scrollIdleTimer = null;
      }, 120);
    }
    scheduleUpdate();
  }

  function centerOnCard(card: HTMLElement, smooth = false) {
    if (!smooth) {
      cards.forEach((c) => {
        const isTarget = c === card;
        c.style.setProperty("--focus-progress", isTarget ? "1" : "0");
        c.classList.toggle("is-focused", isTarget);
      });
    }

    const rect = card.getBoundingClientRect();
    let centerOffset = rect.height / 2;

    if (smooth) {
      const maxW = parseFloat(
        window.getComputedStyle(card).getPropertyValue("--card-media-max-width"),
      );
      if (!Number.isNaN(maxW) && maxW > 0) {
        const clampedW = Math.min(maxW, inner.clientWidth || maxW);
        centerOffset = ((clampedW * 4) / 3) / 2;
      }
    }

    const targetTop =
      window.scrollY + rect.top + centerOffset - window.innerHeight / 2;

    window.scrollTo({ top: targetTop, behavior: smooth ? "smooth" : "instant" });
    if (!smooth) update();
  }

  const onClick = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (!target || target.closest(".indicator-dot")) return;

    const card = target.closest<HTMLElement>(".project-card");
    if (!card || !inner.contains(card)) return;

    const rect = card.getBoundingClientRect();
    if (Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2) < 12) return;

    e.preventDefault();
    centerOnCard(card, true);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  inner.addEventListener("click", onClick);

  if (feed1Col.classList.contains("is-active")) {
    centerOnCard(cards[originCount], false);
    initRafId = window.requestAnimationFrame(() => {
      initRafId = null;
      if (feed1Col.classList.contains("is-active")) {
        centerOnCard(cards[originCount], false);
      }
    });
  }

  activeCleanup = () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (initRafId !== null) window.cancelAnimationFrame(initRafId);
    if (scrollIdleTimer !== null) window.clearTimeout(scrollIdleTimer);
    delete feed1Col.dataset.scrolling;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", scheduleUpdate);
    inner.removeEventListener("click", onClick);
  };
}
