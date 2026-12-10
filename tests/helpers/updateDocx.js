const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const rootDir = path.join(__dirname, "../..");
const docxPath = path.join(rootDir, "_ProgressProjek-Kelompok4-KPPL.docx");
const screenshotsDir = path.join(rootDir, "tests/screenshots");

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getPngDimensions(buffer) {
  // PNG IHDR width is at byte 16..19, height at 20..23 (big-endian)
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}

function heading1(text) {
  return `
    <w:p>
      <w:pPr>
        <w:spacing w:before="240" w:after="120" w:line="276" w:lineRule="auto"/>
        <w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="1D4ED8"/></w:pBdr>
      </w:pPr>
      <w:r>
        <w:rPr><w:b/><w:color w:val="0F172A"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>
        <w:t xml:space="preserve">${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`;
}

function heading2(text) {
  return `
    <w:p>
      <w:pPr><w:spacing w:before="180" w:after="80" w:line="276" w:lineRule="auto"/></w:pPr>
      <w:r>
        <w:rPr><w:b/><w:color w:val="1E40AF"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>
        <w:t xml:space="preserve">${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`;
}

function para(text, boldPrefix = "") {
  const prefixXml = boldPrefix
    ? `<w:r><w:rPr><w:b/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(boldPrefix)}</w:t></w:r>`
    : "";
  return `
    <w:p>
      <w:pPr><w:spacing w:before="40" w:after="100" w:line="276" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr>
      ${prefixXml}
      <w:r>
        <w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>
        <w:t xml:space="preserve">${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`;
}

function codeBlock(lines) {
  const rows = lines
    .map(
      (line) => `
      <w:p>
        <w:pPr>
          <w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>
          <w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>
          <w:ind w:left="180" w:right="180"/>
        </w:pPr>
        <w:r>
          <w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:color w:val="0F172A"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>
          <w:t xml:space="preserve">${escapeXml(line)}</w:t>
        </w:r>
      </w:p>`,
    )
    .join("");
  return rows;
}

function tableXml(headers, rows, colWidths) {
  const headerCells = headers
    .map(
      (h, idx) => `
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="${colWidths[idx]}" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="1E3A8A"/>
        </w:tcPr>
        <w:p>
          <w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>
          <w:r><w:rPr><w:b/><w:color w:val="FFFFFF"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(h)}</w:t></w:r>
        </w:p>
      </w:tc>`,
    )
    .join("");

  const bodyRows = rows
    .map((row, rIdx) => {
      const fill = rIdx % 2 === 1 ? "F8FAFC" : "FFFFFF";
      const cells = row
        .map(
          (cell, idx) => `
          <w:tc>
            <w:tcPr>
              <w:tcW w:w="${colWidths[idx]}" w:type="dxa"/>
              <w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>
            </w:tcPr>
            <w:p>
              <w:pPr><w:spacing w:before="50" w:after="50"/></w:pPr>
              <w:r><w:rPr><w:sz w:val="19"/></w:rPr><w:t xml:space="preserve">${escapeXml(cell)}</w:t></w:r>
            </w:p>
          </w:tc>`,
        )
        .join("");
      return `<w:tr>${cells}</w:tr>`;
    })
    .join("");

  return `
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9350" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>${headerCells}</w:tr>
      ${bodyRows}
    </w:tbl>
    <w:p><w:pPr><w:spacing w:after="100"/></w:pPr></w:p>`;
}

function imageParagraph(rId, docPrId, name, widthPx, heightPx, caption) {
  const maxWidthEmu = 5400000; // ~15 cm
  const cx = maxWidthEmu;
  const cy = Math.round((heightPx / widthPx) * cx);

  return `
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="40"/></w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
            <wp:extent cx="${cx}" cy="${cy}"/>
            <wp:effectExtent l="0" t="0" r="0" b="0"/>
            <wp:docPr id="${docPrId}" name="${escapeXml(name)}"/>
            <wp:cNvGraphicFramePr>
              <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
            </wp:cNvGraphicFramePr>
            <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                  <pic:nvPicPr>
                    <pic:cNvPr id="${docPrId}" name="${escapeXml(name)}"/>
                    <pic:cNvPicPr/>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="${rId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/>
                    <a:stretch><a:fillRect/></a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="140"/></w:pPr>
      <w:r><w:rPr><w:i/><w:color w:val="475569"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${escapeXml(caption)}</w:t></w:r>
    </w:p>`;
}

function pageBreak() {
  return `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
}

async function main() {
  const zip = await JSZip.loadAsync(fs.readFileSync(docxPath));

  const images = [
    { file: "unit-test-output.png", caption: "Gambar 2.1 Output Terminal Eksekusi Unit Testing (Jest + Supertest)" },
    { file: "playwright-test-output.png", caption: "Gambar 3.1 Output Terminal Eksekusi System Integration & E2E Testing (Playwright)" },
    { file: "e2e-01-login-page.png", caption: "Gambar 4.1 Halaman Login Web Layanan Sarpras PCR (E2E-01)" },
    { file: "e2e-02-login-error.png", caption: "Gambar 4.2 Validasi Pesan Error Saat Password Salah (E2E-01)" },
    { file: "e2e-03-dashboard-peminjam.png", caption: "Gambar 4.3 Dashboard Peminjam Setelah Login Berhasil (E2E-02)" },
    { file: "e2e-04-form-peminjaman.png", caption: "Gambar 4.4 Pengisian Form Pengajuan Peminjaman Barang (E2E-02)" },
    { file: "e2e-05-pengajuan-sukses.png", caption: "Gambar 4.5 Konfirmasi Pengajuan Peminjaman Barang Berhasil (E2E-02)" },
  ];

  let relsXml = await zip.file("word/_rels/document.xml.rels").async("string");
  const mediaMeta = {};
  let nextRidNum = 11;
  let nextDocPrId = 100;

  for (const img of images) {
    const imgPath = path.join(screenshotsDir, img.file);
    const buf = fs.readFileSync(imgPath);
    const dims = getPngDimensions(buf);
    const targetName = `media/${img.file}`;
    const rId = `rId${nextRidNum++}`;

    zip.file(`word/${targetName}`, buf);
    relsXml = relsXml.replace(
      "</Relationships>",
      `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${targetName}"/></Relationships>`,
    );

    mediaMeta[img.file] = { rId, docPrId: nextDocPrId++, dims, caption: img.caption };
  }
  zip.file("word/_rels/document.xml.rels", relsXml);

  const imgBlock = (filename) => {
    const m = mediaMeta[filename];
    return imageParagraph(m.rId, m.docPrId, filename, m.dims.width, m.dims.height, m.caption);
  };

  const bodyContent = [
    heading1("BAB 1. STUDI KASUS DAN LINGKUNGAN PENGUJIAN"),
    para(
      "Pengujian otomatis (automation testing) dilakukan pada proyek Web Layanan Sarpras PCR (2TIE-Project-WebLayananSarpras), yang terdiri dari backend Node.js (Express 5 + MySQL2) dan frontend React 19 (Vite). Studi kasus yang dipilih adalah alur utama layanan kampus: Autentikasi & Role-Based Access Control (RBAC), Manajemen Fasilitas (Gedung & Ruangan), serta Pengajuan & Pengelolaan Peminjaman Barang.",
    ),
    para(
      "Karena layanan MySQL (Laragon), Apache JMeter, dan SonarQube/Docker belum terpasang di perangkat saat pengujian berlangsung, pengujian Unit Testing, System Integration Testing, dan End-to-End Testing dijalankan menggunakan In-Memory Mock Database (tests/helpers/mockDb.js) yang meniru skema dan query MySQL proyek secara penuh tanpa mengubah logika route Express maupun antarmuka React.",
      "Catatan Lingkungan Pengujian: ",
    ),
    tableXml(
      ["Jenis Pengujian", "Tools", "Status", "Keterangan"],
      [
        ["Unit Testing", "Jest + Supertest", "SELESAI (9/9 PASS)", "Menguji endpoint API Express & RBAC dengan Mock DB"],
        ["System Integration Testing", "Playwright (APIRequestContext)", "SELESAI (4/4 PASS)", "Menguji integrasi Vite Proxy (/api) -> Express -> Mock DB"],
        ["End-to-End Testing", "Playwright (Chromium)", "SELESAI (2/2 PASS)", "Menguji alur UI lengkap dari Login hingga Pengajuan Barang"],
        ["Performance Testing", "Apache JMeter", "SKRIP SIAP (.jmx)", "Test plan sarpras-load-test.jmx siap dijalankan setelah JMeter terinstall"],
        ["Security Testing", "SonarQube", "KONFIGURASI SIAP", "sonar-project.properties siap dijalankan setelah SonarScanner terinstall"],
      ],
      [2100, 2100, 1850, 3300],
    ),

    pageBreak(),
    heading1("BAB 2. UNIT TESTING (JEST + SUPERTEST)"),
    para(
      "Unit testing dilakukan pada lapisan backend API (backend/app.js dan seluruh route di backend/routes/) menggunakan Jest dan Supertest. Seluruh koneksi database diarahkan ke tests/helpers/mockDb.js sehingga pengujian berjalan cepat, terisolasi, dan deterministik.",
    ),
    heading2("2.1 Daftar Skenario & Hasil Unit Testing"),
    tableXml(
      ["No", "Endpoint / Modul", "Skenario Uji", "Status"],
      [
        ["1", "GET /api/health", "Memastikan server mengembalikan status 200 dan pesan aktif", "PASS (34 ms)"],
        ["2", "POST /api/auth/login", "Validasi gagal (400) ketika email atau password kosong", "PASS (45 ms)"],
        ["3", "POST /api/auth/login", "Penolakan login (401) ketika password tidak cocok", "PASS (4 ms)"],
        ["4", "POST /api/auth/login", "Login berhasil (200) untuk pegawai_sarpras & peminjam dengan JWT", "PASS (14 ms)"],
        ["5", "GET /api/auth/me", "Menolak akses tanpa token (401) & menerima Bearer token valid (200)", "PASS (8 ms)"],
        ["6", "POST /api/gedung (RBAC)", "Menolak role peminjam (403) & mengizinkan pegawai_sarpras (201)", "PASS (7 ms)"],
        ["7", "GET /api/ruangan", "Mengembalikan daftar ruangan terformat untuk pengguna terautentikasi", "PASS (4 ms)"],
        ["8", "POST /api/peminjaman/barang", "Validasi input (400) & penyimpanan pengajuan baru (201)", "PASS (6 ms)"],
        ["9", "GET /api/peminjaman", "Mengembalikan daftar peminjaman terpadu (UNION ALL)", "PASS (3 ms)"],
      ],
      [600, 2300, 4850, 1600],
    ),
    heading2("2.2 Output & Screenshot Unit Testing"),
    codeBlock([
      "$ npx jest --verbose",
      "PASS tests/unit/sarpras.unit.test.js",
      "Test Suites: 1 passed, 1 total | Tests: 9 passed, 9 total | Time: 1.995 s",
    ]),
    imgBlock("unit-test-output.png"),
    para(
      "Seluruh 9 skenario unit testing pada backend Sarpras PCR berhasil lulus (100% pass) dalam 1,995 detik. Hal ini membuktikan logika validasi input, hashing password bcryptjs, penerbitan/verifikasi token JWT, pembatasan hak akses (RBAC), serta endpoint peminjaman berfungsi sesuai spesifikasi.",
      "Penjelasan: ",
    ),

    pageBreak(),
    heading1("BAB 3. SYSTEM INTEGRATION TESTING (PLAYWRIGHT)"),
    para(
      "System Integration Testing (SIT) dilakukan menggunakan Playwright APIRequestContext terhadap dua server yang berjalan bersamaan: Vite Frontend Dev Server (port 5173) yang meneruskan permintaan /api melalui konfigurasi proxy (frontend/vite.config.js) ke Express Backend Server (port 3001) dengan Mock DB.",
    ),
    heading2("3.1 Daftar Skenario & Hasil System Integration Testing"),
    tableXml(
      ["ID", "Skenario Integrasi", "Komponen Terlibat", "Status"],
      [
        ["SIT-01", "Integrasi Vite Proxy (/api/health) ke Express Backend", "Vite Proxy -> Express", "PASS (53 ms)"],
        ["SIT-02", "Autentikasi & Propagasi JWT Token (/api/auth/login -> /api/auth/me)", "Auth Route + JWT + Mock DB", "PASS (29 ms)"],
        ["SIT-03", "Integrasi Modul Fasilitas (Admin buat gedung -> Peminjam baca)", "RBAC + Fasilitas Route + Mock DB", "PASS (64 ms)"],
        ["SIT-04", "Integrasi Peminjaman (Peminjam ajukan -> Admin lihat daftar)", "Peminjaman Route + Mock DB", "PASS (48 ms)"],
      ],
      [900, 4250, 2600, 1600],
    ),
    heading2("3.2 Output & Screenshot Playwright (SIT & E2E)"),
    imgBlock("playwright-test-output.png"),
    para(
      "Keempat skenario SIT berhasil lulus tanpa error. Hasil ini memverifikasi bahwa konfigurasi proxy frontend ke backend, propagasi header Authorization Bearer JWT antar modul, serta sinkronisasi data antara role pegawai_sarpras dan peminjam berjalan terintegrasi dengan baik.",
      "Penjelasan: ",
    ),

    pageBreak(),
    heading1("BAB 4. END-TO-END TESTING (PLAYWRIGHT CHROMIUM)"),
    para(
      "End-to-End (E2E) Testing dijalankan pada browser Chromium headless menggunakan Playwright (tests/e2e/sarpras.e2e.spec.js) untuk memverifikasi alur pengguna nyata dari antarmuka login hingga pengajuan peminjaman barang berhasil.",
    ),
    heading2("4.1 Skenario E2E-01: Halaman Login & Validasi Gagal"),
    para(
      "Pengguna membuka /login, kemudian mencoba masuk dengan password yang salah. Aplikasi menampilkan pesan kesalahan 'Email atau password salah' dan menahan pengguna di halaman login.",
    ),
    imgBlock("e2e-01-login-page.png"),
    imgBlock("e2e-02-login-error.png"),

    pageBreak(),
    heading2("4.2 Skenario E2E-02: Login Peminjam -> Dashboard -> Pengajuan Barang"),
    para(
      "Pengguna masuk menggunakan akun peminjam@sarpras.ac.id, diarahkan ke Dashboard Peminjam (/peminjam), membuka Form Peminjaman Barang (/peminjam/peminjaman-barang), memilih barang Proyektor Epson EB-X500, mengisi tanggal dan keperluan, lalu mengirimkan formulir hingga muncul konfirmasi 'Pengajuan Barang Berhasil!'.",
    ),
    imgBlock("e2e-03-dashboard-peminjam.png"),
    imgBlock("e2e-04-form-peminjaman.png"),
    imgBlock("e2e-05-pengajuan-sukses.png"),

    pageBreak(),
    heading1("BAB 5. PERFORMANCE TESTING (APACHE JMETER)"),
    para(
      "Untuk pengujian performa, telah disiapkan file skenario Apache JMeter pada tests/performance/sarpras-load-test.jmx. Karena Java (JRE/JDK) dan Apache JMeter belum terinstall di komputer pengujian, eksekusi beban secara langsung belum dilakukan; namun struktur test plan sudah siap digunakan.",
    ),
    heading2("5.1 Rancangan Skenario Load Test (.jmx)"),
    tableXml(
      ["Parameter", "Nilai Konfigurasi", "Keterangan"],
      [
        ["Thread Group", "50 Concurrent Users", "Mensimulasikan 50 pengguna mengakses sistem bersamaan"],
        ["Ramp-Up Period", "10 detik", "Penambahan bertahap 5 user per detik"],
        ["Loop Count", "5 iterasi", "Total 250 siklus permintaan per endpoint"],
        ["Sampler 01", "GET /api/health", "Mengukur baseline latency server"],
        ["Sampler 02", "POST /api/auth/login + JSON Extractor", "Mengukur waktu hashing bcryptjs & mengekstrak JWT_TOKEN"],
        ["Sampler 03", "GET /api/ruangan (Bearer Token)", "Mengukur performa query daftar ruangan terautentikasi"],
      ],
      [2200, 2600, 4550],
    ),
    para("Perintah eksekusi CLI setelah Apache JMeter dan Java terinstall:", "Langkah Eksekusi: "),
    codeBlock([
      "jmeter -n -t tests/performance/sarpras-load-test.jmx -l tests/performance/results.jtl -e -o tests/performance/report",
    ]),

    heading1("BAB 6. SECURITY TESTING (SONARQUBE)"),
    para(
      "Untuk pengujian keamanan statis (SAST) dan kualitas kode, telah disiapkan file konfigurasi sonar-project.properties di root proyek. Karena SonarQube Server / SonarCloud, sonar-scanner, dan Docker belum terinstall di komputer pengujian, pemindaian SonarQube belum dieksekusi secara langsung.",
    ),
    heading2("6.1 Konfigurasi sonar-project.properties & Cakupan Keamanan"),
    codeBlock([
      "sonar.projectKey=web-layanan-sarpras-pcr",
      "sonar.projectName=Web Layanan Sarpras PCR",
      "sonar.sources=backend,frontend/src",
      "sonar.exclusions=**/node_modules/**,**/dist/**,**/uploads/**,tests/**,**/*.min.js",
      "sonar.tests=tests",
      "sonar.sourceEncoding=UTF-8",
    ]),
    para(
      "Analisis keamanan pada kode proyek meninjau penggunaan parameterized query pada mysql2 (mencegah SQL Injection), hashing password menggunakan bcryptjs, autentikasi berbasis JWT dengan middleware authorize() untuk Role-Based Access Control (RBAC), serta konfigurasi CORS dan variabel lingkungan (.env) agar kredensial tidak tertanam langsung di kode sumber.",
      "Fokus Pemeriksaan Keamanan: ",
    ),
    para("Perintah eksekusi setelah SonarQube Server aktif dan sonar-scanner terinstall:", "Langkah Eksekusi: "),
    codeBlock([
      "sonar-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.token=<SONAR_TOKEN>",
    ]),
  ].join("\n");

  let docXml = await zip.file("word/document.xml").async("string");
  const sectIndex = docXml.lastIndexOf("<w:sectPr");
  if (sectIndex === -1) {
    throw new Error("Could not find <w:sectPr> in word/document.xml");
  }

  const updatedDocXml =
    docXml.slice(0, sectIndex) + bodyContent + docXml.slice(sectIndex);
  zip.file("word/document.xml", updatedDocXml);

  const outBuf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  fs.writeFileSync(docxPath, outBuf);
  console.log(`Updated ${docxPath} (${outBuf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
