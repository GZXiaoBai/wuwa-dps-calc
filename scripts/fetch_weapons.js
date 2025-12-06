const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const https = require('https');

const downloadImage = (url, filepath) => {
    return new Promise((resolve, reject) => {
        if (!url) { resolve(); return; }
        const file = fs.createWriteStream(filepath);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(filepath, () => { });
            resolve();
        });
    });
};

(async () => {
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();

    console.log('Navigating to Weapon List...');
    await page.goto('https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1106', { waitUntil: 'networkidle2' });

    // Auto-scroll to load lazy images
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 100;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if (totalHeight >= scrollHeight) {
                    clearInterval(timer);
                    resolve();
                }
            }, 100);
        });
    });

    await new Promise(r => setTimeout(r, 5000));

    // Extract from DOM
    const collectedWeapons = await page.evaluate(() => {
        const results = [];
        const links = document.querySelectorAll('a.common-link-wrapper');
        links.forEach(link => {
            const img = link.querySelector('img');
            const nameDivs = link.querySelectorAll('div');
            let name = 'Unknown';
            for (let i = nameDivs.length - 1; i >= 0; i--) {
                if (nameDivs[i].innerText && nameDivs[i].innerText.trim() !== '') {
                    name = nameDivs[i].innerText.trim();
                    break;
                }
            }

            if (img && name !== 'Unknown' && !img.src.includes('loading.gif')) {
                results.push({ name: name, iconUrl: img.src });
            }
        });
        return results;
    });

    // De-duplicate
    const uniqueWeapons = [...new Map(collectedWeapons.map(item => [item.name, item])).values()];
    console.log(`Found ${uniqueWeapons.length} weapons.`);

    const finalData = [];

    // Limit to first 50 for speed if needed, but user wants full data. We can do all.
    for (const weapon of uniqueWeapons) {
        // Download Icon
        const iconName = weapon.name.replace(/\//g, '-').replace(/\s+/g, '_') + '.png';
        const localIconPath = `/assets/weapons/${iconName}`;
        const absPath = path.join(__dirname, '../public', localIconPath);

        console.log(`Processing ${weapon.name}...`);
        await downloadImage(weapon.iconUrl, absPath);

        finalData.push({
            id: weapon.name,
            name: weapon.name,
            type: weapon.type, // CN string, needs mapping in dataSources
            iconUrl: localIconPath,
            baseAtk: 40, // Placeholder
            subStat: { type: 'ATK%', value: 10 } // Placeholder
        });
    }

    fs.writeFileSync(path.join(__dirname, '../src/data/crawled_weapons_detailed_v2.json'), JSON.stringify(finalData, null, 2));
    console.log(`Done! Saved ${finalData.length} weapons.`);
    await browser.close();
})();
