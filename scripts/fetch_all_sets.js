const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const SET_NAMES = [
    '凝夜白霜', '熔山裂谷', '浮星祛暗', '沉日劫明', '啸谷长风', '彻空冥雷',
    '不绝余音', '隐世回光', '轻云出月',
    '凌冽决断之心', '此间永驻之光', '幽夜隐匿之帷', '高天共奏之曲', '无惧浪涛之勇', '流云逝尽之空',
    '愿戴荣光之旅', '奔狼燎原之焰', '失序彼岸之梦', '荣斗铸锋之冠', '息界同调之律', '焚羽猎魔之影', '命理崩毁之弦'
];

(async () => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    const results = [];

    for (const name of SET_NAMES) {
        console.log(`Searching for ${name}...`);
        try {
            await page.goto(`https://wiki.kurobbs.com/mc/search?keyword=${encodeURIComponent(name)}`, { waitUntil: 'networkidle2' });

            // Wait for search results
            // Selector might be .search-result-item or similar.
            // Let's waitForSelector generic container or check text.
            try {
                await page.waitForSelector('.search-result', { timeout: 3000 });
            } catch (e) { }

            // Click the first result that matches the name loosely or is "合鸣效果"
            // We'll trust the search engine top result.
            // Click and wait
            const clicked = await page.evaluate((targetName) => {
                const items = document.querySelectorAll('.search-result-item, .result-item'); // Guessing
                // If no specific class, try looking for links with text
                const links = document.querySelectorAll('a');
                for (const link of links) {
                    if (link.innerText.includes(targetName)) {
                        link.click();
                        return true;
                    }
                }
                // Try clicking the first logical container if wiki structure is complex
                const firstCard = document.querySelector('.card, .item');
                if (firstCard) { firstCard.click(); return true; }

                return false;
            }, name);

            if (!clicked) {
                console.log(`No result link found for ${name}`);
                // Fallback: Try constructing direct URL if ID known? No.
                // Log and continue, maybe default data?
                continue;
            }

            // Wait for detail page
            await new Promise(r => setTimeout(r, 2000));

            // Extract Effects
            const details = await page.evaluate(() => {
                const text = document.body.innerText;
                const twoMatch = text.match(/2件套[：:]?\s*([^\n]+)/); // Optional colon
                const fiveMatch = text.match(/5件套[：:]?\s*([^\n]+)/);

                return {
                    twoPiece: twoMatch ? twoMatch[1].trim() : "暂无数据",
                    fivePiece: fiveMatch ? fiveMatch[1].trim() : "暂无数据"
                };
            });

            results.push({
                id: name, // Use Name as ID for now
                name: name,
                twoPieceEffect: details.twoPiece,
                fivePieceEffect: details.fivePiece,
                iconUrl: "" // No image needed
            });
            console.log(`Found: ${details.twoPiece.substring(0, 10)}...`);

        } catch (err) {
            console.error(`Error processing ${name}:`, err);
        }
    }

    fs.writeFileSync(path.join(__dirname, '../src/data/crawled_echo_sets.json'), JSON.stringify(results, null, 2));
    console.log(`Completed. Saved ${results.length} sets.`);
    await browser.close();
})();
