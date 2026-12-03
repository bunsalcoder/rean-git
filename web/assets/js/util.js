(() => {
  const LAST_CHAPTER_KEY = "rean-git:last-chapter";
  const LAST_LAB_KEY = "rean-git:last-lab";
  const LAB_PROGRESS_KEY = "rean-git:lab-progress";
  const CHAPTER_PROGRESS_KEY = "rean-git:chapter-progress";
  const CHECKLIST_PREFIX = "rean-git:checklist:";
  const PROGRESS_BACKUP_NUDGE_KEY = "rean-git:progress-backup-nudge";
  const CLONE_COMMAND = "git clone https://github.com/bunsalcoder/rean-git.git\ncd rean-git";
  const CODESPACES_REPO = "https://codespaces.new/bunsalcoder/rean-git";

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function codespacesLabUrl(labId) {
    const id = String(labId || "").trim();
    if (!id) return `${CODESPACES_REPO}?quickstart=1`;
    return `${CODESPACES_REPO}/tree/main/labs/${encodeURIComponent(id)}?quickstart=1`;
  }

  /** True when pasted ./verify.sh output looks like a green run for this lab. */
  function looksLikePassedVerify(output, labId) {
    const text = String(output || "");
    const id = String(labId || "").trim();
    if (!id || !text.trim()) return false;
    if (/check\(s\) failed/i.test(text)) return false;
    const passed = new RegExp(
      `All\\s+\\d+\\s+checks?\\s+passed\\s+for\\s+${escapeRegExp(id)}(?![\\w-])`,
      "i"
    );
    return passed.test(text);
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode / quota — ignore */
    }
  }

  function readStorageItem(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorageItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode / quota — ignore */
    }
  }

  function emit(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }

  function remapLabKey(id, resolveLabId) {
    if (!id || typeof resolveLabId !== "function") return id;
    const next = resolveLabId(id);
    return next || id;
  }

  function migrateLabIds(resolveLabId) {
    if (typeof resolveLabId !== "function") return;

    const lastLab = readStorageItem(LAST_LAB_KEY);
    if (lastLab) {
      const canonical = remapLabKey(lastLab, resolveLabId);
      if (canonical !== lastLab) writeStorageItem(LAST_LAB_KEY, canonical);
    }

    const labs = readJson(LAB_PROGRESS_KEY, {});
    let labsChanged = false;
    const nextLabs = {};
    Object.entries(labs).forEach(([id, value]) => {
      const canonical = remapLabKey(id, resolveLabId);
      if (canonical !== id) labsChanged = true;
      if (!nextLabs[canonical] || (value && value.complete)) {
        nextLabs[canonical] = value;
      }
    });
    if (labsChanged) writeJson(LAB_PROGRESS_KEY, nextLabs);

    try {
      const checklistMoves = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(`${CHECKLIST_PREFIX}lab:`)) continue;
        const oldId = key.slice(`${CHECKLIST_PREFIX}lab:`.length);
        const canonical = remapLabKey(oldId, resolveLabId);
        if (!canonical || canonical === oldId) continue;
        checklistMoves.push({
          from: key,
          to: `${CHECKLIST_PREFIX}lab:${canonical}`,
          value: localStorage.getItem(key),
        });
      }
      checklistMoves.forEach(({ from, to, value }) => {
        if (value != null && localStorage.getItem(to) == null) {
          localStorage.setItem(to, value);
        }
        localStorage.removeItem(from);
      });
    } catch {
      /* private mode */
    }
  }

  function recordLabChecklist(labId, checked, total) {
    if (!labId || total < 1) return;
    const id = window.ReanGitCatalog?.resolveLabId?.(labId) || labId;
    const all = readJson(LAB_PROGRESS_KEY, {});
    all[id] = {
      checked,
      total,
      complete: checked === total,
    };
    writeJson(LAB_PROGRESS_KEY, all);
    emit("rean-git:lab-progress", { labId: id });
  }

  function labProgress(labId) {
    const id = window.ReanGitCatalog?.resolveLabId?.(labId) || labId;
    const all = readJson(LAB_PROGRESS_KEY, {});
    return all[id] && typeof all[id] === "object" ? all[id] : null;
  }

  function isLabComplete(labId) {
    const progress = labProgress(labId);
    return Boolean(progress && progress.total > 0 && progress.checked === progress.total);
  }

  function completedLabCount(labIds) {
    return (labIds || []).filter(isLabComplete).length;
  }

  function recordChapterComplete(chapterId, complete = true) {
    if (!chapterId) return;
    const all = readJson(CHAPTER_PROGRESS_KEY, {});
    all[chapterId] = { complete: Boolean(complete) };
    writeJson(CHAPTER_PROGRESS_KEY, all);
    emit("rean-git:chapter-progress", { chapterId });
  }

  function isChapterComplete(chapterId) {
    const all = readJson(CHAPTER_PROGRESS_KEY, {});
    return Boolean(all[chapterId] && all[chapterId].complete);
  }

  function completedChapterCount(chapterIds) {
    return (chapterIds || []).filter(isChapterComplete).length;
  }

  function resetProgress() {
    const remove = [];
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (
          key === LAST_CHAPTER_KEY ||
          key === LAST_LAB_KEY ||
          key === LAB_PROGRESS_KEY ||
          key === CHAPTER_PROGRESS_KEY ||
          key === PROGRESS_BACKUP_NUDGE_KEY ||
          key.startsWith(CHECKLIST_PREFIX)
        ) {
          remove.push(key);
        }
      }
      remove.forEach((key) => localStorage.removeItem(key));
    } catch {
      /* private mode */
    }
    emit("rean-git:lab-progress", { reset: true });
    emit("rean-git:chapter-progress", { reset: true });
  }

  const PROGRESS_VERSION = 1;

  function collectChecklists() {
    const checklists = {};
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(CHECKLIST_PREFIX)) continue;
        const relative = key.slice(CHECKLIST_PREFIX.length);
        checklists[relative] = readJson(key, {});
      }
    } catch {
      /* private mode */
    }
    return checklists;
  }

  function exportProgress() {
    return {
      version: PROGRESS_VERSION,
      exportedAt: new Date().toISOString(),
      lastChapter: readStorageItem(LAST_CHAPTER_KEY),
      lastLab: readStorageItem(LAST_LAB_KEY),
      labs: readJson(LAB_PROGRESS_KEY, {}),
      chapters: readJson(CHAPTER_PROGRESS_KEY, {}),
      checklists: collectChecklists(),
    };
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function importProgress(payload) {
    if (!isPlainObject(payload)) throw new Error("invalid progress file");
    const version = payload.version == null ? PROGRESS_VERSION : payload.version;
    if (version !== PROGRESS_VERSION) throw new Error("unsupported progress version");

    const labs = isPlainObject(payload.labs) ? payload.labs : {};
    const chapters = isPlainObject(payload.chapters) ? payload.chapters : {};
    const checklists = isPlainObject(payload.checklists) ? payload.checklists : {};

    resetProgress();

    if (typeof payload.lastChapter === "string" && payload.lastChapter) {
      writeStorageItem(LAST_CHAPTER_KEY, payload.lastChapter);
    }
    const resolve = window.ReanGitCatalog?.resolveLabId;
    if (typeof payload.lastLab === "string" && payload.lastLab) {
      writeStorageItem(LAST_LAB_KEY, remapLabKey(payload.lastLab, resolve));
    }

    const remappedLabs = {};
    Object.entries(labs).forEach(([id, value]) => {
      remappedLabs[remapLabKey(id, resolve)] = value;
    });
    writeJson(LAB_PROGRESS_KEY, remappedLabs);
    writeJson(CHAPTER_PROGRESS_KEY, chapters);
    Object.entries(checklists).forEach(([relative, state]) => {
      if (
        !relative ||
        !isPlainObject(state) ||
        relative.includes("..") ||
        !/^[a-zA-Z0-9._:/-]+$/.test(relative)
      ) {
        return;
      }
      let key = relative;
      if (key.startsWith("lab:")) {
        key = `lab:${remapLabKey(key.slice(4), resolve)}`;
      }
      writeJson(`${CHECKLIST_PREFIX}${key}`, state);
    });

    emit("rean-git:lab-progress", { imported: true });
    emit("rean-git:chapter-progress", { imported: true });
  }

  function parseGuideChapters(markdown) {
    const lines = String(markdown || "").split("\n");
    const starts = [];
    const seen = new Set();
    lines.forEach((line, index) => {
      let id = null;
      if (/^## How to use this guide$/.test(line) || /^## របៀបប្រើមគ្គុទ្ទេសក៍នេះ$/.test(line)) {
        id = "how-to-use";
      } else {
        const numbered = /^## (\d+)\. /.exec(line);
        if (numbered) id = numbered[1];
      }
      if (!id || seen.has(id)) return;
      seen.add(id);
      starts.push({
        index,
        id,
        title: line.replace(/^##\s+/, "").replace(/^\d+\.\s+/, ""),
      });
    });
    return starts.map((start, i) => {
      const end = i + 1 < starts.length ? starts[i + 1].index : lines.length;
      return {
        id: start.id,
        title: start.title,
        body: lines.slice(start.index + 1, end).join("\n"),
      };
    });
  }

  /** Handbook chapter number, without the leading "How to use" section. */
  function handbookChapterNum(id) {
    const match = /^(\d+)$/.exec(String(id || ""));
    return match ? String(Number(match[1])) : "";
  }

  /** Lab folder prefix, the number printed on the card and in the handbook. */
  function labFolderNum(id) {
    const match = /^(\d{2})/.exec(String(id || ""));
    return match ? match[1] : "";
  }

  function withLeadingNum(num, title) {
    const name = String(title || "").trim();
    if (!num) return name;
    return name ? `${num} ${name}` : num;
  }

  function labDisplayTitle(id, title) {
    return withLeadingNum(labFolderNum(id), title);
  }

  function chapterDisplayTitle(id, title) {
    const num = handbookChapterNum(id);
    return withLeadingNum(num ? num.padStart(2, "0") : "", title);
  }

  /** Map GitHub-style handbook heading anchors to the Learn reader. */
  function rewriteChapterAnchors(markdown) {
    return String(markdown || "").replace(
      /\]\(#(\d+)(?:-[^)\s]*)?\)/g,
      "](./learn.html?c=$1)"
    );
  }

  /** Prefer an explicit route id, then a saved resume id, then a fallback. */
  function resolveRouteOrResume(routedId, savedId, fallbackId) {
    if (routedId) return { id: routedId, fromRoute: true };
    if (savedId) return { id: savedId, fromRoute: false };
    return { id: fallbackId || null, fromRoute: false };
  }

  function progressBackupNudgeState() {
    return readStorageItem(PROGRESS_BACKUP_NUDGE_KEY);
  }

  function markProgressBackupNudge(state) {
    if (state !== "dismissed" && state !== "exported") return;
    writeStorageItem(PROGRESS_BACKUP_NUDGE_KEY, state);
  }

  function shouldPromptProgressBackup(labIds) {
    if (progressBackupNudgeState()) return false;
    return completedLabCount(labIds) >= 1;
  }

  function downloadProgressExport() {
    const payload = exportProgress();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const day = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `rean-git-progress-${day}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    markProgressBackupNudge("exported");
  }

  // Shared by learn.js (reader) and search.js so soft-nav / search do not re-fetch the same MD.
  const markdownCache = new Map();
  const markdownPending = new Map();

  function markdownCacheKey(locale, relativePath) {
    return `${locale}:${relativePath}`;
  }

  function peekLocalizedMarkdown(relativePath) {
    const locale = window.ReanGitI18n?.getLocale?.() || "en";
    const key = markdownCacheKey(locale, relativePath);
    return markdownCache.has(key) ? markdownCache.get(key) : null;
  }

  async function loadLocalizedMarkdown(relativePath, { optional = false } = {}) {
    const locale = window.ReanGitI18n?.getLocale?.() || "en";
    const key = markdownCacheKey(locale, relativePath);
    if (markdownCache.has(key)) return markdownCache.get(key);
    if (markdownPending.has(key)) return markdownPending.get(key);

    const candidates =
      locale === "en"
        ? [`./content/en/${relativePath}`]
        : [`./content/${locale}/${relativePath}`, `./content/en/${relativePath}`];

    const promise = (async () => {
      let lastError = null;
      for (const url of candidates) {
        try {
          const res = await fetch(url, { credentials: "same-origin" });
          if (!res.ok) {
            lastError = new Error(`Could not load ${url}`);
            continue;
          }
          const text = await res.text();
          markdownCache.set(key, text);
          return text;
        } catch (err) {
          lastError = err;
        }
      }
      if (optional) {
        markdownCache.set(key, "");
        return "";
      }
      throw lastError || new Error(`Could not load ${relativePath}`);
    })();

    markdownPending.set(key, promise);
    try {
      return await promise;
    } finally {
      markdownPending.delete(key);
    }
  }

  window.ReanGitUtil = {
    escapeHtml,
    LAST_CHAPTER_KEY,
    LAST_LAB_KEY,
    CLONE_COMMAND,
    CODESPACES_REPO,
    codespacesLabUrl,
    looksLikePassedVerify,
    readStorageItem,
    writeStorageItem,
    migrateLabIds,
    recordLabChecklist,
    labProgress,
    isLabComplete,
    completedLabCount,
    recordChapterComplete,
    isChapterComplete,
    completedChapterCount,
    resetProgress,
    exportProgress,
    importProgress,
    parseGuideChapters,
    handbookChapterNum,
    labFolderNum,
    labDisplayTitle,
    chapterDisplayTitle,
    rewriteChapterAnchors,
    resolveRouteOrResume,
    progressBackupNudgeState,
    markProgressBackupNudge,
    shouldPromptProgressBackup,
    downloadProgressExport,
    loadLocalizedMarkdown,
    peekLocalizedMarkdown,
  };
})();
