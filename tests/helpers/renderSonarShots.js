const { chromium } = require("@playwright/test");
const path = require("path");

const sonarCliOutput = `$ sonar-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.token=<TOKEN>
INFO  Scanner configuration file: D:\\Tools\\sonar-scanner-6.2.1.4610-windows-x64\\conf\\sonar-scanner.properties
INFO  Project root configuration file: D:\\Alvin-3TID\\PRESENTASI\\2TIE-Project-WebLayananSarpras\\sonar-project.properties
INFO  SonarScanner CLI 6.2.1.4610
INFO  Communicating with SonarQube Server 26.1.0.118079
INFO  Project key: web-layanan-sarpras-pcr
INFO  199 files indexed (done)
INFO  150 source files to be analyzed for the text and secrets analysis
INFO  Analysis report uploaded in 2130ms
INFO  ANALYSIS SUCCESSFUL, you can find the results at: http://localhost:9000/dashboard?id=web-layanan-sarpras-pcr
INFO  EXECUTION SUCCESS
INFO  Total time: 1:11.545s`;

function buildTerminalHtml(title, text) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/ANALYSIS SUCCESSFUL/g, '<span style="color:#4ade80;font-weight:bold;">ANALYSIS SUCCESSFUL</span>')
    .replace(/EXECUTION SUCCESS/g, '<span style="color:#4ade80;font-weight:bold;">EXECUTION SUCCESS</span>');

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
  body { margin: 0; padding: 24px; background: #0f172a; font-family: 'Consolas', monospace; }
  .win { background: #1e293b; border-radius: 12px; border: 1px solid #334155; overflow: hidden; }
  .bar { background: #0f172a; padding: 10px 16px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #334155; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .title { color: #94a3b8; font-size: 13px; margin-left: 8px; font-family: system-ui, sans-serif; }
  pre { margin: 0; padding: 20px; color: #e2e8f0; font-size: 13px; line-height: 1.55; white-space: pre-wrap; }
</style></head>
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
</body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  await page.setContent(buildTerminalHtml("Terminal - Security Testing (SonarScanner CLI)", sonarCliOutput));
  await page.locator(".win").screenshot({
    path: path.join(__dirname, "../screenshots/sonarqube-cli-output.png"),
  });

  // Login to SonarQube UI to capture real dashboard & security hotspots screenshots
  await page.goto("http://localhost:9000/sessions/new", { waitUntil: "networkidle" });
  await page.fill('input[name="login"]', "admin");
  await page.fill('input[name="password"]', "AdminSonar123!");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);

  await page.goto("http://localhost:9000/dashboard?id=web-layanan-sarpras-pcr", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(2500);
  await page.screenshot({
    path: path.join(__dirname, "../screenshots/sonarqube-dashboard.png"),
    fullPage: false,
  });

  await page.goto("http://localhost:9000/security_hotspots?id=web-layanan-sarpras-pcr", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(2000);
  await page.screenshot({
    path: path.join(__dirname, "../screenshots/sonarqube-hotspots.png"),
    fullPage: false,
  });

  await browser.close();
  console.log("SonarQube screenshots rendered.");
})();
