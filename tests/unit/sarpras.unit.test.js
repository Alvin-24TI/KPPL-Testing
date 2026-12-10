const request = require("supertest");
const { createMockDb } = require("../helpers/mockDb");

const mockDb = createMockDb();

jest.mock("../../backend/config/db", () => ({
  getPool: () => mockDb.pool,
  getDbConfig: () => ({}),
  testConnection: async () => {},
}));

const { createApp } = require("../../backend/app");

describe("Unit Testing API Sarpras PCR (Supertest + Mock DB)", () => {
  const app = createApp();
  let adminToken = "";
  let peminjamToken = "";

  test("GET /api/health mengembalikan status server berjalan", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Server sarpras berjalan");
  });

  test("POST /api/auth/login gagal (400) jika email atau password kosong", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("POST /api/auth/login gagal (401) jika password salah", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@sarpras.ac.id", password: "salah" });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("POST /api/auth/login berhasil (200) untuk pegawai_sarpras dan peminjam", async () => {
    const adminRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@sarpras.ac.id", password: "admin123" });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.success).toBe(true);
    expect(adminRes.body.token).toBeTruthy();
    expect(adminRes.body.user.role).toBe("pegawai_sarpras");
    adminToken = adminRes.body.token;

    const peminjamRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "peminjam@sarpras.ac.id", password: "peminjam123" });
    expect(peminjamRes.status).toBe(200);
    expect(peminjamRes.body.user.role).toBe("peminjam");
    peminjamToken = peminjamRes.body.token;
  });

  test("GET /api/auth/me menolak akses tanpa token (401) dan menerima token valid (200)", async () => {
    const unauth = await request(app).get("/api/auth/me");
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${peminjamToken}`);
    expect(auth.status).toBe(200);
    expect(auth.body.user.email).toBe("peminjam@sarpras.ac.id");
  });

  test("RBAC POST /api/gedung menolak peminjam (403) dan mengizinkan pegawai_sarpras (201)", async () => {
    const forbidden = await request(app)
      .post("/api/gedung")
      .set("Authorization", `Bearer ${peminjamToken}`)
      .send({ slug: "gedung-baru", nama: "Gedung Baru" });
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post("/api/gedung")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ slug: "gedung-workshop", nama: "Gedung Workshop", lantai: 2 });
    expect(created.status).toBe(201);
    expect(created.body.slug).toBe("gedung-workshop");
  });

  test("GET /api/ruangan mengembalikan daftar ruangan terformat", async () => {
    const res = await request(app)
      .get("/api/ruangan")
      .set("Authorization", `Bearer ${peminjamToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0]).toHaveProperty("nama");
  });

  test("POST /api/peminjaman/barang memvalidasi input (400) dan menyimpan pengajuan (201)", async () => {
    const invalid = await request(app)
      .post("/api/peminjaman/barang")
      .set("Authorization", `Bearer ${peminjamToken}`)
      .send({ nama: "Alvin" });
    expect(invalid.status).toBe(400);

    const valid = await request(app)
      .post("/api/peminjaman/barang")
      .set("Authorization", `Bearer ${peminjamToken}`)
      .send({
        nama: "Alvin Zikrianda",
        nim: "2455301023",
        prodi: "Teknik Informatika",
        barang: "Speaker Portable",
        kategori: "Audio",
        tanggalPinjam: "2026-12-20",
        tanggalKembali: "2026-12-21",
        organisasi: "HIMATIF",
      });
    expect(valid.status).toBe(201);
    expect(valid.body.barang).toBe("Speaker Portable");
    expect(valid.body.status).toBe("Menunggu");
  });

  test("GET /api/peminjaman mengembalikan daftar peminjaman terpadu", async () => {
    const res = await request(app)
      .get("/api/peminjaman")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });
});
