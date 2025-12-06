
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '../src/data');
const WEAPON_FILE = path.join(DATA_DIR, 'crawled_weapons.json');
const ECHO_FILE = path.join(DATA_DIR, 'crawled_echoes.json');
const WEAPON_OUT = path.join(DATA_DIR, 'crawled_weapons_detailed.json');
const ECHO_OUT = path.join(DATA_DIR, 'crawled_echoes_detailed.json');

const WEAPON_MAP: Record<string, string> = {
  '长刃': 'Broadblade',
  '宽刃': 'Broadblade',
  '迅刀': 'Sword',
  '佩枪': 'Pistols',
  '臂铠': 'Gauntlets',
  '音感仪': 'Rectifier'
};

const STAT_MAP: Record<string, string> = {
  '攻击力': 'ATK',
  '攻击': 'ATK',
  '暴击': 'CRIT Rate',
  '暴击率': 'CRIT Rate',
  '暴击伤害': 'CRIT DMG',
  '共鸣效率': 'Energy Regen',
  '防御': 'DEF',
  '生命': 'HP'
};

async function crawlWeapons(browser, items) {
  const detailed = [];
  const page = await browser.newPage();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    console.log(`[Weapon ${i + 1}/${items.length}] Processing ${item.name}...`);
    
    if (!item.href) {
        detailed.push(item);
        continue;
    }

    try {
      await page.goto(item.href, { waitUntil: 'networkidle2', timeout: 30000 });

      // 1. Type
      const weaponTypeCN = await page.evaluate(() => {
        const tags = Array.from(document.querySelectorAll('.tag-wrapper .ant-select-selection-item-content'));
        // Usually tags are like "5星", "长刃"
        // Or check .role-tags if existing
        const tagTexts = tags.map(t => t.innerText.trim());
        return tagTexts.find(t => ['长刃', '宽刃', '迅刀', '佩枪', '臂铠', '音感仪'].includes(t)) || '';
      });
      const type = WEAPON_MAP[weaponTypeCN] || 'Unknown';

      // 2. Stats (Base ATK & Substat at Max Level)
      const stats = await page.evaluate(() => {
         const tables = Array.from(document.querySelectorAll('table'));
         let baseAtk = 0;
         const subStat = { type: 'ATK', value: 0 };

         for (const table of tables) {
             const text = table.innerText;
             if (text.includes('90')) {
                 const rows = Array.from(table.rows);
                 // Look for row with 90
                 const row90 = rows.find(r => r.innerText.includes('90'));
                 if (row90) {
                     const cells = Array.from(row90.cells).map(c => c.innerText.trim());
                     // Expected format: [Level, Base Atk, Substat Name, Substat Value] or similar
                     // Often: [90, 587, 攻击力, 36.4%]
                     if (cells.length >= 4) {
                         baseAtk = parseFloat(cells[1]);
                         subStat.value = parseFloat(cells[3]); // remove % if needed, but parseFloat handles it
                         return { baseAtk, subStatType: cells[2], subStatValue: parseFloat(cells[3]) };
                     }
                 }
             }
         }
         return { baseAtk: 0, subStatType: '', subStatValue: 0 };
      });

      detailed.push({
        ...item,
        type,
        baseAtk: stats.baseAtk,
        subStat: {
            type: STAT_MAP[stats.subStatType] || stats.subStatType,
            value: stats.subStatValue
        }
      });

    } catch (e) {
      console.error(`Error processing weapon ${item.name}`, e);
      detailed.push(item);
    }
    
    await new Promise(r => setTimeout(r, 500));
  }
  await page.close();
  return detailed;
}

async function crawlEchoes(browser, items) {
  const detailed = [];
  const page = await browser.newPage();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    console.log(`[Echo ${i + 1}/${items.length}] Processing ${item.name}...`);
    
    if (!item.href) {
        detailed.push(item);
        continue;
    }

    try {
      await page.goto(item.href, { waitUntil: 'networkidle2', timeout: 30000 });

      // 1. Cost
      const cost = await page.evaluate(() => {
          // Look for text "COST"
          const elements = Array.from(document.querySelectorAll('*'));
          const costEl = elements.find(e => e.innerText && e.innerText.includes('COST') && e.children.length === 0);
          if (costEl) {
              const match = costEl.innerText.match(/COST\s*(\d+)/i);
              if (match) return parseInt(match[1]);
          }
          // Fallback: check tags
          const tags = Array.from(document.querySelectorAll('.ant-tag')); // Ant Design tags often used
          const costTag = tags.find(t => t.innerText.includes('COST'));
          if (costTag) return parseInt(costTag.innerText.replace('COST', ''));
          
          return 0;
      });

      // 2. Sonata (Set)
      const sonata = await page.evaluate(() => {
          // Look for "合鸣效果" table or section
          const tables = Array.from(document.querySelectorAll('table'));
          const sets = [];
          for (const table of tables) {
              if (table.innerText.includes('合鸣效果')) {
                  // Iterate rows to find set names
                  const rows = Array.from(table.rows);
                  rows.forEach(row => {
                      if (row.cells.length > 0) {
                          const text = row.cells[0].innerText.trim();
                          if (text && !text.includes('合鸣效果') && !text.includes('2件套')) {
                              sets.push(text);
                          }
                      }
                  });
              }
          }
          return [...new Set(sets)]; // Unique
      });

      detailed.push({
        ...item,
        cost: cost || (item.rarity === 5 ? 4 : (item.rarity === 4 ? 3 : 1)), // Guess if missing
        sonata
      });

    } catch (e) {
        console.error(`Error processing echo ${item.name}`, e);
        detailed.push(item);
    }
    await new Promise(r => setTimeout(r, 500));
  }
  await page.close();
  return detailed;
}

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  
  // Weapons
  if (fs.existsSync(WEAPON_FILE)) {
      const weapons = JSON.parse(fs.readFileSync(WEAPON_FILE, 'utf-8'));
      // Limit to first 20 for demo/speed, or process all if robust
      // I'll process first 50 to capture 5-stars and some 4-stars
      const detailedWeapons = await crawlWeapons(browser, weapons.slice(0, 50)); 
      fs.writeFileSync(WEAPON_OUT, JSON.stringify(detailedWeapons, null, 2));
      console.log(`Saved ${detailedWeapons.length} detailed weapons.`);
  }

  // Echoes
  if (fs.existsSync(ECHO_FILE)) {
      const echoes = JSON.parse(fs.readFileSync(ECHO_FILE, 'utf-8'));
      const detailedEchoes = await crawlEchoes(browser, echoes.slice(0, 50));
      fs.writeFileSync(ECHO_OUT, JSON.stringify(detailedEchoes, null, 2));
      console.log(`Saved ${detailedEchoes.length} detailed echoes.`);
  }

  await browser.close();
})();
