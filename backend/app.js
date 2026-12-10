const path = require("path");
const express = require("express");
const cors = require("cors");

const { attachPeminjamRoutes } = require("./routes/peminjam.routes");
const { attachAuthRoutes } = require("./routes/auth.routes");
const { attachPegawaiRoutes } = require("./routes/pegawai.routes");
const { attachFasilitasRoutes } = require("./routes/fasilitas.routes");
const { attachPeminjamanRoutes } = require("./routes/peminjaman.routes");
const { attachSarprasRoutes } = require("./routes/sarpras.routes");
const { attachLaporanRoutes } = require("./routes/laporan.routes");
const { attachJanitorRoutes } = require("./routes/janitor.routes");

/**
 * Create and configure the Express application without binding a port or
 * initializing the database, allowing tests to mount the app directly.
 */
function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      message: "Server sarpras berjalan",
    });
  });

  attachAuthRoutes(app);
  attachPegawaiRoutes(app);
  attachFasilitasRoutes(app);
  attachPeminjamanRoutes(app);
  attachSarprasRoutes(app);
  attachLaporanRoutes(app);
  attachJanitorRoutes(app);
  attachPeminjamRoutes(app);

  return app;
}

module.exports = { createApp };
