const bcrypt = require("bcryptjs");

/**
 * Create an in-memory mock MySQL2 pool for running automated tests
 * without requiring a live Laragon/MySQL instance.
 */
function createMockDb() {
  const adminHash = bcrypt.hashSync("admin123", 4);
  const peminjamHash = bcrypt.hashSync("peminjam123", 4);
  const janitorHash = bcrypt.hashSync("janitor123", 4);

  const state = {
    users: [
      {
        id: 1,
        email: "admin@sarpras.ac.id",
        password: adminHash,
        role: "pegawai_sarpras",
        nama: "Admin Sarpras",
        nip: "198501012010011001",
        nim: null,
        divisi: "Sarana & Prasarana",
        prodi: null,
        no_hp: "081234567890",
        status: "aktif",
      },
      {
        id: 2,
        email: "peminjam@sarpras.ac.id",
        password: peminjamHash,
        role: "peminjam",
        nama: "Alvin Zikrianda",
        nip: null,
        nim: "2455301023",
        divisi: null,
        prodi: "Teknik Informatika",
        no_hp: "081298765432",
        status: "aktif",
      },
      {
        id: 3,
        email: "janitor@sarpras.ac.id",
        password: janitorHash,
        role: "janitor",
        nama: "Petugas Janitor",
        nip: "199002022015011002",
        nim: null,
        divisi: "Kebersihan & Perawatan",
        prodi: null,
        no_hp: "081355556666",
        status: "aktif",
      },
    ],
    gedung: [
      {
        id: 1,
        slug: "gedung-utama",
        nama: "Gedung Utama PCR",
        icon: "🏢",
        deskripsi: "Gedung perkuliahan dan layanan akademik utama",
        lantai: 3,
      },
      {
        id: 2,
        slug: "gedung-gsg",
        nama: "Gedung Serba Guna",
        icon: "🏟️",
        deskripsi: "Gedung kegiatan mahasiswa dan seminar",
        lantai: 2,
      },
    ],
    ruangan: [
      {
        id: 1,
        gedung_id: 1,
        gedung_slug: "gedung-utama",
        gedung_nama: "Gedung Utama PCR",
        nama: "Ruang 201",
        tipe: "Kelas",
        lantai: 2,
        kapasitas: 40,
        status: "Tersedia",
        fasilitas: JSON.stringify(["Proyektor", "AC", "Whiteboard"]),
      },
      {
        id: 2,
        gedung_id: 1,
        gedung_slug: "gedung-utama",
        gedung_nama: "Gedung Utama PCR",
        nama: "Lab Komputer 301",
        tipe: "Laboratorium",
        lantai: 3,
        kapasitas: 35,
        status: "Tersedia",
        fasilitas: JSON.stringify(["35 PC", "Proyektor", "AC"]),
      },
    ],
    peminjaman_barang: [
      {
        id: 1,
        user_id: 2,
        nama: "Alvin Zikrianda",
        nim: "2455301023",
        prodi: "Teknik Informatika",
        barang: "Proyektor Epson EB-X500",
        kategori: "Elektronik",
        tanggal_pinjam: "2026-12-15",
        tanggal_kembali: "2026-12-16",
        jam_mulai: "08:00",
        jam_selesai: "12:00",
        organisasi: "HIMATIF",
        catatan_admin: null,
        detail_json: JSON.stringify({ keperluan: "Presentasi Proyek KPPL" }),
        file_proposal: null,
        jadwal_subjek: null,
        jadwal_pertemuan: null,
        status: "Menunggu",
        created_at: new Date("2026-12-10T07:00:00Z"),
      },
    ],
    peminjaman_ruangan: [],
    peminjaman_laboratorium: [],
    barang: [
      { id: 1, nama: "Proyektor Epson EB-X500", kategori: "Elektronik", stok: 5, status: "Tersedia" },
      { id: 2, nama: "Speaker Portable JBL", kategori: "Audio", stok: 3, status: "Tersedia" },
    ],
    nextIds: {
      gedung: 3,
      ruangan: 3,
      peminjaman_barang: 2,
      peminjaman_ruangan: 1,
      peminjaman_laboratorium: 1,
    },
  };

  async function query(sql, params = []) {
    const normalized = sql.replace(/\s+/g, " ").trim().toLowerCase();

    // Users
    if (normalized.includes("from users where email = ?")) {
      const user = state.users.find(
        (u) => u.email === params[0] && u.status === "aktif",
      );
      return [user ? [user] : []];
    }
    if (normalized.includes("from users where id = ?")) {
      const user = state.users.find((u) => u.id === Number(params[0]));
      return [user ? [user] : []];
    }
    if (normalized.includes("select email from users where id = ?")) {
      const user = state.users.find((u) => u.id === Number(params[0]));
      return [user ? [{ email: user.email }] : []];
    }
    if (normalized.includes("select email from users where nim = ?")) {
      const user = state.users.find((u) => u.nim === params[0]);
      return [user ? [{ email: user.email }] : []];
    }

    // Gedung
    if (normalized.startsWith("select * from gedung order by")) {
      return [[...state.gedung]];
    }
    if (normalized.startsWith("select * from gedung where id = ?")) {
      const item = state.gedung.find((g) => g.id === Number(params[0]));
      return [item ? [item] : []];
    }
    if (normalized.startsWith("insert into gedung")) {
      const newGedung = {
        id: state.nextIds.gedung++,
        slug: params[0],
        nama: params[1],
        icon: params[2],
        deskripsi: params[3],
        lantai: params[4],
      };
      state.gedung.push(newGedung);
      return [{ insertId: newGedung.id }];
    }

    // Ruangan
    if (normalized.includes("from ruangan r join gedung g")) {
      return [[...state.ruangan]];
    }

    // Peminjaman unified
    if (normalized.includes("union all") && normalized.includes("peminjaman_barang")) {
      const all = [
        ...state.peminjaman_barang.map((r) => ({ ...r, item: r.barang, tipe: "barang" })),
        ...state.peminjaman_ruangan.map((r) => ({ ...r, item: r.ruangan, tipe: "ruangan" })),
        ...state.peminjaman_laboratorium.map((r) => ({
          ...r,
          item: r.laboratorium,
          tipe: "laboratorium",
        })),
      ];
      if (params.length > 0) {
        return [all.filter((r) => r.status === params[0])];
      }
      return [all];
    }

    // Peminjaman barang
    if (normalized.startsWith("insert into peminjaman_barang")) {
      const record = {
        id: state.nextIds.peminjaman_barang++,
        user_id: params[0],
        nama: params[1],
        nim: params[2],
        prodi: params[3],
        barang: params[4],
        kategori: params[5],
        tanggal_pinjam: params[6],
        tanggal_kembali: params[7],
        jam_mulai: params[8],
        jam_selesai: params[9],
        organisasi: params[10],
        detail_json: params[11],
        catatan_admin: null,
        file_proposal: null,
        jadwal_subjek: null,
        jadwal_pertemuan: null,
        status: "Menunggu",
        created_at: new Date(),
      };
      state.peminjaman_barang.push(record);
      return [{ insertId: record.id }];
    }
    if (normalized.startsWith("select * from peminjaman_barang where id = ?")) {
      const row = state.peminjaman_barang.find((r) => r.id === Number(params[0]));
      return [row ? [row] : []];
    }
    if (normalized.includes("from peminjaman_barang") && normalized.startsWith("select")) {
      return [[...state.peminjaman_barang]];
    }

    // Riwayat peminjam
    if (normalized.includes("from peminjaman_ruangan") && normalized.startsWith("select")) {
      return [[...state.peminjaman_ruangan]];
    }
    if (normalized.includes("from peminjaman_laboratorium") && normalized.startsWith("select")) {
      return [[...state.peminjaman_laboratorium]];
    }

    // Barang master / public
    if (normalized.includes("from barang")) {
      return [[...state.barang]];
    }

    // Fallback for dashboard/other queries
    return [[]];
  }

  return {
    state,
    pool: {
      query,
      getConnection: async () => ({ release: () => {} }),
    },
  };
}

module.exports = { createMockDb };
