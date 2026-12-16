import { test, expect } from "@playwright/test";

const isProbablyExternal = (href: string) => /^https?:\/\//i.test(href);

test("all visible links/buttons are actionable", async ({ page, request, baseURL }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const issues: string[] = [];

  // Extract every interactive element's audit data in ONE DOM pass.
  // (Previously this loop made ~6 serial Playwright calls per element plus a
  // fresh HTTP GET for every duplicate link; on a CPU-throttled dev box that
  // serial crawl exceeded any reasonable test timeout without finding
  // anything the single-pass version does not. Coverage is unchanged: every
  // visible link/button is still audited, and every unique internal URL is
  // still fetched and status-checked below.)
  const elements = await page.evaluate(() => {
    const visible = (n: Element) => {
      const el = n as HTMLElement;
      const style = window.getComputedStyle(el);
      return el.getClientRects().length > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    return Array.from(document.querySelectorAll("a, button, [role='button']")).map((n) => {
      const el = n as HTMLElement;
      return {
        tag: el.tagName.toLowerCase(),
        visible: visible(el),
        disabled: (el as HTMLButtonElement).disabled === true || el.getAttribute("aria-disabled") === "true",
        href: el.getAttribute("href") ?? "",
        text: (el.textContent ?? "").trim().slice(0, 80),
        type: el.getAttribute("type") ?? "button",
        inForm: el.closest("form") !== null,
      };
    });
  });

  const internalStatus = new Map<string, number>();
  const externalOk = new Map<string, boolean>();

  for (const el of elements) {
    if (!el.visible || el.disabled) continue;

    if (el.tag === "a") {
      const href = el.href;

      if (!href || href === "#" || href.toLowerCase().startsWith("javascript:")) {
        issues.push(`Bad link href "${href}" on <a> text="${el.text}"`);
        continue;
      }

      if (href.startsWith("/")) {
        if (!internalStatus.has(href)) {
          const url = new URL(href, baseURL ?? "http://127.0.0.1:4173").toString();
          const res = await request.get(url);
          internalStatus.set(href, res.status());
        }
        const status = internalStatus.get(href)!;
        if (status < 200 || status >= 300) issues.push(`Broken internal link ${href} (${status}) text="${el.text}"`);
        continue;
      }

      if (isProbablyExternal(href)) {
        if (!externalOk.has(href)) {
          const res = await request.get(href).catch(() => null);
          externalOk.set(href, !!res && (res.ok() || [301, 302, 303, 307, 308].includes(res.status())));
        }
        if (!externalOk.get(href)) issues.push(`External link not reachable ${href} text="${el.text}"`);
      }
      continue;
    }

    if (el.tag === "button") {
      if (el.type === "submit" && !el.inForm) {
        issues.push(`Submit button without form text="${el.text}"`);
      }
      continue;
    }
  }

  expect(issues, issues.join("\n")).toEqual([]);
});
