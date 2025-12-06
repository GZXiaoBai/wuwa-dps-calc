
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  try {
      // Debug Echo List
      console.log('Navigating to Echo List...');
      await page.goto('https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107', { waitUntil: 'networkidle2' });
      
      // Wait for content
      try {
        await page.waitForSelector('.entry-wrapper', { timeout: 5000 });
        console.log('Found .entry-wrapper');
      } catch (e) {
        console.log('Did not find .entry-wrapper, dumping body classes...');
        const classes = await page.evaluate(() => {
             return Array.from(document.body.classList);
        });
        console.log('Body classes:', classes);
        
        // Dump some html to see what IS there
        const htmlSample = await page.evaluate(() => document.body.innerHTML.substring(0, 1000));
        console.log('HTML Sample:', htmlSample);
      }

      // Try to find ANY link
      const links = await page.evaluate(() => {
          return Array.from(document.querySelectorAll('a')).slice(0, 5).map(a => ({ href: a.href, text: a.innerText }));
      });
      console.log('First 5 links:', links);

  } catch (e) {
      console.error(e);
  } finally {
      await browser.close();
  }
})();
