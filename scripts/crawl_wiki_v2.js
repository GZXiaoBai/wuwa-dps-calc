
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'wuwa-dps-calc/src/data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const WEAPON_LIST_URL = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1106';
const ECHO_LIST_URL = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107';

// Helper to auto-scroll
async function autoScroll(page){
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            var totalHeight = 0;
            var distance = 100;
            var timer = setInterval(() => {
                var scrollHeight = document.body.scrollHeight;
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

async function crawlWeapons(browser) {
  const page = await browser.newPage();
  console.log(`Navigating to Weapon List: ${WEAPON_LIST_URL}`);
  await page.goto(WEAPON_LIST_URL, { waitUntil: 'networkidle2' });
  await autoScroll(page);

  // Get all weapon links
  const weaponLinks = await page.evaluate(() => {
    const cards = document.querySelectorAll('.entry-wrapper');
    return Array.from(cards).map(card => {
      const linkEl = card.querySelector('a.common-link-wrapper');
      return linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : 'https://wiki.kurobbs.com' + linkEl.getAttribute('href')) : null;
    }).filter(l => l);
  });

  console.log(`Found ${weaponLinks.length} weapons. scraping details...`);
  
  const detailedWeapons = [];
  
  for (const url of weaponLinks) {
      try {
        console.log(`Scraping Weapon: ${url}`);
        await page.goto(url, { waitUntil: 'domcontentloaded' }); // networkidle2 might be too slow for just reading text
        // Wait for title or something
        await page.waitForSelector('.wikibe-header-title', { timeout: 5000 }).catch(() => {});

        const details = await page.evaluate(async () => {
            const name = document.querySelector('.wikibe-header-title')?.innerText.trim() || 'Unknown';
            
            // Basic Info Table
            // Usually "名称", "武器类型", "稀有度" are in a table or list
            const infoText = document.body.innerText;
            const typeMatch = infoText.match(/武器类型[^\n]*\n\s*([^\n]+)/) || infoText.match(/武器类型\t([^\n]+)/);
            const type = typeMatch ? typeMatch[1].trim() : 'Unknown';
            
            // Rarity: Check stars in header or assume 4/5 based on look?
            // Usually there's a class like 'rarity-5' or similar.
            // Let's rely on data we can find.
            const rarity = 5; // Placeholder if not found, or infer from base stats later.

            // Stats: Click tabs
            const stats = {};
            const levels = ['初始', '20级', '40级', '50级', '60级', '70级', '80级', '90级'];
            
            const buttons = Array.from(document.querySelectorAll('div, span, li')).filter(el => 
                levels.includes(el.innerText.trim())
            );
            
            for (const lvl of levels) {
                const btn = buttons.find(b => b.innerText.trim() === lvl);
                if (btn) {
                    btn.click();
                    await new Promise(r => setTimeout(r, 100)); // Short wait
                    
                    // Read text again after click
                    const currentText = document.body.innerText;
                    const atkMatch = currentText.match(/攻击力[：:]\s*(\d+)/);
                    const subMatch = currentText.match(/(暴击率|暴击伤害|攻击|生命|防御|共鸣效率)[：:]\s*([\d.]+%?)/);
                    
                    if (atkMatch) {
                        stats[lvl] = {
                            atk: parseInt(atkMatch[1]),
                            subStat: subMatch ? { type: subMatch[1], value: subMatch[2] } : null
                        };
                    }
                }
            }
            
            // Passive
            // Look for "谐振" description
            // "谐振(1/2/3/4/5)阶" ...
            // Let's grab the text block following "谐振" or "武器描述"
            // A simplified approach: Grab the whole text and find the relevant section?
            // Or find the container.
            // Usually there's a container for "武器描述"
            
            return {
                name,
                type,
                stats, // Map of '90级' -> { atk, subStat }
                url: window.location.href,
                // Icon?
                iconUrl: document.querySelector('.wikibe-header-icon img')?.src || ''
            };
        });
        
        // Post-processing stats
        // If we missed some levels, we might need to infer or leave as is.
        // Convert the stats map to a cleaner structure.
        
        detailedWeapons.push(details);
      } catch (e) {
          console.error(`Error scraping ${url}:`, e.message);
      }
  }
  
  return detailedWeapons;
}

async function crawlEchoSets(browser) {
    const page = await browser.newPage();
    console.log(`Navigating to Echo List: ${ECHO_LIST_URL}`);
    await page.goto(ECHO_LIST_URL, { waitUntil: 'networkidle2' });
    await autoScroll(page);
  
    // Get all echo links
    const echoLinks = await page.evaluate(() => {
      const cards = document.querySelectorAll('.entry-wrapper');
      return Array.from(cards).map(card => {
        const linkEl = card.querySelector('a.common-link-wrapper');
        return linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : 'https://wiki.kurobbs.com' + linkEl.getAttribute('href')) : null;
      }).filter(l => l);
    });
  
    console.log(`Found ${echoLinks.length} echoes. Scraping for Sets...`);
    
    const sets = new Map(); // Name -> { twoPiece, fivePiece }
  
    // We don't need to scrape ALL echoes if we find all sets early.
    // But we don't know how many sets there are.
    // Let's limit or try to be efficient.
    
    for (const url of echoLinks) {
        try {
            await page.goto(url, { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.wikibe-header-title', { timeout: 3000 }).catch(() => {});
            
            const setInfo = await page.evaluate(() => {
                const text = document.body.innerText;
                // Look for "合鸣效果"
                // Usually followed by "【SetName】" or just "SetName"
                // Format often: "合鸣效果\n\nSetName\n2件套：...\n5件套：..."
                
                const marker = "合鸣效果";
                const idx = text.indexOf(marker);
                if (idx === -1) return null;
                
                const section = text.substring(idx, idx + 500); // Grab a chunk
                // Try to parse: Name\n2件套：Desc\n5件套：Desc
                
                // Regex?
                // Match Name
                // Match 2pc
                // Match 5pc
                // This is tricky with raw text.
                // Let's try to find the specific element structure if possible.
                // Often they are in a table.
                
                // Fallback to text parsing
                const lines = section.split('\n').map(l => l.trim()).filter(l => l);
                // lines[0] should be "合鸣效果"
                // lines[1] might be Set Name
                // lines[2] might be "2件套：..."
                
                let name = '';
                let twoPiece = '';
                let fivePiece = '';
                
                for (let i = 0; i < lines.length; i++) {
                    if (lines[i].includes('2件套') && !twoPiece) twoPiece = lines[i];
                    if (lines[i].includes('5件套') && !fivePiece) fivePiece = lines[i];
                    if (!name && lines[i] !== '合鸣效果' && !lines[i].includes('件套') && lines[i].length < 20 && i < 5) {
                        name = lines[i];
                    }
                }
                
                return name ? { name, twoPiece, fivePiece } : null;
            });
            
            if (setInfo && setInfo.name) {
                if (!sets.has(setInfo.name)) {
                    console.log(`Found Set: ${setInfo.name}`);
                    sets.set(setInfo.name, setInfo);
                }
            }
            
            // Optimization: If we have found, say, 9 sets (current amount in game), maybe stop?
            // But new ones might exist. Let's just crawl a reasonable amount (e.g., first 20 echoes)
            // Most echoes belong to one of the few sets.
            if (sets.size >= 15) break; // Reasonable limit
            
        } catch (e) {
             // ignore
        }
    }
    
    return Array.from(sets.values());
  }

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  
  // 1. Weapons
  const weapons = await crawlWeapons(browser);
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_weapons_v2.json'), JSON.stringify(weapons, null, 2));

  // 2. Echo Sets
  const sets = await crawlEchoSets(browser);
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_echo_sets.json'), JSON.stringify(sets, null, 2));

  await browser.close();
})();
