import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  const targetUrl = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1105';
  console.log(`Navigating to ${targetUrl}...`);
  await page.goto(targetUrl, { waitUntil: 'networkidle2' });

  // Wait for content
  await new Promise(r => setTimeout(r, 5000));

  // Extract potential card items
  const items = await page.evaluate(() => {
     // Try to find card elements. Usually they are links with images.
     // We'll look for anchor tags that contain images.
     return Array.from(document.querySelectorAll('a')).map(a => ({
        text: a.innerText,
        href: a.href,
        innerHTML: a.innerHTML.substring(0, 100) // Peek at structure
     })).filter(i => i.innerHTML.includes('<img'));
  });

  console.log('Found Items:', JSON.stringify(items.slice(0, 10), null, 2));

  const html = await page.content();
  fs.writeFileSync(path.join(__dirname, 'char_list_dump.html'), html);

  await browser.close();
})();