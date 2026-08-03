(function () {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const toggle = document.querySelector(".nav-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  if (toggle && mobileNav) {
    toggle.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("is-open");
      mobileNav.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        mobileNav.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const filter = document.getElementById("category-filter");
  const grid = document.getElementById("ads-grid");
  const emptyMsg = document.getElementById("filter-empty");

  if (filter && grid) {
    filter.addEventListener("change", () => {
      const value = filter.value;
      let visible = 0;
      grid.querySelectorAll(".ad-card").forEach((card) => {
        const cat = card.getAttribute("data-category");
        const show = value === "all" || cat === value;
        card.classList.toggle("is-hidden", !show);
        if (show) visible += 1;
      });
      if (emptyMsg) emptyMsg.hidden = visible > 0;
    });
  }

  const toast = document.getElementById("toast");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      toast.hidden = true;
    }, 2800);
  }

  document.querySelectorAll(".ad-cta").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".ad-card");
      const title = card?.querySelector("h3")?.textContent ?? "Drink";
      document.querySelectorAll(".ad-card").forEach((c) => c.classList.remove("is-selected"));
      card?.classList.add("is-selected");
      showToast("Demo order placed: " + title);
    });
  });
})();
