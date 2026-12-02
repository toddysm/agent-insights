/** Real Sources-page scan, bounded paging and cancellation against owned fictional captures only. */
import { test, expect } from "@playwright/test";
import { mkdtemp, open, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { startRuntime } from "../../.build/src/runtime/server.js";
import { productionReaders } from "../../.build/src/evidence/readers/index.js";

/** Start an owned loopback runtime with production readers and an intentionally absent model executable. */
async function fixture(text) {
  const root = await mkdtemp(path.join(tmpdir(), "agent-insights-stream-browser-"));
  const file = path.join(root, "fictional.jsonl");
  await writeFile(file, text);
  const runtime = await startRuntime({ sources: [file], port: 0, harness: "copilot",
    model: null, copilotPath: path.join(root, "no-model") }, { readers: productionReaders });
  return { root, file, runtime };
}

for (const outcome of ["empty", "unassigned", "failed", "unsupported"]) {
  test(`oversized-read recovery keeps ${outcome} scans honest and permits an explicit retry`, async ({ page }) => {
    let text = outcome === "unsupported" ? "{}\n" : '{"scopeMetrics":[]}\n';
    if (outcome === "unassigned") {
      const record = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
      delete record.attributes["gen_ai.conversation.id"];
      text = JSON.stringify(record) + "\n";
    }
    const { root, file, runtime } = await fixture(text);
    let scans = 0;
    page.on("request", (request) => { if (request.url().endsWith("/api/scan")) scans++; });
    // Isolate recovery rendering from the physical size gate, exercised with a real large source in scanned-report.
    await page.route("**/api/read", (route) => route.fulfill({
      status: 413, json: { error: { code: "SOURCE_TOO_LARGE", message: "Synthetic size diagnostic." } },
    }));
    try {
      await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
      await page.getByRole("button", { name: "Read source", exact: true }).click();
      const recovery = page.getByRole("link", { name: "Go to Scan JSONL source" });
      await expect(recovery).toBeVisible();
      expect(scans).toBe(0);
      if (outcome === "failed") await rm(file);
      await recovery.click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
      if (outcome === "empty" || outcome === "unassigned") {
        await expect(panel.getByText(/No reportable sessions were found/)).toBeVisible();
        if (outcome === "empty") await expect(panel.getByLabel("Scanned session")).toBeDisabled();
        else {
          await panel.getByLabel("Scanned session").selectOption("unassigned");
          await panel.getByRole("button", { name: "Load original evidence" }).click();
          await expect(panel.getByLabel("Original evidence page")).toBeVisible();
          await expect(panel.getByText(/Unassigned executions can be inspected/)).toBeVisible();
        }
        await expect(panel.getByRole("button", { name: "Open session report" })).toBeDisabled();
      } else {
        await expect(panel.getByText(outcome === "failed" ? "failed" : "format-unsupported", { exact: true })).toBeVisible();
        await expect(panel.getByText(/No session report is available from this scan/)).toBeVisible();
        await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
        await expect(panel.getByRole("button", { name: "Open session report" })).toHaveCount(0);
      }
      await expect(page.getByRole("region", { name: "Session report", exact: true })).toHaveCount(0);
      await expect(page.getByRole("navigation")).not.toContainText("Read a source first");
      expect(scans).toBe(1);
      await writeFile(file, await readFile(new URL("../fixtures/otel.jsonl", import.meta.url)));
      await panel.getByRole("button", { name: "Rescan JSONL source" }).click();
      await expect(panel.getByLabel("Scanned session")).toBeEnabled();
      await expect(panel.getByRole("button", { name: "Open session report" })).toBeDisabled();
      expect(scans).toBe(2);
      expect(runtime.service.view).toBeNull();
    } finally {
      await runtime.close();
      await rm(root, { recursive: true });
    }
  });
}

test("size recovery is code-specific, never offers scanning for another format, and clears on selection changes", async ({ page }) => {
  const { root, runtime } = await fixture('{"scopeMetrics":[]}\n');
  let code = "READ_LIMIT";
  await page.route("**/api/status", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    body.readers.push("vscode-agenthost-session-sqlite");
    await route.fulfill({ response, json: body });
  });
  await page.route("**/api/read", (route) => route.fulfill({
    status: 413, json: { error: { code, message: "The source exceeds the 64 MiB read limit." } },
  }));
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    await page.getByRole("button", { name: "Read source", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Scan JSONL source" })).toHaveCount(0);
    code = "SOURCE_TOO_LARGE";
    await page.getByRole("button", { name: "Read source", exact: true }).click();
    await expect(page.getByRole("link", { name: "Go to Scan JSONL source" })).toBeVisible();
    await page.getByLabel("Reader format").selectOption("vscode-agenthost-session-sqlite");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Go to Scan JSONL source" })).toHaveCount(0);
    await page.getByRole("button", { name: "Read source", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("not SQLite, saved chats or arbitrary JSONL");
    await expect(page.getByRole("link", { name: "Go to Scan JSONL source" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Scan JSONL source", exact: true })).toHaveCount(0);
    await page.getByLabel("Reader format").selectOption("vscode-otel-jsonl");
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(runtime.service.scanCatalog.status).toBeNull();
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("scan keeps payloads out of discovery, replaces pages, refreshes generations and remains usable on mobile", async ({ page }, testInfo) => {
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  raw.attributes["gen_ai.input.messages"] = "FICTIONAL_DETAIL_AFTER_SELECTION";
  const rows = [...Array.from({ length: 25 }, () => raw),
    ...Array.from({ length: 22 }, (_, index) => ({ ...raw,
      spanId: (index + 2).toString(16).padStart(16, "0"),
      attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-${index}` } }))];
  const text = rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
  const { root, file, runtime } = await fixture(text);
  const requests = [];
  const errors = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByText("complete", { exact: true })).toBeVisible();
    await expect(panel.getByRole("heading", { name: "Sessions found 23" })).toBeVisible();
    await expect(panel.getByText("Showing 1–20 of 23 sessions", { exact: true })).toBeVisible();
    await expect(panel.getByRole("region", { name: "Report coverage" })).toContainText("23 direct + 0 without direct membership = 23");
    await expect(panel.getByText("Physical records observed", { exact: true })).not.toBeVisible();
    await expect(panel.getByText("FICTIONAL_DETAIL_AFTER_SELECTION", { exact: false })).toHaveCount(0);
    await expect(panel.getByLabel("Scanned session").locator("option")).toHaveCount(21);
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    const selectedSession = await panel.getByLabel("Scanned session").inputValue();
    const wizard = page.getByRole("region", { name: "Find your sessions", exact: true });
    await wizard.getByRole("radio", { name: /^Copilot Choose/ }).check();
    await wizard.getByRole("button", { name: "Next", exact: true }).click();
    await wizard.getByRole("radio", { name: /^Agent Host/ }).check();
    await wizard.getByRole("button", { name: "Next", exact: true }).click();
    await wizard.getByRole("checkbox").check();
    await expect(panel.getByLabel("Scanned session")).toHaveValue(selectedSession);
    await expect(panel.getByLabel("Scanned session").locator("option")).toHaveCount(21);
    expect(requests.filter((url) => url.endsWith("/api/scan"))).toHaveLength(1);
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByRole("heading", { name: "Original line 1", exact: true })).toBeVisible();
    await expect(panel.locator("article")).toHaveCount(20);
    await panel.getByRole("button", { name: "Next evidence page" }).click();
    await expect(panel.getByRole("heading", { name: "Original line 21", exact: true })).toBeVisible();
    await expect(panel.locator("article")).toHaveCount(5);
    await expect(panel.getByRole("heading", { name: "Original line 1", exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath("bounded-evidence-mobile.png"), fullPage: true });
    await panel.getByRole("button", { name: "Next session page" }).click();
    await expect(panel.getByText("Showing 21–23 of 23 sessions", { exact: true })).toBeVisible();
    await expect(panel.getByRole("heading", { name: "Sessions found 23" })).toBeVisible();
    await expect(panel.getByLabel("Scanned session").locator("option")).toHaveCount(4);
    await expect(panel.locator("article")).toHaveCount(0);
    expect(await readFile(file, "utf8")).toBe(text);
    expect(await readdir(root)).toEqual(["fictional.jsonl"]);
    await writeFile(file, '{"scopeMetrics":[]}\n');
    await panel.getByRole("button", { name: "Rescan JSONL source" }).click();
    await expect(panel.getByText("partial", { exact: true })).toBeVisible();
    await expect(panel.getByText(/Timing\/tools\/tokens are unavailable, not zero/)).toBeVisible();
    await expect(panel.locator("article")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    expect(requests.every((url) => url.startsWith(runtime.origin + "/"))).toBe(true);
    expect(requests.some((url) => url.includes("/api/analysis/start"))).toBe(false);
    expect(errors).toEqual([]);
    await page.getByRole("button", { name: "Review configured access", exact: true }).click();
    await wizard.getByRole("button", { name: "Check locations", exact: true }).click();
    await expect(wizard.getByRole("status")).toContainText("Locations checked at");
    await page.getByText("Advanced file tools", { exact: true }).click();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.locator("article")).toHaveCount(0);
    expect(requests.filter((url) => url.endsWith("/api/scan"))).toHaveLength(2);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("session-first coverage and diagnostics reconcile mixed activity without adding associations or repeats", async ({ page }) => {
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  const parent = { ...raw, attributes: { ...raw.attributes, "copilot_chat.chat_session_id": "fictional-parent" } };
  const other = { ...raw, spanId: "0000000000000002",
    attributes: { ...raw.attributes, "gen_ai.conversation.id": "fictional-other" } };
  const child = { ...raw, spanId: "0000000000000003",
    attributes: { ...raw.attributes, "gen_ai.conversation.id": undefined,
      "copilot_chat.parent_chat_session_id": "fictional-parent" } };
  const conflicting = { ...raw, spanId: "0000000000000004" };
  const changed = { ...conflicting, attributes: { ...raw.attributes, "gen_ai.input.messages": "FICTIONAL_CONFLICT" } };
  const unclassified = { ...raw, spanId: "0000000000000005",
    attributes: { ...raw.attributes, "gen_ai.operation.name": undefined } };
  const text = [parent, other, child, child, conflicting, changed, unclassified, { scopeMetrics: [] },
    { hrTime: [1760000000, 0], resource: {}, instrumentationScope: {} }, {}, "bad"]
    .map((row) => typeof row === "string" ? row : JSON.stringify(row)).join("\n") + "\n\n";
  const { root, runtime } = await fixture(text);
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("heading", { name: "Sessions found 2" })).toBeVisible();
    const coverage = panel.getByRole("region", { name: "Report coverage" });
    await expect(coverage).toContainText("2 direct + 1 without direct membership = 3 unique trusted executions");
    await expect(coverage).toContainText("Parent-session associations: 1 unique executions");
    await expect(coverage).toContainText("Coverage is partial");
    const diagnostics = panel.locator(".scan-diagnostics");
    await expect(diagnostics).not.toHaveAttribute("open", "");
    await diagnostics.getByText("Scan diagnostics", { exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(diagnostics).toHaveAttribute("open", "");
    await expect(diagnostics).toContainText("Execution records: 6 = 3 trusted originals + 1 trusted repeat records + 2 excluded execution records");
    await expect(diagnostics).toContainText("Disjoint physical categories sum to 12 of 12 observed records");
    await expect(diagnostics).toContainText("Conflicting span identities: 1");
    await expect(diagnostics).toContainText("They are not missing sessions");
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    await panel.getByRole("button", { name: "Open session report" }).click();
    const report = page.getByRole("region", { name: "Session report", exact: true });
    await expect(report.getByRole("region", { name: "Session contributions" })).toContainText(
      "This session contributes 1 of 2 executions counted in session reports, from 3 unique trusted executions in this same scan");
    await panel.getByLabel("Scanned session").selectOption("unassigned");
    await expect(panel.getByRole("button", { name: "Open session report" })).toBeDisabled();
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByLabel("Original evidence page").locator("article")).toHaveCount(2);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

for (const mismatch of ["catalog-generation", "catalog-position-schema", "report-membership", "report-scan-totals"]) {
  test(`a ${mismatch} mismatch cannot publish session/report success`, async ({ page }) => {
    const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
    const { root, runtime } = await fixture(text);
    await page.route(mismatch.startsWith("catalog-") ? "**/api/scan/catalog" : "**/api/scan/report", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      if (mismatch === "catalog-generation") body.id = "foreign-generation";
      else if (mismatch === "catalog-position-schema") body.offset = 1;
      else if (mismatch === "report-membership") body.contributions.directEvents = 0;
      else {
        body.scanTotals.trustedExecutions++;
        body.scanTotals.withoutDirectMembership++;
        body.scanTotals.trustedExecutionRecords++;
      }
      await route.fulfill({ response, json: body });
    });
    try {
      await page.goto(runtime.launchUrl);
      await page.getByText("Advanced file tools", { exact: true }).click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      if (mismatch.startsWith("catalog-")) {
        await expect(panel.getByRole("alert")).toContainText(
          mismatch === "catalog-generation" ? "Reconciliation unavailable" : "The local service returned an invalid response.");
        await expect(panel.getByRole("heading", { name: /^Sessions found/ })).toHaveCount(0);
        await expect(panel.getByRole("button", { name: "Open session report" })).toHaveCount(0);
        await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
      } else {
        await panel.getByLabel("Scanned session").selectOption({ index: 1 });
        await panel.getByRole("button", { name: "Open session report" }).click();
        const report = page.getByRole("region", { name: "Session report", exact: true });
        await expect(report.getByRole("alert")).toContainText("Report counts do not reconcile");
        await expect(report.getByRole("region", { name: "Session contributions" })).toHaveCount(0);
        await expect(report.getByRole("button", { name: /^Recorded input tokens/ })).toHaveCount(0);
      }
    } finally {
      await page.unrouteAll({ behavior: "wait" });
      await runtime.close();
      await rm(root, { recursive: true });
    }
  });
}

for (const mismatch of ["direct-overcount", "direct-undercount", "association-undercount", "malformed-json"]) {
  test(`cumulative catalog ${mismatch} clears coverage and permits an explicit rescan`, async ({ page }) => {
    const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
    const rows = Array.from({ length: 21 }, (_, index) => ({
      ...raw, spanId: (index + 1).toString(16).padStart(16, "0"),
      attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-${index}`,
        "copilot_chat.chat_session_id": `fictional-${index}`,
        "copilot_chat.parent_chat_session_id": index === 0 ? undefined : "fictional-0" },
    }));
    const { root, runtime } = await fixture(rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
    await page.route("**/api/scan/catalog", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      if (mismatch === "malformed-json" && body.offset > 0) {
        await route.fulfill({ response, body: "{" });
        return;
      }
      if (mismatch === "association-undercount") {
        const associated = body.sessions.find((entry) => entry.associatedExecutions > 0);
        if (associated) associated.associatedExecutions--;
      } else if (body.offset > 0 && mismatch !== "association-undercount") {
        body.sessions[0].executions = mismatch === "direct-overcount" ? 2 : 0;
      }
      await route.fulfill({ response, json: body });
    });
    try {
      await page.goto(runtime.launchUrl);
      await page.getByText("Advanced file tools", { exact: true }).click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByText("Showing 1–20 of 21 sessions", { exact: true })).toBeVisible();
      await expect(panel.getByRole("region", { name: "Report coverage" })).toContainText("Parent-session associations: 20");
      await panel.getByRole("button", { name: "Next session page" }).click();
      await expect(panel.getByRole("alert")).toContainText(
        mismatch === "malformed-json" ? "The local service returned an unreadable response." : "Reconciliation unavailable");
      await expect(panel.getByRole("heading", { name: /^Sessions found/ })).toHaveCount(0);
      await expect(panel.getByRole("button", { name: "Open session report" })).toHaveCount(0);
      await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
      await page.unrouteAll({ behavior: "wait" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByText("Showing 1–20 of 21 sessions", { exact: true })).toBeVisible();
      await panel.getByRole("button", { name: "Next session page" }).click();
      await expect(panel.getByText("Showing 21–21 of 21 sessions", { exact: true })).toBeVisible();
    } finally {
      try { await page.unrouteAll({ behavior: "wait" }); }
      finally { await runtime.close(); await rm(root, { recursive: true }); }
    }
  });
}

for (const invalid of ["schema", "counts", "json", "recovery-counts", "recovery-json"]) {
  test(`one received first-page ${invalid} failure requires an explicit rescan instead of automatic restoration`, async ({ page }) => {
    const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
    const { root, runtime } = await fixture(JSON.stringify(raw) + "\n");
    let catalogReads = 0;
    let releaseRecovery;
    const heldRecovery = new Promise((resolve) => { releaseRecovery = resolve; });
    if (invalid.startsWith("recovery-")) {
      await page.route("**/api/scan", async (route) => {
        await route.fetch();
        await route.abort("failed");
      }, { times: 1 });
    }
    await page.route("**/api/scan/catalog", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      if (++catalogReads === 1) {
        if (invalid.endsWith("json")) {
          await route.fulfill({ response, body: "{" });
          return;
        }
        if (invalid === "schema") body.offset = 1;
        else body.sessions[0].executions = 0;
      } else if (invalid.startsWith("recovery-")) await heldRecovery;
      await route.fulfill({ response, json: body });
    });
    try {
      await page.goto(runtime.launchUrl);
      await page.getByText("Advanced file tools", { exact: true }).click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByRole("alert")).toContainText(
        invalid.endsWith("json") ? "The local service returned an unreadable response." :
          invalid === "schema" ? "The local service returned an invalid response." : "Reconciliation unavailable");
      await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
      await expect(panel.getByRole("heading", { name: /^Sessions found/ })).toHaveCount(0);
      await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
      if (invalid.startsWith("recovery-")) {
        releaseRecovery();
        await page.unrouteAll({ behavior: "wait" });
        await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
        await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
      } else expect(catalogReads).toBe(1);
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByRole("heading", { name: "Sessions found 1" })).toBeVisible();
      if (!invalid.startsWith("recovery-")) expect(catalogReads).toBe(2);
    } finally {
      releaseRecovery();
      try { await page.unrouteAll({ behavior: "wait" }); }
      finally { await runtime.close(); await rm(root, { recursive: true }); }
    }
  });
}

for (const losses of [1, 2]) {
  test(`next-catalog recovery restores the validated first page after ${losses} lost responses without rescanning the source`, async ({ page }) => {
    const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
    const rows = Array.from({ length: 21 }, (_, index) => ({
      ...raw, spanId: (index + 1).toString(16).padStart(16, "0"),
      attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-${index}` },
    }));
    const { root, runtime } = await fixture(rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
    let scans = 0, lost = 0, releaseRecovery;
    const heldRecovery = new Promise((resolve) => { releaseRecovery = resolve; });
    page.on("request", (request) => { if (request.url().endsWith("/api/scan")) scans++; });
    await page.route("**/api/scan/catalog", async (route) => {
      const response = await route.fetch();
      const cursor = route.request().postDataJSON().cursor;
      if ((cursor !== null || lost > 0) && lost < losses) {
        lost++;
        await route.abort("failed");
      } else {
        if (losses === 2 && lost === losses && cursor === null) await heldRecovery;
        await route.fulfill({ response });
      }
    });
    try {
      await page.goto(runtime.launchUrl);
      await page.getByText("Advanced file tools", { exact: true }).click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByText("Showing 1–20 of 21 sessions", { exact: true })).toBeVisible();
      await panel.getByRole("button", { name: "Next session page" }).click();
      await expect(panel.getByRole("alert")).toBeVisible();
      if (losses === 2) {
        await expect.poll(() => lost).toBe(losses);
        await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
        await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
        await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
        releaseRecovery();
      }
      await expect(panel.getByText("Showing 1–20 of 21 sessions", { exact: true })).toBeVisible();
      await expect(panel.getByRole("button", { name: "Next session page" })).toBeEnabled();
      expect(scans).toBe(1);
      expect(lost).toBe(losses);
      await panel.getByRole("button", { name: "Next session page" }).click();
      await expect(panel.getByText("Showing 21–21 of 21 sessions", { exact: true })).toBeVisible();
      expect(scans).toBe(1);
    } finally {
      releaseRecovery();
      try { await page.unrouteAll({ behavior: "wait" }); }
      finally { await runtime.close(); await rm(root, { recursive: true }); }
    }
  });
}

test("delayed status after a rejected catalog page cannot restore session controls while cleanup polling continues", async ({ page }) => {
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  const rows = Array.from({ length: 21 }, (_, index) => ({
    ...raw, spanId: (index + 1).toString(16).padStart(16, "0"),
    attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-${index}` },
  }));
  const { root, runtime } = await fixture(rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
  let paging = false, rejected = false, statusReads = 0, catalogReads = 0;
  let allowPage, releaseStatus;
  const progressObserved = new Promise((resolve) => { allowPage = resolve; });
  const heldStatus = new Promise((resolve) => { releaseStatus = resolve; });
  await page.route("**/api/scan/catalog", async (route) => {
    catalogReads++;
    const response = await route.fetch();
    const body = await response.json();
    if (body.offset > 0) {
      paging = true;
      await progressObserved;
      body.sessions[0].executions = 2;
      rejected = true;
    }
    await route.fulfill({ response, json: body });
  });
  await page.route("**/api/scan/status", async (route) => {
    const response = await route.fetch();
    if (rejected && ++statusReads === 1) await heldStatus;
    await route.fulfill({ response });
    if (paging && !rejected) allowPage();
  });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByText("Showing 1–20 of 21 sessions", { exact: true })).toBeVisible();
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    await panel.getByRole("button", { name: "Next session page" }).click();
    await expect.poll(() => statusReads).toBeGreaterThan(1);
    await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
    await expect(panel.getByRole("heading", { name: /^Sessions found/ })).toHaveCount(0);
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Open session report" })).toHaveCount(0);
    expect(catalogReads).toBe(2);
    releaseStatus();
    await page.unrouteAll({ behavior: "wait" });
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
  } finally {
    releaseStatus();
    try { await page.unrouteAll({ behavior: "wait" }); }
    finally { await runtime.close(); await rm(root, { recursive: true }); }
  }
});

test("cancel acknowledges a running bounded-record scan within one second and never publishes stale evidence", async ({ page }) => {
  test.setTimeout(60_000);
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  raw.padding = "";
  raw.padding = "x".repeat(64 * 1024 - Buffer.byteLength(JSON.stringify(raw)) - 1);
  const bytes = Buffer.from(JSON.stringify(raw) + "\n");
  expect(bytes.length).toBe(64 * 1024);
  const { root, file, runtime } = await fixture("");
  try {
    const handle = await open(file, "w");
    try {
      for (let index = 0; index < 384 * 1024 * 1024 / bytes.length; index++) {
        let written = 0;
        while (written < bytes.length) {
          const result = await handle.write(bytes, written, bytes.length - written);
          expect(result.bytesWritten).toBeGreaterThan(0);
          written += result.bytesWritten;
        }
      }
    } finally { await handle.close(); }
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Cancel scan" })).toBeVisible();
    const response = page.waitForResponse((response) => response.url().endsWith("/api/scan/cancel"));
    const started = Date.now();
    await panel.getByRole("button", { name: "Cancel scan" }).click();
    expect((await response).status()).toBe(202);
    expect(Date.now() - started).toBeLessThan(1000);
    await expect(panel.getByText("cancelled", { exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    expect(runtime.service.view).toBeNull();
    expect(runtime.service.scanCatalog.status.cleanupPending).toBe(false);
    expect((await stat(file)).size).toBe(384 * 1024 * 1024);
    expect(await readdir(root)).toEqual(["fictional.jsonl"]);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("a delayed initial catalog response cannot resurrect a cancelled generation", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  let arrived;
  const catalogArrived = new Promise((resolve) => { arrived = resolve; });
  await page.route("**/api/scan/catalog", async (route) => {
    const response = await route.fetch();
    arrived();
    await held;
    await route.fulfill({ response });
  });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await catalogArrived;
    await panel.getByRole("button", { name: "Cancel scan" }).click();
    await expect(panel.getByText("cancelled", { exact: true })).toBeVisible();
    const response = page.waitForResponse((response) => response.url().endsWith("/api/scan/catalog"));
    release();
    await response;
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
  } finally {
    release();
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("late reconciliation from an unmounted panel cannot relock its parent", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  let holding = true;
  const pending = [];
  await page.route("**/api/scan/status", async (route) => {
    if (!holding) { await route.continue(); return; }
    const response = await route.fetch();
    let finish;
    const choice = new Promise((resolve) => { finish = resolve; });
    pending.push(finish);
    if (await choice) await route.abort("failed");
    else await route.fulfill({ response });
  });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect.poll(() => pending.length).toBeGreaterThanOrEqual(3);
    holding = false;
    pending.forEach((finish, index) => { if (index !== 1) finish(false); });
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Read source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
    const failed = page.waitForEvent("requestfailed", {
      predicate: (request) => request.url().endsWith("/api/scan/status"),
    });
    pending[1](true);
    await failed;
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
    await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
  } finally {
    holding = false;
    pending.forEach((finish) => finish(false));
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("a start request lost before admission cannot restore the previous scan catalog", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    const previous = runtime.service.scanCatalog.status.id;
    await page.route("**/api/scan", (route) => route.abort("failed"));
    await panel.getByRole("button", { name: "Rescan JSONL source" }).click();
    await expect(panel.getByRole("alert")).toHaveText(/not accepted or was superseded/);
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Scan JSONL source", exact: true })).toBeEnabled();
    expect(runtime.service.scanCatalog.status.id).toBe(previous);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

for (const [lostRoute, losses] of [["/api/scan", 1], ["/api/scan/catalog", 1], ["/api/scan/catalog", 2]]) {
  test(`${losses} lost ${lostRoute} responses restore the completed catalog without rescanning`, async ({ page }) => {
    const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
    const { root, runtime } = await fixture(text);
    let lost = 0;
    let scans = 0;
    page.on("request", (request) => { if (request.url().endsWith("/api/scan")) scans++; });
    await page.route(`**${lostRoute}`, async (route) => {
      if (lost === losses) { await route.continue(); return; }
      lost++;
      await route.fetch();
      await route.abort("failed");
    });
    try {
      await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
      const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
      await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
      await expect(panel.getByLabel("Scanned session")).toBeEnabled();
      await panel.getByLabel("Scanned session").selectOption({ index: 1 });
      await panel.getByRole("button", { name: "Load original evidence" }).click();
      await expect(panel.locator("article")).not.toHaveCount(0);
      expect(scans).toBe(1);
      expect(lost).toBe(losses);
    } finally {
      await runtime.close();
      await rm(root, { recursive: true });
    }
  });
}

test("unknown initial cleanup keeps reconciling until status transport recovers", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  let recover = false;
  let polls = 0;
  await page.route("**/api/scan", async (route) => { await route.fetch(); await route.abort("failed"); });
  await page.route("**/api/scan/status", async (route) => {
    polls++;
    if (recover) await route.continue();
    else await route.abort("failed");
  });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByText("Checking source cleanup before accepting new work…")).toBeVisible();
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeDisabled();
    recover = true;
    await expect(panel.getByLabel("Scanned session")).toBeEnabled();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    expect(polls).toBeGreaterThan(1);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("expired catalog pagination clears cached sessions and evidence before allowing a rescan", async ({ page }) => {
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  const text = Array.from({ length: 22 }, (_, index) => JSON.stringify({ ...raw,
    spanId: (index + 1).toString(16).padStart(16, "0"),
    attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-expiry-${index}` } })).join("\n") + "\n";
  const { root, runtime } = await fixture(text);
  let expired = false;
  await page.route("**/api/scan/catalog", async (route) => {
    if (expired) await route.fulfill({ status: 409, json: { error: { code: "SCAN_EXPIRED", message: "The scan expired; refresh." } } });
    else await route.continue();
  });
  await page.route("**/api/scan/status", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    if (expired) body.scan = { ...body.scan, phase: "budget-exceeded", reason: "The scan exceeded its lifetime budget.",
      sessions: null, unassigned: null, classification: null, reconciliation: null, cleanupPending: false };
    await route.fulfill({ response, json: body });
  });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Next session page" })).toBeEnabled();
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByLabel("Original evidence page")).toBeVisible();
    expired = true;
    await panel.getByRole("button", { name: "Next session page" }).click();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByLabel("Original evidence page")).toHaveCount(0);
    await expect(panel.getByText("budget-exceeded", { exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("an expired status after a lost scan response does not restore a catalog or lock the rescan control", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  let catalogRequests = 0;
  await page.route("**/api/scan", async (route) => { await route.fetch(); await route.abort("failed"); });
  await page.route("**/api/scan/status", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    body.scan = { ...body.scan, phase: "budget-exceeded", reason: "The scan exceeded its lifetime budget.",
      sessions: null, unassigned: null, classification: null, reconciliation: null, cleanupPending: false };
    await route.fulfill({ response, json: body });
  });
  await page.route("**/api/scan/catalog", async (route) => { catalogRequests++; await route.continue(); });
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByText("budget-exceeded", { exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
    expect(catalogRequests).toBe(0);
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("a source-changed detail failure clears the invalidated catalog and evidence before allowing a rescan", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, file, runtime } = await fixture(text);
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByLabel("Original evidence page")).toBeVisible();
    await writeFile(file, '{"scopeMetrics":[]}\n');
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByText("source-changed", { exact: true })).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByLabel("Original evidence page")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Load original evidence" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
    await panel.getByRole("button", { name: "Rescan JSONL source" }).click();
    await expect(panel.getByText("partial", { exact: true })).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toHaveValue("");
  } finally {
    await runtime.close();
    await rm(root, { recursive: true });
  }
});

test("a lost status response retains the current catalog page, selection and loaded evidence until cleanup recovers", async ({ page }) => {
  const raw = JSON.parse((await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8")).split("\n")[0]);
  const rows = Array.from({ length: 21 }, (_, index) => ({
    ...raw, spanId: (index + 1).toString(16).padStart(16, "0"),
    attributes: { ...raw.attributes, "gen_ai.conversation.id": `fictional-${index}` },
  }));
  const { root, runtime } = await fixture(rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
  let recover = false, detailsReturned = false, lostStatus = 0, catalogRequests = 0;
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Next session page" })).toBeEnabled();
    await panel.getByRole("button", { name: "Next session page" }).click();
    await expect(panel.getByText("Showing 21–21 of 21 sessions", { exact: true })).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toBeEnabled();
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    const selected = await panel.getByLabel("Scanned session").inputValue();
    await page.route("**/api/scan/catalog", async (route) => {
      catalogRequests++;
      await route.continue();
    });
    await page.route("**/api/scan/details", async (route) => {
      const response = await route.fetch();
      detailsReturned = true;
      await route.fulfill({ response });
    });
    await page.route("**/api/scan/status", async (route) => {
      if (detailsReturned && !recover) {
        lostStatus++;
        await route.abort("failed");
      } else await route.continue();
    });
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect.poll(() => lostStatus).toBeGreaterThan(0);
    await expect(panel.getByRole("alert")).toBeVisible();
    await expect(panel.getByLabel("Original evidence page")).toBeVisible();
    await expect(panel.getByText("Showing 21–21 of 21 sessions", { exact: true })).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toHaveValue(selected);
    await expect(panel.getByRole("button", { name: "Load original evidence" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeDisabled();
    recover = true;
    await expect(panel.getByRole("button", { name: "Load original evidence" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeEnabled();
    await expect(panel.getByLabel("Original evidence page")).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toHaveValue(selected);
    await expect(panel.getByText("Showing 21–21 of 21 sessions", { exact: true })).toBeVisible();
    expect(catalogRequests).toBe(0);
  } finally {
    recover = true;
    try { await page.unrouteAll({ behavior: "wait" }); }
    finally { await runtime.close(); await rm(root, { recursive: true }); }
  }
});

test("failed detail responses reconcile cleanup before unlocking even when a progress response is delayed", async ({ page }) => {
  const text = await readFile(new URL("../fixtures/otel.jsonl", import.meta.url), "utf8");
  const { root, runtime } = await fixture(text);
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  let statusRequests = 0;
  let recovered = false;
  try {
    await page.goto(runtime.launchUrl);
    await page.getByText("Advanced file tools", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Bounded JSONL scan" });
    await panel.getByRole("button", { name: "Scan JSONL source", exact: true }).click();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    await panel.getByLabel("Scanned session").selectOption({ index: 1 });
    await page.route("**/api/scan/status", async (route) => {
      const response = await route.fetch();
      if (++statusRequests === 1) {
        await held;
        await route.fulfill({ response });
      } else {
        const body = await response.json();
        if (!recovered) body.scan = { ...body.scan, phase: "cleanup-failed", cleanupPending: true,
          reconciliation: null, sessions: null, unassigned: null, classification: null };
        await route.fulfill({ response, json: body });
      }
    });
    await page.route("**/api/scan/details", async (route) => {
      await route.fulfill({ status: 503, json: { error: { code: "SOURCE_CLEANUP_FAILED", message: "Fictional detail cleanup failure." } } });
    });
    await page.route("**/api/cancel", async (route) => { recovered = true; await route.continue(); });
    await panel.getByRole("button", { name: "Load original evidence" }).click();
    await expect(panel.getByRole("button", { name: "Retry source cleanup" })).toBeVisible();
    await expect(panel.getByLabel("Scanned session")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Read source", exact: true })).toBeDisabled();
    release();
    await panel.getByRole("button", { name: "Retry source cleanup" }).click();
    await expect(panel.getByRole("button", { name: "Rescan JSONL source" })).toBeEnabled();
    expect(statusRequests).toBeGreaterThan(1);
  } finally {
    release();
    await runtime.close();
    await rm(root, { recursive: true });
  }
});
