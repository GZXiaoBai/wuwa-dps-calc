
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
  console.log(`Navigating to Weapon List: ${WEAPON_LIST_URL}`);
  try {
    await page.goto(WEAPON_LIST_URL, { waitUntil: 'networkidle2', timeout: 60000 });
    await page.waitForSelector('.entry-wrapper', { timeout: 10000 });
    await autoScroll(page);
  } catch (e) {
      console.log("Weapon list load timeout or error:", e.message);
  }

  const weaponLinks = await page.evaluate(() => {
    const cards = document.querySelectorAll('.entry-wrapper');
    return Array.from(cards).map(card => {
      const linkEl = card.querySelector('a.common-link-wrapper');
      return linkEl ? (linkEl.getAttribute('href').startsWith('http') ? linkEl.getAttribute('href') : 'https://wiki.kurobbs.com' + linkEl.getAttribute('href')) : null;
    }).filter(l => l);
  });

  console.log(`Found ${weaponLinks.length} weapons. Scraping details in parallel...`);
  
  const detailedWeapons = [];
  const concurrencyLimit = 5;
  
  for (let i = 0; i < weaponLinks.length; i += concurrencyLimit) {
      const chunk = weaponLinks.slice(i, i + concurrencyLimit);
      const promises = chunk.map(async (url) => {
          const wPage = await browser.newPage();
          // Optimize: Block heavy assets
          await wPage.setRequestInterception(true);
          wPage.on('request', (req) => {
             if (['image', 'media', 'font'].includes(req.resourceType())) req.abort();
             else req.continue();
          });

          try {
              await wPage.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
              try { await wPage.waitForSelector('.wikibe-header-title', { timeout: 5000 }); } catch(e) {}
              
              const details = await wPage.evaluate(async () => {
                  let name = document.querySelector('.wikibe-header-title')?.innerText.trim();
                  if (!name) {
                      const title = document.title;
                      if (title) name = title.split('-')[0].trim();
                  }
                  name = name || 'Unknown';

                  const infoText = document.body.innerText;
                  
                  let type = 'Unknown';
                  if (infoText.includes('长刃')) type = 'Broadblade';
                  else if (infoText.includes('迅刀')) type = 'Sword';
                  else if (infoText.includes('配枪')) type = 'Pistols';
                  else if (infoText.includes('臂铠')) type = 'Gauntlets';
                  else if (infoText.includes('音感仪')) type = 'Rectifier';

                  // Stats for ALL levels
                  // We will iterate through the tabs inside the page context
                  const levels = ['初始', '20级', '40级', '50级', '60级', '70级', '80级', '90级'];
                  const statsMap = {};

                  const buttons = Array.from(document.querySelectorAll('div, span, li, .wikibe-tabs-tab'));
                  
                  // Helper to read stats from current view
                  const readStats = () => {
                    const txt = document.body.innerText;
                    const atkM = txt.match(/攻击力[：:]\s*(\d+)/);
                    const subM = txt.match(/(暴击率|暴击伤害|攻击|生命|防御|共鸣效率)[：:]\s*([\d.]+%?)/);
                    return {
                        atk: atkM ? parseInt(atkM[1]) : 0,
                        subStat: subM ? { type: subM[1], value: subM[2] } : null
                    };
                  };

                  for (const lvl of levels) {
                      const btn = buttons.find(b => b.innerText && b.innerText.trim() === lvl);
                      if (btn) {
                          btn.click();
                          await new Promise(r => setTimeout(r, 50)); // Tiny wait for React update
                          const s = readStats();
                          if (s.atk > 0) {
                              // Parse level number from string '90级' -> 90, '初始' -> 1
                              const lvlNum = lvl === '初始' ? 1 : parseInt(lvl.replace('级', ''));
                              statsMap[lvlNum] = s;
                          }
                      }
                  }
                  
                  // If statsMap is empty (no tabs found), try reading default
                  if (Object.keys(statsMap).length === 0) {
                      const s = readStats();
                      if (s.atk > 0) statsMap[1] = s; // Default to 1
                  }

                  // Passive
                  let passiveDesc = '暂无描述';
                  const resonMatch = infoText.match(/谐振[\s\S]{0,50}\n([\s\S]{0,500})/);
                  if (resonMatch) passiveDesc = resonMatch[1].substring(0, 300).trim();
                  
                  return {
                      name, 
                      type,
                      statsMap,
                      passive: { name: '神兵技能', description: passiveDesc },
                      iconUrl: document.querySelector('.wikibe-header-icon img')?.src || ''
                  };
              });

              // Post-process subStat value (remove %)
              const processedStats = {};
              Object.entries(details.statsMap).forEach(([lvl, stat]) => {
                  let val = 0;
                  if (stat.subStat && stat.subStat.value) {
                      val = parseFloat(String(stat.subStat.value).replace('%', ''));
                  }
                  processedStats[lvl] = {
                      atk: stat.atk,
                      subStat: {
                          type: stat.subStat ? stat.subStat.type : 'ATK%',
                          value: val
                      }
                  };
              });

              return {
                  id: details.name,
                  name: details.name,
                  type: details.type,
                  stats: processedStats, // New field: full stats map
                  passive: details.passive,
                  iconUrl: details.iconUrl
              };

          } catch (e) {
              console.error(`Error scraping ${url}:`, e.message);
              return null;
          } finally {
              await wPage.close();
          }
      });

      const results = await Promise.all(promises);
      detailedWeapons.push(...results.filter(r => r));
      console.log(`Processed ${Math.min(i + concurrencyLimit, weaponLinks.length)}/${weaponLinks.length}`);
  }
  
  return detailedWeapons;
}

async function crawlEchoSets(browser) {
    const page = await browser.newPage();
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
    const concurrencyLimit = 8; 
    
    const uniqueLinks = [...new Set(echoLinks)]; 
    
    for (let i = 0; i < uniqueLinks.length; i += concurrencyLimit) {
        // Limit: stop if we found a good number of sets (game currently has <15) 
        if (sets.size >= 15) break; 
        
        const chunk = uniqueLinks.slice(i, i + concurrencyLimit);
        const promises = chunk.map(async (url) => {
            const ePage = await browser.newPage();
            await ePage.setRequestInterception(true);
            ePage.on('request', (req) => {
               if (['image', 'media', 'font'].includes(req.resourceType())) req.abort();
               else req.continue();
            });
            
            try {
                await ePage.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
                const setInfo = await ePage.evaluate(() => {
                    const text = document.body.innerText;
                    // Look for "合鸣效果" block
                    const markerIdx = text.indexOf('合鸣效果');
                    if (markerIdx === -1) return null;
                    
                    const relevantText = text.substring(markerIdx, markerIdx + 800);
                    const lines = relevantText.split('\n').map(l => l.trim()).filter(l => l);
                    
                    let name = '';
                    let twoPiece = '';
                    let fivePiece = '';
                    
                    for(let j=0; j<lines.length; j++) {
                        if (lines[j] === '合鸣效果') continue;
                        
                        if (lines[j].startsWith('2件套')) {
                            twoPiece = lines[j].replace(/2件套[:：]/, '').trim();
                        } else if (lines[j].startsWith('5件套')) {
                            fivePiece = lines[j].replace(/5件套[:：]/, '').trim();
                        } else if (!name && !lines[j].includes('件套') && lines[j].length < 30 && lines[j].length > 1) {
                            // Heuristic: Name is usually the first short line after "合鸣效果"
                            name = lines[j];
                        }
                    }
                    
                    if (name && twoPiece && fivePiece) {
                        return { id: name, name, twoPieceEffect: twoPiece, fivePieceEffect: fivePiece, iconUrl: '' };
                    }
                    return null;
                });
                
                return setInfo;
            } catch (e) {
                return null;
            } finally {
                await ePage.close();
            }
        });

        const results = await Promise.all(promises);
        results.forEach(s => {
            if (s && !sets.has(s.name)) {
                console.log(`Found Set: ${s.name}`);
                sets.set(s.name, s);
            }
        });
    }
    
    return Array.from(sets.values());
}

(async () => {
  const browser = await puppeteer.launch({ 
      headless: true, 
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--single-process'] 
  });
  
  console.log('--- Starting Weapon Full Crawl ---');
  const weapons = await crawlWeapons(browser);
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_weapons_detailed.json'), JSON.stringify(weapons, null, 2));
  
  console.log('\n--- Starting Echo Set Crawl ---');
  const sets = await crawlEchoSets(browser);
  
  // Add icon placeholder
  sets.forEach(s => {
      s.iconUrl = `https://placehold.co/64x64/1e293b/cbd5e1?text=${encodeURIComponent(s.name.substring(0,2))}`;
  });
  
  fs.writeFileSync(path.join(DATA_DIR, 'crawled_echo_sets.json'), JSON.stringify(sets, null, 2));

  await browser.close();
  console.log('Done.');
})();
