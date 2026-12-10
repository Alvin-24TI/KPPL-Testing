const { test, expect } = require("@playwright/test");
const path = require("path");
const fs = require("fs");

const screenshotDir = path.join(__dirname, "../screenshots");
fs.mkdirSync(screenshotDir, { recursive: true });

test.describe("End-to-End Testing - Alur Peminjaman Sarpras PCR (Chromium)", () => {
  test("E2E-01: Halaman Login & Validasi Gagal Password Salah", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Selamat Datang")).toBeVisible();
    await page.screenshot({
      path: path.join(screenshotDir, "e2e-01-login-page.png"),
      fullPage: true,
    });

    await page.fill('input[name="email"]', "peminjam@sarpras.ac.id");
    await page.fill('input[name="password"]', "password_salah");
    await page.click('button[type="submit"]');

    await expect(page.getByText("Email atau password salah")).toBeVisible();
    await page.screenshot({
      path: path.join(screenshotDir, "e2e-02-login-error.png"),
      fullPage: true,
    });
  });

  test("E2E-02: Login Peminjam -> Dashboard -> Pengajuan Peminjaman Barang -> Sukses", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.fill('input[name="email"]', "peminjam@sarpras.ac.id");
    await page.fill('input[name="password"]', "peminjam123");
    await page.click('button[type="submit"]');

    await page.waitForURL("**/peminjam**");
    await page.waitForTimeout(800);
    await page.screenshot({
      path: path.join(screenshotDir, "e2e-03-dashboard-peminjam.png"),
      fullPage: true,
    });

    await page.goto("/peminjam/peminjaman-barang");
    await expect(page.getByText("Form Peminjaman Barang")).toBeVisible();

    await page.selectOption("select", "Proyektor Epson EB-X500");
    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(0).fill("2026-12-24");
    await dateInputs.nth(1).fill("2026-12-25");
    await page.locator("textarea").fill("Presentasi Pengujian Automation KPPL");

    await page.screenshot({
      path: path.join(screenshotDir, "e2e-04-form-peminjaman.png"),
      fullPage: true,
    });

    await page.click('button[type="submit"]');
    await expect(page.getByText("Pengajuan Barang Berhasil!")).toBeVisible();

    await page.screenshot({
      path: path.join(screenshotDir, "e2e-05-pengajuan-sukses.png"),
      fullPage: true,
    });
  });
});
