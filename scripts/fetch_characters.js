const fs = require('fs');
const path = require('path');
const https = require('https');

// Read existing character data
const charDataPath = path.join(__dirname, '../src/data/crawled_characters_detailed.json');
const charData = JSON.parse(fs.readFileSync(charDataPath, 'utf-8'));

const downloadImage = (url, filepath) => {
    return new Promise((resolve, reject) => {
        if (!url || url.includes('placehold.co')) { resolve(); return; }
        const file = fs.createWriteStream(filepath);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                console.error(`Failed to download ${url}: ${response.statusCode}`);
                fs.unlink(filepath, () => { });
                resolve(); // Don't crash
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            console.error(`Error downloading ${url}:`, err);
            fs.unlink(filepath, () => { });
            resolve();
        });
    });
};

(async () => {
    console.log(`Found ${charData.length} characters.`);

    // Ensure directory exists
    const dir = path.join(__dirname, '../public/assets/characters');
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    const tasks = charData.map(async (char) => {
        if (!char.iconUrl) return;

        let filename = char.name.replace(/\//g, '-').replace(/\s+/g, '_') + '.png';
        // Handle special cases or duplicates if any

        const localPath = path.join(dir, filename);
        console.log(`Downloading ${char.name}...`);
        await downloadImage(char.iconUrl, localPath);
    });

    await Promise.all(tasks);
    console.log('All character icons downloaded.');
})();
