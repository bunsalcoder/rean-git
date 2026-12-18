(() => {
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const header = document.querySelector(".site-header-bar");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const navMotionQuery = window.matchMedia("(min-width: 721px)");
  const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const THEME_KEY = "rean-git-theme";
  const MARKED_SRC = new URL("./assets/vendor/marked.min.js", location.href).href;
  const MARKED_INTEGRITY =
    "sha384-948ahk4ZmxYVYOc+rxN1H2gM1EJ2Duhp7uHtZ4WSLkV4Vtx5MUqnV+l7u9B+jFv+";
  const PURIFY_SRC = new URL("./assets/vendor/purify.min.js", location.href).href;
  const PURIFY_INTEGRITY =
    "sha384-JEyTNhjM6R1ElGoJns4U2Ln4ofPcqzSsynQkmEc/KGy6336qAZl70tDLufbkla+3";
  const LEARN_SRC = new URL("./assets/js/learn.js", location.href).href;
  const MAIN_SRC = new URL("./assets/js/main.js", location.href).href;
  const CATALOG_SRC = new URL("./assets/js/catalog.js", location.href).href;
  const UTIL_SRC = new URL("./assets/js/util.js", location.href).href;
  const PILL_MS = 340;
  const PAGE_OUT_MS = 360;
  const PAGE_IN_MS = 720;

  function wireToastDismiss(toast, onDismiss) {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (!document.body.contains(toast)) return;
      event.preventDefault();
      document.removeEventListener("keydown", onKey);
      onDismiss?.();
      toast.remove();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }

  // t() returns the key when locales are not ready; tOr keeps the English fallback.
  function toastLabel(key, fallback) {
    return window.ReanGitI18n?.tOr?.(key, fallback) ?? fallback;
  }

  function showUpdateToast(onRefresh) {
    if (document.querySelector("[data-sw-update]")) return;
    const toast = document.createElement("div");
    toast.className = "sw-update";
    toast.setAttribute("data-sw-update", "");
    toast.setAttribute("role", "status");
    const escape = window.ReanGitUtil.escapeHtml;
    toast.innerHTML = `
      <p>${escape(toastLabel("home.updateAvailable", "A newer version of rean-git is ready."))}</p>
      <button type="button" class="btn btn-primary" data-sw-refresh>${escape(toastLabel("home.refresh", "Refresh"))}</button>
      <button type="button" class="btn btn-ghost" data-sw-dismiss>${escape(toastLabel("ui.dismiss", "Dismiss"))}</button>
    `;
    document.body.appendChild(toast);
    const unbind = wireToastDismiss(toast);
    toast.querySelector("[data-sw-refresh]")?.addEventListener("click", onRefresh);
    toast.querySelector("[data-sw-dismiss]")?.addEventListener("click", () => {
      unbind();
      toast.remove();
    });
  }

  function dismissProgressBackupToast() {
    document.querySelector("[data-progress-backup]")?.remove();
  }

  function showProgressBackupToast() {
    if (document.querySelector("[data-progress-backup],[data-sw-update]")) return;
    const util = window.ReanGitUtil;
    if (!util?.downloadProgressExport || !util.markProgressBackupNudge) return;
    const toast = document.createElement("div");
    toast.className = "sw-update";
    toast.setAttribute("data-progress-backup", "");
    toast.setAttribute("role", "status");
    toast.innerHTML = `
      <p>${util.escapeHtml(
        toastLabel(
          "home.backupNudge",
          "Progress stays on this device. Export a backup so you do not lose it."
        )
      )}</p>
      <button type="button" class="btn btn-primary" data-progress-backup-export>${util.escapeHtml(
        toastLabel("home.backupExport", "Export backup")
      )}</button>
      <button type="button" class="btn btn-ghost" data-progress-backup-import>${util.escapeHtml(
        toastLabel("home.backupImport", "Import backup")
      )}</button>
      <button type="button" class="btn btn-ghost" data-progress-backup-dismiss>${util.escapeHtml(
        toastLabel("home.backupDismiss", "Not now")
      )}</button>
    `;
    document.body.appendChild(toast);
    const unbind = wireToastDismiss(toast, () => util.markProgressBackupNudge("dismissed"));
    toast.querySelector("[data-progress-backup-export]")?.addEventListener("click", () => {
      util.downloadProgressExport();
      unbind();
      dismissProgressBackupToast();
    });
    toast.querySelector("[data-progress-backup-import]")?.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/json,.json";
      input.hidden = true;
      document.body.appendChild(input);
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        input.remove();
        if (!file) return;
        const message = toastLabel(
          "home.importConfirm",
          "Replace progress on this device with the imported file?"
        );
        const confirmed = window.ReanGitA11y?.confirmAction
          ? await window.ReanGitA11y.confirmAction({
              message,
              confirmLabel: toastLabel("ui.confirm", "Confirm"),
              cancelLabel: toastLabel("ui.cancel", "Cancel"),
            })
          : window.confirm(message);
        if (!confirmed) return;
        try {
          const text = await file.text();
          const payload = JSON.parse(text);
          util.importProgress?.(payload);
          unbind();
          dismissProgressBackupToast();
          window.location.reload();
        } catch {
          if (window.ReanGitA11y?.alertAction) {
            await window.ReanGitA11y.alertAction({
              message: toastLabel("home.importFailed", "Could not import that progress file."),
              okLabel: toastLabel("ui.ok", "OK"),
            });
          } else {
            window.alert(toastLabel("home.importFailed", "Could not import that progress file."));
          }
        }
      });
      input.click();
    });
    toast.querySelector("[data-progress-backup-dismiss]")?.addEventListener("click", () => {
      util.markProgressBackupNudge("dismissed");
      unbind();
      dismissProgressBackupToast();
    });
  }

  function maybePromptProgressBackup() {
    const util = window.ReanGitUtil;
    const labs = window.ReanGitCatalog?.getLabs?.() || [];
    const labIds = labs.map((lab) => lab.id);
    if (!util?.shouldPromptProgressBackup?.(labIds)) {
      dismissProgressBackupToast();
      return;
    }
    showProgressBackupToast();
  }

  function tellServiceWorkerLocale(locale) {
    if (!("serviceWorker" in navigator)) return;
    const payload = { type: "preferLocale", locale: locale === "km" ? "km" : "en" };
    const post = (worker) => worker?.postMessage?.(payload);
    post(navigator.serviceWorker.controller);
    navigator.serviceWorker.ready.then((reg) => {
      post(reg.active);
      post(reg.waiting);
      post(reg.installing);
    }).catch(() => {});
  }

  function connectivityBannerMessage() {
    return toastLabel(
      "home.offlineBanner",
      "You’re offline. Cached chapters and labs still work; new pages may not load."
    );
  }

  function syncConnectivityBanner() {
    let bar = document.querySelector("[data-connectivity]");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "connectivity-banner";
      bar.setAttribute("data-connectivity", "");
      bar.setAttribute("role", "status");
      document.body.prepend(bar);
    }
    if (navigator.onLine) {
      bar.hidden = true;
      bar.textContent = "";
      return;
    }
    bar.hidden = false;
    bar.textContent = connectivityBannerMessage();
  }

  function wireConnectivityBanner() {
    syncConnectivityBanner();
    window.addEventListener("online", syncConnectivityBanner);
    window.addEventListener("offline", syncConnectivityBanner);
    window.ReanGitI18n?.onChange?.(syncConnectivityBanner);
  }

  function showOfflineReadyCue() {
    if (navigator.webdriver) return;
    if (!navigator.onLine) return;
    if (document.querySelector("[data-sw-update],[data-progress-backup],[data-offline-ready]")) {
      return;
    }
    try {
      if (sessionStorage.getItem("rean-git-offline-cue") === "1") return;
      sessionStorage.setItem("rean-git-offline-cue", "1");
    } catch {
      /* private mode — still show once this load */
    }
    const toast = document.createElement("div");
    toast.className = "sw-update sw-update-soft";
    toast.setAttribute("data-offline-ready", "");
    toast.setAttribute("role", "status");
    const escape = window.ReanGitUtil.escapeHtml;
    toast.innerHTML = `
      <p>${escape(
        toastLabel(
          "home.offlineReady",
          "Ready offline — chapters and labs will work without a network."
        )
      )}</p>
      <button type="button" class="btn btn-ghost" data-offline-dismiss>${escape(
        toastLabel("ui.dismiss", "Dismiss")
      )}</button>
    `;
    document.body.appendChild(toast);
    const remove = () => toast.remove();
    const unbind = wireToastDismiss(toast, remove);
    toast.querySelector("[data-offline-dismiss]")?.addEventListener("click", () => {
      unbind();
      remove();
    });
    window.setTimeout(() => {
      if (!document.body.contains(toast)) return;
      unbind();
      remove();
    }, 6000);
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || navigator.webdriver) return;
    const src = new URL("./sw.js", location.href);
    const scope = new URL("./", location.href).pathname;
    navigator.serviceWorker.register(src, { scope }).then((reg) => {
      const whenI18nReady = () => Promise.resolve(window.ReanGitI18n?.ready).catch(() => {});
      const promptIfWaiting = (worker) => {
        if (!worker || !navigator.serviceWorker.controller) return;
        whenI18nReady().then(() => {
          showUpdateToast(() => {
            let reloaded = false;
            const reload = () => {
              if (reloaded) return;
              reloaded = true;
              location.reload();
            };
            navigator.serviceWorker.addEventListener("controllerchange", reload, { once: true });
            worker.postMessage?.({ type: "skipWaiting" });
            window.setTimeout(reload, 1200);
          });
        });
      };
      if (reg.waiting) promptIfWaiting(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed") promptIfWaiting(worker);
        });
      });
      whenI18nReady().then((locale) => tellServiceWorkerLocale(locale));
      navigator.serviceWorker.ready.then(() => {
        if (!navigator.serviceWorker.controller) return;
        whenI18nReady().then(() => showOfflineReadyCue());
      });
    }).catch(() => {});
  }

  let lastPageKey = pageKey(location.href);
  let navToken = 0;
  const pageCache = new Map();

  function systemTheme() {
    return themeQuery.matches ? "dark" : "light";
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function themePreference() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
    return "system";
  }

  function nextThemePreference(pref) {
    if (pref === "light") return "dark";
    if (pref === "dark") return "system";
    return "light";
  }

  function resolvedTheme(pref = themePreference()) {
    return pref === "dark" || pref === "light" ? pref : systemTheme();
  }

  let themeBusy = false;

  function setThemeRevealOrigin(x, y) {
    const root = document.documentElement;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${radius}px`);
  }

  function themeToggleLabel(pref = themePreference()) {
    if (pref === "system") {
      return toastLabel("nav.themeToLight", "Switch to light mode");
    }
    if (pref === "dark") {
      return toastLabel("nav.themeUseSystem", "Use system theme");
    }
    return toastLabel("nav.themeToDark", "Switch to dark mode");
  }

  function paintTheme(theme, pref = themePreference()) {
    const next = theme === "dark" ? "dark" : "light";
    const preference = pref === "light" || pref === "dark" || pref === "system" ? pref : "system";
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.setAttribute("data-theme-pref", preference);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", next === "dark" ? "#2f3644" : "#f3f5f7");
    if (themeToggle) {
      themeToggle.setAttribute("aria-label", themeToggleLabel(preference));
      themeToggle.setAttribute("data-theme-pref", preference);
    }
    return next;
  }

  function applyTheme(theme, { preference, persist = false, animate = false, originX, originY } = {}) {
    const next = theme === "dark" ? "dark" : "light";
    const pref =
      preference === "light" || preference === "dark" || preference === "system"
        ? preference
        : persist
          ? next
          : themePreference();

    if (next === currentTheme() && document.documentElement.getAttribute("data-theme-pref") === pref) {
      paintTheme(next, pref);
      if (persist) localStorage.setItem(THEME_KEY, pref);
      return;
    }

    const commit = () => {
      paintTheme(next, pref);
      if (persist) localStorage.setItem(THEME_KEY, pref);
    };

    const canViewTransition =
      animate &&
      !prefersReducedMotion &&
      !themeBusy &&
      typeof document.startViewTransition === "function";

    if (canViewTransition) {
      const fallbackX = themeToggle
        ? themeToggle.getBoundingClientRect().left + themeToggle.offsetWidth / 2
        : window.innerWidth / 2;
      const fallbackY = themeToggle
        ? themeToggle.getBoundingClientRect().top + themeToggle.offsetHeight / 2
        : window.innerHeight / 2;
      const x = Number.isFinite(originX) && originX > 0 ? originX : fallbackX;
      const y = Number.isFinite(originY) && originY > 0 ? originY : fallbackY;

      setThemeRevealOrigin(x, y);
      themeBusy = true;
      document.documentElement.classList.add("theme-transitioning");

      try {
        const transition = document.startViewTransition(commit);
        transition.finished
          .catch(() => {})
          .finally(() => {
            themeBusy = false;
            document.documentElement.classList.remove("theme-transitioning");
          });
      } catch {
        themeBusy = false;
        document.documentElement.classList.remove("theme-transitioning");
        commit();
      }
      return;
    }

    if (animate && !prefersReducedMotion) {
      document.documentElement.classList.add("theme-animate");
      commit();
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-animate");
      }, 900);
      return;
    }

    commit();
  }

  applyTheme(resolvedTheme(), { preference: themePreference(), persist: false });
  window.ReanGitI18n?.ready?.then((locale) => {
    paintTheme(currentTheme(), themePreference());
    tellServiceWorkerLocale(locale);
  });
  window.ReanGitI18n?.onChange?.((locale) => {
    paintTheme(currentTheme(), themePreference());
    tellServiceWorkerLocale(locale);
  });

  if (themeToggle) {
    themeToggle.addEventListener("click", (event) => {
      const preference = nextThemePreference(themePreference());
      applyTheme(resolvedTheme(preference), {
        preference,
        persist: true,
        animate: true,
        originX: event.clientX,
        originY: event.clientY,
      });
    });
  }

  const onSystemThemeChange = () => {
    if (themePreference() !== "system") return;
    applyTheme(systemTheme(), { preference: "system", persist: false });
  };
  if (typeof themeQuery.addEventListener === "function") {
    themeQuery.addEventListener("change", onSystemThemeChange);
  } else if (typeof themeQuery.addListener === "function") {
    themeQuery.addListener(onSystemThemeChange);
  }

  let closeMobileNav = () => {};

  if (toggle && nav) {
    let navTrap = null;

    const setNavOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      const mobile = !navMotionQuery.matches;
      if (open && mobile) {
        if (!navTrap) {
          navTrap = window.ReanGitA11y.createFocusTrap(nav, [toggle]);
          navTrap.activate();
        }
      } else if (navTrap) {
        navTrap.deactivate();
        navTrap = null;
      }
    };

    closeMobileNav = () => setNavOpen(false);

    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      setNavOpen(!open);
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      setNavOpen(false);
    });

    navMotionQuery.addEventListener("change", () => {
      if (navMotionQuery.matches) setNavOpen(false);
    });
  }

  if (header) {
    const syncHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  function pageKey(url) {
    const target = new URL(url, location.href);
    return target.pathname.replace(/\/index\.html$/, "/");
  }

  function syncActiveLinks() {
    if (!nav) return;
    const path = pageKey(location.href);
    const currentFile = (location.pathname.split("/").pop() || "index.html").split("?")[0];
    const inLabsArea = currentFile === "labs.html" || currentFile === "lab.html";
    const pageC = new URLSearchParams(location.search).get("c");
    const links = [...nav.querySelectorAll("a")];
    const hasChapterMatch = links.some((a) => {
      const href = a.getAttribute("href");
      if (!href) return false;
      const target = new URL(href, location.href);
      if (pageKey(target) !== path) return false;
      const linkC = target.searchParams.get("c");
      return Boolean(linkC && pageC === linkC);
    });

    links.forEach((a) => {
      a.removeAttribute("aria-current");
      const href = a.getAttribute("href");
      if (!href) return;
      const target = new URL(href, location.href);
      const targetFile = (target.pathname.split("/").pop() || "index.html").split("?")[0];
      const samePath =
        pageKey(target) === path || (targetFile === "labs.html" && inLabsArea);
      if (!samePath) return;
      const linkC = target.searchParams.get("c");
      if (linkC) {
        if (pageC === linkC) a.setAttribute("aria-current", "page");
        return;
      }
      // Prefer a chapter-specific nav link (e.g. Cheat sheet) over the generic page link (Learn).
      if (hasChapterMatch && targetFile === "learn.html") return;
      a.setAttribute("aria-current", "page");
    });
  }

  syncActiveLinks();

  function setupShortcutsHelp() {
    let modal = document.querySelector("[data-shortcuts-modal]");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "shortcuts-modal";
      modal.hidden = true;
      modal.setAttribute("data-shortcuts-modal", "");
      modal.innerHTML = `
        <div class="shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="site-shortcuts-title" tabindex="-1">
          <div class="shortcuts-head">
            <h2 id="site-shortcuts-title" data-i18n="shortcuts.title">Keyboard shortcuts</h2>
            <button type="button" class="btn btn-ghost" data-shortcuts-close data-i18n="shortcuts.close">Close</button>
          </div>
          <dl class="shortcuts-list">
            <div><dt><kbd>/</kbd> <span data-i18n="shortcuts.or">or</span> <kbd>Ctrl</kbd>+<kbd>K</kbd></dt><dd data-i18n="shortcuts.search">Search chapters and labs</dd></div>
            <div><dt><kbd>?</kbd></dt><dd data-i18n="shortcuts.help">Show this help</dd></div>
            <div><dt><kbd>←</kbd> <kbd>→</kbd> <span data-i18n="shortcuts.or">or</span> <kbd>J</kbd> <kbd>K</kbd></dt><dd data-i18n="shortcuts.pager">Previous / next chapter or lab</dd></div>
            <div><dt><kbd>Esc</kbd></dt><dd data-i18n="shortcuts.escape">Close search, menus, or this help</dd></div>
          </dl>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const dialog = modal.querySelector(".shortcuts-dialog");
    const closeBtn = modal.querySelector("[data-shortcuts-close]");
    if (!dialog) return;

    let trap = null;

    function isOpen() {
      return !modal.hidden;
    }

    function open() {
      modal.hidden = false;
      window.ReanGitI18n?.apply?.(modal);
      trap = window.ReanGitA11y.createFocusTrap(dialog, [closeBtn].filter(Boolean));
      trap.activate();
    }

    function close() {
      if (modal.hidden) return;
      modal.hidden = true;
      trap?.deactivate();
      trap = null;
    }

    closeBtn?.addEventListener("click", close);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) close();
    });
    modal.addEventListener("keydown", (event) => {
      if (!isOpen()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable='true']");
      if (typing) return;
      if (document.querySelector("[data-search-modal]:not([hidden])")) return;
      // Prefer event.key === "?"; some environments report Shift+/ instead.
      if (event.key !== "?" && !(event.key === "/" && event.shiftKey)) return;
      event.preventDefault();
      if (isOpen()) close();
      else open();
    });

    window.ReanGitI18n?.onChange?.(() => {
      if (isOpen()) window.ReanGitI18n?.apply?.(modal);
    });

    window.ReanGitA11y.shortcutsOpen = isOpen;
    window.ReanGitA11y.closeShortcuts = close;
  }

  setupShortcutsHelp();
  wireConnectivityBanner();
  registerServiceWorker();

  const decorateExternalLinks = () => {
    window.ReanGitA11y?.enhanceExternalLinks?.(document);
  };
  // Run after i18n applies chrome strings so data-i18n textContent does not wipe hints.
  Promise.resolve(window.ReanGitI18n?.ready)
    .catch(() => {})
    .then(decorateExternalLinks);
  window.ReanGitI18n?.onChange?.(decorateExternalLinks);


  const scheduleProgressBackupPrompt = () => {
    Promise.all([
      Promise.resolve(window.ReanGitCatalog?.ready).catch(() => {}),
      Promise.resolve(window.ReanGitI18n?.ready).catch(() => {}),
    ]).then(() => maybePromptProgressBackup());
  };
  scheduleProgressBackupPrompt();
  window.addEventListener("rean-git:lab-progress", scheduleProgressBackupPrompt);
  window.addEventListener("rean-git:chapter-progress", (event) => {
    if (event?.detail?.reset) dismissProgressBackupToast();
  });

  if (!nav) return;

  const links = [...nav.querySelectorAll("a")];
  if (!links.length) return;

  let indicator = nav.querySelector(".nav-indicator");
  if (!indicator) {
    indicator = document.createElement("span");
    indicator.className = "nav-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.prepend(indicator);
  }

  const activeLink = () => nav.querySelector('[aria-current="page"]');

  const moveIndicator = (link, { animate = true } = {}) => {
    if (!link || !navMotionQuery.matches) return;

    const navRect = nav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const left = linkRect.left - navRect.left;
    const top = linkRect.top - navRect.top;

    if (!animate || prefersReducedMotion) {
      indicator.style.transition = "none";
    }

    indicator.style.width = `${linkRect.width}px`;
    indicator.style.height = `${linkRect.height}px`;
    indicator.style.transform = `translate3d(${left}px, ${top}px, 0)`;

    if (!animate || prefersReducedMotion) {
      indicator.offsetHeight;
      indicator.style.transition = "";
    }
  };

  const syncIndicator = ({ animate = false } = {}) => {
    const current = activeLink();
    if (!current) {
      indicator.style.opacity = "0";
      nav.classList.remove("is-indicator-ready");
      return;
    }

    moveIndicator(current, { animate });
    nav.classList.add("is-indicator-ready");
  };

  syncIndicator();

  function selectTab(link, { animate = true } = {}) {
    links.forEach((item) => item.removeAttribute("aria-current"));
    link.setAttribute("aria-current", "page");
    moveIndicator(link, { animate: animate && !prefersReducedMotion });
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  function pageShellNodes() {
    return [
      document.querySelector("main"),
      document.querySelector(".app-shell"),
      ...document.querySelectorAll("body > .site-footer, body > .pager-footer"),
    ].filter(Boolean);
  }

  function restorePageShell() {
    pageShellNodes().forEach((el) => {
      el.classList.remove("is-page-leaving", "is-page-pending", "is-page-entering");
    });
  }

  async function leavePage() {
    if (prefersReducedMotion) return;
    const nodes = pageShellNodes();
    if (!nodes.length) return;
    nodes.forEach((el) => {
      el.classList.remove("is-page-entering", "is-page-pending");
      el.classList.add("is-page-leaving");
    });
    await wait(PAGE_OUT_MS);
  }

  function enterPage() {
    if (prefersReducedMotion) return;
    const nodes = pageShellNodes();
    if (!nodes.length) return;
    nodes.forEach((el) => {
      el.classList.remove("is-page-leaving", "is-page-pending");
      void el.offsetWidth;
      el.classList.add("is-page-entering");
    });
    window.setTimeout(() => {
      nodes.forEach((el) => el.classList.remove("is-page-entering"));
    }, PAGE_IN_MS);
  }

  async function prefetchPage(href) {
    const key = pageKey(href);
    if (pageCache.has(key)) return pageCache.get(key);

    const shellUrl = new URL(href, location.href);
    shellUrl.search = "";
    shellUrl.hash = "";
    const pending = fetch(shellUrl.href, { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load ${shellUrl.href}`);
        return response.text();
      })
      .catch((error) => {
        pageCache.delete(key);
        throw error;
      });

    pageCache.set(key, pending);
    return pending;
  }

  function loadScript(src, integrity) {
    const absolute = new URL(src, location.href).href;
    if ([...document.scripts].some((script) => script.src === absolute)) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = absolute;
      if (integrity) {
        script.integrity = integrity;
        script.crossOrigin = "anonymous";
      }
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${absolute}`));
      document.body.appendChild(script);
    });
  }

  async function ensurePageScripts(doc) {
    const needsMarked = Boolean(doc.querySelector('script[src*="marked"]'));
    const needsLearn = Boolean(doc.querySelector('script[src*="learn.js"]'));
    const needsMain = Boolean(doc.querySelector('script[src*="main.js"]'));
    const needsCatalog =
      needsLearn ||
      needsMain ||
      Boolean(doc.querySelector('script[src*="catalog.js"]'));

    window.__reanGitDeferContentMount = true;
    window.__reanGitDeferHomeMount = true;

    try {
      if (needsMarked && !window.marked) {
        await loadScript(MARKED_SRC, MARKED_INTEGRITY);
      }
      if (needsMarked && !window.DOMPurify) {
        await loadScript(PURIFY_SRC, PURIFY_INTEGRITY);
      }
      if (!window.ReanGitUtil) await loadScript(UTIL_SRC);
      if (needsCatalog) await loadScript(CATALOG_SRC);
      if (needsLearn) await loadScript(LEARN_SRC);
      if (needsMain) await loadScript(MAIN_SRC);
    } finally {
      window.__reanGitDeferContentMount = false;
      window.__reanGitDeferHomeMount = false;
    }
  }

  function copyAttr(src, dest, name) {
    if (!src || !dest) return;
    if (src.hasAttribute(name)) dest.setAttribute(name, src.getAttribute(name));
    else dest.removeAttribute(name);
  }

  function syncHeadFromDoc(doc) {
    const srcTitle = doc.querySelector("title");
    const destTitle = document.querySelector("title");
    document.title = doc.title;
    copyAttr(srcTitle, destTitle, "data-i18n");
    copyAttr(srcTitle, destTitle, "data-i18n-attr");

    const headPairs = [
      ['link[rel="canonical"]', "href"],
      ['meta[name="description"]', "content"],
      ['meta[property="og:url"]', "content"],
      ['meta[property="og:title"]', "content"],
      ['meta[property="og:description"]', "content"],
      ['meta[name="twitter:title"]', "content"],
      ['meta[name="twitter:description"]', "content"],
    ];

    headPairs.forEach(([selector, attr]) => {
      const src = doc.querySelector(selector);
      const dest = document.querySelector(selector);
      if (!src || !dest) return;
      dest.setAttribute(attr, src.getAttribute(attr) || "");
      copyAttr(src, dest, "data-i18n");
      copyAttr(src, dest, "data-i18n-attr");
    });
  }

  function replaceShell(doc) {
    syncHeadFromDoc(doc);

    document.body.className = doc.body.className;
    const page = doc.body.getAttribute("data-page");
    if (page) document.body.setAttribute("data-page", page);
    else document.body.removeAttribute("data-page");

    document
      .querySelectorAll("body > main, body > .app-shell, body > .backdrop, body > footer")
      .forEach((el) => el.remove());

    const header = document.querySelector("body > header");
    let anchor = header;
    doc
      .querySelectorAll("body > .backdrop, body > main, body > .app-shell, body > footer")
      .forEach((el) => {
        const node = document.importNode(el, true);
        if (anchor) {
          anchor.after(node);
          anchor = node;
        } else {
          document.body.appendChild(node);
          anchor = node;
        }
      });
  }

  async function bootPage({ animate = true } = {}) {
    window.ReanGitContent?.unmount?.();

    const page = document.body.dataset.page;
    if (page === "learn" || page === "lab") {
      await window.ReanGitContent?.mount?.({ animate });
      return;
    }

    window.ReanGitHome?.mount?.();
  }

  async function applyDocument(href, html, { push = true, animate = true } = {}) {
    const targetUrl = new URL(href, location.href);
    const doc = new DOMParser().parseFromString(html, "text/html");

    await ensurePageScripts(doc);
    await nextFrame();

    replaceShell(doc);
    window.ReanGitI18n?.apply?.();
    if (push) history.pushState({ soft: true }, "", targetUrl.href);
    lastPageKey = pageKey(targetUrl);
    syncActiveLinks();
    syncIndicator({ animate: false });

    // Reveal the new shell immediately so in-page loading UI stays visible during markdown fetch.
    await nextFrame();
    if (animate) enterPage();
    else restorePageShell();

    await bootPage({ animate: false });
    window.ReanGitA11y?.enhanceExternalLinks?.(document);
    const page = document.body.dataset.page;
    if (page !== "learn" && page !== "lab") {
      window.scrollTo(0, 0);
    }
    window.ReanGitI18n?.syncSeo?.();
    window.ReanGitA11y.focusMain({ message: document.title });
  }

  async function softNavigate(href, { push = true, animatePill = false, animate = true } = {}) {
    closeMobileNav();
    const targetUrl = new URL(href, location.href);
    if (targetUrl.origin !== location.origin) {
      location.assign(targetUrl.href);
      return;
    }

    const sameDocument = pageKey(targetUrl) === pageKey(location.href);

    if (sameDocument && document.body.dataset.page === "learn") {
      const chapterId = targetUrl.searchParams.get("c");
      if (push) history.pushState({ soft: true }, "", targetUrl.href);
      lastPageKey = pageKey(targetUrl);
      syncActiveLinks();
      if (!animatePill) syncIndicator({ animate: false });
      window.ReanGitContent?.goLearn?.(chapterId, { push: false, animate });
      window.ReanGitI18n?.syncSeo?.();
      return;
    }

    if (sameDocument && document.body.dataset.page === "lab") {
      const rawLabId = targetUrl.searchParams.get("id");
      const labId = window.ReanGitCatalog?.resolveLabId?.(rawLabId) || rawLabId;
      if (push) {
        targetUrl.searchParams.set("id", labId);
        history.pushState({ soft: true }, "", targetUrl.href);
      }
      lastPageKey = pageKey(targetUrl);
      syncActiveLinks();
      if (!animatePill) syncIndicator({ animate: false });
      window.ReanGitContent?.goLab?.(labId, { push: false, animate });
      window.ReanGitI18n?.syncSeo?.();
      return;
    }

    if (animate) await leavePage();
    const html = await prefetchPage(targetUrl.href);
    await applyDocument(targetUrl.href, html, { push, animate });
  }

  async function navigateTo(href, { animatePill = false } = {}) {
    closeMobileNav();

    // Mid-flight cancel: clicking the current URL must restore a left/pending shell.
    if (href === location.href) {
      restorePageShell();
      return;
    }

    const token = ++navToken;
    const shouldAnimatePill = animatePill && navMotionQuery.matches && !prefersReducedMotion;
    const shouldAnimatePage = !prefersReducedMotion;

    if (shouldAnimatePill) {
      const navLink = links.find((item) => item.href === href);
      if (navLink) selectTab(navLink, { animate: true });
      await nextFrame();
      if (token !== navToken) return;
    }

    const targetUrl = new URL(href, location.href);
    const sameDocument = pageKey(targetUrl) === pageKey(location.href);
    const sameLearnOrLab =
      sameDocument &&
      (document.body.dataset.page === "learn" || document.body.dataset.page === "lab");
    const prefetch = sameDocument ? null : prefetchPage(href);

    const leavePromise =
      shouldAnimatePage && !sameLearnOrLab ? leavePage() : Promise.resolve();

    if (shouldAnimatePill) await wait(PILL_MS);
    await leavePromise;
    if (token !== navToken) return;

    try {
      if (sameDocument && document.body.dataset.page === "learn") {
        await softNavigate(href, { push: true, animatePill, animate: true });
        return;
      }

      if (sameDocument && document.body.dataset.page === "lab") {
        await softNavigate(href, { push: true, animatePill, animate: true });
        return;
      }

      const html = await (prefetch || prefetchPage(href));
      if (token !== navToken) return;
      await applyDocument(href, html, { push: true, animate: true });
    } catch {
      if (token === navToken) {
        restorePageShell();
        location.assign(href);
      }
    }
  }

  function shouldSoftNavigate(event, link) {
    if (event.defaultPrevented) return false;
    if (event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target === "_blank" || link.hasAttribute("download")) return false;

    const raw = link.getAttribute("href");
    if (!raw || raw.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(raw)) {
      return false;
    }

    const targetUrl = new URL(link.href, location.href);
    if (targetUrl.origin !== location.origin) return false;

    const currentUrl = new URL(location.href);
    if (
      targetUrl.pathname === currentUrl.pathname &&
      targetUrl.search === currentUrl.search &&
      targetUrl.hash
    ) {
      return false;
    }

    return true;
  }

  async function navigateFromLink(link) {
    await navigateTo(link.href, { animatePill: true });
  }

  links.forEach((link) => {
    link.addEventListener("pointerenter", () => {
      if (link.href === location.href) return;
      const targetUrl = new URL(link.href, location.href);
      if (pageKey(targetUrl) === pageKey(location.href)) return;
      prefetchPage(link.href).catch(() => {});
    });

    link.addEventListener("click", (event) => {
      if (!shouldSoftNavigate(event, link)) return;

      if (link.href === location.href) {
        event.preventDefault();
        restorePageShell();
        closeMobileNav();
        return;
      }

      event.preventDefault();
      navigateFromLink(link);
    });
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || nav?.contains(link) || !shouldSoftNavigate(event, link)) return;

    if (link.href === location.href) {
      event.preventDefault();
      restorePageShell();
      closeMobileNav();
      return;
    }

    event.preventDefault();
    navigateTo(link.href);
  });

  document.addEventListener(
    "mouseover",
    (event) => {
      const link = event.target.closest("a[href]");
      if (!link || nav?.contains(link)) return;
      if (link.href === location.href) return;
      const targetUrl = new URL(link.href, location.href);
      if (targetUrl.origin !== location.origin) return;
      if (pageKey(targetUrl) === pageKey(location.href)) return;
      prefetchPage(link.href).catch(() => {});
    },
    true
  );

  window.addEventListener("popstate", () => {
    const nextKey = pageKey(location.href);
    if (nextKey === lastPageKey) return;

    const token = ++navToken;
    softNavigate(location.href, { push: false })
      .then(() => {
        if (token !== navToken) return;
        syncActiveLinks();
        syncIndicator({ animate: false });
      })
      .catch(() => {
        if (token === navToken) location.reload();
      });
  });

  navMotionQuery.addEventListener("change", () => syncIndicator());
  window.addEventListener("resize", () => syncIndicator());
  window.addEventListener("pageshow", () => syncIndicator());

  // Remeasure after locale text/font changes — Khmer labels are longer and taller.
  const resyncNavPill = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => syncIndicator({ animate: false }));
    });
  };
  window.ReanGitI18n?.ready?.then(resyncNavPill);
  window.ReanGitI18n?.onChange?.(resyncNavPill);
  if (document.fonts?.ready) {
    document.fonts.ready.then(resyncNavPill).catch(() => {});
  }
  if (document.fonts?.addEventListener) {
    document.fonts.addEventListener("loadingdone", resyncNavPill);
  }
})();
