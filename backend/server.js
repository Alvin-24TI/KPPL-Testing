require("dotenv").config();

const { initSarprasDatabase } = require("./sql/initSarprasDatabase");
const { testConnection } = require("./config/db");
const { createApp } = require("./app");

const app = createApp();
const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await initSarprasDatabase();
    await testConnection();

    console.log("✅ MySQL Laragon terhubung");

    app.listen(PORT, () => {
      console.log(`✅ Server sarpras berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Gagal memulai server:", error);
    process.exit(1);
  }
}

start();
