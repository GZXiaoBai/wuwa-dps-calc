import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'wuwa-dps-calc/src/data');

const chars = JSON.parse(fs.readFileSync(path.join(dataDir, 'crawled_characters_detailed.json'), 'utf8'));
const weapons = JSON.parse(fs.readFileSync(path.join(dataDir, 'crawled_weapons_detailed.json'), 'utf8'));

const missingChars = chars.filter(c => !c.baseStats || c.baseStats.hp === 0 || c.element === 'Unknown');
const missingWeapons = weapons.filter(w => !w.baseAtk || w.baseAtk === 0 || w.type === 'Unknown' || w.type === '');

console.log('--- Missing Characters ---');
missingChars.forEach(c => console.log(`${c.name} (Elem: ${c.element}, HP: ${c.baseStats?.hp})`));

console.log('\n--- Missing Weapons ---');
missingWeapons.forEach(w => console.log(`${w.name} (Type: ${w.type}, ATK: ${w.baseAtk})`));
