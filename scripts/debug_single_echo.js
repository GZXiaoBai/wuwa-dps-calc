
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  // A specific echo url that definitely has a set
  const url = 'https://wiki.kurobbs.com/mc/item/1418655515547684864'; // Example from previous debug
  console.log(`Navigating to ${url}`);
  await page.goto(url, { waitUntil: 'networkidle2' });
  
  const content = await page.evaluate(() => document.body.innerText);
  console.log('--- BODY TEXT START ---');
  console.log(content.substring(0, 3000));
  console.log('--- BODY TEXT END ---');
  
  await browser.close();
})();
