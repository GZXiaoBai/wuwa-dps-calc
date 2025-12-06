
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  const url = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107';
  console.log(`Navigating to ${url}`);
  await page.goto(url, { waitUntil: 'networkidle2' });
  await page.waitForSelector('.entry-wrapper', { timeout: 5000 });
  
  const content = await page.evaluate(() => {
      // grab first few cards
      const cards = Array.from(document.querySelectorAll('.entry-wrapper')).slice(0, 5);
      return cards.map(c => c.innerText);
  });
  
  console.log(content);
  await browser.close();
})();
