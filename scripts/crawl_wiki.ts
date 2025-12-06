
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '../src/data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const BASE_URL = 'https://wiki.kurobbs.com';

async function crawlList(page, url, category) {
  console.log(`Navigating to ${category} list: ${url}`);
  await page.goto(url, { waitUntil: 'networkidle2' });
  
  // Wait for content to load
  try {
    await page.waitForSelector('.entry-wrapper', { timeout: 10000 });
  } catch (e) {
    console.log(`Timeout waiting for selectors on ${category} page.`);
    return [];
  }

  // Scroll down to trigger lazy loading
  await autoScroll(page);

  const items = await page.evaluate((baseUrl) => {
    const cards = document.querySelectorAll('.entry-wrapper');
    return Array.from(cards).map(card => {
      const linkEl = card.querySelector('a.common-link-wrapper');
      const nameEl = card.querySelector('.card-footer-inner span');
      const imgEl = card.querySelector('.card-content-inner img');
      const elementImgEl = card.querySelector('.card-skill-attr-icon img');
      
      // Rarity
      const innerCard = card.querySelector('.card-inner');
      let rarity = 0;
      if (innerCard) {
        if (innerCard.classList.contains('card-star-5')) rarity = 5;
        else if (innerCard.classList.contains('card-star-4')) rarity = 4;
        else if (innerCard.classList.contains('card-star-3')) rarity = 3;
      }

      // Element (from filename, e.g. .../ico-catalog-role-attr-qidong-...)
      let element = 'Unknown';
      if (elementImgEl && elementImgEl.src) {
        if (elementImgEl.src.includes('qidong')) element = 'Aero';
        else if (elementImgEl.src.includes('daodian')) element = 'Electro';
        else if (elementImgEl.src.includes('rerong')) element = 'Fusion';
        else if (elementImgEl.src.includes('bingning')) element = 'Glacio';
        else if (elementImgEl.src.includes('yanmie')) element = 'Havoc';
        else if (elementImgEl.src.includes('yanshe')) element = 'Spectro';
      }

      return {
        name: nameEl ? nameEl.innerText.trim() : 'Unknown',
        href: linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : baseUrl + linkEl.getAttribute('href')) : '',
        iconUrl: imgEl ? (imgEl.getAttribute('data-src') || imgEl.src) : '',
        rarity,
        element
      };
    });
  }, BASE_URL);

  console.log(`Found ${items.length} items for ${category}`);
  return items;
}

async function autoScroll(page){
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 100;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if(totalHeight >= scrollHeight - window.innerHeight){
                    clearInterval(timer);
                    resolve();
                }
            }, 100);
        });
    });
}

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  // 1. Characters
  const characters = await crawlList(page, 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1105', 'Characters');
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_characters.json'), JSON.stringify(characters, null, 2));

  // 2. Weapons
  const weapons = await crawlList(page, 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1106', 'Weapons');
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_weapons.json'), JSON.stringify(weapons, null, 2));

  // 3. Echoes
  const echoes = await crawlList(page, 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107', 'Echoes');
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_echoes.json'), JSON.stringify(echoes, null, 2));

  await browser.close();
})();
