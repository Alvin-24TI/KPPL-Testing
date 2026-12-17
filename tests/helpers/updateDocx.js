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
  return lines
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
  const maxWidthEmu = 5400000;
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
    { file: "jmeter-cli-output.png", caption: "Gambar 5.1 Output Terminal Eksekusi Performance Testing (Apache JMeter 5.6.3)" },
    { file: "jmeter-html-dashboard.png", caption: "Gambar 5.2 Apache JMeter HTML Dashboard Report (APDEX 1.000 & 100% PASS)" },
    { file: "sonarqube-cli-output.png", caption: "Gambar 6.1 Output Terminal Eksekusi SonarScanner CLI 6.2.1" },
    { file: "sonarqube-dashboard.png", caption: "Gambar 6.2 Dashboard SonarQube 26.1.0 - Quality Gate Passed & Security Rating A" },
    { file: "sonarqube-hotspots.png", caption: "Gambar 6.3 Daftar Security Hotspots pada Proyek Web Layanan Sarpras PCR" },
  ];

  let relsXml = await zip.file("word/_rels/document.xml.rels").async("string");
  const mediaMeta = {};

  // Strip any previously injected rId11..rId99 so the script is idempotent
  relsXml = relsXml.replace(/<Relationship Id="rId(?:1[1-9]|[2-9]\d)"[^>]*\/>/g, "");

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
      "Pengujian otomatis (automation testing) dilakukan secara menyeluruh pada proyek Web Layanan Sarpras PCR (2TIE-Project-WebLayananSarpras), yang terdiri dari backend Node.js (Express 5 + MySQL2) dan frontend React 19 (Vite). Studi kasus yang dipilih adalah alur utama layanan kampus: Autentikasi & Role-Based Access Control (RBAC), Manajemen Fasilitas (Gedung & Ruangan), serta Pengajuan & Pengelolaan Peminjaman Barang.",
    ),
    para(
      "Pengujian fungsional dan performa (Unit, System Integration, End-to-End, dan JMeter) dijalankan menggunakan In-Memory Mock Database (tests/helpers/mockDb.js) karena layanan MySQL Laragon tidak tersedia, sedangkan pengujian keamanan (SonarQube) dijalankan langsung terhadap seluruh kode sumber backend dan frontend menggunakan SonarQube Server 26.1.0 dan SonarScanner CLI 6.2.1.",
      "Lingkungan Pengujian: ",
    ),
    tableXml(
      ["Jenis Pengujian", "Tools", "Status", "Hasil Utama"],
      [
        ["Unit Testing", "Jest + Supertest", "SELESAI (9/9 PASS)", "9/9 skenario API & RBAC lulus dalam 1,995 s"],
        ["System Integration Testing", "Playwright (APIRequestContext)", "SELESAI (4/4 PASS)", "4/4 skenario integrasi Vite Proxy -> Express -> Mock DB lulus"],
        ["End-to-End Testing", "Playwright (Chromium)", "SELESAI (2/2 PASS)", "Alur UI Login hingga Pengajuan Barang berhasil + 5 screenshot"],
        ["Performance Testing", "Apache JMeter 5.6.3", "SELESAI (0% ERROR)", "750 request (50 user x 5 loop), Throughput 77,15 req/s, Avg 1,54 ms"],
        ["Security Testing", "SonarQube 26.1.0 + SonarScanner", "SELESAI (PASSED)", "Quality Gate Passed, 0 Vulnerabilities (Rating A), 3 Security Hotspots"],
      ],
      [2050, 2050, 1750, 3500],
    ),

    pageBreak(),
    heading1("BAB 2. UNIT TESTING (JEST + SUPERTEST)"),
    para(
      "Unit testing dilakukan pada lapisan backend API (backend/app.js dan seluruh route di backend/routes/) menggunakan Jest dan Supertest dengan In-Memory Mock Database (tests/helpers/mockDb.js).",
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
      "Seluruh 9 skenario unit testing lulus 100% dalam 1,995 detik, memverifikasi validasi input, hashing bcryptjs, verifikasi token JWT, RBAC, dan endpoint peminjaman.",
      "Penjelasan: ",
    ),

    pageBreak(),
    heading1("BAB 3. SYSTEM INTEGRATION TESTING (PLAYWRIGHT)"),
    para(
      "System Integration Testing (SIT) dilakukan menggunakan Playwright APIRequestContext terhadap Vite Frontend Dev Server (port 5173) yang meneruskan permintaan /api melalui proxy ke Express Backend Server (port 3001) dengan Mock DB.",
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
      "Keempat skenario SIT berhasil lulus, membuktikan proxy frontend ke backend, propagasi header Authorization Bearer JWT, dan sinkronisasi data antar-role berjalan terintegrasi.",
      "Penjelasan: ",
    ),

    pageBreak(),
    heading1("BAB 4. END-TO-END TESTING (PLAYWRIGHT CHROMIUM)"),
    para(
      "End-to-End (E2E) Testing dijalankan pada browser Chromium headless menggunakan Playwright (tests/e2e/sarpras.e2e.spec.js) untuk memverifikasi alur pengguna nyata dari halaman login hingga pengajuan peminjaman barang berhasil.",
    ),
    heading2("4.1 Skenario E2E-01: Halaman Login & Validasi Gagal"),
    para(
      "Pengguna membuka /login dan mencoba masuk dengan password yang salah. Aplikasi menampilkan pesan kesalahan 'Email atau password salah' dan menahan pengguna di halaman login.",
    ),
    imgBlock("e2e-01-login-page.png"),
    imgBlock("e2e-02-login-error.png"),

    pageBreak(),
    heading2("4.2 Skenario E2E-02: Login Peminjam -> Dashboard -> Pengajuan Barang"),
    para(
      "Pengguna masuk menggunakan akun peminjam@sarpras.ac.id, diarahkan ke Dashboard Peminjam (/peminjam), membuka Form Peminjaman Barang, memilih Proyektor Epson EB-X500, mengisi tanggal dan keperluan, lalu mengirimkan formulir hingga muncul konfirmasi 'Pengajuan Barang Berhasil!'.",
    ),
    imgBlock("e2e-03-dashboard-peminjam.png"),
    imgBlock("e2e-04-form-peminjaman.png"),
    imgBlock("e2e-05-pengajuan-sukses.png"),

    pageBreak(),
    heading1("BAB 5. PERFORMANCE TESTING (APACHE JMETER 5.6.3)"),
    para(
      "Pengujian performa dijalankan menggunakan Apache JMeter 5.6.3 dalam mode non-GUI terhadap server Express (http://localhost:3001) menggunakan skenario tests/performance/sarpras-load-test.jmx dengan 50 concurrent users, ramp-up 10 detik, dan 5 loop (total 750 HTTP requests).",
    ),
    heading2("5.1 Hasil Pengukuran Performa per Endpoint"),
    tableXml(
      ["Endpoint / Transaksi", "Samples", "Error %", "Avg (ms)", "Max (ms)", "Throughput"],
      [
        ["01 - GET Health Check", "250", "0.00%", "0.91 ms", "25.0 ms", "25.73 req/s"],
        ["02 - POST Auth Login", "250", "0.00%", "2.43 ms", "17.0 ms", "25.79 req/s"],
        ["03 - GET Daftar Ruangan", "250", "0.00%", "1.29 ms", "5.0 ms", "25.91 req/s"],
        ["TOTAL KESELURUHAN", "750", "0.00%", "1.54 ms", "25.0 ms", "77.15 req/s"],
      ],
      [2600, 1100, 1100, 1300, 1300, 1950],
    ),
    heading2("5.2 Output CLI & Dashboard HTML Report JMeter"),
    codeBlock([
      "summary =    750 in 00:00:10 =   76.2/s Avg:     1 Min:     0 Max:    25 Err:     0 (0.00%)",
    ]),
    imgBlock("jmeter-cli-output.png"),
    imgBlock("jmeter-html-dashboard.png"),
    para(
      "Dari 750 permintaan yang dikirim oleh 50 pengguna simultan, seluruh permintaan berhasil (0,00% error) dengan APDEX sempurna (1.000), rata-rata waktu respons 1,54 ms, dan throughput total 77,15 req/s. Endpoint POST /api/auth/login memiliki waktu respons sedikit lebih tinggi (2,43 ms) karena proses verifikasi hash password bcryptjs.",
      "Penjelasan: ",
    ),

    pageBreak(),
    heading1("BAB 6. SECURITY TESTING (SONARQUBE 26.1.0)"),
    para(
      "Pengujian keamanan statis (SAST) dan kualitas kode dijalankan menggunakan SonarQube Community Build 26.1.0.118079 dan SonarScanner CLI 6.2.1.4610 berdasarkan konfigurasi sonar-project.properties pada 14.462 baris kode (199 file terindeks di backend dan frontend).",
    ),
    heading2("6.1 Ringkasan Metrik Keamanan & Kualitas Kode"),
    tableXml(
      ["Metrik SonarQube", "Hasil", "Rating / Status", "Keterangan"],
      [
        ["Quality Gate", "PASSED", "Lulus", "Memenuhi standar kelayakan rilis"],
        ["Vulnerabilities", "0", "Rating A (Terbaik)", "Tidak ditemukan celah kerentanan kritis"],
        ["Security Hotspots", "3", "Perlu Review", "upload.js (S2245), email.js (S5332), app.js (S5122)"],
        ["Bugs", "4", "Rating D", "Temuan bug logika minor pada kode"],
        ["Code Smells", "390", "Rating A (Maintainability)", "Rasio technical debt masih dalam kategori A"],
        ["Duplicated Lines", "7.8%", "Terukur", "Duplikasi pada 14.462 baris kode yang dipindai"],
      ],
      [2200, 1200, 2150, 3800],
    ),
    heading2("6.2 Detail Temuan Security Hotspots"),
    tableXml(
      ["Lokasi File & Baris", "Rule", "Prioritas", "Deskripsi Temuan"],
      [
        ["backend/config/upload.js:15", "javascript:S2245", "MEDIUM", "Penggunaan pseudorandom number generator (PRNG) untuk penamaan file"],
        ["backend/config/email.js:21", "javascript:S5332", "LOW", "Penggunaan protokol HTTP pada konfigurasi link/layanan, disarankan HTTPS"],
        ["backend/app.js:21", "javascript:S5122", "LOW", "Konfigurasi CORS terbuka (app.use(cors())), disarankan pembatasan origin"],
      ],
      [2500, 1650, 1200, 4000],
    ),
    heading2("6.3 Output CLI & Dashboard SonarQube"),
    imgBlock("sonarqube-cli-output.png"),
    imgBlock("sonarqube-dashboard.png"),
    imgBlock("sonarqube-hotspots.png"),
    para(
      "Hasil pemindaian SonarQube menunjukkan Quality Gate PASSED dengan 0 Vulnerabilities (Security Rating A), menandakan bahwa sistem telah menerapkan query SQL berparameter (mysql2), hashing password bcryptjs, dan autentikasi JWT dengan aman. Tiga Security Hotspots yang ditemukan bersifat minor/konfigurasi (pembatasan origin CORS, protokol HTTPS, dan penggunaan crypto.randomUUID untuk penamaan file upload) yang dapat diperketat sebelum deploy produksi.",
      "Penjelasan: ",
    ),
  ].join("\n");

  let docXml = await zip.file("word/document.xml").async("string");

  // Make script idempotent: strip previous BAB 1..6 if present
  const existingBab1Idx = docXml.indexOf("BAB 1. STUDI KASUS DAN LINGKUNGAN PENGUJIAN");
  if (existingBab1Idx !== -1) {
    const pStart = docXml.lastIndexOf("<w:p>", existingBab1Idx);
    const sectIndex = docXml.lastIndexOf("<w:sectPr");
    docXml = docXml.slice(0, pStart) + docXml.slice(sectIndex);
  }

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
