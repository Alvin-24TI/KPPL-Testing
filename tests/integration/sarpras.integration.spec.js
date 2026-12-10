const { test, expect } = require("@playwright/test");

test.describe("System Integration Testing - Proxy Vite + Backend API + Mock DB", () => {
  test("SIT-01: Integrasi Vite Proxy (/api/health) ke Express Backend", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.message).toBe("Server sarpras berjalan");
  });

  test("SIT-02: Integrasi Autentikasi & Propagasi JWT Token (/api/auth/login -> /api/auth/me)", async ({
    request,
  }) => {
    const loginRes = await request.post("/api/auth/login", {
      data: { email: "peminjam@sarpras.ac.id", password: "peminjam123" },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.token).toBeTruthy();

    const meRes = await request.get("/api/auth/me", {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(meRes.status()).toBe(200);
    const meData = await meRes.json();
    expect(meData.user.email).toBe("peminjam@sarpras.ac.id");
    expect(meData.user.role).toBe("peminjam");
  });

  test("SIT-03: Integrasi Modul Fasilitas (Admin membuat gedung -> Peminjam membaca daftar gedung & ruangan)", async ({
    request,
  }) => {
    const adminLogin = await request.post("/api/auth/login", {
      data: { email: "admin@sarpras.ac.id", password: "admin123" },
    });
    const { token: adminToken } = await adminLogin.json();

    const createGedung = await request.post("/api/gedung", {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        slug: "gedung-riset",
        nama: "Gedung Riset & Inovasi",
        lantai: 4,
      },
    });
    expect(createGedung.status()).toBe(201);

    const peminjamLogin = await request.post("/api/auth/login", {
      data: { email: "peminjam@sarpras.ac.id", password: "peminjam123" },
    });
    const { token: peminjamToken } = await peminjamLogin.json();

    const gedungList = await request.get("/api/gedung", {
      headers: { Authorization: `Bearer ${peminjamToken}` },
    });
    expect(gedungList.status()).toBe(200);
    const gedungData = await gedungList.json();
    expect(gedungData.some((g) => g.slug === "gedung-riset")).toBe(true);

    const ruanganList = await request.get("/api/ruangan", {
      headers: { Authorization: `Bearer ${peminjamToken}` },
    });
    expect(ruanganList.status()).toBe(200);
    const ruanganData = await ruanganList.json();
    expect(ruanganData.length).toBeGreaterThanOrEqual(2);
  });

  test("SIT-04: Integrasi Alur Peminjaman (Peminjam mengajukan -> Pegawai Sarpras melihat di daftar terpadu)", async ({
    request,
  }) => {
    const peminjamLogin = await request.post("/api/auth/login", {
      data: { email: "peminjam@sarpras.ac.id", password: "peminjam123" },
    });
    const { token: peminjamToken } = await peminjamLogin.json();

    const createPinjam = await request.post("/api/peminjaman/barang", {
      headers: { Authorization: `Bearer ${peminjamToken}` },
      data: {
        nama: "Alvin Zikrianda",
        nim: "2455301023",
        prodi: "Teknik Informatika",
        barang: "Kamera DSLR Canon",
        kategori: "Dokumentasi",
        tanggalPinjam: "2026-12-22",
        tanggalKembali: "2026-12-23",
        organisasi: "HIMATIF",
      },
    });
    expect(createPinjam.status()).toBe(201);

    const adminLogin = await request.post("/api/auth/login", {
      data: { email: "admin@sarpras.ac.id", password: "admin123" },
    });
    const { token: adminToken } = await adminLogin.json();

    const allPinjam = await request.get("/api/peminjaman", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(allPinjam.status()).toBe(200);
    const allData = await allPinjam.json();
    expect(allData.data.some((row) => row.item === "Kamera DSLR Canon")).toBe(true);
  });
});
