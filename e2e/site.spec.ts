import { expect, test } from "@playwright/test";

test.describe("public website", () => {
  test("redirects / to the default locale with RTL Arabic layout", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toContainText("نبني الحاضر");
    await expect(page.getByRole("navigation", { name: "التنقل الرئيسي" }).first()).toBeVisible();
  });

  test("English pages are LTR and the language switch keeps the current page", async ({ page }) => {
    await page.goto("/ar/services");
    await page.locator("header a[hreflang=en]").first().click();
    await expect(page).toHaveURL(/\/en\/services$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("h1")).toHaveText("Our Services");
  });

  test("service detail page renders content, structured data and canonical links", async ({ page }) => {
    await page.goto("/ar/services/general-contracting");
    await expect(page.locator("h1")).toHaveText("المقاولات العامة");
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLd.some((j) => j.includes('"@type":"Service"'))).toBe(true);
    expect(jsonLd.some((j) => j.includes("BreadcrumbList"))).toBe(true);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ar\/services\/general-contracting$/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/services\/general-contracting$/);
  });

  test("sample projects are clearly labelled and not indexed", async ({ page }) => {
    await page.goto("/en/projects/sample-contemporary-villa");
    await expect(page.getByText(/demonstration project/i).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("project filter narrows results by category", async ({ page }) => {
    await page.goto("/en/projects?category=interiors");
    await expect(page.getByRole("heading", { name: "Office Headquarters Fit-out" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Family House" })).toHaveCount(0);
  });

  test("previous works open in a lightbox", async ({ page }) => {
    await page.goto("/en/previous-works");
    await page.getByRole("button", { name: /View image/ }).first().click();
    const dialog = page.locator("dialog.lightbox");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("unknown pages return a localized 404", async ({ page }) => {
    const res = await page.goto("/ar/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("الصفحة غير موجودة")).toBeVisible();
  });

  test("sends security headers and serves robots/sitemap", async ({ request }) => {
    const res = await request.get("/ar");
    expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers()["x-frame-options"]).toBe("DENY");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");

    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/ar/services/general-contracting");
    expect(sitemap).toContain("/en/services/general-contracting");
    expect(sitemap).not.toContain("sample-contemporary-villa");
  });
});

test.describe("contact form", () => {
  test("validates input and stores a valid request", async ({ page }) => {
    await page.goto("/en/contact");
    await page.getByLabel(/Full name/).fill("A");
    await page.getByLabel(/^Message/).fill("short");
    await page.waitForTimeout(3000); // submissions faster than a person could type are treated as spam
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Please correct" })).toBeVisible();

    await page.getByLabel(/Full name/).fill("E2E Visitor");
    await page.getByLabel(/^Email/).fill("visitor@example.com");
    await page.getByLabel(/^Subject/).fill("E2E quote request");
    await page.getByLabel(/^Message/).fill("We would like a quotation for a two-storey villa.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByRole("status")).toContainText("Message received");
  });
});
