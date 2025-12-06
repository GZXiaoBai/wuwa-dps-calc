
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();

  // 1. Inspect Weapon
  const weaponUrl = 'https://wiki.kurobbs.com/mc/item/1438830164665520128'; 
  console.log(`Navigating to Weapon: ${weaponUrl}`);
  await page.goto(weaponUrl, { waitUntil: 'networkidle2' });

  // Dump some text content to help identify selectors
  const weaponData = await page.evaluate(() => {
    const text = document.body.innerText;
    // Try to find specific containers
    const statsContainer = document.querySelector('.wikibe-module-container') ? 'Found .wikibe-module-container' : 'Not Found';
    // Look for tables or specific classes often used in this wiki
    return {
      title: document.title,
      statsContainer,
      // Capture a chunk of text to see structure
      sampleText: text.substring(0, 2000) 
    };
  });
  console.log('Weapon Page Data:', weaponData);

  // 2. Inspect Echo List to get an Echo URL
  console.log('Navigating to Echo List...');
  await page.goto('https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107', { waitUntil: 'networkidle2' });
  
  const echoLink = await page.evaluate(() => {
    const link = document.querySelector('.entry-wrapper a.common-link-wrapper');
    return link ? link.getAttribute('href') : null;
  });

  if (echoLink) {
      const fullEchoUrl = echoLink.startsWith('http') ? echoLink : 'https://wiki.kurobbs.com' + echoLink;
      console.log(`Navigating to Echo: ${fullEchoUrl}`);
      await page.goto(fullEchoUrl, { waitUntil: 'networkidle2' });
      
      const echoData = await page.evaluate(() => {
         return {
             title: document.title,
             text: document.body.innerText.substring(0, 2000)
         };
      });
      console.log('Echo Page Data:', echoData);
  }

  await browser.close();
})();
