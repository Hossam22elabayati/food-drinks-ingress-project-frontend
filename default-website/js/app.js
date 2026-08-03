(function () {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const intro = document.getElementById("intro");
  const introDismiss = document.getElementById("intro-dismiss");
  const split = document.getElementById("split");
  const gateFood = document.getElementById("gate-food");
  const gateDrinks = document.getElementById("gate-drinks");

  const INTRO_KEY = "marketgate-intro-seen";

  /** @type {{ food: string; drinks: string } | null} */
  let serviceUrls = null;

  function isLocalHost() {
    const h = window.location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "";
  }

  function pathPrefixBeforeDefaultWebsite() {
    const path = window.location.pathname.replace(/\\/g, "/");
    const marker = "/default-website";
    const idx = path.indexOf(marker);
    if (idx === -1) return null;
    return path.slice(0, idx + 1);
  }

  function candidateUrlSets() {
    const root = document.documentElement;
    if (root.dataset.foodUrl && root.dataset.drinksUrl) {
      return [{ food: root.dataset.foodUrl, drinks: root.dataset.drinksUrl }];
    }

    const sets = [
      {
        food: "../Simple-front-end-website-display-food/",
        drinks: "../simple-front-end-website-display-drinks/",
      },
    ];

    const repoPrefix = pathPrefixBeforeDefaultWebsite();
    if (repoPrefix !== null) {
      sets.push({
        food: repoPrefix + "Simple-front-end-website-display-food/",
        drinks: repoPrefix + "simple-front-end-website-display-drinks/",
      });
    }

    if (isLocalHost()) {
      sets.push({
        food: "/Simple-front-end-website-display-food/",
        drinks: "/simple-front-end-website-display-drinks/",
      });
    }

    sets.push({ food: "/food/", drinks: "/drinks/" });

    return sets;
  }

  function normalizeBase(url) {
    const u = new URL(url, window.location.href);
    return u.href;
  }

  async function urlReachable(url) {
    const target = normalizeBase(url);
    try {
      const res = await fetch(target, { method: "GET", cache: "no-store" });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function resolveServiceUrls() {
    for (const set of candidateUrlSets()) {
      const foodOk = await urlReachable(set.food);
      if (!foodOk) continue;
      const drinksOk = await urlReachable(set.drinks);
      if (drinksOk) return set;
    }
    return candidateUrlSets()[0];
  }

  function applyServiceUrls(urls) {
    serviceUrls = urls;
    document.querySelectorAll('[data-service="food"]').forEach((node) => {
      if (node instanceof HTMLAnchorElement) node.href = urls.food;
    });
    document.querySelectorAll('[data-service="drinks"]').forEach((node) => {
      if (node instanceof HTMLAnchorElement) node.href = urls.drinks;
    });
  }

  function navigateTo(service) {
    urlsReady.then((urls) => {
      const target = service === "food" ? urls.food : urls.drinks;
      window.location.assign(target);
    });
  }

  const urlsReady = resolveServiceUrls().then((urls) => {
    applyServiceUrls(urls);
    return urls;
  });

  function hideIntro() {
    if (!intro) return;
    intro.classList.add("is-hidden");
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  if (introDismiss) {
    introDismiss.addEventListener("click", hideIntro);
  }

  try {
    if (sessionStorage.getItem(INTRO_KEY) === "1" && intro) {
      intro.classList.add("is-hidden");
    }
  } catch {
    /* ignore */
  }

  if (split && gateFood && gateDrinks && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    split.addEventListener("mousemove", (e) => {
      const rect = split.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const ratio = x / rect.width;
      split.classList.toggle("hover-food", ratio < 0.48);
      split.classList.toggle("hover-drinks", ratio > 0.52);
    });

    split.addEventListener("mouseleave", () => {
      split.classList.remove("hover-food", "hover-drinks");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return;
    }
    if (e.key === "1") {
      e.preventDefault();
      navigateTo("food");
    }
    if (e.key === "2") {
      e.preventDefault();
      navigateTo("drinks");
    }
    if (e.key === "Enter" && intro && !intro.classList.contains("is-hidden")) {
      hideIntro();
    }
  });
})();
