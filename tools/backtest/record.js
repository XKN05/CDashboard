// Records the API URLs the ARCA page requests (urls.json), for download.py
// Usage: node record.js ../../Test.html
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const urls = {};
  const b = await chromium.launch(); const pg = await b.newPage();
  pg.on('response', r => { const u = r.url(); if (/llama\.fi|coingecko|hyperliquid/.test(u)) urls[u] = { status: r.status(), post: r.request().postData() }; });
  await pg.goto('file://' + path.resolve(process.argv[2])); await pg.waitForTimeout(800);
  await pg.evaluate("showPage('arca')"); await pg.waitForTimeout(50000);
  fs.writeFileSync(path.join(__dirname, 'urls.json'), JSON.stringify(urls, null, 0));
  console.log(Object.keys(urls).length, 'urls'); await b.close();
})();
