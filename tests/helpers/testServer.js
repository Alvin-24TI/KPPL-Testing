const path = require("path");
const Module = require("module");

// Ensure backend/node_modules is resolvable when running from root
const origNodeModulesPaths = Module._nodeModulePaths;
Module._nodeModulePaths = function (from) {
  const paths = origNodeModulesPaths.call(this, from);
  const backendModules = path.join(__dirname, "../../backend/node_modules");
  if (!paths.includes(backendModules)) {
    paths.push(backendModules);
  }
  return paths;
};

const { createMockDb } = require("./mockDb");

// Resolve backend/config/db and inject mock pool before loading backend/app
const dbPath = require.resolve(path.join(__dirname, "../../backend/config/db.js"));
const mockDb = createMockDb();

require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    getPool: () => mockDb.pool,
    getDbConfig: () => ({}),
    testConnection: async () => {},
  },
};

const { createApp } = require("../../backend/app");

const PORT = process.env.PORT || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`[TestServer] Mock-DB Express server listening on http://localhost:${PORT}`);
});
