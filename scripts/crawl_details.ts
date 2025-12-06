
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '../src/data');
const CHAR_FILE = path.join(DATA_DIR, 'crawled_characters.json');
const OUT_FILE = path.join(DATA_DIR, 'crawled_characters_detailed.json');

const WEAPON_MAP: Record<string, string> = {
  '长刃': 'Broadblade',
  '宽刃': 'Broadblade',
  '迅刀': 'Sword',
  '佩枪': 'Pistols',
  '臂铠': 'Gauntlets',
  '音感仪': 'Rectifier'
};

async function crawlDetails() {
  if (!fs.existsSync(CHAR_FILE)) {
    console.error('Character file not found!');
    return;
  }

  const characters = JSON.parse(fs.readFileSync(CHAR_FILE, 'utf-8'));
  const detailedCharacters = [];

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();

  // Process sequentially to be safe
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i];
    console.log(`[${i + 1}/${characters.length}] Processing ${char.name}...`);
    
    try {
      await page.goto(char.href, { waitUntil: 'networkidle2', timeout: 30000 });
      
      // 1. Extract Weapon Type
      // Look for .role-tags .text-ellipsis containing "武器："
      const weaponTypeCN = await page.evaluate(() => {
        const tags = Array.from(document.querySelectorAll('.role-tags .text-ellipsis'));
        const weaponTag = tags.find(t => t.innerText.includes('武器：'));
        return weaponTag ? weaponTag.innerText.split('：')[1].trim() : '';
      });
      
      const weaponType = WEAPON_MAP[weaponTypeCN] || 'Unknown';

      // 2. Extract Stats (Max Level)
      const stats = await page.evaluate(() => {
        const tables = Array.from(document.querySelectorAll('table'));
        // Find table with "满突破" or row with "90"
        for (const table of tables) {
           const text = table.innerText;
           if (text.includes('基础生命') && (text.includes('满突破') || text.includes('90'))) {
              // Try to parse rows
              const rows = Array.from(table.rows);
              let hp = 0, atk = 0, def = 0;
              
              for (const row of rows) {
                 const cells = Array.from(row.cells).map(c => c.innerText.trim());
                 // Expected: ["基础生命", "10487", ...]
                 if (cells[0] === '基础生命') hp = parseFloat(cells[1]);
                 if (cells[0] === '基础攻击') atk = parseFloat(cells[1]);
                 if (cells[0] === '基础防御') def = parseFloat(cells[1]);
              }
              
              if (hp > 0) return { hp, atk, def };
           }
        }
        return { hp: 0, atk: 0, def: 0 };
      });

      // 3. Extract Resonance Chain
      const resonanceChain = await page.evaluate(() => {
         const titles = Array.from(document.querySelectorAll('.component-title-text'));
         const rcTitle = titles.find(t => t.innerText.includes('共鸣链'));
         const chains = [];
         
         if (rcTitle) {
             const wrapper = rcTitle.closest('.component-wrapper');
             if (wrapper) {
                 const table = wrapper.querySelector('table');
                 if (table) {
                     const rows = Array.from(table.rows);
                     // Skip header
                     for (let j = 1; j < rows.length; j++) {
                         const cells = Array.from(rows[j].cells).map(c => c.innerText.trim());
                         // Cell 1 is Effect usually
                         if (cells.length >= 2) {
                             chains.push(cells[1]); // Name is 0, Effect is 1
                         }
                     }
                 }
             }
         }
         return chains;
      });

      detailedCharacters.push({
        ...char,
        weaponType,
        baseStats: stats,
        resonanceChain
      });

    } catch (e) {
      console.error(`Error processing ${char.name}:`, e);
      detailedCharacters.push(char); // Keep basic data if failed
    }
    
    // Small delay
    await new Promise(r => setTimeout(r, 1000));
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(detailedCharacters, null, 2));
  console.log(`Done! Saved to ${OUT_FILE}`);
  await browser.close();
}

crawlDetails();
