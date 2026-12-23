const { test, expect } = require("@playwright/test");

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".headline")).toBeVisible();
  await expect(page.locator("[data-lab-track] li")).not.toHaveCount(0);
  await expect(page.locator('[data-lab-track] a[data-lab-id="00-install-config"] .lab-num')).toHaveText("00");
  await expect(page.locator('[data-lab-track] a[data-lab-id="07-undo"] .lab-num')).toHaveText("07");
  await expect(page.locator('[data-lab-track] a[data-lab-id="06-rebase"] .lab-num')).toHaveText("06");
  await expect(page.locator("[data-labs-loading]")).toBeHidden();
  const escaped = await page.evaluate(() => window.ReanGitUtil.escapeHtml("<hi>"));
  expect(escaped).toBe("&lt;hi&gt;");
});

test("chapter numbers match the handbook", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-chapter-title]")).toHaveText("01 What problem does Git solve?");
  await expect(page).toHaveTitle("01 What problem does Git solve? — rean-git");
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="how-to-use"] .side-num')).toHaveCount(0);
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="1"] .side-num')).toHaveText("01");
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="9"] .side-num')).toHaveText("09");
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="10"] .side-num')).toHaveText("10");
  await expect(page.locator("[data-progress]")).toHaveText("1 / 27");
  await expect(page.locator("[data-pager] .pager-prev")).toContainText("How to use this guide");
  await expect(page.locator("[data-pager] .pager-next")).toContainText("02 Core mental model");

  await page.goto("/learn.html?c=how-to-use");
  await expect(page.locator("[data-chapter-title]")).toHaveText("How to use this guide");
  await expect(page).toHaveTitle("How to use this guide — rean-git");
  await expect(page.locator("[data-progress]")).toBeHidden();
  await expect(page.locator("[data-pager] .pager-next")).toContainText("01 What problem does Git solve?");

  await page.goto("/learn.html?c=10");
  await expect(page.locator("[data-chapter-title]")).toHaveText("10 Rebase (carefully)");
  await expect(page).toHaveTitle("10 Rebase (carefully) — rean-git");
  await expect(page.locator("[data-pager] .pager-prev")).toContainText("09 Undoing mistakes");
  await expect(page.locator("[data-pager] .pager-next")).toContainText("11 Remotes & GitHub");
});

test("home chapter progress uses the handbook number", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("rean-git:last-chapter", "10");
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  await expect(page.locator("[data-home-chapter-progress]")).toHaveText(
    "Chapter 10 of 27 — Rebase (carefully)"
  );
});

test("lab progress uses the folder number", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("rean-git:last-lab", "06-rebase");
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  await expect(page.locator("[data-home-lab-progress]")).toHaveText("Lab 06 — Rebase");

  await page.goto("/lab.html?id=06-rebase");
  await expect(page.locator("[data-lab-title]")).toHaveText("06 Rebase");
  await expect(page).toHaveTitle("06 Rebase — rean-git");
  await expect(page.locator("[data-progress]")).toHaveText("06 · Intermediate");
  await expect(page.locator("[data-related-chapter] a")).toContainText("10 Rebase (carefully)");
  await expect(page.locator('[data-lab-nav] a[data-lab-id="06-rebase"] .side-num')).toHaveText("06");
  await expect(page.locator('[data-lab-nav] a[data-lab-id="07-undo"] .side-num')).toHaveText("07");
  await expect(page.locator("[data-pager] .pager-prev")).toContainText("07 Undo");
  await expect(page.locator("[data-pager] .pager-next")).toContainText("08 Local remote");
  const order = await page.locator("[data-lab-nav] a").evaluateAll((nodes) =>
    nodes.map((node) => node.dataset.labId).filter((id) => id === "07-undo" || id === "06-rebase")
  );
  expect(order).toEqual(["07-undo", "06-rebase"]);

  await page.goto("/lab.html?id=07-undo");
  await expect(page.locator("[data-lab-title]")).toHaveText("07 Undo");
  await expect(page.locator("[data-progress]")).toHaveText("07 · Beginner");
  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(page.locator("[data-lab-title]")).toHaveText("07 ត្រឡប់កំហុស");
  await expect(page.locator("[data-progress]")).toHaveText("07 · ដំបូង");
  await expect(page.locator('[data-lab-nav] a[data-lab-id="07-undo"] .side-num')).toHaveText("07");
  await expect(page.locator("[data-pager] .pager-prev")).toContainText("05");
  await expect(page.locator("[data-pager] .pager-next")).toContainText("06");
  await page.goto("/");
  await expect(page.locator("[data-home-lab-progress]")).toHaveText(
    "លំហាត់ 06 — Rebase (ប្រើដោយប្រុងប្រយ័ត្ន)"
  );
});

test("language switch updates html lang", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "km_KH"
  );
});

test("Khmer locale loads translated UI and handbook content", async ({ page }) => {
  await page.goto("/learn.html?lang=km&c=1");
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
  await expect(page.locator(".headline, [data-chapter-title]").first()).toContainText(
    /[\u1780-\u17FF]/
  );
  await expect(page.locator("[data-chapter-body]")).toContainText(/[\u1780-\u17FF]/);
});

test("Khmer lab page loads translated instructions", async ({ page }) => {
  await page.goto("/lab.html?lang=km&id=01-first-repo");
  await expect(page.locator("[data-lab-body]")).toBeVisible();
  await expect(page.locator("[data-lab-body]")).toContainText(/[\u1780-\u17FF]/);
  await expect(page.locator("[data-lab-body] pre, [data-lab-body] code").first()).toBeVisible();
});

test("pages advertise English and Khmer alternates", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="alternate"][hreflang="km"]')).toHaveAttribute(
    "href",
    /lang=km/
  );
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
});

test("global search finds chapters and labs", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-toggle]").click();
  const input = page.locator("[data-search-input]");
  await expect(input).toBeVisible();
  await input.fill("rebase");
  const results = page.locator("[data-search-results] a");
  await expect(results.filter({ hasText: "10 Rebase (carefully)" }).first()).toBeVisible();
  await input.fill("replay commits");
  await expect(results.filter({ hasText: "06 Rebase" }).first()).toBeVisible();
  await expect(page.locator("[data-search-status]")).toBeVisible();
  await expect(page.locator("[data-search-status]")).toContainText(/\d+\s+results?/i);
});

test("learn page loads a chapter", async ({ page }) => {
  await page.goto("/learn.html");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await expect(page.locator("[data-chapter-title]")).not.toHaveText("");
  await expect(page.locator("[data-chapter-nav] > li:not(.status)")).toHaveCount(
    await page.evaluate(async () => {
      const res = await fetch("./content/en/guide.md");
      const md = await res.text();
      const howTo = (md.match(/^## How to use this guide$/m) || []).length;
      const numbered = (md.match(/^## \d+\. /gm) || []).length;
      return howTo + numbered;
    })
  );
});

test("lab page loads instructions", async ({ page }) => {
  await page.goto("/lab.html?id=01-first-repo");
  await expect(page.locator("[data-lab-body]")).toBeVisible();
  await expect(page.locator("[data-lab-body] pre, [data-lab-body] code").first()).toBeVisible();
});

test("labs page filter narrows the grid", async ({ page }) => {
  await page.goto("/labs.html");
  const grid = page.locator("[data-lab-grid] a");
  const total = await grid.count();
  await expect(total).toBeGreaterThan(0);

  await page.locator('[data-lab-filter="foundations"]').click();
  const foundationsCount = await grid.count();
  await expect(foundationsCount).toBeGreaterThan(0);
  await expect(foundationsCount).toBeLessThan(total);
  await expect(page.locator('[data-lab-grid] a[data-lab-id="00-install-config"]')).toBeVisible();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="11-stash"]')).toHaveCount(0);
  await expect(page).toHaveURL(/[?&]stage=foundations(?:&|$)/);
  await expect(page.locator("[data-lab-filter-summary]")).toBeVisible();
  await expect(page.locator("[data-lab-filter-summary]")).toContainText(
    new RegExp(`${foundationsCount}`)
  );

  await page.locator('[data-lab-filter="collaboration"]').click();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="07-undo"]')).toBeVisible();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="08-local-remote"]')).toBeVisible();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="14-interactive-rebase"]')).toHaveCount(0);
  await expect(page).toHaveURL(/[?&]stage=collaboration(?:&|$)/);
  await expect(page).not.toHaveURL(/[?&]level=/);

  await page.locator('[data-lab-filter="all"]').click();
  await expect(grid).toHaveCount(total);
  await expect(page).not.toHaveURL(/[?&]stage=/);
});

test("labs page honors stage query on load", async ({ page }) => {
  await page.goto("/labs.html?stage=professional");
  await expect(page.locator('[data-lab-filter="professional"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-lab-grid] a[data-lab-id="18-hooks"]')).toBeVisible();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="00-install-config"]')).toHaveCount(0);
});

test("labs page still honors a legacy level query", async ({ page }) => {
  await page.goto("/labs.html?level=advanced");
  await expect(page.locator('[data-lab-filter="all"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator('[data-lab-grid] a[data-lab-id="14-interactive-rebase"]')).toBeVisible();
  await expect(page.locator('[data-lab-grid] a[data-lab-id="00-install-config"]')).toHaveCount(0);
  await expect(page.locator('[data-lab-grid] a[data-lab-id="11-stash"]')).toHaveCount(0);
});

test("theme toggle cycles light, dark, and system", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("rean-git-theme", "light");
  });
  await page.goto("/");
  const toggle = page.locator("[data-theme-toggle]");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-theme-pref", "light");

  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme-pref", "dark");

  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-pref", "system");
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem("rean-git-theme")))
    .toBe("system");
});

test("pages advertise a web app manifest", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    /manifest\.webmanifest$/
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1);

  const enManifest = await page.evaluate(async () => {
    const res = await fetch("./manifest.webmanifest");
    return res.json();
  });
  expect(enManifest.lang).toBe("en");
  expect(Array.isArray(enManifest.shortcuts)).toBeTruthy();
  expect(enManifest.shortcuts.length).toBeGreaterThanOrEqual(3);
  expect(enManifest.shortcuts.some((item) => /learn\.html/.test(item.url))).toBeTruthy();
  expect(enManifest.shortcuts.some((item) => /labs\.html/.test(item.url))).toBeTruthy();
  expect(enManifest.icons.some((icon) => icon.purpose === "maskable")).toBeTruthy();
  expect(
    enManifest.icons.some((icon) => /icon-maskable-512\.png$/.test(icon.src))
  ).toBeTruthy();

  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    /manifest-km\.webmanifest$/
  );
  const kmManifest = await page.evaluate(async () => {
    const res = await fetch("./manifest-km.webmanifest");
    return res.json();
  });
  expect(kmManifest.lang).toBe("km");
  expect(kmManifest.start_url).toMatch(/lang=km/);
  expect(Array.isArray(kmManifest.shortcuts)).toBeTruthy();
  expect(kmManifest.shortcuts.length).toBeGreaterThanOrEqual(3);
});

test("lab page offers a verify.sh self-check", async ({ page }) => {
  await page.goto("/lab.html?id=01-first-repo");
  await expect(page.locator(".lab-verify")).toBeVisible();
  await expect(page.locator(".lab-verify")).toContainText("./verify.sh");
  await expect(page.locator("[data-verify-output]")).toBeVisible();
  await expect(page.locator("[data-verify-passed]")).toBeDisabled();
  await expect(page.locator(".lab-verify-manual")).toHaveCount(0);
  await expect(page.locator("[data-codespaces-lab]")).toHaveAttribute(
    "href",
    /codespaces\.new\/bunsalcoder\/rean-git\/tree\/main\/labs\/01-first-repo/
  );
});

test("lab verify paste draft persists across reloads", async ({ page }) => {
  const draft =
    "== Lab verify: 01-first-repo ==\n  ok  playground is a git repo\n\nAll 3 checks passed for 01-first-repo.\n";
  await page.goto("/lab.html?id=01-first-repo");
  await page.locator("[data-verify-output]").fill(draft);
  await expect
    .poll(async () =>
      page.evaluate(() => localStorage.getItem("rean-git:verify-draft:lab:01-first-repo"))
    )
    .toContain("All 3 checks passed");
  await page.reload();
  await expect(page.locator("[data-verify-output]")).toHaveValue(draft);
  await expect(page.locator("[data-verify-passed]")).toBeEnabled();
});

test("passing verify marks the lab done and offers the next lab", async ({ page }) => {
  await page.goto("/lab.html?id=01-first-repo");
  await expect(page.locator("[data-verify-status]")).toHaveAttribute("role", "status");
  await page.locator("[data-verify-output]").fill(
    "== Lab verify: 01-first-repo ==\n  ok  playground is a git repo\n\nAll 3 checks passed for 01-first-repo.\n"
  );
  await expect(page.locator("[data-verify-status]")).toBeVisible();
  await expect(page.locator("[data-verify-passed]")).toBeEnabled();
  await page.locator("[data-verify-passed]").click();
  await expect(page.locator("[data-verify-passed]")).toBeHidden();
  await expect(page.locator("[data-verify-next]")).toBeVisible();
  await expect(page.locator('[data-verify-next] a[href*="id=02-staging"]')).toContainText("02 Staging");
  await expect(page.locator("[data-live-region]")).toContainText(/Lab marked done|marked done|រួចរាល់/i);
  await expect
    .poll(async () =>
      page.evaluate(() => localStorage.getItem("rean-git:verify-draft:lab:01-first-repo"))
    )
    .toBeNull();
});

test("home progress shows a chapter-then-lab session card", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "00-install-config": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  const session = page.locator("[data-home-continue-path]");
  await expect(session).toBeVisible();
  await expect(page.locator("[data-home-continue-summary]")).toContainText("04 Your first repository");
  await expect(page.locator("[data-home-continue-summary]")).toContainText("01 First repo");
  await expect(page.locator('[data-home-continue-lab][href*="id=01-first-repo"]')).toBeVisible();
  await expect(page.locator("[data-home-continue-chapter]")).toBeVisible();
});

test("home Day 1 points at the next lab", async ({ page }) => {
  await page.goto("/");
  const firstLab = page.locator("[data-home-first-lab]");
  await expect(firstLab).toBeVisible();
  await expect(firstLab).toHaveAttribute("href", /lab\.html\?id=00-install-config/);
  await expect(page.locator("[data-lab-track] li.is-next")).toHaveCount(1);
  await expect(page.locator("[data-lab-track] li.is-next .lab-next")).toContainText(/Start here/i);
});

test("home next-lab CTA advances after the first lab is done", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "00-install-config": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  const firstLab = page.locator("[data-home-first-lab]");
  await expect(firstLab).toHaveAttribute("href", /lab\.html\?id=01-first-repo/);
  await expect(page.locator('[data-lab-track] li.is-next a[data-lab-id="01-first-repo"]')).toHaveCount(1);
});

test("remote PR lab notes GitHub steps are manual", async ({ page }) => {
  await page.goto("/lab.html?id=09-remote-pr");
  const defer = page.locator("[data-lab-github-defer]");
  await expect(defer).toBeVisible();
  await expect(defer).toContainText(/GitHub/i);
  await expect(page.locator("[data-lab-title]")).toHaveText("09 Remote & PR");
  await expect(defer.locator('a[data-lab-id="11-stash"]')).toContainText("11 Stash");
  await expect(page.locator(".lab-verify-manual")).toBeVisible();
  await expect(page.locator(".lab-verify-manual")).toContainText(/GitHub/i);
  await expect(page.locator(".lab-verify-scope")).toContainText(/manual|Mixed|ចម្រុះ/i);
  await expect(page.locator("[data-verify-manual-confirm]")).toBeVisible();
  await page.locator("[data-verify-output]").fill(
    "== Lab verify: 09-remote-pr ==\n\nAll 7 checks passed for 09-remote-pr.\n"
  );
  await expect(page.locator("[data-verify-passed]")).toBeDisabled();
  await page.locator("[data-verify-manual-confirm]").check();
  await expect(page.locator("[data-verify-passed]")).toBeEnabled();
});

test("labs grid badges GitHub-required labs", async ({ page }) => {
  await page.goto("/labs.html");
  await expect(
    page.locator('[data-lab-grid] a[data-lab-id="09-remote-pr"] .lab-github')
  ).toBeVisible();
  await expect(
    page.locator('[data-lab-grid] a[data-lab-id="11-stash"] .lab-github')
  ).toHaveCount(0);
});

test("home shows completed lab count from local progress", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  const complete = page.locator("[data-home-labs-complete]");
  await expect(complete).toBeVisible();
  await expect(complete).toContainText("1");
});

test("i18n tOr falls back when a key is missing", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    await window.ReanGitI18n.ready;
    return {
      missingT: window.ReanGitI18n.t("toast.missing.key"),
      missingOr: window.ReanGitI18n.tOr("toast.missing.key", "Fallback"),
      present: window.ReanGitI18n.tOr("ui.dismiss", "Fallback"),
    };
  });
  expect(result.missingT).toBe("toast.missing.key");
  expect(result.missingOr).toBe("Fallback");
  expect(result.present).toBe("Dismiss");
});

test("home nudges export after the first completed lab", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
  });
  await page.goto("/");
  const toast = page.locator("[data-progress-backup]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText(/Export|backup|device/i);
  await expect(toast).not.toContainText(/home\.|ui\./);
  await expect(page.locator("[data-progress-backup-import]")).toBeVisible();
  await page.locator("[data-progress-backup-dismiss]").click();
  await expect(toast).toHaveCount(0);
  await page.reload();
  await expect(page.locator("[data-progress-backup]")).toHaveCount(0);
});

test("labs page shows completed lab count from local progress", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/labs.html");
  const complete = page.locator("[data-labs-progress]");
  await expect(complete).toBeVisible();
  await expect(complete).toContainText("1");
});

test("lab sidebar marks completed labs", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
    localStorage.setItem(
      "rean-git:checklist:lab:01-first-repo",
      JSON.stringify({ 0: true, 1: true, 2: true })
    );
  });
  await page.goto("/lab.html?id=01-first-repo");
  await expect(
    page.locator('[data-lab-nav] a[data-lab-id="01-first-repo"].is-complete')
  ).toBeVisible();
});

test("styles include print rules", async ({ page }) => {
  const css = await page.goto("/assets/css/styles.css");
  const text = await css.text();
  expect(text).toContain("@media print");
  expect(text).toContain(".copy-btn");
  expect(text).toContain("safe-area-inset-bottom");
  expect(text).toContain("safe-area-inset-top");
});

test("content precache manifest lists handbook and labs", async ({ page }) => {
  const res = await page.request.get("/content-precache.json");
  expect(res.ok()).toBeTruthy();
  const urls = await res.json();
  expect(urls).toContain("./content/en/guide.md");
  expect(urls).toContain("./content/en/labs/01-first-repo.md");
  expect(urls).toContain("./content/en/labs/19-signing.md");
  expect(urls).toContain("./content/km/guide.md");
});

test("professional labs appear in the catalog", async ({ page }) => {
  await page.goto("/labs.html");
  for (const id of ["19-signing", "20-forks", "21-submodules-lfs"]) {
    await expect(page.locator(`[data-lab-grid] a[data-lab-id="${id}"]`)).toBeVisible();
  }
});

test("copy button copies a code block", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/lab.html?id=01-first-repo");
  const block = page.locator("[data-lab-body] .code-block").first();
  await expect(block).toBeVisible();
  const expected = await block.locator("pre").innerText();
  await block.locator(".copy-btn").click();
  await expect(page.locator("[data-lab-body] .copy-btn").first()).toHaveText(/Copied/i);
  await expect(page.locator("[data-live-region]")).toContainText(/Copied|ចម្លង/i);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.trim()).toBe(expected.trim());
});

test("sidebar search filters chapters", async ({ page }) => {
  await page.goto("/learn.html");
  const items = page.locator("[data-chapter-nav] > li:not(.status)");
  const total = await items.count();
  await page.locator("[data-side-search]").fill("branch");
  const visible = await items.evaluateAll((nodes) =>
    nodes.filter((node) => !node.hidden).length
  );
  await expect(visible).toBeGreaterThan(0);
  await expect(visible).toBeLessThan(total);
});

test("arrow keys move to the next chapter", async ({ page }) => {
  await page.goto("/learn.html?c=how-to-use");
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
});

test("how-to chapter includes working table of contents links", async ({ page }) => {
  await page.goto("/learn.html?c=how-to-use");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  const tocLink = page.locator('[data-chapter-body] a[href="./learn.html?c=1"]');
  await expect(tocLink.first()).toBeVisible();
  await tocLink.first().click();
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading|How to use|របៀបប្រើ/i);
});

test("branching and remotes chapters keep the next lab for later", async ({ page }) => {
  await page.goto("/learn.html?c=6");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await expect(page.locator('[data-chapter-body] a[href*="id=03-branching"]')).toBeVisible();
  await expect(page.locator('[data-chapter-body] a[href*="id=04-branch-merge"]')).toHaveCount(0);
  await expect(page.locator('[data-up-next] a[href*="id=03-branching"]')).toBeVisible();

  await page.goto("/learn.html?c=11");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await expect(page.locator('[data-chapter-body] a[href*="id=08-local-remote"]')).toBeVisible();
  await expect(page.locator('[data-chapter-body] a[href*="id=09-remote-pr"]')).toHaveCount(0);
  await expect(page.locator('[data-up-next] a[href*="id=08-local-remote"]')).toBeVisible();
});

test("j moves to the next lab", async ({ page }) => {
  await page.goto("/lab.html?id=01-first-repo");
  await expect(page.locator("[data-lab-body]")).toBeVisible();
  await page.keyboard.press("j");
  await expect(page).toHaveURL(/id=02-staging/);
});

test("j after bisect goes to worktrees, not internals", async ({ page }) => {
  await page.goto("/lab.html?id=15-bisect");
  await expect(page.locator("[data-lab-body]")).toBeVisible();
  await page.keyboard.press("j");
  await expect(page).toHaveURL(/id=16-worktrees/);
});

test("arrow keys do not navigate while typing in sidebar search", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
  await page.locator("[data-side-search]").fill("x");
  await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
  await expect(page.locator("[data-side-search]")).toHaveValue("x");
});

test("footer links to the GitHub repo", async ({ page }) => {
  await page.goto("/");
  const link = page.locator(
    '.site-footer a[href="https://github.com/bunsalcoder/rean-git"]'
  );
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link.locator("[data-external-hint]")).toContainText(/new tab|ផ្ទាំងថ្មី/i);
});

test("home asks visitors to clone the repo", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-clone-command]")).toContainText("git clone");
  await expect(page.locator("[data-home-lede]")).toContainText("27");
  await expect(page.locator("[data-home-lede]")).toContainText("23");
});

test("home offers Codespaces for zero-setup practice", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("[data-codespaces-home]");
  await expect(link).toBeVisible();
  await expect(link).toHaveClass(/btn-primary/);
  await expect(link).toHaveAttribute(
    "href",
    /codespaces\.new\/bunsalcoder\/rean-git\/tree\/main\/labs\/00-install-config/
  );
  await expect(page.locator("[data-clone-cta] h2")).toContainText(/Codespaces/i);
});

test("lab track puts internals last", async ({ page }) => {
  await page.goto("/");
  const last = page.locator("[data-lab-track] a[data-lab-id]").last();
  await expect(last).toHaveAttribute("data-lab-id", "22-internals");
});

test("legacy lab ids redirect to canonical ids", async ({ page }) => {
  await page.goto("/lab.html?id=00-branching");
  await expect(page).toHaveURL(/id=03-branching/);
  await expect(page.locator("[data-lab-title]")).not.toHaveText(/Loading/i);
  await page.goto("/lab.html?id=13-internals");
  await expect(page).toHaveURL(/id=22-internals/);
});

test("unknown lab id shows a recovery state", async ({ page }) => {
  await page.goto("/lab.html?id=not-a-real-lab");
  await expect(page).toHaveURL(/id=not-a-real-lab/);
  await expect(page.locator("[data-lab-title]")).toContainText(/Lab not found|រកមិនឃើញលំហាត់/i);
  await expect(page.locator(".missing-route a[href='./labs.html']")).toBeVisible();
});

test("unknown chapter id shows a recovery state", async ({ page }) => {
  await page.goto("/learn.html?c=not-a-chapter");
  await expect(page).toHaveURL(/c=not-a-chapter/);
  await expect(page.locator("[data-chapter-title]")).toContainText(/Chapter not found|រកមិនឃើញជំពូក/i);
  await expect(page.locator(".missing-route a[data-chapter-id]")).toBeVisible();
});

test("learn page shows reading time and on-page toc for long chapters", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-content-meta]")).toBeVisible();
  await expect(page.locator("[data-content-meta]")).toContainText(/\d+|នាទី/);
  await expect(page.locator("[data-chapter-toc]")).toBeVisible();
  await expect(page.locator("[data-chapter-toc] a").first()).toBeVisible();
});

test("learn page honors section hash deep links", async ({ page }) => {
  await page.goto("/learn.html?c=1#real-world-problem");
  await expect(page.locator("#real-world-problem")).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const el = document.getElementById("real-world-problem");
        if (!el) return false;
        const top = el.getBoundingClientRect().top;
        return top >= 0 && top < window.innerHeight * 0.55;
      })
    )
    .toBe(true);
});

test("learn page restores chapter scroll position", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 420));
  await expect
    .poll(async () =>
      page.evaluate(() => sessionStorage.getItem("rean-git:scroll:learn:1"))
    )
    .toBe("420");
  await page.locator('[data-chapter-nav] a[data-chapter-id="2"]').click();
  await expect(page).toHaveURL(/[?&]c=2(?:&|$)/);
  await page.locator('[data-chapter-nav] a[data-chapter-id="1"]').click();
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
  await expect
    .poll(async () => page.evaluate(() => Math.round(window.scrollY)))
    .toBeGreaterThan(300);
});

test("lab cards show estimated time", async ({ page }) => {
  await page.goto("/labs.html");
  await expect(page.locator("[data-lab-grid] a .lab-time").first()).toBeVisible();
  await expect(page.locator("[data-lab-grid] a .lab-time").first()).toContainText(/\d+/);
});

test("lab page links to the matching handbook chapter", async ({ page }) => {
  await page.goto("/lab.html?id=11-stash");
  const related = page.locator("[data-related-chapter] a");
  await expect(related).toBeVisible();
  await expect(related).toHaveAttribute("href", /c=14/);
  await expect(related).toContainText("14 Stash");
});

test("foundation labs link to early handbook chapters", async ({ page }) => {
  await page.goto("/lab.html?id=00-install-config");
  await expect(page.locator("[data-related-chapter] a")).toHaveAttribute("href", /c=3/);
  await page.goto("/lab.html?id=03-branching");
  await expect(page.locator("[data-related-chapter] a")).toHaveAttribute("href", /c=6/);
  await page.goto("/lab.html?id=08-local-remote");
  await expect(page.locator("[data-related-chapter] a")).toHaveAttribute("href", /c=11/);
});

test("learning path checklist is interactive", async ({ page }) => {
  await page.goto("/learn.html?c=27");
  await expect(page.locator("[data-chapter-body] input[type='checkbox']").first()).toBeVisible();
  await expect(page.locator("[data-checklist-progress]")).toBeVisible();
  const box = page.locator("[data-chapter-body] input[type='checkbox']").first();
  await box.check();
  await expect(page.locator("[data-checklist-progress]")).toContainText(/1/);
});

test("learn page links to the matching lab", async ({ page }) => {
  await page.goto("/learn.html?c=14");
  const related = page.locator("[data-related-lab] a");
  await expect(related).toBeVisible();
  await expect(related).toHaveAttribute("href", /id=11-stash/);
  await expect(related).toContainText("11 Stash");
});

test("learn page shows sticky up-next lab chip", async ({ page }) => {
  await page.goto("/learn.html?c=14");
  const upNext = page.locator("[data-up-next]");
  await expect(upNext).toBeVisible();
  await expect(upNext.locator(".up-next-label")).toContainText(/up next/i);
  await expect(upNext.locator(".up-next-title")).toHaveText("11 Stash");
  await expect(upNext.locator("a")).toHaveAttribute("href", /id=11-stash/);
});

test("offline banner appears when the browser goes offline", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator("[data-connectivity]")).toBeHidden();
  await context.setOffline(true);
  await expect(page.locator("[data-connectivity]")).toBeVisible();
  await expect(page.locator("[data-connectivity]")).toContainText(/offline/i);
  await context.setOffline(false);
  await expect(page.locator("[data-connectivity]")).toBeHidden();
});

test("dark theme uses a brighter accent for brand text", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("rean-git-theme", "dark");
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const accentDeep = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--accent-deep").trim()
  );
  expect(accentDeep.toLowerCase()).toBe("#ffb070");
  const brandColor = await page.locator(".logo span").evaluate((el) => getComputedStyle(el).color);
  expect(brandColor).toMatch(/255,\s*176,\s*112/);
});

test("unchecking every lab box clears completion", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
    localStorage.setItem(
      "rean-git:checklist:lab:01-first-repo",
      JSON.stringify({ 0: true, 1: true, 2: true })
    );
  });
  await page.goto("/lab.html?id=01-first-repo");
  const link = page.locator('[data-lab-nav] a[data-lab-id="01-first-repo"]');
  await expect(link).toHaveClass(/is-complete/);
  const boxes = page.locator('[data-lab-body] input[type="checkbox"]');
  const count = await boxes.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    if (await boxes.nth(i).isChecked()) {
      await boxes.nth(i).click();
    }
  }
  await expect(link).not.toHaveClass(/is-complete/);
});

test("search finds text inside a chapter", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-toggle]").click();
  const input = page.locator("[data-search-input]");
  await expect(input).toBeVisible();
  await input.fill("suitcase");
  const results = page.locator("[data-search-results] [role='option']");
  await expect(results.filter({ hasText: /mental model/i }).first()).toBeVisible({
    timeout: 10000,
  });
});

test("search finds text inside a lab", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-toggle]").click();
  const input = page.locator("[data-search-input]");
  await expect(input).toBeVisible();
  await input.fill("messy WIP");
  const results = page.locator("[data-search-results] [role='option']");
  await expect(results.filter({ hasText: /stash/i }).first()).toBeVisible({
    timeout: 10000,
  });
});

test("chapter checklists render on concept chapters", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await expect(page.locator("[data-chapter-body] input[type='checkbox']")).toHaveCount(2);
  await expect(page.locator("[data-checklist-progress]")).toContainText(/0 of 2|0 នៃ 2/);
});

test("learn page can mark a chapter done", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  const button = page.locator("[data-mark-done]");
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator('[data-chapter-nav] a[data-chapter-id="1"].is-complete')
  ).toBeVisible();
  await expect(page.locator("[data-live-region]")).toContainText(/Done|រួចរាល់/i);
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-live-region]")).toContainText(/not done|ដកការសម្គាល់/i);
});

test("404 page is served for the dedicated not-found document", async ({ page }) => {
  await page.goto("/404.html");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-search-toggle]")).toBeVisible();
});

test("cheat sheet nav uses the catalog chapter id", async ({ page }) => {
  const catalog = require("../web/data/labs.json");
  const chapter = catalog.cheatSheetChapter;
  await page.goto("/");
  await expect(page.locator("[data-cheat-sheet]").first()).toHaveAttribute(
    "href",
    new RegExp(`learn\\.html\\?c=${chapter}$`)
  );
});

test("reset progress clears completed labs on home", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "rean-git:lab-progress",
      JSON.stringify({
        "01-first-repo": { checked: 3, total: 3, complete: true },
      })
    );
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  });
  await page.goto("/");
  await expect(page.locator("[data-home-labs-complete]")).toBeVisible();
  await page.locator("[data-reset-progress]").click();
  await page.locator("[data-confirm-ok]").click();
  await expect(page.locator("[data-home-progress]")).toBeHidden();
});

test("home celebrates when every lab is complete", async ({ page }) => {
  const labs = require("../web/data/labs.json");
  const labIds = (labs.labs || []).map((lab) => lab.id);
  const chapter = labs.cheatSheetChapter;
  await page.addInitScript((ids) => {
    const progress = {};
    for (const id of ids) {
      progress[id] = { checked: 1, total: 1, complete: true };
    }
    localStorage.setItem("rean-git:lab-progress", JSON.stringify(progress));
    localStorage.setItem("rean-git:progress-backup-nudge", "dismissed");
  }, labIds);
  await page.goto("/");
  const panel = page.locator("[data-home-progress]");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveClass(/is-path-complete/);
  await expect(page.locator("[data-home-progress-title]")).toContainText(
    /finished every lab|លំហាត់ទាំងអស់/i
  );
  await expect(page.locator("[data-home-path-complete-actions]")).toBeVisible();
  await expect(
    page.locator(
      `[data-home-path-complete-actions] a[data-cheat-sheet][href*="c=${chapter}"]`
    )
  ).toBeVisible();
});

test("import progress restores completed labs on home", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-import-progress]").first()).toBeVisible();
  await page.locator("[data-import-progress-file]").setInputFiles({
    name: "rean-git-progress.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        lastLab: "01-first-repo",
        labs: {
          "01-first-repo": { checked: 3, total: 3, complete: true },
        },
        chapters: {},
        checklists: {},
      })
    ),
  });
  await page.locator("[data-confirm-ok]").click();
  await expect(page.locator("[data-home-progress]")).toBeVisible();
  await expect(page.locator("[data-home-labs-complete]")).toContainText("1");
  await expect(page.locator("[data-home-lab-progress]")).toBeVisible();
});

test("question mark opens keyboard shortcuts help", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Shift+/");
  const dialog = page.locator("[data-shortcuts-modal] .shortcuts-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/search|ស្វែងរក/i);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-shortcuts-modal]")).toBeHidden();
});

test("shared footer links to learn, labs, and cheat sheet", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator(".site-footer");
  await expect(footer.locator('a[href="./learn.html"]')).toBeVisible();
  await expect(footer.locator('a[href="./labs.html"]')).toBeVisible();
  await expect(footer.locator("[data-cheat-sheet]")).toBeVisible();
});

test("soft navigation moves between home, labs, and learn", async ({ page }) => {
  await page.goto("/");
  await page.locator('.nav a[href="./labs.html"]').click();
  await expect(page).toHaveURL(/labs\.html/);
  await expect(page.locator("[data-lab-grid] a").first()).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/page-labs/);

  await page.locator('.nav a[href="./learn.html"]').click();
  await expect(page).toHaveURL(/learn\.html/);
  await expect(page.locator("[data-chapter-body]")).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/page-learn/);

  await page.locator('.nav a[href="./index.html"]').click();
  await expect(page).toHaveURL(/\/(index\.html)?$/);
  await expect(page.locator(".headline")).toBeVisible();
});

test("mobile nav opens the site menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator("[data-nav-toggle]");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("[data-nav]")).toHaveClass(/is-open/);
  await expect(page.locator('[data-nav] a[href="./labs.html"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("learn print control is available", async ({ page }) => {
  await page.goto("/learn.html?c=26");
  await expect(page.locator("[data-print-chapter]")).toBeVisible();
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
});

test("lab print control is available", async ({ page }) => {
  await page.goto("/lab.html?id=01-first-repo");
  await expect(page.locator("[data-print-lab]")).toBeVisible();
  await expect(page.locator("[data-lab-title]")).not.toHaveText(/Loading/i);
});

test("changing chapter focuses main content and announces", async ({ page }) => {
  await page.goto("/learn.html?c=how-to-use");
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
  await expect(page.locator("#main-content")).toBeFocused();
  await expect(page.locator("[data-live-region]")).toContainText(/Chapter|ជំពូក/i);
});

test("search ranks title hits first and supports multi-word queries", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-search-toggle]").click();
  const input = page.locator("[data-search-input]");
  await expect(input).toBeVisible();

  await input.fill("merge");
  const firstResult = page.locator("[data-search-results] [role='option']").first();
  await expect(firstResult).toContainText(/merge/i);

  await input.fill("undo commit");
  const results = page.locator("[data-search-results] [role='option']");
  await expect(results.filter({ hasText: /undo/i }).first()).toBeVisible({ timeout: 10000 });
});

test("lab estimated time badges update when switching language", async ({ page }) => {
  await page.goto("/labs.html");
  const badge = page.locator("[data-lab-grid] a .lab-time").first();
  await expect(badge).toContainText(/min/i);

  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(badge).toContainText(/នាទី/);
});

test("service worker serves parameterized chapter and lab pages offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    await navigator.serviceWorker.ready;
    if (reg.active && !navigator.serviceWorker.controller) {
      await new Promise((resolve) => {
        navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true });
      });
    }
  });
  // Reload once so the page is controlled by the active service worker.
  await page.reload();
  await expect
    .poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);

  await context.setOffline(true);
  try {
    await page.goto("/lab.html?id=05-conflict");
    await expect(page.locator("[data-lab-title]")).toContainText(/conflict/i);
    await expect(page.locator("[data-lab-body]")).toBeVisible();

    await page.goto("/learn.html?c=10");
    await expect(page.locator("[data-chapter-title]")).toContainText(/rebase/i);
    await expect(page.locator("[data-chapter-body]")).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});

test("external link screen-reader hints update when switching language", async ({ page }) => {
  await page.goto("/");
  const hint = page
    .locator('.site-footer a[href="https://github.com/bunsalcoder/rean-git"] [data-external-hint]')
    .first();
  await expect(hint).toContainText(/new tab/i);

  await page.getByRole("button", { name: "ខ្មែរ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(hint).toContainText(/ផ្ទាំងថ្មី/);
});

test("aliased lab redirects preserve the section hash", async ({ page }) => {
  await page.goto("/lab.html?id=00-branching#goal");
  await expect(page).toHaveURL(/id=03-branching#goal$/);
});

test("browser forward in learn does not auto-complete chapters", async ({ page }) => {
  await page.goto("/learn.html?c=1");
  await expect(page.locator("[data-chapter-title]")).not.toHaveText(/Loading/i);
  // Jump to chapter 3 (non-adjacent, so chapter 1 is not marked done), then navigate back & forward.
  await page.locator('[data-chapter-nav] a[data-chapter-id="2"]').click();
  await expect(page).toHaveURL(/[?&]c=2(?:&|$)/);
  // Clear completion, go back to chapter 1, then go forward to chapter 2.
  await page.evaluate(() => localStorage.removeItem("rean-git:chapter-progress"));
  await page.goBack();
  await expect(page).toHaveURL(/[?&]c=1(?:&|$)/);
  await page.goForward();
  await expect(page).toHaveURL(/[?&]c=2(?:&|$)/);
  const completed = await page.evaluate(() =>
    window.ReanGitUtil.isChapterComplete("1")
  );
  expect(completed).toBe(false);
});

test("active chapter and lab sidebar links set aria-current=page", async ({ page }) => {
  await page.goto("/learn.html?c=2");
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="2"]')).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(page.locator('[data-chapter-nav] a[data-chapter-id="1"]')).not.toHaveAttribute(
    "aria-current",
    "page"
  );

  await page.goto("/lab.html?id=02-staging");
  await expect(page.locator('[data-lab-nav] a[data-lab-id="02-staging"]')).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(page.locator('[data-lab-nav] a[data-lab-id="01-first-repo"]')).not.toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("navigating to bare labs.html resets previous stage filter", async ({ page }) => {
  await page.goto("/labs.html?stage=foundations");
  const filteredCount = await page.locator("[data-lab-grid] a").count();
  await expect(page.locator('[data-lab-filter="foundations"]')).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.locator('.nav a[href="./index.html"]').click();
  await expect(page.locator(".headline")).toBeVisible();
  await page.locator('.nav a[href="./labs.html"]').click();
  await expect(page).toHaveURL(/labs\.html$/);
  await expect(page.locator('[data-lab-filter="all"]')).toHaveAttribute("aria-pressed", "true");
  const fullCount = await page.locator("[data-lab-grid] a").count();
  expect(fullCount).toBeGreaterThan(filteredCount);
});
