/* Chapter & lab markdown reader — rean-git */
(() => {
function t(key, vars) {
  return window.ReanGitI18n?.t?.(key, vars) ?? key;
}

function getLabMeta() {
  return window.ReanGitCatalog?.getLabs?.() || [];
}

function labMinutesForLevel(level) {
  if (level === "beginner") return 15;
  if (level === "intermediate") return 25;
  if (level === "advanced") return 40;
  return 20;
}

function getLabs() {
  return getLabMeta().map((lab) => ({
    id: lab.id,
    title: t(`labs.${lab.id}.title`),
    level: t(`levels.${lab.level}`),
    levelId: lab.level,
    minutes: labMinutesForLevel(lab.level),
    chapter: lab.chapter,
    verifyManual: Boolean(lab.verifyManual),
  }));
}

function numberedLabTitle(id, title) {
  const name = title && title !== `labs.${id}.title` ? title : id;
  return window.ReanGitUtil?.labDisplayTitle?.(id, name) || name;
}

function numberedChapterTitle(id, title) {
  const name = title && title !== `chapters.${id}` ? title : "";
  if (!name) return title || "";
  return window.ReanGitUtil?.chapterDisplayTitle?.(id, name) || name;
}

function readingMinutes(text) {
  const words = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (!words) return 1;
  const locale = window.ReanGitI18n?.getLocale?.() || "en";
  const wpm = locale === "km" ? 140 : 200;
  return Math.max(1, Math.round(words / wpm));
}

function slugifyHeading(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u1780-\u17ff\s-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "section";
}

function ensureHeadingIds(root) {
  const used = new Set(
    [...root.querySelectorAll("[id]")].map((el) => el.id).filter(Boolean)
  );
  root.querySelectorAll("h2, h3").forEach((heading) => {
    if (heading.id) {
      used.add(heading.id);
      return;
    }
    const base = slugifyHeading(heading.textContent);
    let id = base;
    let n = 2;
    while (used.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    used.add(id);
    heading.id = id;
  });
}

function paintContentMeta(text) {
  const el = document.querySelector("[data-content-meta]");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = text;
}

function paintChapterToc(bodyEl) {
  const toc = document.querySelector("[data-chapter-toc]");
  if (!toc || !bodyEl) return;
  ensureHeadingIds(bodyEl);
  // Handbook chapters use ### sections (h3); keep h2 for any top-level leftovers.
  const headings = [...bodyEl.querySelectorAll("h2, h3")].filter((heading) => heading.id);
  if (headings.length < 2) {
    toc.hidden = true;
    toc.replaceChildren();
    return;
  }
  toc.hidden = false;
  toc.setAttribute("aria-label", t("learn.onThisPage"));
  toc.innerHTML = `
    <p class="chapter-toc-label">${escapeHtml(t("learn.onThisPage"))}</p>
    <ol>
      ${headings
        .map(
          (heading) =>
            `<li><a href="#${escapeHtml(heading.id)}">${escapeHtml(heading.textContent.trim())}</a></li>`
        )
        .join("")}
    </ol>
  `;
}

function paintMissingContent({ title, bodyHtml, clearRelated }) {
  const titleEl = document.querySelector("[data-chapter-title], [data-lab-title]");
  const progressEl = document.querySelector("[data-progress]");
  const pagerEl = document.querySelector("[data-pager]");
  const bodyEl = document.querySelector("[data-chapter-body], [data-lab-body]");
  if (titleEl) titleEl.textContent = title;
  if (progressEl) {
    progressEl.hidden = true;
    progressEl.textContent = "";
  }
  paintContentMeta("");
  document.querySelector("[data-chapter-toc]")?.replaceChildren();
  const toc = document.querySelector("[data-chapter-toc]");
  if (toc) toc.hidden = true;
  document.title = `${title} — rean-git`;
  if (clearRelated) {
    paintRelatedChapter(null);
    const relatedLab = document.querySelector("[data-related-lab]");
    if (relatedLab) {
      relatedLab.hidden = true;
      relatedLab.replaceChildren();
    }
    paintUpNext(null);
    paintMarkDone(null);
  }
  if (pagerEl) pagerEl.innerHTML = "";
  if (bodyEl) bodyEl.innerHTML = bodyHtml;
}

function getParam(name) {
  return new URLSearchParams(location.search).get(name);
}

function getRouteId(queryKey) {
  const raw = getParam(queryKey);
  if (!raw) return raw;
  if (queryKey === "id" && window.ReanGitCatalog?.resolveLabId) {
    return window.ReanGitCatalog.resolveLabId(raw);
  }
  return raw;
}

function chapterHref(id) {
  return `./learn.html?c=${encodeURIComponent(id)}`;
}

function labHref(id) {
  return `./lab.html?id=${encodeURIComponent(id)}`;
}

function splitGuide(markdown) {
  const parsed = window.ReanGitUtil?.parseGuideChapters?.(markdown) || [];
  const rewrite = window.ReanGitUtil?.rewriteChapterAnchors || ((md) => md);
  return parsed.map((chapter) => {
    const localized = t(`chapters.${chapter.id}`);
    return {
      id: chapter.id,
      title:
        localized && localized !== `chapters.${chapter.id}`
          ? localized
          : chapter.title,
      body: rewrite(String(chapter.body || "").trim()),
    };
  });
}

const FIGURES = {
  trees: `<svg viewBox="0 0 560 112" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <rect x="16" y="36" width="148" height="52" rx="8"></rect>
        <rect x="206" y="36" width="148" height="52" rx="8"></rect>
        <rect class="fig-line" x="396" y="36" width="148" height="52" rx="8"></rect>
        <path d="M164 62h42M354 62h42"></path>
      </g>
      <path fill="currentColor" d="M198 62l-8-5v10zM388 62l-8-5v10z"></path>
      <text x="90" y="67" text-anchor="middle">working tree</text>
      <text x="280" y="67" text-anchor="middle">staging</text>
      <text x="470" y="67" text-anchor="middle">commit</text>
    </svg>`,
  history: `<svg viewBox="0 0 560 168" aria-hidden="true">
      <text x="8" y="18">merge</text>
      <text x="8" y="102">rebase</text>
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M78 36h250"></path>
        <path class="fig-line" d="M168 36c28 0 36-22 64-22h70"></path>
        <path d="M302 14c28 0 36 22 58 22h40"></path>
      </g>
      <g fill="currentColor">
        <circle cx="110" cy="36" r="5"></circle>
        <circle cx="168" cy="36" r="5"></circle>
        <circle cx="232" cy="14" r="5"></circle>
        <circle cx="302" cy="14" r="5"></circle>
        <circle cx="400" cy="36" r="5"></circle>
      </g>
      <text x="392" y="58">M</text>
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M78 120h360"></path>
      </g>
      <g fill="currentColor">
        <circle cx="110" cy="120" r="5"></circle>
        <circle cx="180" cy="120" r="5"></circle>
        <circle cx="250" cy="120" r="5"></circle>
      </g>
      <g class="fig-dot">
        <circle cx="330" cy="120" r="5"></circle>
        <circle cx="410" cy="120" r="5"></circle>
      </g>
      <text x="242" y="142">main</text>
      <text x="318" y="142">yours</text>
    </svg>`,
  detached: `<svg viewBox="0 0 560 120" aria-hidden="true">
      <path fill="none" stroke="currentColor" stroke-width="1.6" d="M48 64h360"></path>
      <g fill="currentColor">
        <circle cx="80" cy="64" r="5"></circle>
        <circle cx="200" cy="64" r="5"></circle>
      </g>
      <circle class="fig-line" cx="360" cy="64" r="8" fill="none" stroke-width="1.6" stroke-dasharray="3 3"></circle>
      <circle class="fig-dot" cx="360" cy="64" r="5"></circle>
      <text x="200" y="96" text-anchor="middle">main</text>
      <text x="360" y="28" text-anchor="middle">HEAD</text>
      <text x="360" y="96" text-anchor="middle">no branch</text>
    </svg>`,
};

function enhanceFigures(root) {
  root.querySelectorAll("pre code").forEach((code) => {
    const match = /(?:^|\s)language-figure-([a-z]+)(?:\s|$)/.exec(code.className || "");
    if (!match || !FIGURES[match[1]]) return;
    const pre = code.closest("pre");
    if (!pre) return;
    const figure = document.createElement("figure");
    figure.className = "git-figure";
    figure.innerHTML = FIGURES[match[1]];
    const caption = document.createElement("figcaption");
    caption.textContent = t(`figures.${match[1]}`);
    figure.appendChild(caption);
    pre.replaceWith(figure);
  });
}

function enhanceCodeBlocks(root) {
  root.querySelectorAll("pre").forEach((pre) => {
    if (pre.closest(".code-block")) return;

    const wrap = document.createElement("div");
    wrap.className = "code-block";
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.textContent = t("ui.copy");
    btn.addEventListener("click", async () => {
      const text = pre.querySelector("code")?.textContent || pre.textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = t("ui.copied");
        window.ReanGitA11y?.announce?.(t("a11y.copied"));
      } catch {
        btn.textContent = t("ui.failed");
        window.ReanGitA11y?.announce?.(t("ui.failed"));
      }
      setTimeout(() => {
        btn.textContent = t("ui.copy");
      }, 1400);
    });
    wrap.appendChild(btn);
  });
}

function checklistStorageKey(scopeId) {
  const page = document.body.getAttribute("data-page");
  if (page === "lab") {
    const id = scopeId || getRouteId("id") || "";
    return id ? `rean-git:checklist:lab:${id}` : null;
  }
  if (page === "learn") {
    const id = scopeId || getParam("c") || "";
    return id ? `rean-git:checklist:learn:${id}` : null;
  }
  return `rean-git:checklist:${location.pathname}`;
}

function readChecklistState(scopeId) {
  try {
    const key = checklistStorageKey(scopeId);
    if (!key) return {};
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeChecklistState(state, scopeId) {
  try {
    const key = checklistStorageKey(scopeId);
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    /* private mode / quota — ignore */
  }
}

function scrollStorageKey(kind, id) {
  if (!id || (kind !== "learn" && kind !== "lab")) return null;
  return `rean-git:scroll:${kind}:${id}`;
}

function readScrollY(kind, id) {
  try {
    const key = scrollStorageKey(kind, id);
    if (!key) return null;
    const raw = sessionStorage.getItem(key);
    if (raw == null || raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

function writeScrollY(kind, id, y) {
  try {
    const key = scrollStorageKey(kind, id);
    if (!key) return;
    sessionStorage.setItem(key, String(Math.max(0, Math.round(y || 0))));
  } catch {
    /* private mode / quota — ignore */
  }
}

function saveActiveScroll(kind, id) {
  if (!id) return;
  writeScrollY(kind, id, window.scrollY || window.pageYOffset || 0);
}

function scrollToContentHash() {
  const raw = String(location.hash || "").replace(/^#/, "");
  if (!raw) return false;
  const body = document.querySelector("[data-chapter-body], [data-lab-body]");
  if (body) ensureHeadingIds(body);
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    /* keep raw */
  }
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior: "auto", block: "start" });
  return true;
}

function restoreScrollPosition(kind, id) {
  if (scrollToContentHash()) return;
  const y = readScrollY(kind, id);
  window.scrollTo({ top: y == null ? 0 : y, behavior: "auto" });
}

function wireScrollPersistence(kind, getId, signal) {
  let timer = 0;
  const onScroll = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const id = getId?.();
      if (id) writeScrollY(kind, id, window.scrollY || window.pageYOffset || 0);
    }, 120);
  };
  window.addEventListener("scroll", onScroll, { passive: true, signal });
  signal?.addEventListener("abort", () => window.clearTimeout(timer));
}

function verifyDraftKey(labId) {
  return labId ? `rean-git:verify-draft:lab:${labId}` : null;
}

function readVerifyDraft(labId) {
  const key = verifyDraftKey(labId);
  if (!key) return "";
  return window.ReanGitUtil?.readStorageItem?.(key) || "";
}

function writeVerifyDraft(labId, value) {
  const key = verifyDraftKey(labId);
  if (!key) return;
  if (!String(value || "").trim()) {
    clearVerifyDraft(labId);
    return;
  }
  window.ReanGitUtil?.writeStorageItem?.(key, value);
}

function clearVerifyDraft(labId) {
  const key = verifyDraftKey(labId);
  if (!key) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* private mode / quota — ignore */
  }
}

/** Move ticks written under the empty-id key (pre-canonicalize) onto the real scope. */
function migrateOrphanChecklist(scopeId) {
  if (!scopeId) return;
  const page = document.body.getAttribute("data-page");
  if (page !== "lab" && page !== "learn") return;
  const emptyKey = `rean-git:checklist:${page}:`;
  const targetKey = checklistStorageKey(scopeId);
  if (!targetKey) return;
  try {
    const orphan = localStorage.getItem(emptyKey);
    if (!orphan) return;
    if (!localStorage.getItem(targetKey)) {
      localStorage.setItem(targetKey, orphan);
    }
    localStorage.removeItem(emptyKey);
  } catch {
    /* private mode / quota — ignore */
  }
}

function readLastChapter(chapters) {
  const saved = window.ReanGitUtil?.readStorageItem?.(window.ReanGitUtil.LAST_CHAPTER_KEY);
  if (!saved) return null;
  return chapters.some((c) => c.id === saved) ? saved : null;
}

function writeLastChapter(id) {
  window.ReanGitUtil?.writeStorageItem?.(window.ReanGitUtil.LAST_CHAPTER_KEY, id);
}

function readLastLab() {
  const saved = window.ReanGitUtil?.readStorageItem?.(window.ReanGitUtil.LAST_LAB_KEY);
  if (!saved) return null;
  return getLabMeta().some((l) => l.id === saved) ? saved : null;
}

function writeLastLab(id) {
  window.ReanGitUtil?.writeStorageItem?.(window.ReanGitUtil.LAST_LAB_KEY, id);
}

function resolveRouteOrResume(queryKey, savedId, fallbackId) {
  const resolve = window.ReanGitUtil?.resolveRouteOrResume;
  if (typeof resolve === "function") {
    return resolve(getRouteId(queryKey), savedId, fallbackId);
  }
  const routed = getRouteId(queryKey);
  if (routed) return { id: routed, fromRoute: true };
  if (savedId) return { id: savedId, fromRoute: false };
  return { id: fallbackId, fromRoute: false };
}

function enhanceCheckboxes(root, scopeId) {
  const boxes = root.querySelectorAll('input[type="checkbox"]');
  if (!boxes.length) return;

  migrateOrphanChecklist(scopeId);
  const saved = readChecklistState(scopeId);
  const page = document.body.getAttribute("data-page");

  boxes.forEach((input, index) => {
    const item = input.closest("li") || input.parentElement;
    if (item) {
      item.classList.add("task-list-item");
      item.parentElement?.classList.add("contains-task-list");
    }

    const key = String(index);
    input.disabled = false;
    input.removeAttribute("disabled");
    if (!input.getAttribute("aria-label") && !input.getAttribute("aria-labelledby")) {
      const labelText = (item?.textContent || "").replace(/\s+/g, " ").trim();
      if (labelText) input.setAttribute("aria-label", labelText);
    }

    if (Object.prototype.hasOwnProperty.call(saved, key)) {
      input.checked = Boolean(saved[key]);
    }

    input.addEventListener("change", () => {
      const next = readChecklistState(scopeId);
      next[key] = input.checked;
      writeChecklistState(next, scopeId);
      item?.classList.toggle("is-checked", input.checked);
      if (page === "lab") syncLabChecklistProgress(scopeId);
      else if (page === "learn") syncChapterChecklistProgress(root, scopeId);
    });

    item?.classList.toggle("is-checked", input.checked);
  });

  if (page === "lab") syncLabChecklistProgress(scopeId);
  else if (page === "learn") syncChapterChecklistProgress(root, scopeId);
}

function paintChecklistProgress(root, checked, total) {
  if (!root || total < 1) return;
  let meter = root.querySelector("[data-checklist-progress]");
  if (!meter) {
    meter = document.createElement("p");
    meter.className = "checklist-progress";
    meter.setAttribute("data-checklist-progress", "");
    root.insertBefore(meter, root.firstChild);
  }
  meter.textContent = t("learn.checklistProgress", {
    checked: String(checked),
    total: String(total),
  });
  meter.hidden = false;
}

function syncChapterChecklistProgress(root, chapterId) {
  if (document.body.getAttribute("data-page") !== "learn") return;
  const id = chapterId || getParam("c");
  if (!id || !root) return;
  const boxes = root.querySelectorAll('input[type="checkbox"]');
  if (!boxes.length) return;
  const checked = [...boxes].filter((el) => el.checked).length;
  const total = boxes.length;
  paintChecklistProgress(root, checked, total);
  if (checked === total) {
    window.ReanGitUtil?.recordChapterComplete?.(id, true);
    paintMarkDone(id);
  }
}

function currentLabId() {
  if (document.body.getAttribute("data-page") !== "lab") return null;
  return getRouteId("id");
}

function syncLabChecklistProgress(labId) {
  const id = labId || currentLabId();
  if (!id || !window.ReanGitUtil?.recordLabChecklist) return;
  const boxes = document.querySelectorAll('[data-lab-body] input[type="checkbox"]');
  if (!boxes.length) return;
  const checked = [...boxes].filter((el) => el.checked).length;
  const total = boxes.length;
  window.ReanGitUtil.recordLabChecklist(id, checked, total);
  const wrap = document.querySelector(".lab-verify");
  if (wrap) paintVerifyFollowUp(wrap, id);
}

function markLabChecklistsDone() {
  const root = document.querySelector("[data-lab-body]");
  if (!root) return false;
  const boxes = root.querySelectorAll('input[type="checkbox"]');
  if (!boxes.length) return false;
  boxes.forEach((input) => {
    if (input.checked) return;
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  return true;
}

function syncVerifyMarkReady(wrap, labId) {
  if (!wrap || !labId) return false;
  const lab = getLabs().find((item) => item.id === labId);
  const markBtn = wrap.querySelector("[data-verify-passed]");
  const paste = wrap.querySelector("[data-verify-output]");
  const status = wrap.querySelector("[data-verify-status]");
  const manualBox = wrap.querySelector("[data-verify-manual-confirm]");
  const output = paste?.value || "";
  const passed = Boolean(window.ReanGitUtil?.looksLikePassedVerify?.(output, labId));
  const manualOk = !lab?.verifyManual || Boolean(manualBox?.checked);

  if (status) {
    if (!output.trim()) {
      status.hidden = true;
      status.textContent = "";
      status.className = "lab-verify-status";
    } else if (passed) {
      status.hidden = false;
      status.className = "lab-verify-status is-ok";
      status.textContent = t("lab.verifyOutputOk");
    } else {
      status.hidden = false;
      status.className = "lab-verify-status is-bad";
      status.textContent = t("lab.verifyOutputBad");
    }
  }

  if (markBtn) {
    const ready = passed && manualOk;
    markBtn.disabled = !ready;
    markBtn.setAttribute("aria-disabled", ready ? "false" : "true");
  }
  return passed && manualOk;
}

function paintVerifyFollowUp(wrap, labId) {
  if (!wrap || !labId) return;
  const done = Boolean(window.ReanGitUtil?.isLabComplete?.(labId));
  const passCopy = wrap.querySelector(".lab-verify-pass");
  const actions = wrap.querySelector(".lab-verify-actions");
  const markBtn = wrap.querySelector("[data-verify-passed]");
  const pasteBlock = wrap.querySelector("[data-verify-paste]");
  const practice = wrap.querySelector("[data-lab-practice]");
  let nextWrap = wrap.querySelector("[data-verify-next]");

  if (!done) {
    if (passCopy) {
      passCopy.hidden = false;
      passCopy.textContent = t("lab.verifyPass");
    }
    if (markBtn) markBtn.hidden = false;
    if (pasteBlock) pasteBlock.hidden = false;
    if (practice) practice.hidden = false;
    if (nextWrap) nextWrap.hidden = true;
    syncVerifyMarkReady(wrap, labId);
    return;
  }

  if (passCopy) {
    passCopy.hidden = false;
    passCopy.textContent = t("lab.verifyDone");
  }
  if (markBtn) markBtn.hidden = true;
  if (pasteBlock) pasteBlock.hidden = true;
  if (practice) practice.hidden = true;

  if (!nextWrap) {
    nextWrap = document.createElement("div");
    nextWrap.className = "lab-verify-next";
    nextWrap.setAttribute("data-verify-next", "");
    (actions || wrap).appendChild(nextWrap);
  }

  const labs = getLabs();
  const index = labs.findIndex((lab) => lab.id === labId);
  const nextLab = index >= 0 ? labs.slice(index + 1).find((lab) => lab) : null;
  const parts = [`<p class="lab-verify-next-label">${escapeHtml(t("lab.verifyNext"))}</p>`];

  if (nextLab) {
    const title = numberedLabTitle(nextLab.id, t(`labs.${nextLab.id}.title`));
    parts.push(
      `<p class="lab-verify-next-actions"><a class="btn btn-primary" href="${labHref(nextLab.id)}">${escapeHtml(
        t("home.nextLab", { title })
      )}</a></p>`
    );
    if (nextLab.chapter) {
      const chapterTitle = numberedChapterTitle(
        nextLab.chapter,
        t(`chapters.${nextLab.chapter}`)
      );
      if (chapterTitle && chapterTitle !== `chapters.${nextLab.chapter}`) {
        parts.push(
          `<p class="lab-verify-next-actions"><a class="btn btn-ghost" href="./learn.html?c=${encodeURIComponent(
            nextLab.chapter
          )}">${escapeHtml(t("lab.relatedChapter", { title: chapterTitle }))}</a></p>`
        );
      }
    }
  } else {
    const cheatHref =
      window.ReanGitCatalog?.cheatSheetHref?.() || "./learn.html?c=26";
    parts.push(
      `<p class="lab-verify-next-actions"><a class="btn btn-primary" href="${cheatHref}" data-cheat-sheet>${escapeHtml(
        t("home.pathCompleteCheatSheet")
      )}</a></p>`
    );
  }

  nextWrap.innerHTML = parts.join("");
  nextWrap.hidden = false;
}

function nextOfflineLab(labs, fromId) {
  const start = labs.findIndex((item) => item.id === fromId);
  if (start < 0) return null;
  for (let i = start + 1; i < labs.length; i += 1) {
    if (!labs[i].verifyManual) return labs[i];
  }
  return null;
}

function prependGithubDeferNote(target, lab, labs) {
  if (!target || !lab?.verifyManual) return;
  const offline = nextOfflineLab(labs, lab.id);
  if (!offline) return;
  const offlineTitle = numberedLabTitle(offline.id, offline.title);
  const note = document.createElement("aside");
  note.className = "lab-github-defer";
  note.setAttribute("data-lab-github-defer", "");
  note.innerHTML = `
    <p class="lab-github-defer-title">${escapeHtml(t("lab.githubDeferTitle"))}</p>
    <p>${escapeHtml(t("lab.githubDeferBody", { title: offlineTitle }))}</p>
    <p class="lab-github-defer-actions">
      <a class="btn btn-ghost" href="${labHref(offline.id)}" data-lab-id="${escapeHtml(offline.id)}">${escapeHtml(
        t("lab.githubDeferCta", { title: offlineTitle })
      )}</a>
    </p>
  `;
  target.insertAdjacentElement("afterbegin", note);
}

function appendVerifyHint(target, labId) {
  if (!target || !labId) return;
  const lab = getLabs().find((item) => item.id === labId);
  const wrap = document.createElement("aside");
  wrap.className = "lab-verify";
  const codespacesUrl =
    window.ReanGitUtil?.codespacesLabUrl?.(labId) ||
    `https://codespaces.new/bunsalcoder/rean-git/tree/main/labs/${encodeURIComponent(labId)}?quickstart=1`;
  const scopeLabel = lab?.verifyManual ? t("lab.verifyScopeMixed") : t("lab.verifyScopeLocal");
  const manualNote = lab?.verifyManual
    ? `<p class="lab-verify-manual">${escapeHtml(t("lab.verifyManualNote"))}</p>
    <label class="lab-verify-manual-confirm">
      <input type="checkbox" data-verify-manual-confirm />
      <span>${escapeHtml(t("lab.verifyManualConfirm"))}</span>
    </label>`
    : "";
  wrap.innerHTML = `
    <p class="lab-verify-title">${escapeHtml(t("lab.verifyTitle"))}</p>
    <p class="lab-verify-scope">${escapeHtml(scopeLabel)}</p>
    <p class="lab-practice" data-lab-practice>
      <a class="btn btn-ghost" href="${escapeHtml(codespacesUrl)}" target="_blank" rel="noopener noreferrer" data-codespaces-lab>${escapeHtml(
        t("lab.openCodespaces")
      )}</a>
      <span class="lab-practice-hint">${escapeHtml(t("lab.codespacesHint"))}</span>
    </p>
    <p>${escapeHtml(t("lab.verifyBody"))}</p>
    <pre><code>cd labs/${escapeHtml(labId)}
./verify.sh</code></pre>
    <div class="lab-verify-paste" data-verify-paste>
      <label class="lab-verify-paste-label" for="verify-output-${escapeHtml(labId)}">${escapeHtml(
        t("lab.verifyPasteLabel")
      )}</label>
      <textarea
        id="verify-output-${escapeHtml(labId)}"
        class="lab-verify-output"
        data-verify-output
        rows="5"
        spellcheck="false"
        autocomplete="off"
        placeholder="${escapeHtml(t("lab.verifyPastePlaceholder"))}"
      ></textarea>
      <p class="lab-verify-status" data-verify-status hidden role="status" aria-live="polite"></p>
    </div>
    <p class="lab-verify-pass">${escapeHtml(t("lab.verifyPass"))}</p>
    ${manualNote}
    <p class="lab-verify-actions">
      <button type="button" class="btn btn-primary" data-verify-passed disabled aria-disabled="true">${escapeHtml(
        t("lab.verifyPassed")
      )}</button>
    </p>
  `;
  target.appendChild(wrap);
  enhanceCodeBlocks(wrap);
  window.ReanGitA11y?.enhanceExternalLinks?.(wrap);

  const paste = wrap.querySelector("[data-verify-output]");
  if (paste) {
    const draft = readVerifyDraft(labId);
    if (draft) paste.value = draft;
    let draftTimer = 0;
    paste.addEventListener("input", () => {
      window.clearTimeout(draftTimer);
      draftTimer = window.setTimeout(() => writeVerifyDraft(labId, paste.value), 200);
      syncVerifyMarkReady(wrap, labId);
    });
  }
  wrap.querySelector("[data-verify-manual-confirm]")?.addEventListener("change", () => {
    syncVerifyMarkReady(wrap, labId);
  });
  wrap.querySelector("[data-verify-passed]")?.addEventListener("click", () => {
    if (!syncVerifyMarkReady(wrap, labId)) return;
    markLabChecklistsDone();
    clearVerifyDraft(labId);
    paintVerifyFollowUp(wrap, labId);
    window.ReanGitA11y?.announce?.(t("lab.verifyDone"));
  });
  paintVerifyFollowUp(wrap, labId);
}

function labNavItem(lab) {
  const done = window.ReanGitUtil?.isLabComplete?.(lab.id);
  const doneBadge = done
    ? `<span class="side-done">${escapeHtml(t("ui.done"))}</span>`
    : "";
  const n = window.ReanGitUtil?.labFolderNum?.(lab.id) || "";
  const num = n ? `<small class="side-num">${escapeHtml(n)}</small>` : "";
  return `<li${done ? ' class="is-complete"' : ""}><a href="${labHref(lab.id)}" data-lab-id="${lab.id}"${done ? ' class="is-complete"' : ""}>${doneBadge}${num}${escapeHtml(lab.title)}<br><span class="side-level">${escapeHtml(lab.level)}</span></a></li>`;
}

function paintNavDone(link, done) {
  link.classList.toggle("is-complete", done);
  link.closest("li")?.classList.toggle("is-complete", done);
  let badge = link.querySelector(".side-done");
  if (done && !badge) {
    badge = document.createElement("span");
    badge.className = "side-done";
    badge.textContent = t("ui.done");
    link.prepend(badge);
  } else if (!done && badge) {
    badge.remove();
  }
}

function paintLabNavCompletion(navEl) {
  if (!navEl) return;
  navEl.querySelectorAll("a[data-lab-id]").forEach((link) => {
    paintNavDone(link, window.ReanGitUtil?.isLabComplete?.(link.dataset.labId));
  });
}

function paintChapterNavCompletion(navEl) {
  if (!navEl) return;
  navEl.querySelectorAll("a[data-chapter-id]").forEach((link) => {
    paintNavDone(link, window.ReanGitUtil?.isChapterComplete?.(link.dataset.chapterId));
  });
}

function paintRelatedChapter(lab) {
  const el = document.querySelector("[data-related-chapter]");
  if (!el) return;
  if (!lab?.chapter) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  const title = t(`chapters.${lab.chapter}`);
  const displayTitle =
    title && title !== `chapters.${lab.chapter}`
      ? window.ReanGitUtil?.chapterDisplayTitle?.(lab.chapter, title) || title
      : "";
  const label = displayTitle
    ? t("lab.relatedChapter", { title: displayTitle })
    : t("lab.relatedChapterFallback");
  el.hidden = false;
  el.innerHTML = `<a href="${chapterHref(lab.chapter)}">${escapeHtml(label)}</a>`;
}

function paintRelatedLab(chapterId) {
  const el = document.querySelector("[data-related-lab]");
  if (!el) return;
  const lab = window.ReanGitCatalog?.getLabForChapter?.(chapterId);
  if (!lab) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  const title = t(`labs.${lab.id}.title`);
  const displayTitle =
    title && title !== `labs.${lab.id}.title`
      ? window.ReanGitUtil?.labDisplayTitle?.(lab.id, title) || title
      : "";
  const label = displayTitle
    ? t("learn.relatedLab", { title: displayTitle })
    : t("learn.relatedLabFallback");
  el.hidden = false;
  el.innerHTML = `<a href="${labHref(lab.id)}" data-lab-id="${escapeHtml(lab.id)}">${escapeHtml(label)}</a>`;
}

function paintUpNext(chapterId) {
  const el = document.querySelector("[data-up-next]");
  if (!el) return;
  if (!chapterId) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  const lab = window.ReanGitCatalog?.getLabForChapter?.(chapterId);
  if (!lab) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  const titleKey = `labs.${lab.id}.title`;
  const title = t(titleKey);
  const named = title && title !== titleKey ? title : lab.id;
  const displayTitle = window.ReanGitUtil?.labDisplayTitle?.(lab.id, named) || named;
  el.hidden = false;
  el.innerHTML = `
    <div class="up-next-copy">
      <p class="up-next-label">${escapeHtml(t("learn.upNext"))}</p>
      <p class="up-next-title">${escapeHtml(displayTitle)}</p>
    </div>
    <a class="btn btn-primary" href="${labHref(lab.id)}" data-lab-id="${escapeHtml(lab.id)}">${escapeHtml(
      t("learn.upNextCta")
    )}</a>
  `;
}

function paintMarkDone(chapterId) {
  const btn = document.querySelector("[data-mark-done]");
  if (!btn) return;
  if (!chapterId) {
    btn.hidden = true;
    return;
  }
  const done = window.ReanGitUtil?.isChapterComplete?.(chapterId);
  btn.hidden = false;
  btn.setAttribute("aria-pressed", String(Boolean(done)));
  btn.textContent = done ? t("learn.markedDone") : t("learn.markDone");
}

async function loadLocalizedContent(relativePath) {
  return window.ReanGitUtil.loadLocalizedMarkdown(relativePath);
}

async function fetchLabMarkdown(id) {
  return window.ReanGitUtil.loadLocalizedMarkdown(`labs/${id}.md`);
}

function prefetchLabMarkdown(id) {
  if (!id || window.ReanGitUtil.peekLocalizedMarkdown(`labs/${id}.md`) != null) return;
  fetchLabMarkdown(id).catch(() => {});
}

function prefetchAdjacentLabMarkdown(labIds, index) {
  if (index > 0) prefetchLabMarkdown(labIds[index - 1]);
  if (index + 1 < labIds.length) prefetchLabMarkdown(labIds[index + 1]);
}

function sanitizeMarkdownHtml(html) {
  if (!window.DOMPurify) return null;
  // Task-list checkboxes from GFM need <input type="checkbox">.
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ["input"],
    ADD_ATTR: ["checked", "disabled", "type"],
  });
}

function renderMarkdown(target, md, scopeId) {
  if (!window.marked) {
    target.innerHTML = `<pre>${escapeHtml(md)}</pre>`;
    return;
  }

  marked.setOptions({
    gfm: true,
    breaks: false,
  });

  const safe = sanitizeMarkdownHtml(marked.parse(md));
  if (safe == null) {
    target.innerHTML = `<pre>${escapeHtml(md)}</pre>`;
    return;
  }

  target.innerHTML = safe;
  enhanceFigures(target);
  enhanceCodeBlocks(target);
  enhanceCheckboxes(target, scopeId);
  window.ReanGitA11y?.enhanceExternalLinks?.(target);
}

function escapeHtml(text) {
  return window.ReanGitUtil.escapeHtml(text);
}

function isPlainClick(event) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function isTypingTarget(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  return Boolean(el.closest("input, textarea, select, [contenteditable='true']"));
}

function searchModalOpen() {
  const modal = document.querySelector("[data-search-modal]");
  return Boolean(modal && !modal.hidden);
}

function shortcutsModalOpen() {
  return Boolean(window.ReanGitA11y?.shortcutsOpen?.());
}

function setupPagerKeys(getNeighbors, goTo, signal) {
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (searchModalOpen() || shortcutsModalOpen()) return;

      const goingPrev = event.key === "ArrowLeft" || event.key === "k" || event.key === "K";
      const goingNext = event.key === "ArrowRight" || event.key === "j" || event.key === "J";
      if (!goingPrev && !goingNext) return;

      const { prev, next } = getNeighbors();
      const target = goingPrev ? prev : next;
      if (!target) return;
      event.preventDefault();
      goTo(target.id, { push: true, animate: true });
    },
    { signal }
  );
}

function setupSideSearch(navEl, signal) {
  const input = document.querySelector("[data-side-search]");
  const empty = document.querySelector("[data-side-search-empty]");
  if (!input || !navEl) return;

  const filter = () => {
    const query = input.value.trim().toLowerCase();
    let shown = 0;
    navEl.querySelectorAll(":scope > li").forEach((item) => {
      if (item.classList.contains("status")) return;
      const match = !query || (item.textContent || "").toLowerCase().includes(query);
      item.hidden = !match;
      if (match) shown += 1;
    });
    if (empty) empty.hidden = shown > 0;
  };

  input.addEventListener("input", filter, { signal });
  filter();
}

function setupSidebarToggle(signal) {
  const sidebar = document.querySelector("[data-sidebar]");
  const toggle = document.querySelector("[data-side-toggle]");
  const backdrop = document.querySelector("[data-backdrop]");
  if (!sidebar || !toggle) return { close: () => {} };

  const drawerQuery = window.matchMedia("(max-width: 900px)");
  let trap = null;

  const close = () => {
    sidebar.classList.remove("is-open");
    backdrop?.classList.remove("is-on");
    toggle.setAttribute("aria-expanded", "false");
    trap?.deactivate();
    trap = null;
  };

  const open = () => {
    sidebar.classList.add("is-open");
    backdrop?.classList.add("is-on");
    toggle.setAttribute("aria-expanded", "true");
    if (drawerQuery.matches && window.ReanGitA11y?.createFocusTrap) {
      trap = window.ReanGitA11y.createFocusTrap(sidebar);
      trap.activate();
    }
  };

  toggle.addEventListener(
    "click",
    () => {
      if (sidebar.classList.contains("is-open")) close();
      else open();
    },
    { signal }
  );
  backdrop?.addEventListener("click", close, { signal });
  sidebar.addEventListener(
    "click",
    (event) => {
      if (event.target.closest("a")) close();
    },
    { signal }
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") close();
    },
    { signal }
  );
  window.addEventListener(
    "resize",
    () => {
      if (window.matchMedia("(min-width: 901px)").matches) close();
    },
    { signal }
  );
  signal?.addEventListener("abort", close);

  return { close };
}

async function initLearnPage(signal, { animate = true } = {}) {
  const navEl = document.querySelector("[data-chapter-nav]");
  const bodyEl = document.querySelector("[data-chapter-body]");
  const titleEl = document.querySelector("[data-chapter-title]");
  const progressEl = document.querySelector("[data-progress]");
  const pagerEl = document.querySelector("[data-pager]");
  if (!navEl || !bodyEl) return null;

  setupSidebarToggle(signal);

  try {
    const raw = await loadLocalizedContent("guide.md");
    if (signal?.aborted) return null;
    const chapters = splitGuide(raw);
    if (!chapters.length) throw new Error("No chapters found");

    let currentIndex = -1;
    let transitionToken = 0;
    const paneEl = bodyEl.closest(".content-pane");
    const CHAPTER_OUT_MS = 380;
    const prefersReducedMotion = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const findChapterIndex = (id) => chapters.findIndex((c) => c.id === id);

    const setActiveNav = (id) => {
      navEl.querySelectorAll("a[data-chapter-id]").forEach((a) => {
        const active = Boolean(id) && a.dataset.chapterId === id;
        a.classList.toggle("is-active", active);
        if (active) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    };

    const renderPager = (index) => {
      if (!pagerEl) return;
      const prev = chapters[index - 1];
      const next = chapters[index + 1];
      pagerEl.innerHTML = `
        ${prev ? `<a class="pager-prev" href="${chapterHref(prev.id)}" data-chapter-id="${prev.id}"><span>${escapeHtml(t("learn.previous"))}</span>${escapeHtml(numberedChapterTitle(prev.id, prev.title))}</a>` : ""}
        ${next ? `<a class="pager-next" href="${chapterHref(next.id)}" data-chapter-id="${next.id}"><span>${escapeHtml(t("learn.next"))}</span>${escapeHtml(numberedChapterTitle(next.id, next.title))}</a>` : ""}
      `;
    };

    const clearChapterMotion = () => {
      bodyEl.classList.remove("is-leaving", "is-switching");
      paneEl?.classList.remove("is-chapter-leaving", "is-chapter-switching");
      document.body.classList.remove("is-leaving", "is-switching");
    };

    const playChapterIn = () => {
      clearChapterMotion();
      void bodyEl.offsetWidth;
      bodyEl.classList.add("is-switching");
      paneEl?.classList.add("is-chapter-switching");
      document.body.classList.add("is-switching");
    };

    const applyChapter = (chapter, index) => {
      setActiveNav(chapter.id);
      writeLastChapter(chapter.id);
      const heading = numberedChapterTitle(chapter.id, chapter.title);
      if (titleEl) titleEl.textContent = heading;
      if (progressEl) {
        const current = window.ReanGitUtil?.handbookChapterNum?.(chapter.id) || "";
        const total = chapters.filter((item) =>
          window.ReanGitUtil?.handbookChapterNum?.(item.id)
        ).length;
        if (current) {
          progressEl.hidden = false;
          progressEl.textContent = t("ui.progress", {
            current,
            total: String(total),
          });
        } else {
          progressEl.hidden = true;
          progressEl.textContent = "";
        }
      }
      paintContentMeta(
        t("learn.readingTime", { minutes: String(readingMinutes(chapter.body)) })
      );
      document.title = `${heading} — rean-git`;
      renderMarkdown(bodyEl, chapter.body, chapter.id);
      paintChapterToc(bodyEl);
      renderPager(index);
      paintMarkDone(chapter.id);
      paintRelatedLab(chapter.id);
      paintUpNext(chapter.id);
      const relatedLab = window.ReanGitCatalog?.getLabForChapter?.(chapter.id);
      if (relatedLab?.id) prefetchLabMarkdown(relatedLab.id);
      window.ReanGitI18n?.syncSeo?.();
      window.requestAnimationFrame(() => restoreScrollPosition("learn", chapter.id));
    };

    const showChapterMissing = (requestedId) => {
      currentIndex = -1;
      setActiveNav(null);
      paintMissingContent({
        title: t("learn.notFoundTitle"),
        clearRelated: true,
        bodyHtml: `<div class="error missing-route" role="status">
          <strong>${escapeHtml(t("learn.notFoundTitle"))}</strong>
          <p>${escapeHtml(t("learn.notFoundBody", { id: requestedId || "" }))}</p>
          <p class="missing-route-actions">
            <a class="btn btn-primary" href="${chapterHref(chapters[0].id)}" data-chapter-id="${chapters[0].id}">${escapeHtml(t("learn.notFoundCta"))}</a>
          </p>
        </div>`,
      });
    };

    const showChapter = async (id, { push = false, animate = true } = {}) => {
      const index = findChapterIndex(id);
      if (index < 0) {
        if (push) history.pushState({ c: id }, "", chapterHref(id));
        showChapterMissing(id);
        return;
      }
      const chapter = chapters[index];

      if (index === currentIndex) {
        if (push) history.replaceState({ c: chapter.id }, "", chapterHref(chapter.id));
        return;
      }

      const token = ++transitionToken;
      const hadChapter = currentIndex >= 0;
      if (hadChapter) saveActiveScroll("learn", chapters[currentIndex].id);
      currentIndex = index;

      if (push) {
        history.pushState({ c: chapter.id }, "", chapterHref(chapter.id));
      }

      const shouldAnimate = animate && !prefersReducedMotion();

      if (shouldAnimate && hadChapter) {
        clearChapterMotion();
        bodyEl.classList.add("is-leaving");
        paneEl?.classList.add("is-chapter-leaving");
        document.body.classList.add("is-leaving");
        await new Promise((resolve) => setTimeout(resolve, CHAPTER_OUT_MS));
        if (token !== transitionToken) return;
      }

      applyChapter(chapter, index);

      if (hadChapter) {
        window.ReanGitA11y?.focusMain?.({
          message: t("a11y.chapterLoaded", {
            title: numberedChapterTitle(chapter.id, chapter.title),
          }),
        });
      }

      if (shouldAnimate) {
        playChapterIn();
      } else {
        clearChapterMotion();
      }
    };

    navEl.innerHTML = chapters
      .map((c) => {
        const n = window.ReanGitUtil?.handbookChapterNum?.(c.id) || "";
        const done = window.ReanGitUtil?.isChapterComplete?.(c.id);
        const doneBadge = done
          ? `<span class="side-done">${escapeHtml(t("ui.done"))}</span>`
          : "";
        const num = n
          ? `<small class="side-num">${escapeHtml(n.padStart(2, "0"))}</small>`
          : "";
        return `<li${done ? ' class="is-complete"' : ""}><a href="${chapterHref(c.id)}" data-chapter-id="${c.id}"${done ? ' class="is-complete"' : ""}>${doneBadge}${num}${escapeHtml(c.title)}</a></li>`;
      })
      .join("");

    setupSideSearch(navEl, signal);
    wireScrollPersistence("learn", () => chapters[currentIndex]?.id, signal);

    const goToChapter = (id, opts) => {
      if (!id) return;
      if (currentIndex >= 0) {
        const nextIndex = findChapterIndex(id);
        if (nextIndex === currentIndex + 1) {
          window.ReanGitUtil?.recordChapterComplete?.(chapters[currentIndex].id);
        }
      }
      showChapter(id, opts);
    };

    window.addEventListener(
      "rean-git:chapter-progress",
      () => {
        paintChapterNavCompletion(navEl);
        if (currentIndex >= 0) paintMarkDone(chapters[currentIndex].id);
      },
      { signal }
    );

    const markDoneBtn = document.querySelector("[data-mark-done]");
    markDoneBtn?.addEventListener(
      "click",
      () => {
        const chapter = chapters[currentIndex];
        if (!chapter) return;
        const done = window.ReanGitUtil?.isChapterComplete?.(chapter.id);
        const nextDone = !done;
        window.ReanGitUtil?.recordChapterComplete?.(chapter.id, nextDone);
        window.ReanGitA11y?.announce?.(
          nextDone ? t("learn.markedDone") : t("learn.markedUndone")
        );
      },
      { signal }
    );

    document.querySelector("[data-print-chapter]")?.addEventListener(
      "click",
      () => {
        window.print();
      },
      { signal }
    );

    navEl.addEventListener(
      "click",
      (event) => {
        if (!isPlainClick(event)) return;
        const link = event.target.closest("a[data-chapter-id]");
        if (!link) return;
        event.preventDefault();
        goToChapter(link.dataset.chapterId, { push: true, animate: true });
      },
      { signal }
    );

    pagerEl?.addEventListener(
      "click",
      (event) => {
        if (!isPlainClick(event)) return;
        const link = event.target.closest("a[data-chapter-id]");
        if (!link) return;
        event.preventDefault();
        goToChapter(link.dataset.chapterId, { push: true, animate: true });
      },
      { signal }
    );

    setupPagerKeys(
      () => ({
        prev: chapters[currentIndex - 1],
        next: chapters[currentIndex + 1],
      }),
      goToChapter,
      signal
    );

    window.addEventListener(
      "popstate",
      () => {
        // Cross-page Back/Forward is owned by site.js soft navigation.
        const file = (location.pathname.split("/").pop() || "").split("?")[0];
        if (file !== "learn.html" || document.body.dataset.page !== "learn") return;
        showChapter(getRouteId("c") || chapters[0].id, { push: false, animate: true });
      },
      { signal }
    );

    const start = resolveRouteOrResume("c", readLastChapter(chapters), chapters[0].id);
    const startExists = Boolean(start.id && findChapterIndex(start.id) >= 0);
    const startId = startExists ? start.id : chapters[0].id;
    // Canonicalize before first paint so checklists never read/write an empty ?c= key.
    // Keep unknown ?c= in the URL so the missing-chapter state can explain it.
    if (startExists && (!start.fromRoute || getParam("c") !== startId)) {
      history.replaceState({ c: startId }, "", `${chapterHref(startId)}${location.hash || ""}`);
    }
    if (startExists) showChapter(startId, { push: false, animate });
    else showChapterMissing(start.id);

    return {
      goTo(id, opts) {
        const target = id || readLastChapter(chapters) || chapters[0].id;
        if (!id || getParam("c") !== target) {
          history.replaceState({ c: target }, "", chapterHref(target));
        }
        goToChapter(target, opts);
      },
    };
  } catch (err) {
    if (signal?.aborted) return null;
    bodyEl.innerHTML = `<div class="error"><strong>${escapeHtml(t("learn.loadError"))}</strong><br>${escapeHtml(err.message)}<br><br>${escapeHtml(t("learn.serveHint"))}</div>`;
    return null;
  }
}

async function initLabPage(signal, { animate = true } = {}) {
  const navEl = document.querySelector("[data-lab-nav]");
  const bodyEl = document.querySelector("[data-lab-body]");
  const titleEl = document.querySelector("[data-lab-title]");
  const progressEl = document.querySelector("[data-progress]");
  const pagerEl = document.querySelector("[data-pager]");
  if (!navEl || !bodyEl) return null;

  setupSidebarToggle(signal);

  await window.ReanGitCatalog?.ready;
  if (signal?.aborted) return null;

  const labs = getLabs();
  if (!labs.length) {
    bodyEl.innerHTML = `<div class="error"><strong>${escapeHtml(t("lab.loadError"))}</strong><br>${escapeHtml(t("lab.serveHint"))}</div>`;
    return null;
  }
  const labIds = labs.map((lab) => lab.id);
  let currentIndex = -1;
  let transitionToken = 0;
  const paneEl = bodyEl.closest(".content-pane");
  const LAB_OUT_MS = 380;
  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const findLabIndex = (id) => {
    const canonical = window.ReanGitCatalog?.resolveLabId?.(id) || id;
    return labs.findIndex((l) => l.id === canonical);
  };

  const setActiveNav = (id) => {
    navEl.querySelectorAll("a[data-lab-id]").forEach((a) => {
      const active = Boolean(id) && a.dataset.labId === id;
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };

  const renderPager = (index) => {
    if (!pagerEl) return;
    const prev = labs[index - 1];
    const next = labs[index + 1];
    pagerEl.innerHTML = `
      ${prev ? `<a class="pager-prev" href="${labHref(prev.id)}" data-lab-id="${prev.id}"><span>${escapeHtml(t("lab.previous"))}</span>${escapeHtml(numberedLabTitle(prev.id, prev.title))}</a>` : ""}
      ${next ? `<a class="pager-next" href="${labHref(next.id)}" data-lab-id="${next.id}"><span>${escapeHtml(t("lab.next"))}</span>${escapeHtml(numberedLabTitle(next.id, next.title))}</a>` : ""}
    `;
  };

  const clearLabMotion = () => {
    bodyEl.classList.remove("is-leaving", "is-switching");
    paneEl?.classList.remove("is-chapter-leaving", "is-chapter-switching");
    document.body.classList.remove("is-leaving", "is-switching");
  };

  const playLabIn = () => {
    clearLabMotion();
    void bodyEl.offsetWidth;
    bodyEl.classList.add("is-switching");
    paneEl?.classList.add("is-chapter-switching");
    document.body.classList.add("is-switching");
  };

  const loadLabMarkdown = (id) => fetchLabMarkdown(id);

  const wireLabPrefetch = (root) => {
    if (!root) return;
    root.addEventListener(
      "pointerenter",
      (event) => {
        const link = event.target.closest("a[data-lab-id]");
        if (!link) return;
        prefetchLabMarkdown(link.dataset.labId);
      },
      { signal, capture: true }
    );
  };

  const applyLab = async (lab, index, isStale = () => false) => {
    setActiveNav(lab.id);
    writeLastLab(lab.id);
    const heading = numberedLabTitle(lab.id, lab.title);
    if (titleEl) titleEl.textContent = heading;
    if (progressEl) {
      progressEl.hidden = false;
      progressEl.textContent = t("ui.progressLab", {
        current: window.ReanGitUtil?.labFolderNum?.(lab.id) || String(index + 1),
        level: lab.level,
      });
    }
    paintContentMeta(t("lab.estimatedTime", { minutes: String(lab.minutes) }));
    document.title = `${heading} — rean-git`;
    renderPager(index);
    paintRelatedChapter(lab);
    window.ReanGitI18n?.syncSeo?.();
    prefetchAdjacentLabMarkdown(labIds, index);

    try {
      const md = await loadLabMarkdown(lab.id);
      if (isStale()) return;
      renderMarkdown(bodyEl, md, lab.id);
      bodyEl.querySelector("h1")?.remove();
      prependGithubDeferNote(bodyEl, lab, labs);
      appendVerifyHint(bodyEl, lab.id);
      syncLabChecklistProgress(lab.id);
      window.requestAnimationFrame(() => {
        if (!isStale()) restoreScrollPosition("lab", lab.id);
      });
    } catch (err) {
      if (isStale()) return;
      bodyEl.innerHTML = `<div class="error"><strong>${escapeHtml(t("lab.loadError"))}</strong><br>${escapeHtml(err.message)}<br><br>${escapeHtml(t("lab.serveHint"))}</div>`;
    }
  };

  const showLabMissing = (requestedId) => {
    currentIndex = -1;
    setActiveNav(null);
    paintMissingContent({
      title: t("lab.notFoundTitle"),
      clearRelated: true,
      bodyHtml: `<div class="error missing-route" role="status">
        <strong>${escapeHtml(t("lab.notFoundTitle"))}</strong>
        <p>${escapeHtml(t("lab.notFoundBody", { id: requestedId || "" }))}</p>
        <p class="missing-route-actions">
          <a class="btn btn-primary" href="./labs.html">${escapeHtml(t("lab.notFoundCta"))}</a>
        </p>
      </div>`,
    });
  };

  const showLab = async (id, { push = false, animate = true } = {}) => {
    const canonical = window.ReanGitCatalog?.resolveLabId?.(id) || id;
    const index = findLabIndex(canonical);
    if (index < 0) {
      if (push) history.pushState({ id }, "", labHref(id));
      else if (getParam("id") !== id) {
        history.replaceState({ id }, "", labHref(id));
      }
      showLabMissing(id);
      return;
    }
    const lab = labs[index];
    // Aliased ids — keep the address bar on the canonical lab.
    if (lab.id !== id || lab.id !== canonical) {
      history.replaceState({ id: lab.id }, "", `${labHref(lab.id)}${location.hash || ""}`);
    }

    if (index === currentIndex) {
      if (push) history.replaceState({ id: lab.id }, "", labHref(lab.id));
      return;
    }

    const token = ++transitionToken;
    const hadLab = currentIndex >= 0;
    if (hadLab) saveActiveScroll("lab", labs[currentIndex].id);
    currentIndex = index;

    if (push) {
      history.pushState({ id: lab.id }, "", labHref(lab.id));
    }

    const shouldAnimate = animate && !prefersReducedMotion();

    if (shouldAnimate && hadLab) {
      clearLabMotion();
      bodyEl.classList.add("is-leaving");
      paneEl?.classList.add("is-chapter-leaving");
      document.body.classList.add("is-leaving");
      await new Promise((resolve) => setTimeout(resolve, LAB_OUT_MS));
      if (token !== transitionToken) return;
    }

    await applyLab(lab, index, () => token !== transitionToken || Boolean(signal?.aborted));
    if (token !== transitionToken || signal?.aborted) return;

    if (hadLab) {
      window.ReanGitA11y?.focusMain?.({
        message: t("a11y.labLoaded", {
          title: numberedLabTitle(lab.id, lab.title),
        }),
      });
    }

    if (shouldAnimate) {
      playLabIn();
    } else {
      clearLabMotion();
    }
  };

  navEl.innerHTML = labs.map((l) => labNavItem(l)).join("");

  setupSideSearch(navEl, signal);
  wireScrollPersistence("lab", () => labs[currentIndex]?.id, signal);
  wireLabPrefetch(navEl);
  wireLabPrefetch(pagerEl);

  document.querySelector("[data-print-lab]")?.addEventListener(
    "click",
    () => {
      window.print();
    },
    { signal }
  );

  window.addEventListener(
    "rean-git:lab-progress",
    () => {
      paintLabNavCompletion(navEl);
    },
    { signal }
  );

  const goToLab = (id, opts) => {
    if (!id) return;
    showLab(id, opts);
  };

  navEl.addEventListener(
    "click",
    (event) => {
      if (!isPlainClick(event)) return;
      const link = event.target.closest("a[data-lab-id]");
      if (!link) return;
      event.preventDefault();
      goToLab(link.dataset.labId, { push: true, animate: true });
    },
    { signal }
  );

  pagerEl?.addEventListener(
    "click",
    (event) => {
      if (!isPlainClick(event)) return;
      const link = event.target.closest("a[data-lab-id]");
      if (!link) return;
      event.preventDefault();
      goToLab(link.dataset.labId, { push: true, animate: true });
    },
    { signal }
  );

  setupPagerKeys(
    () => ({
      prev: labs[currentIndex - 1],
      next: labs[currentIndex + 1],
    }),
    goToLab,
    signal
  );

  window.addEventListener(
    "popstate",
    () => {
      // Cross-page Back/Forward is owned by site.js soft navigation.
      const file = (location.pathname.split("/").pop() || "").split("?")[0];
      if (file !== "lab.html" || document.body.dataset.page !== "lab") return;
      goToLab(getRouteId("id") || labs[0].id, { push: false, animate: true });
    },
    { signal }
  );

  const start = resolveRouteOrResume("id", readLastLab(), labs[0].id);
  const startExists = Boolean(start.id && findLabIndex(start.id) >= 0);
  const startId = startExists ? start.id : labs[0].id;
  // Canonicalize before first paint so checklists never read/write an empty ?id= key.
  // Keep unknown ?id= in the URL so the missing-lab state can explain it.
  if (startExists && (!start.fromRoute || getParam("id") !== startId)) {
    history.replaceState({ id: startId }, "", `${labHref(startId)}${location.hash || ""}`);
  }
  if (startExists) goToLab(startId, { push: false, animate });
  else showLabMissing(start.id);

  return {
    goTo(id, opts) {
      const target = id || readLastLab() || labs[0].id;
      if (!id || getParam("id") !== target) {
        history.replaceState({ id: target }, "", labHref(target));
      }
      goToLab(target, opts);
    },
  };
}
(() => {
  let abortController = null;
  let learnApi = null;
  let labApi = null;

  const unmount = () => {
    abortController?.abort();
    abortController = null;
    learnApi = null;
    labApi = null;
  };

  const mount = async ({ animate = true } = {}) => {
    unmount();
    const controller = new AbortController();
    abortController = controller;
    await window.ReanGitI18n?.ready;
    await window.ReanGitCatalog?.ready;
    if (controller.signal.aborted || abortController !== controller) return;

    if (document.body.dataset.page === "learn") {
      learnApi = await initLearnPage(controller.signal, { animate });
    } else if (document.body.dataset.page === "lab") {
      labApi = await initLabPage(controller.signal, { animate });
    }
  };

  window.ReanGitContent = {
    mount,
    unmount,
    goLearn(id, opts) {
      learnApi?.goTo(id, opts);
    },
    goLab(id, opts) {
      labApi?.goTo(id, opts);
    },
  };

  const start = () => {
    if (window.__reanGitDeferContentMount) return;
    mount();
  };

  window.ReanGitI18n?.onChange?.(() => {
    const page = document.body.dataset.page;
    if (page === "learn" || page === "lab") {
      mount({ animate: false });
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
})();
