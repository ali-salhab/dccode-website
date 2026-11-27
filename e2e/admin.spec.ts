import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@example.com", password: process.env.E2E_ADMIN_PASSWORD ?? "E2e-Password-2026" };
const EDITOR = { email: "e2e-editor@example.com", password: "Editor-Password-2026" };

async function login(page: Page, creds: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.locator("#email").fill(creds.email);
  await page.locator("#password").fill(creds.password);
  await page.getByRole("button", { name: "دخول" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function chooseSelect(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.describe.serial("admin dashboard", () => {
  test("protects admin routes and APIs", async ({ page, request }) => {
    await page.goto("/admin/services");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fservices/);
    const upload = await request.post("/api/admin/media", { multipart: { folder: "general" }, headers: { origin: "http://localhost:3100" } });
    expect([401, 403]).toContain(upload.status());
    const preview = await request.get("/api/preview?type=page&id=home");
    expect(preview.status()).toBe(401);
  });

  test("rejects a wrong password", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator("#email").fill(ADMIN.email);
    await page.locator("#password").fill("not-the-password-1");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.locator("form [role=alert]")).toContainText("غير صحيحة");
  });

  test("shows real dashboard data", async ({ page }) => {
    await login(page, ADMIN);
    await expect(page.getByText("إجمالي المشاريع")).toBeVisible();
    await expect(page.getByText("استبدل المشاريع والأعمال التوضيحية")).toBeVisible();
  });

  test("creates and publishes a service that appears on the website", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/services/new");
    await page.locator('input[name="title.ar"]').fill("خدمة اختبار شاملة");
    await page.locator('input[name="slug"]').fill("e2e-test-service");
    await page.locator('textarea[name="excerpt.ar"]').fill("وصف مختصر لخدمة الاختبار.");
    await page.getByRole("tab", { name: "English" }).click();
    await page.locator('input[name="title.en"]').fill("End-to-end Test Service");
    await chooseSelect(page, "حالة النشر", "منشور");
    await page.getByRole("button", { name: "حفظ ونشر" }).click();
    await page.getByRole("button", { name: "نشر الآن" }).click();
    await expect(page).toHaveURL(/\/admin\/services\/[a-f0-9]{24}$/);

    await page.goto("/en/services/e2e-test-service");
    await expect(page.locator("h1")).toHaveText("End-to-end Test Service");
    await page.goto("/ar/services");
    await expect(page.getByRole("heading", { name: "خدمة اختبار شاملة" })).toBeVisible();
  });

  test("rejects duplicate slugs with a clear message", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/services/new");
    await page.locator('input[name="title.ar"]').fill("خدمة مكررة");
    await page.locator('input[name="slug"]').fill("e2e-test-service");
    await page.getByRole("button", { name: "حفظ", exact: true }).click();
    await expect(page.getByText("الرابط المختصر مستخدم مسبقاً").first()).toBeVisible();
  });

  test("uploads an image to the media library", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/media");
    const png = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#14263D" } }).png().toBuffer();
    await page.locator('input[type="file"]').first().setInputFiles({ name: "e2e-upload.png", mimeType: "image/png", buffer: png });
    await expect(page.getByText("e2e-upload.png").first()).toBeVisible({ timeout: 60_000 });

    // A disguised non-image is rejected by signature checks.
    await page.locator('input[type="file"]').first().setInputFiles({ name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
    await expect(page.getByText("نوع الملف غير مدعوم").first()).toBeVisible({ timeout: 30_000 });
  });

  test("receives contact messages in the dashboard", async ({ page }) => {
    await page.goto("/ar/contact");
    await page.getByLabel(/الاسم الكامل/).fill("زائر الاختبار");
    await page.getByLabel(/رقم الهاتف/).fill("+963 944 123 456");
    await page.getByLabel(/^الرسالة/).fill("نرغب في الحصول على عرض سعر لمشروع سكني.");
    await page.getByRole("checkbox").check();
    await page.waitForTimeout(3000);
    await page.getByRole("button", { name: "إرسال الطلب" }).click();
    await expect(page.getByRole("status")).toContainText("تم استلام رسالتك");

    await login(page, ADMIN);
    await page.goto("/admin/messages");
    await page.getByRole("link", { name: /زائر الاختبار/ }).first().click();
    await expect(page.getByText("نرغب في الحصول على عرض سعر")).toBeVisible();
    await expect(page.getByText("مقروءة").first()).toBeVisible();
  });

  test("creates an editor whose permissions are restricted", async ({ page, browser }) => {
    await login(page, ADMIN);
    await page.goto("/admin/users/new");
    await page.locator('input[name="name"]').fill("Editor User");
    await page.locator('input[name="email"]').fill(EDITOR.email);
    await page.locator('input[name="password"]').fill(EDITOR.password);
    await page.getByRole("button", { name: "حفظ", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/users\/[a-f0-9]{24}$/);

    const ctx = await browser.newContext();
    const editorPage = await ctx.newPage();
    await login(editorPage, EDITOR);
    await editorPage.goto("/admin/users");
    await expect(editorPage).toHaveURL(/denied=1/);
    await editorPage.goto("/admin/settings");
    await expect(editorPage).toHaveURL(/denied=1/);
    await editorPage.goto("/admin/services/new");
    await editorPage.getByRole("combobox", { name: "حالة النشر" }).click();
    await expect(editorPage.getByRole("option", { name: "منشور" })).toHaveCount(0);
    await ctx.close();
  });

  test("logs out", async ({ page }) => {
    await login(page, ADMIN);
    await page.getByRole("button", { name: "الحساب" }).click();
    await page.getByRole("menuitem", { name: "تسجيل الخروج" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
