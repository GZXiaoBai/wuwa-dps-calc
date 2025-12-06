
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'wuwa-dps-calc/src/data');
const WEAPON_LIST_URL = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1106';
const ECHO_LIST_URL = 'https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107';

// Helper to auto-scroll
async function autoScroll(page) {
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            let distance = 100;
            let timer = setInterval(() => {
                let scrollHeight = document.body.scrollHeight;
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
  // Removed request interception to ensure full load

  console.log(`Navigating to Weapon List: ${WEAPON_LIST_URL}`);
  try {
    await page.goto(WEAPON_LIST_URL, { waitUntil: 'networkidle2', timeout: 60000 });
    await page.waitForSelector('.entry-wrapper', { timeout: 10000 }); // Wait for items
    await autoScroll(page);
  } catch (e) {
      console.log("Weapon list load timeout or error:", e.message);
  }

  // Get all weapon links
  const weaponLinks = await page.evaluate(() => {
    const cards = document.querySelectorAll('.entry-wrapper');
    return Array.from(cards).map(card => {
      const linkEl = card.querySelector('a.common-link-wrapper');
      return linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : 'https://wiki.kurobbs.com' + linkEl.getAttribute('href')) : null;
    }).filter(l => l);
  });

  console.log(`Found ${weaponLinks.length} weapons. Scraping details...`);
  
  const detailedWeapons = [];
  let count = 0;
  
  for (const url of weaponLinks) {
      count++;
      // Scraping all
      
      try {
        console.log(`[${count}/${weaponLinks.length}] Scraping Weapon: ${url}`);
        const wPage = await browser.newPage();
        // Removed request interception

        await wPage.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 });
        // Wait for key element
        try {
            await wPage.waitForSelector('.wikibe-header-title', { timeout: 8000 });
        } catch (e) {
            console.log('  Title not found immediately, waiting a bit...');
            await new Promise(r => setTimeout(r, 2000));
        }

        const details = await wPage.evaluate(async () => {
            const name = document.querySelector('.wikibe-header-title')?.innerText.trim() || 'Unknown';
            
            // Basic Info
            const infoText = document.body.innerText;
            // Try to extract type from text since structure varies
            // "武器类型 Broadblade" or "武器类型\t长刃"
            let type = 'Unknown';
            if (infoText.includes('长刃')) type = 'Broadblade';
            else if (infoText.includes('迅刀')) type = 'Sword';
            else if (infoText.includes('配枪')) type = 'Pistols';
            else if (infoText.includes('臂铠')) type = 'Gauntlets';
            else if (infoText.includes('音感仪')) type = 'Rectifier';

            // Stats - Click tabs logic is flaky in headless.
            // Let's try to grab the DEFAULT displayed stats (usually lvl 1 or 90 depending on default)
            // AND try to find the data structure if it exists in JS (window.__INITIAL_STATE__ etc? No easy access)
            // Or just iterate tabs carefully.
            
            const stats = {};
            const levels = ['初始', '20级', '40级', '50级', '60级', '70级', '80级', '90级'];
            
            // Helper to read current displayed stats
            const readCurrentStats = () => {
                const txt = document.body.innerText;
                const atkM = txt.match(/攻击力[：:]\s*(\d+)/);
                const subM = txt.match(/(暴击率|暴击伤害|攻击|生命|防御|共鸣效率)[：:]\s*([\d.]+%?)/);
                return {
                    atk: atkM ? parseInt(atkM[1]) : 0,
                    subStat: subM ? { type: subM[1], value: subM[2] } : null
                };
            };

            // Try clicking '90级' first to get Max Stats
            const buttons = Array.from(document.querySelectorAll('div, span, li, .wikibe-tabs-tab'));
            const btn90 = buttons.find(b => b.innerText && b.innerText.trim() === '90级');
            
            if (btn90) {
                btn90.click();
                await new Promise(r => setTimeout(r, 200)); 
                stats['90'] = readCurrentStats();
            } else {
                // If no button, maybe it's already max or single level?
                stats['Current'] = readCurrentStats();
            }
            
            // Also try '初始' for base
            const btn1 = buttons.find(b => b.innerText && b.innerText.trim() === '初始');
            if (btn1) {
                btn1.click();
                await new Promise(r => setTimeout(r, 200));
                stats['1'] = readCurrentStats();
            }

            // Passive Description
            // Look for "谐振" section
            // Find a header containing "谐振" and get next sibling or contained text
            let passive = { name: '神兵技能', description: '暂无描述' };
            // Simple text extraction
            const resonMatch = infoText.match(/谐振[\s\S]{0,50}\n([\s\S]{0,500})/); // Grab 500 chars after 谐振
            if (resonMatch) {
                passive.description = resonMatch[1].substring(0, 300).trim(); // Limit length
            }

            return {
                name,
                type,
                stats, 
                passive,
                iconUrl: document.querySelector('.wikibe-header-icon img')?.src || ''
            };
        });
        
        // Normalizing Stats
        // If 90 exists, use it. Else guess.
        let baseAtk = 400;
        let subStat = { type: 'ATK%', value: 30 };
        
        if (details.stats['90'] && details.stats['90'].atk > 0) {
            baseAtk = details.stats['90'].atk;
            if (details.stats['90'].subStat) {
                subStat = details.stats['90'].subStat;
            }
        } else if (details.stats['Current'] && details.stats['Current'].atk > 0) {
            baseAtk = details.stats['Current'].atk;
            if (details.stats['Current'].subStat) {
                 subStat = details.stats['Current'].subStat;
            }
        }
        
        // Clean up substat value (remove %)
        let subVal = 0;
        if (subStat.value && typeof subStat.value === 'string') {
            subVal = parseFloat(subStat.value.replace('%', ''));
        }

        detailedWeapons.push({
            id: details.name, // Temp ID
            name: details.name,
            type: details.type,
            baseAtk,
            subStat: { type: subStat.type || 'ATK', value: subVal },
            passive: details.passive,
            iconUrl: details.iconUrl
        });

        await wPage.close();
        
      } catch (e) {
          console.error(`Error scraping ${url}:`, e.message);
      }
  }
  
  return detailedWeapons;
}

async function crawlEchoSets(browser) {
    const page = await browser.newPage();
    // Removed request interception

    console.log(`Navigating to Echo List: ${ECHO_LIST_URL}`);
    try {
        await page.goto(ECHO_LIST_URL, { waitUntil: 'networkidle2', timeout: 60000 });
        await page.waitForSelector('.entry-wrapper', { timeout: 10000 });
        await autoScroll(page);
    } catch(e) {
        console.log("Echo list load timeout.", e.message);
    }
  
    const echoLinks = await page.evaluate(() => {
      const cards = document.querySelectorAll('.entry-wrapper');
      return Array.from(cards).map(card => {
        const linkEl = card.querySelector('a.common-link-wrapper');
        return linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : 'https://wiki.kurobbs.com' + linkEl.getAttribute('href')) : null;
      }).filter(l => l);
    });
  
    console.log(`Found ${echoLinks.length} echoes. Scanning for Sets...`);
    
    const sets = new Map();
    let checked = 0;
    
    for (const url of echoLinks) {
        if (sets.size >= 20) break; // Stop if we have enough sets (usually <10 in game)
        checked++;
        // Sample check every echo? Or skip?
        // Many echoes share sets.
        
        try {
            const ePage = await browser.newPage();
            // Removed request interception

            await ePage.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
            
            const setInfo = await ePage.evaluate(() => {
                const text = document.body.innerText;
                // Look for "合鸣效果"
                // Structure: "合鸣效果\n\n[SetName]\n2件套：...\n5件套：..."
                const markerIdx = text.indexOf('合鸣效果');
                if (markerIdx === -1) return null;
                
                const relevantText = text.substring(markerIdx, markerIdx + 800);
                const lines = relevantText.split('\n').map(l => l.trim()).filter(l => l);
                
                // lines[0] = "合鸣效果"
                // lines[1] should be Name
                let name = '';
                let twoPiece = '';
                let fivePiece = '';
                
                // Simple heuristic parser
                for(let i=0; i<lines.length; i++) {
                    if (lines[i] === '合鸣效果') continue;
                    
                    if (lines[i].startsWith('2件套')) {
                        twoPiece = lines[i].replace(/2件套[:：]/, '').trim();
                    } else if (lines[i].startsWith('5件套')) {
                        fivePiece = lines[i].replace(/5件套[:：]/, '').trim();
                    } else if (!name && !lines[i].includes('件套') && lines[i].length < 30) {
                        // Assume it's name if short and before effects
                        name = lines[i];
                    }
                }
                
                if (name && twoPiece && fivePiece) {
                    return { id: name, name, twoPieceEffect: twoPiece, fivePieceEffect: fivePiece, iconUrl: '' };
                }
                return null;
            });
            
            if (setInfo && !sets.has(setInfo.name)) {
                console.log(`Found Set: ${setInfo.name}`);
                sets.set(setInfo.name, setInfo);
            }
            
            await ePage.close();
        } catch (e) {
             // ignore
        }
    }
    
    return Array.from(sets.values());
}

(async () => {
  const browser = await puppeteer.launch({ 
      headless: true, 
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--single-process'] // optimize for stability
  });
  
  console.log('--- Starting Weapon Crawl ---');
  const weapons = await crawlWeapons(browser);
  // Repair weapon types
  const WEAPON_TYPE_MAP = {
    'Sword': '迅刀', 'Broadblade': '重刃', 'Pistols': '配枪', 'Gauntlets': '臂铠', 'Rectifier': '音感仪'
  };
  const EN_TYPE_MAP = {
      'Broadblade': 'Broadblade', 'Sword': 'Sword', 'Pistols': 'Pistols', 'Gauntlets': 'Gauntlets', 'Rectifier': 'Rectifier'
  };
  // If scraping gave us English or Chinese, normalize to what the app uses (English Enum or Chinese?)
  // The app mocks use English Enum keys but Chinese names.
  // CharacterData uses: 'Sword' | 'Broadblade' ...
  // Let's normalize to English Enum keys.
  
  weapons.forEach(w => {
      // w.type is currently broad detection (e.g. 'Broadblade' or 'Unknown')
      // If unknown, we might leave it.
  });

  fs.writeFileSync(path.join(DATA_DIR, 'crawled_weapons_detailed.json'), JSON.stringify(weapons, null, 2));
  console.log(`Saved ${weapons.length} weapons.`);

  console.log('\n--- Starting Echo Set Crawl ---');
  const sets = await crawlEchoSets(browser);
  // Add icons if missing (placeholders)
  sets.forEach(s => {
      s.iconUrl = s.iconUrl || `https://placehold.co/200x200/333/FFF?text=${encodeURIComponent(s.name.substring(0,2))}`;
  });
  
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_echo_sets.json'), JSON.stringify(sets, null, 2));
  console.log(`Saved ${sets.length} echo sets.`);

  await browser.close();
})();
