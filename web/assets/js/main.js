(() => {
  const reveal = (selector, options = {}) => {
    const items = document.querySelectorAll(selector);
    if (!items.length) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      {
        rootMargin: options.rootMargin || "0px 0px -6% 0px",
        threshold: options.threshold ?? 0.1,
      }
    );

    items.forEach((el, index) => {
      el.style.transitionDelay = `${index * (options.stagger ?? 40)}ms`;
      observer.observe(el);
    });
  };

  async function askConfirm(message) {
    if (window.ReanGitA11y?.confirmAction) {
      return window.ReanGitA11y.confirmAction({
        message,
        confirmLabel: window.ReanGitI18n?.t?.("ui.confirm") || "Confirm",
        cancelLabel: window.ReanGitI18n?.t?.("ui.cancel") || "Cancel",
      });
    }
    return window.confirm(message);
  }

  async function showAlert(message) {
    if (window.ReanGitA11y?.alertAction) {
      await window.ReanGitA11y.alertAction({
        message,
        okLabel: window.ReanGitI18n?.t?.("ui.ok") || "OK",
      });
      return;
    }
    window.alert(message);
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const typeTerminal = async () => {
    const typed = document.querySelector("[data-term-typed]");
    const graph = document.querySelector(".branch-graph");
    const featLine = document.querySelector(".branch-line.feat");
    if (!typed) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lines = Array.from(document.querySelectorAll("[data-term-reveal]"));
    const command = "git status";

    if (reduce) {
      lines.forEach((line) => line.classList.add("is-shown"));
      typed.textContent = command;
      graph?.classList.add("is-drawn");
      featLine?.classList.add("is-drawn");
      return;
    }

    for (const line of lines) {
      await sleep(220);
      line.classList.add("is-shown");
    }

    await sleep(400);
    typed.textContent = "";
    for (const ch of command) {
      typed.textContent += ch;
      await sleep(55 + Math.random() * 40);
    }

    graph?.classList.add("is-drawn");
    featLine?.classList.add("is-drawn");
  };

  const LAST_CHAPTER_KEY = window.ReanGitUtil?.LAST_CHAPTER_KEY || "rean-git:last-chapter";
  const LAST_LAB_KEY = window.ReanGitUtil?.LAST_LAB_KEY || "rean-git:last-lab";

  function readStorage(key) {
    return window.ReanGitUtil?.readStorageItem?.(key) ?? null;
  }

  function chapterTitle(i18n, chapterId) {
    if (!chapterId || !i18n?.t) return "";
    const title = i18n.t(`chapters.${chapterId}`);
    if (!title || title === `chapters.${chapterId}`) return "";
    return window.ReanGitUtil?.chapterDisplayTitle?.(chapterId, title) || title;
  }

  function labTitle(i18n, labId) {
    if (!labId || !i18n?.t) return "";
    const title = i18n.t(`labs.${labId}.title`);
    if (!title || title === `labs.${labId}.title`) return "";
    return window.ReanGitUtil?.labDisplayTitle?.(labId, title) || title;
  }

  function nextIncompleteLab() {
    const labs = window.ReanGitCatalog?.getLabs?.() || [];
    return labs.find((lab) => !window.ReanGitUtil?.isLabComplete?.(lab.id)) || null;
  }

  function hasLearnerProgress(catalogLabs, chapters) {
    const completedLabs =
      window.ReanGitUtil?.completedLabCount?.(catalogLabs.map((lab) => lab.id)) || 0;
    const completedChapters =
      window.ReanGitUtil?.completedChapterCount?.(chapters) || 0;
    return Boolean(
      readStorage(LAST_CHAPTER_KEY) ||
        readStorage(LAST_LAB_KEY) ||
        completedLabs ||
        completedChapters
    );
  }

  function paintHomeResume() {
    const i18n = window.ReanGitI18n;
    const learnBtn = document.querySelector("[data-home-learn]");
    const openLabsBtn = document.querySelector("[data-home-open-labs]");
    const labBtn = document.querySelector("[data-home-lab-continue]");
    if (!learnBtn) return;

    const chapters = Object.keys(i18n?.getDict?.()?.chapters || {});
    const catalogLabs = window.ReanGitCatalog?.getLabs?.() || [];
    const resumed = hasLearnerProgress(catalogLabs, chapters);
    const nextLab = resumed ? nextIncompleteLab() : null;
    const sessionChapterId = nextLab?.chapter || readStorage(LAST_CHAPTER_KEY);
    const sessionLabId = nextLab?.id || readStorage(LAST_LAB_KEY);
    const sessionChapterName = chapterTitle(i18n, sessionChapterId);
    const sessionLabName = labTitle(i18n, sessionLabId);

    if (sessionChapterName) {
      learnBtn.href = `./learn.html?c=${encodeURIComponent(sessionChapterId)}`;
      learnBtn.removeAttribute("data-i18n");
      learnBtn.textContent = i18n.t("home.continueChapter", { title: sessionChapterName });
    } else {
      learnBtn.href = "./learn.html";
      learnBtn.setAttribute("data-i18n", "home.startLearning");
      learnBtn.textContent = i18n?.t?.("home.startLearning") || "Start learning";
    }

    if (!labBtn) return;
    if (sessionLabName) {
      labBtn.hidden = false;
      labBtn.href = `./lab.html?id=${encodeURIComponent(sessionLabId)}`;
      labBtn.textContent = i18n.t("home.continueLab", { title: sessionLabName });
      // One primary CTA when resuming: continue the next lab.
      labBtn.classList.add("btn-primary");
      labBtn.classList.remove("btn-ghost");
      learnBtn.classList.add("btn-ghost");
      learnBtn.classList.remove("btn-primary");
      if (openLabsBtn) openLabsBtn.hidden = true;
    } else {
      labBtn.hidden = true;
      labBtn.removeAttribute("href");
      labBtn.classList.add("btn-ghost");
      labBtn.classList.remove("btn-primary");
      learnBtn.classList.add("btn-primary");
      learnBtn.classList.remove("btn-ghost");
      if (openLabsBtn) openLabsBtn.hidden = false;
    }
  }

  function paintHomeContinuePath(pathComplete) {
    const card = document.querySelector("[data-home-continue-path]");
    const summary = document.querySelector("[data-home-continue-summary]");
    const chapterBtn = document.querySelector("[data-home-continue-chapter]");
    const labBtn = document.querySelector("[data-home-continue-lab]");
    if (!card || !summary || !chapterBtn || !labBtn) return;

    if (pathComplete) {
      card.hidden = true;
      return;
    }

    const i18n = window.ReanGitI18n;
    const nextLab = nextIncompleteLab();
    if (!nextLab) {
      card.hidden = true;
      return;
    }

    const labName = labTitle(i18n, nextLab.id) || nextLab.id;
    const chapterId = nextLab.chapter;
    const chapterName = chapterTitle(i18n, chapterId);

    card.hidden = false;
    if (chapterName) {
      summary.textContent = i18n.t("home.sessionSummary", {
        chapter: chapterName,
        lab: labName,
      });
      chapterBtn.hidden = false;
      chapterBtn.href = `./learn.html?c=${encodeURIComponent(chapterId)}`;
      chapterBtn.textContent = i18n.t("home.sessionChapter", { title: chapterName });
    } else {
      summary.textContent = i18n.t("home.nextLab", { title: labName });
      chapterBtn.hidden = true;
      chapterBtn.removeAttribute("href");
    }

    labBtn.hidden = false;
    labBtn.href = `./lab.html?id=${encodeURIComponent(nextLab.id)}`;
    labBtn.textContent = i18n.t("home.sessionLab", { title: labName });
  }

  function paintHomeProgress() {
    const panel = document.querySelector("[data-home-progress]");
    const chapterEl = document.querySelector("[data-home-chapter-progress]");
    const labEl = document.querySelector("[data-home-lab-progress]");
    const completeEl = document.querySelector("[data-home-labs-complete]");
    if (!panel || !chapterEl || !labEl || !completeEl) return;

    const i18n = window.ReanGitI18n;
    const chapters = Object.keys(i18n?.getDict?.()?.chapters || {});
    const catalogLabs = window.ReanGitCatalog?.getLabs?.() || [];
    const chapterId = readStorage(LAST_CHAPTER_KEY);
    const labId = readStorage(LAST_LAB_KEY);
    const chapterIndex = chapterId ? chapters.indexOf(chapterId) + 1 : 0;
    const labIndex = labId ? catalogLabs.findIndex((lab) => lab.id === labId) + 1 : 0;
    const completedLabs = window.ReanGitUtil?.completedLabCount?.(
      catalogLabs.map((lab) => lab.id)
    ) || 0;
    const completedChapters =
      window.ReanGitUtil?.completedChapterCount?.(chapters) || 0;
    const pathComplete =
      catalogLabs.length > 0 && completedLabs === catalogLabs.length;

    if (!chapterIndex && !labIndex && !completedLabs && !completedChapters) {
      panel.hidden = true;
      paintHomeContinuePath(false);
      return;
    }

    panel.hidden = false;
    panel.classList.toggle("is-path-complete", pathComplete);
    paintHomeContinuePath(pathComplete);

    const eyebrow = document.querySelector("[data-home-progress-eyebrow]");
    const title = document.querySelector("[data-home-progress-title]");
    const completeBody = document.querySelector("[data-home-path-complete-body]");
    const completeActions = document.querySelector("[data-home-path-complete-actions]");

    if (pathComplete) {
      if (eyebrow) eyebrow.textContent = i18n.t("home.pathCompleteEyebrow");
      if (title) title.textContent = i18n.t("home.pathCompleteTitle");
      if (completeBody) {
        completeBody.hidden = false;
        completeBody.textContent = i18n.t("home.pathCompleteBody");
      }
      if (completeActions) completeActions.hidden = false;
      chapterEl.hidden = true;
      labEl.hidden = true;
    } else {
      if (eyebrow) {
        eyebrow.setAttribute("data-i18n", "home.progressEyebrow");
        eyebrow.textContent = i18n.t("home.progressEyebrow");
      }
      if (title) {
        title.setAttribute("data-i18n", "home.progressTitle");
        title.textContent = i18n.t("home.progressTitle");
      }
      if (completeBody) {
        completeBody.hidden = true;
        completeBody.textContent = "";
      }
      if (completeActions) completeActions.hidden = true;

      const handbookNum = window.ReanGitUtil?.handbookChapterNum?.(chapterId) || "";
      const handbookTotal = chapters.filter((id) =>
        window.ReanGitUtil?.handbookChapterNum?.(id)
      ).length;
      if (handbookNum) {
        chapterEl.hidden = false;
        chapterEl.textContent = i18n.t("home.chapterProgress", {
          current: handbookNum,
          total: String(handbookTotal),
          title: i18n.t(`chapters.${chapterId}`),
        });
      } else {
        chapterEl.hidden = true;
      }

      if (labIndex > 0) {
        const folderNum = window.ReanGitUtil?.labFolderNum?.(labId) || "";
        labEl.hidden = false;
        labEl.textContent = i18n.t("home.labProgress", {
          current: folderNum || String(labIndex),
          title: i18n.t(`labs.${labId}.title`),
        });
      } else {
        labEl.hidden = true;
      }
    }

    const chaptersCompleteEl = document.querySelector("[data-home-chapters-complete]");
    if (chaptersCompleteEl) {
      if (completedChapters > 0) {
        chaptersCompleteEl.hidden = false;
        chaptersCompleteEl.textContent = i18n.t("home.chaptersComplete", {
          current: String(completedChapters),
          total: String(chapters.length),
        });
      } else {
        chaptersCompleteEl.hidden = true;
      }
    }

    if (completedLabs > 0) {
      completeEl.hidden = false;
      completeEl.textContent = i18n.t("home.labsComplete", {
        current: String(completedLabs),
        total: String(catalogLabs.length),
      });
    } else {
      completeEl.hidden = true;
    }
  }

  function paintLabsPageProgress() {
    const el = document.querySelector("[data-labs-progress]");
    if (!el) return;

    const i18n = window.ReanGitI18n;
    const catalogLabs = window.ReanGitCatalog?.getLabs?.() || [];
    const completed =
      window.ReanGitUtil?.completedLabCount?.(catalogLabs.map((lab) => lab.id)) || 0;

    if (!completed) {
      el.hidden = true;
      return;
    }

    el.hidden = false;
    el.textContent = i18n.t("home.labsComplete", {
      current: String(completed),
      total: String(catalogLabs.length),
    });
  }

  function paintHomeCounts() {
    const lede = document.querySelector("[data-home-lede]");
    const i18n = window.ReanGitI18n;
    if (!lede || !i18n?.t) return;
    const chapters = Object.keys(i18n.getDict?.()?.chapters || {});
    const numbered = chapters.filter((id) => /^\d+$/.test(id)).length;
    const labs = window.ReanGitCatalog?.getLabs?.() || [];
    lede.textContent = i18n.t("home.lede", {
      chapterCount: String(numbered || chapters.length),
      labCount: String(labs.length || 23),
    });
  }

  function paintCloneCta() {
    const command = document.querySelector("[data-clone-command]");
    const copyBtn = document.querySelector("[data-clone-copy]");
    const snippet = window.ReanGitUtil?.CLONE_COMMAND || "git clone https://github.com/bunsalcoder/rean-git.git\ncd rean-git";
    if (command) command.textContent = snippet;
    if (!copyBtn || copyBtn.dataset.wired === "true") return;
    copyBtn.dataset.wired = "true";
    copyBtn.addEventListener("click", async () => {
      const i18n = window.ReanGitI18n;
      try {
        await navigator.clipboard.writeText(snippet);
        copyBtn.textContent = i18n?.t?.("ui.copied") || "Copied";
        window.ReanGitA11y?.announce?.(i18n?.t?.("a11y.copied") || "Copied");
      } catch {
        copyBtn.textContent = i18n?.t?.("ui.failed") || "Failed";
        window.ReanGitA11y?.announce?.(i18n?.t?.("ui.failed") || "Failed");
      }
      window.setTimeout(() => {
        copyBtn.textContent = i18n?.t?.("ui.copy") || "Copy";
      }, 1400);
    });
  }

  function paintFirstLabCta() {
    const link = document.querySelector("[data-home-first-lab]");
    const codespaces = document.querySelector("[data-codespaces-home]");
    const i18n = window.ReanGitI18n;
    const labs = window.ReanGitCatalog?.getLabs?.() || [];
    const next = labs.find((lab) => !window.ReanGitUtil?.isLabComplete?.(lab.id));
    if (codespaces) {
      codespaces.href =
        window.ReanGitUtil?.codespacesLabUrl?.(next?.id || labs[0]?.id) ||
        "https://codespaces.new/bunsalcoder/rean-git?quickstart=1";
    }
    if (!link) return;
    if (!next) {
      link.hidden = true;
      return;
    }
    const title = labTitle(i18n, next.id);
    const hasTitle = Boolean(title);
    const labelTitle = hasTitle ? title : next.id;
    const isFirst = labs[0]?.id === next.id;
    link.hidden = false;
    link.href = `./lab.html?id=${encodeURIComponent(next.id)}`;
    link.textContent = i18n?.t?.(isFirst ? "home.firstLab" : "home.nextLab", {
      title: labelTitle,
    }) || labelTitle;
  }

  function wireResetProgress() {
    const btn = document.querySelector("[data-reset-progress]");
    if (!btn || btn.dataset.wired === "true") return;
    btn.dataset.wired = "true";
    btn.addEventListener("click", async () => {
      const i18n = window.ReanGitI18n;
      const message = i18n?.t?.("home.resetConfirm") || "Clear your learning progress on this device?";
      if (!(await askConfirm(message))) return;
      window.ReanGitUtil?.resetProgress?.();
      paintHomeResume();
      paintHomeProgress();
      paintFirstLabCta();
      paintLabsPageProgress();
    });
  }

  function downloadProgressFile() {
    window.ReanGitUtil?.downloadProgressExport?.();
  }

  function refreshProgressViews() {
    paintHomeResume();
    paintHomeProgress();
    paintFirstLabCta();
    paintLabsPageProgress();
  }

  function wireProgressBackup() {
    const exportBtns = document.querySelectorAll("[data-export-progress]");
    const importBtns = document.querySelectorAll("[data-import-progress]");
    const fileInput = document.querySelector("[data-import-progress-file]");
    if (!fileInput || fileInput.dataset.wired === "true") return;
    fileInput.dataset.wired = "true";

    exportBtns.forEach((btn) => {
      if (btn.dataset.wired === "true") return;
      btn.dataset.wired = "true";
      btn.addEventListener("click", () => downloadProgressFile());
    });

    importBtns.forEach((btn) => {
      if (btn.dataset.wired === "true") return;
      btn.dataset.wired = "true";
      btn.addEventListener("click", () => {
        fileInput.value = "";
        fileInput.click();
      });
    });

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const i18n = window.ReanGitI18n;
      const message =
        i18n?.t?.("home.importConfirm") ||
        "Replace progress on this device with the imported file?";
      if (!(await askConfirm(message))) {
        fileInput.value = "";
        return;
      }
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        window.ReanGitUtil?.importProgress?.(payload);
        refreshProgressViews();
      } catch {
        await showAlert(i18n?.t?.("home.importFailed") || "Could not import that progress file.");
      } finally {
        fileInput.value = "";
      }
    });
  }

  const mount = async () => {
    try {
      await window.ReanGitI18n?.ready;
      await window.ReanGitCatalog?.ready;
      window.ReanGitCatalog?.mountLists?.();
    } catch {
      /* catalog missing — leave skeletons / empty lists */
    }
    reveal(".method-step", { stagger: 90 });
    typeTerminal();
    paintHomeResume();
    paintHomeProgress();
    paintLabsPageProgress();
    paintHomeCounts();
    paintCloneCta();
    paintFirstLabCta();
    wireResetProgress();
    wireProgressBackup();
  };

  window.ReanGitHome = { mount };
  window.ReanGitI18n?.ready?.then(() => {
    paintHomeResume();
    paintHomeProgress();
    paintLabsPageProgress();
    paintHomeCounts();
    paintCloneCta();
    paintFirstLabCta();
  });
  window.ReanGitI18n?.onChange?.(() => {
    paintHomeResume();
    paintHomeProgress();
    paintLabsPageProgress();
    paintHomeCounts();
    paintCloneCta();
    paintFirstLabCta();
  });

  window.addEventListener("rean-git:lab-progress", () => {
    paintHomeResume();
    paintHomeProgress();
    paintFirstLabCta();
    paintLabsPageProgress();
  });
  window.addEventListener("rean-git:chapter-progress", () => {
    paintHomeResume();
    paintHomeProgress();
    paintFirstLabCta();
  });

  const start = () => {
    if (window.__reanGitDeferHomeMount) return;
    mount();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
