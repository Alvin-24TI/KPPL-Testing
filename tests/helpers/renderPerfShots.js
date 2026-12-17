const { chromium } = require("@playwright/test");
const path = require("path");

const jmeterOutput = `$ D:\\Tools\\apache-jmeter-5.6.3\\bin\\jmeter.bat -n -t tests\\performance\\sarpras-load-test.jmx -l tests\\performance\\results.jtl -e -o tests\\performance\\report
Creating summariser <summary>
Created the tree successfully using tests\\performance\\sarpras-load-test.jmx
Starting standalone test @ 2026 Dec 17 13:24:41 WIB (1797488681872)
Waiting for possible Shutdown/StopTestNow/HeapDump/ThreadDump message on port 4445
summary =    750 in 00:00:10 =   76.2/s Avg:     1 Min:     0 Max:    25 Err:     0 (0.00%)
Tidying up ...    @ 2026 Dec 17 13:24:51 WIB (1797488691790)
... end of run`;

function buildTerminalHtml(title, text) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/Err:\s+0 \(0\.00%\)/g, '<span style="color:#4ade80;font-weight:bold;">Err:     0 (0.00%)</span>')
    .replace(/\.\.\. end of run/g, '<span style="color:#4ade80;font-weight:bold;">... end of run</span>');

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

  await page.setContent(buildTerminalHtml("Terminal - Performance Testing (Apache JMeter 5.6.3)", jmeterOutput));
  await page.locator(".win").screenshot({
    path: path.join(__dirname, "../screenshots/jmeter-cli-output.png"),
  });

  const reportUrl = "file:///" + path.join(__dirname, "../performance/report/index.html").replace(/\\/g, "/");
  await page.goto(reportUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: path.join(__dirname, "../screenshots/jmeter-html-dashboard.png"),
    fullPage: false,
  });

  await browser.close();
  console.log("JMeter screenshots rendered.");
})();
