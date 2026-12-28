import { initProjectGalleries } from "./projectGalleries";

let activeCleanup: (() => void) | null = null;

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
      beforeClone.setAttribute("aria-hidden", "true");
      beforeClone.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
      });
      beforeFrag.appendChild(beforeClone);

      const afterClone = card.cloneNode(true) as HTMLElement;
      afterClone.dataset.loopClone = "after";
      afterClone.classList.remove("is-focused");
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

  let activeCard: HTMLElement | null = cards[originCount];
  let wrapRafId: number | null = null;
  let initRafId: number | null = null;

  function setFocusedCard(nextCard: HTMLElement) {
    if (activeCard === nextCard) return;
    activeCard?.classList.remove("is-focused");
    nextCard.classList.add("is-focused");
    activeCard = nextCard;
  }

  function centerOnCard(card: HTMLElement, smooth = false) {
    setFocusedCard(card);
    const rect = card.getBoundingClientRect();
    const targetTop =
      window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
    window.scrollTo({ top: targetTop, behavior: smooth ? "smooth" : "instant" });
  }

  // Only fires when a card enters the center band — zero per-frame scroll layout work
  const observer = new IntersectionObserver(
    (entries) => {
      if (!feed1Col.classList.contains("is-active")) return;
      const centerY = window.innerHeight / 2;
      let bestCard: HTMLElement | null = null;
      let bestDist = Infinity;

      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const card = entry.target as HTMLElement;
        const rect = entry.boundingClientRect;
        const dist = Math.abs(rect.top + rect.height / 2 - centerY);
        if (dist < bestDist) {
          bestDist = dist;
          bestCard = card;
        }
      }

      if (bestCard) {
        setFocusedCard(bestCard);
      }
    },
    {
      rootMargin: "-42% 0px -42% 0px",
      threshold: 0,
    },
  );

  cards.forEach((card) => observer.observe(card));

  // Lightweight boundary check for infinite loop
  function checkWrap() {
    wrapRafId = null;
    if (!feed1Col.classList.contains("is-active")) return;

    const originTop = cards[originCount].getBoundingClientRect().top + window.scrollY;
    const afterTop = cards[originCount * 2].getBoundingClientRect().top + window.scrollY;
    const setHeight = afterTop - originTop;
    const centerDocY = window.scrollY + window.innerHeight / 2;

    if (setHeight <= 0) return;

    if (centerDocY < originTop) {
      window.scrollTo({ top: window.scrollY + setHeight, behavior: "instant" });
    } else if (centerDocY >= afterTop) {
      window.scrollTo({ top: window.scrollY - setHeight, behavior: "instant" });
    }
  }

  const onScroll = () => {
    if (wrapRafId !== null) return;
    wrapRafId = window.requestAnimationFrame(checkWrap);
  };

  const onClick = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (!target || target.closest(".indicator-dot")) return;

    const card = target.closest<HTMLElement>(".project-card");
    if (!card || !inner.contains(card)) return;
    if (card === activeCard) return;

    e.preventDefault();
    centerOnCard(card, true);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  inner.addEventListener("click", onClick);

  // Start centered on the 1st project (with last project visible above it)
  if (feed1Col.classList.contains("is-active")) {
    cards.forEach((c) => c.classList.remove("is-focused"));
    activeCard = null;
    centerOnCard(cards[originCount], false);

    initRafId = window.requestAnimationFrame(() => {
      initRafId = null;
      if (feed1Col.classList.contains("is-active")) {
        centerOnCard(cards[originCount], false);
      }
    });
  }

  activeCleanup = () => {
    observer.disconnect();
    if (wrapRafId !== null) {
      window.cancelAnimationFrame(wrapRafId);
      wrapRafId = null;
    }
    if (initRafId !== null) {
      window.cancelAnimationFrame(initRafId);
      initRafId = null;
    }
    window.removeEventListener("scroll", onScroll);
    inner.removeEventListener("click", onClick);
  };
}
