
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  const url = 'https://wiki.kurobbs.com/mc/item/1396226173217284096'; 
  console.log(`Navigating to ${url}`);
  await page.goto(url, { waitUntil: 'networkidle2' });
  
  // check for images under a section that might be "合鸣效果"
  const data = await page.evaluate(() => {
      const text = document.body.innerText;
      
      // Try to find the specific container for Sonata Effect
      // It might be a table cell or a div
      // Let's look for images that have 'data-src' or 'alt' containing typical set names like "风" (Wind), "雷" (Thunder) etc.
      
      const imgs = Array.from(document.images).map(img => ({ src: img.src, alt: img.alt }));
      
      return {
          textSample: text.substring(0, 2000),
          images: imgs.slice(0, 20) // First 20 images
      };
  });
  console.log(data);
  
  await browser.close();
})();
