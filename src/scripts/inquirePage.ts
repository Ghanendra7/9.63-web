export function initInquirePage() {
  const root = document.getElementById("inquire-page-root");
  if (!root || root.hasAttribute("data-inquire-bound")) return;
  root.setAttribute("data-inquire-bound", "true");

  const form = root.querySelector<HTMLFormElement>("#inquire-form");
  const submitBtn = root.querySelector<HTMLButtonElement>("#inquire-submit-btn");
  const feedbackEl = root.querySelector<HTMLElement>("#inquire-feedback");
  const formPanel = root.querySelector<HTMLElement>("#inquire-form-panel");
  const successPanel = root.querySelector<HTMLElement>("#inquire-success-panel");
  const successMsgEl = root.querySelector<HTMLElement>("#inquire-success-message");
  const resetBtn = root.querySelector<HTMLButtonElement>("#inquire-reset-btn");

  if (!form || !submitBtn) return;

  const startedAt = Date.now();
  const defaultSubmitLabel = submitBtn.textContent?.trim() || "Submit";
  let lastCheckedRadio: HTMLInputElement | null = null;

  // Allow clicking an already-selected budget pill to deselect it (unless required)
  const budgetRadios = Array.from(
    form.querySelectorAll<HTMLInputElement>('input[name="budget"]'),
  );
  const budgetGroup = form.querySelector<HTMLElement>("[data-budget-group]");
  const budgetRequired = budgetGroup?.dataset.required === "true";

  const syncBudgetClasses = () => {
    budgetRadios.forEach((radio) => {
      const pill = radio.closest(".budget-pill");
      if (pill) {
        pill.classList.toggle("is-selected", radio.checked);
      }
    });
  };

  budgetRadios.forEach((radio) => {
    radio.addEventListener("click", () => {
      if (!budgetRequired && lastCheckedRadio === radio) {
        radio.checked = false;
        lastCheckedRadio = null;
      } else {
        lastCheckedRadio = radio;
      }
      syncBudgetClasses();
      budgetGroup?.classList.remove("is-invalid");
    });
  });

  // Clear invalid state as user types
  const inputs = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input.pill-input, textarea.card-textarea",
    ),
  );
  inputs.forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
      if (feedbackEl && !feedbackEl.classList.contains("is-hidden")) {
        feedbackEl.textContent = "";
        feedbackEl.classList.add("is-hidden");
      }
    });
  });

  const showError = (message: string) => {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.classList.remove("is-hidden");
  };

  const clearErrors = () => {
    inputs.forEach((el) => el.classList.remove("is-invalid"));
    budgetGroup?.classList.remove("is-invalid");
    if (feedbackEl) {
      feedbackEl.textContent = "";
      feedbackEl.classList.add("is-hidden");
    }
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors();

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      website: String(formData.get("website") || "").trim(),
      project: String(formData.get("project") || "").trim(),
      stage: String(formData.get("stage") || "").trim(),
      timeline: String(formData.get("timeline") || "").trim(),
      budget: String(formData.get("budget") || "").trim(),
      honeypot: String(formData.get("company") || "").trim(),
      startedAt,
    };

    // Client-side validation for required fields
    let firstInvalid: HTMLElement | null = null;
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    inputs.forEach((input) => {
      const val = input.value.trim();
      const isRequired = input.hasAttribute("data-required");
      const isEmail = input.type === "email";

      if ((isRequired && !val) || (isEmail && val && !emailRe.test(val))) {
        input.classList.add("is-invalid");
        if (!firstInvalid) firstInvalid = input;
      }
    });

    if (budgetRequired && !payload.budget && budgetGroup) {
      budgetGroup.classList.add("is-invalid");
      if (!firstInvalid) firstInvalid = budgetGroup;
    }

    if (firstInvalid) {
      showError("Please complete the highlighted required fields.");
      if (typeof (firstInvalid as HTMLInputElement).focus === "function") {
        (firstInvalid as HTMLInputElement).focus();
      }
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    submitBtn.classList.add("is-sending");

    try {
      const response = await fetch("/api/inquire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !result.ok) {
        if (result.fieldErrors) {
          Object.keys(result.fieldErrors).forEach((fieldName) => {
            if (fieldName === "budget") {
              budgetGroup?.classList.add("is-invalid");
              return;
            }
            const fieldEl = form.querySelector<HTMLElement>(`[name="${fieldName}"]`);
            fieldEl?.classList.add("is-invalid");
          });
        }
        showError(
          result.error ||
            "Something went wrong. Please try again or email studio@ninepointsixthree.co.",
        );
        return;
      }

      if (successMsgEl && result.message) {
        successMsgEl.textContent = result.message;
      }
      form.reset();
      lastCheckedRadio = null;
      syncBudgetClasses();
      formPanel?.classList.add("is-hidden");
      successPanel?.classList.remove("is-hidden");
    } catch {
      showError(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = defaultSubmitLabel;
      submitBtn.classList.remove("is-sending");
    }
  });

  resetBtn?.addEventListener("click", () => {
    clearErrors();
    successPanel?.classList.add("is-hidden");
    formPanel?.classList.remove("is-hidden");
  });
}
