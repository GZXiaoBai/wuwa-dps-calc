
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
            fs.unlink(filepath, () => {});
            resolve(); // Don't crash on image error
        });
    });
};

(async () => {
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();

    let collectedSets = [];

    page.on('response', async response => {
        const url = response.url();
        if (url.includes('catalogue/search') && response.request().method() === 'POST') {
             try {
                const json = await response.json();
                if (json && json.data && json.data.list) {
                    console.log('Intercepted API data with ' + json.data.list.length + ' items');
                    const newItems = json.data.list.map(item => ({
                        id: item.id,
                        name: item.name,
                        iconUrl: item.icon,
                        // We need to fetch details for 2pc/5pc effects, usually in 'content' or separate call
                        detailId: item.id
                    }));
                    collectedSets.push(...newItems);
                }
             } catch (e) {}
        }
    });

    console.log('Navigating to Wiki...');
    // Directly go to what we think is the sets page or list page
    await page.goto('https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107', { waitUntil: 'networkidle2' });
    
    // Simulate clicking tabs to trigger API
    await page.evaluate(() => {
        const tabs = Array.from(document.querySelectorAll('div, span'));
        const effectTab = tabs.find(el => el.innerText.trim() === '合鸣效果');
        if (effectTab) effectTab.click();
    });

    await new Promise(r => setTimeout(r, 5000));
    
    // De-duplicate
    const uniqueSets = [...new Map(collectedSets.map(item => [item.name, item])).values()];
    console.log(`Found ${uniqueSets.length} sets.`);
    
    // Fetch details for each set (to get effects)
    // The details page is https://wiki.kurobbs.com/mc/item/[id]
    
    const finalData = [];
    
    for (const set of uniqueSets) {
        // Download Icon
        const iconName = set.name.replace(/\//g, '-').replace(/\s+/g, '_') + '.png';
        const localIconPath = `/assets/echoes/${iconName}`;
        const absPath = path.join(__dirname, '../public', localIconPath);
        
        console.log(`Downloading icon for ${set.name}...`);
        await downloadImage(set.iconUrl, absPath);
        
        // Go to detail page for effects
        // Optimization: In many wikis, the list API already has the description or intro. 
        // If not, we visit the page.
        // Let's assume we need to visit.
        const detailUrl = `https://wiki.kurobbs.com/mc/item/${set.id}`;
        const detailPage = await browser.newPage();
        await detailPage.goto(detailUrl, { waitUntil: 'domcontentloaded' });
        
        // Extract Effects
        const effects = await detailPage.evaluate(() => {
            // Looking for text like "2件套：" and "5件套："
            const bodyText = document.body.innerText;
            const twoPieceMatch = bodyText.match(/2件套[：:]\s*([^\n]+)/);
            const fivePieceMatch = bodyText.match(/5件套[：:]\s*([^\n]+)/);
            
            return {
                twoPiece: twoPieceMatch ? twoPieceMatch[1].trim() : '',
                fivePiece: fivePieceMatch ? fivePieceMatch[1].trim() : ''
            };
        });
        
        finalData.push({
            id: set.name.toLowerCase().replace(/[^a-z0-9]/g, '_'), // internal ID
            name: set.name,
            twoPieceEffect: effects.twoPiece,
            fivePieceEffect: effects.fivePiece,
            iconUrl: localIconPath
        });
        
        await detailPage.close();
        await new Promise(r => setTimeout(r, 1000)); // Rate limit
    }
    
    fs.writeFileSync(path.join(__dirname, '../src/data/crawled_echo_sets.json'), JSON.stringify(finalData, null, 2));
    console.log('Done! Saved to src/data/crawled_echo_sets.json');
    await browser.close();
})();
