const nyClockFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
  timeZoneName: "short",
});

interface NewYorkClockState {
  formatted: string;
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
}

function getNewYorkClockState(): NewYorkClockState {
  try {
    const now = new Date();
    const parts = nyClockFormatter.formatToParts(now);

    const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
    const hourStr = get("hour");
    const minuteStr = get("minute");
    const secondStr = get("second");
    const dayPeriod = get("dayPeriod").toUpperCase();
    const tz = get("timeZoneName") || "EST";

    const hours = Number(hourStr) % 12;
    const minutes = Number(minuteStr);
    const seconds = Number(secondStr);
    const ms = now.getMilliseconds();

    const smoothSeconds = seconds + ms / 1000;
    const smoothMinutes = minutes + smoothSeconds / 60;
    const smoothHours = hours + smoothMinutes / 60;

    return {
      formatted: `${hourStr}:${minuteStr}:${secondStr} ${dayPeriod} ${tz}`,
      hourDeg: smoothHours * 30,
      minuteDeg: smoothMinutes * 6,
      secondDeg: smoothSeconds * 6,
    };
  } catch {
    return {
      formatted: "12:00:00 PM EST",
      hourDeg: 0,
      minuteDeg: 0,
      secondDeg: 0,
    };
  }
}

let clockRafId: number | null = null;
let lastFormattedTime = "";

function tickStudioClocks() {
  const digitalEls = document.querySelectorAll<HTMLElement>("[data-studio-clock]");
  const analogEls = document.querySelectorAll<HTMLElement>("[data-studio-clock-analog]");

  if (digitalEls.length === 0 && analogEls.length === 0) {
    clockRafId = null;
    return;
  }

  const state = getNewYorkClockState();

  if (state.formatted !== lastFormattedTime) {
    lastFormattedTime = state.formatted;
    digitalEls.forEach((el) => {
      el.textContent = state.formatted;
    });
  }

  analogEls.forEach((clock) => {
    const hourHand = clock.querySelector<HTMLElement>("[data-clock-hand='hour']");
    const minuteHand = clock.querySelector<HTMLElement>("[data-clock-hand='minute']");
    const secondHand = clock.querySelector<HTMLElement>("[data-clock-hand='second']");

    if (hourHand) {
      hourHand.style.transform = `translateX(-50%) rotate(${state.hourDeg}deg)`;
    }
    if (minuteHand) {
      minuteHand.style.transform = `translateX(-50%) rotate(${state.minuteDeg}deg)`;
    }
    if (secondHand) {
      secondHand.style.transform = `translateX(-50%) rotate(${state.secondDeg}deg)`;
    }
  });

  clockRafId = window.requestAnimationFrame(tickStudioClocks);
}

function initStudioClocks() {
  if (clockRafId !== null) {
    window.cancelAnimationFrame(clockRafId);
    clockRafId = null;
  }
  lastFormattedTime = "";
  tickStudioClocks();
}

function initStudioCarousels() {
  document.querySelectorAll<HTMLElement>("[data-studio-journal]").forEach((card) => {
    if (card.dataset.bound === "true") return;
    card.dataset.bound = "true";

    const slides = Array.from(card.querySelectorAll<HTMLElement>("[data-studio-slide]"));
    const counter = card.querySelector<HTMLElement>("[data-studio-counter]");
    const prevDot = card.querySelector<HTMLButtonElement>("[data-studio-dot='prev']");
    const nextDot = card.querySelector<HTMLButtonElement>("[data-studio-dot='next']");
    const indexDots = Array.from(card.querySelectorAll<HTMLButtonElement>("[data-studio-dot-index]"));
    const mediaTrigger = card.querySelector<HTMLElement>("[data-studio-media]");

    const total = slides.length;
    if (total === 0) return;

    let currentIndex = 0;

    function render(idx: number) {
      currentIndex = ((idx % total) + total) % total;
      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === currentIndex);
      });
      if (counter) {
        counter.textContent = `${currentIndex + 1}/${total}`;
      }
      if (indexDots.length > 0) {
        indexDots.forEach((dot, i) => {
          dot.classList.toggle("is-active", i === currentIndex);
        });
      } else if (prevDot && nextDot) {
        // 2-dot indicator on desktop: highlight first dot on even slides, second on odd
        const isSecondActive = total > 1 && currentIndex % 2 === 1;
        prevDot.classList.toggle("is-active", !isSecondActive);
        nextDot.classList.toggle("is-active", isSecondActive);
      }
    }

    indexDots.forEach((dot, i) => {
      dot.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (total > 1) render(i);
      });
    });

    prevDot?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (total > 1) render(currentIndex - 1);
    });

    nextDot?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (total > 1) render(currentIndex + 1);
    });

    let didSwipe = false;
    let touchStartX = 0;
    let touchStartY = 0;

    mediaTrigger?.addEventListener(
      "touchstart",
      (e) => {
        if (total <= 1 || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        didSwipe = false;
      },
      { passive: true },
    );

    mediaTrigger?.addEventListener(
      "touchend",
      (e) => {
        if (total <= 1 || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
          didSwipe = true;
          render(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      },
      { passive: true },
    );

    mediaTrigger?.addEventListener("click", () => {
      if (didSwipe) {
        didSwipe = false;
        return;
      }
      if (total > 1) render(currentIndex + 1);
    });

    render(0);
  });
}

export function initStudioWidgets() {
  initStudioClocks();
  initStudioCarousels();
}
