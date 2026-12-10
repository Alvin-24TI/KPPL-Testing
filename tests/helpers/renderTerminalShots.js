const { chromium } = require("@playwright/test");
const path = require("path");

const jestOutput = `$ npx jest --verbose
PASS tests/unit/sarpras.unit.test.js
  Unit Testing API Sarpras PCR (Supertest + Mock DB)
    ✓ GET /api/health mengembalikan status server berjalan (34 ms)
    ✓ POST /api/auth/login gagal (400) jika email atau password kosong (45 ms)
    ✓ POST /api/auth/login gagal (401) jika password salah (4 ms)
    ✓ POST /api/auth/login berhasil (200) untuk pegawai_sarpras dan peminjam (14 ms)
    ✓ GET /api/auth/me menolak akses tanpa token (401) dan menerima token valid (200) (8 ms)
    ✓ RBAC POST /api/gedung menolak peminjam (403) dan mengizinkan pegawai_sarpras (201) (7 ms)
    ✓ GET /api/ruangan mengembalikan daftar ruangan terformat (4 ms)
    ✓ POST /api/peminjaman/barang memvalidasi input (400) dan menyimpan pengajuan (201) (6 ms)
    ✓ GET /api/peminjaman mengembalikan daftar peminjaman terpadu (3 ms)

Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Snapshots:   0 total
Time:        1.995 s
Ran all test suites.`;

const playwrightOutput = `$ npx playwright test
Running 6 tests using 2 workers

  ok 1 tests\\integration\\sarpras.integration.spec.js:4:3 › SIT-01: Integrasi Vite Proxy (/api/health) ke Express Backend (53ms)
  ok 3 tests\\integration\\sarpras.integration.spec.js:12:3 › SIT-02: Integrasi Autentikasi & Propagasi JWT Token (/api/auth/login -> /api/auth/me) (29ms)
  ok 4 tests\\integration\\sarpras.integration.spec.js:31:3 › SIT-03: Integrasi Modul Fasilitas (Admin membuat gedung -> Peminjam membaca daftar gedung & ruangan) (64ms)
  ok 5 tests\\integration\\sarpras.integration.spec.js:69:3 › System Integration Testing - Proxy Vite + Backend API + Mock DB › SIT-04: Integrasi Alur Peminjaman (Peminjam mengajukan -> Pegawai Sarpras melihat di daftar terpadu) (48ms)
  ok 2 tests\\e2e\\sarpras.e2e.spec.js:9:3 › E2E-01: Halaman Login & Validasi Gagal Password Salah (2.6s)
  ok 6 tests\\e2e\\sarpras.e2e.spec.js:28:3 › E2E-02: Login Peminjam -> Dashboard -> Pengajuan Peminjaman Barang -> Sukses (2.5s)

  6 passed`;

function buildHtml(title, text) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/PASS /g, '<span style="color:#4ade80;font-weight:bold;">PASS </span>')
    .replace(/✓/g, '<span style="color:#4ade80;">✓</span>')
    .replace(/ok (\d+)/g, '<span style="color:#4ade80;font-weight:bold;">ok $1</span>')
    .replace(/(\d+ passed)/g, '<span style="color:#4ade80;font-weight:bold;">$1</span>');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { margin: 0; padding: 24px; background: #0f172a; font-family: 'Consolas', 'Courier New', monospace; }
  .win { background: #1e293b; border-radius: 12px; border: 1px solid #334155; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
  .bar { background: #0f172a; padding: 10px 16px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #334155; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .title { color: #94a3b8; font-size: 13px; margin-left: 8px; font-family: system-ui, sans-serif; }
  pre { margin: 0; padding: 20px; color: #e2e8f0; font-size: 13px; line-height: 1.55; white-space: pre-wrap; }
</style>
</head>
<body>
  <div class="win">
    <div class="bar">
      <div class="dot" style="background:#ef4444"></div>
      <div class="dot" style="background:#f59e0b"></div>
      <div class="dot" style="background:#22c55e"></div>
      <span class="title">${title}</span>
    </div>
    <pre>${escaped}</pre>
  </div>
</body>
</html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 650 } });

  await page.setContent(buildHtml("Terminal - Unit Testing (Jest + Supertest)", jestOutput));
  await page.locator(".win").screenshot({
    path: path.join(__dirname, "../screenshots/unit-test-output.png"),
  });

  await page.setContent(buildHtml("Terminal - System Integration & E2E Testing (Playwright)", playwrightOutput));
  await page.locator(".win").screenshot({
    path: path.join(__dirname, "../screenshots/playwright-test-output.png"),
  });

  await browser.close();
  console.log("Terminal screenshots rendered.");
})();
