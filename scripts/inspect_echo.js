
import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  // Allow console log from browser
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  try {
      // 1. Inspect Weapon Stats (Clicking Tabs)
      const weaponUrl = 'https://wiki.kurobbs.com/mc/item/1438830164665520128'; 
      console.log(`Navigating to Weapon: ${weaponUrl}`);
      await page.goto(weaponUrl, { waitUntil: 'networkidle2' });

      const stats = await page.evaluate(async () => {
        const result = {};
        
        // Find tabs
        // Wiki usually uses specific classes for tabs. Let's look for texts "初始", "90级"
        const buttons = Array.from(document.querySelectorAll('div, span, li')).filter(el => 
            ['初始', '20级', '40级', '50级', '60级', '70级', '80级', '90级'].includes(el.innerText.trim())
            && el.classList.length > 0 // usually tabs have classes
        );
        
        console.log(`Found ${buttons.length} potential tab buttons`);

        // Helper to read stats
        const readStats = () => {
            const text = document.body.innerText;
            // Look for "攻击力：XXX" and "Substat: XXX"
            // This is a bit fuzzy, but let's try regex on the whole text or specific container
            // The previous dump showed: "详细数值... 攻击力：40... 暴击率：8.0%"
            const atkMatch = text.match(/攻击力[：:]\s*(\d+)/);
            const subMatch = text.match(/(暴击率|暴击伤害|攻击|生命|防御|共鸣效率)[：:]\s*([\d.]+%?)/);
            return {
                atk: atkMatch ? parseInt(atkMatch[1]) : 0,
                subName: subMatch ? subMatch[1] : '',
                subValue: subMatch ? subMatch[2] : ''
            };
        };

        // Click 90级
        const btn90 = buttons.find(b => b.innerText.trim() === '90级');
        if (btn90) {
            btn90.click();
            await new Promise(r => setTimeout(r, 500)); // Wait for render
            result['90'] = readStats();
        } else {
            result['90'] = 'Button not found';
        }
        
        // Click 初始
        const btn1 = buttons.find(b => b.innerText.trim() === '初始');
        if (btn1) {
            btn1.click();
            await new Promise(r => setTimeout(r, 500));
            result['1'] = readStats();
        }

        return result;
      });
      console.log('Weapon Stats Test:', stats);

      // 2. Inspect Echo for Set Info
      console.log('Navigating to Echo List to pick one...');
      await page.goto('https://wiki.kurobbs.com/mc/catalogue/list?fid=1099&sid=1107', { waitUntil: 'networkidle2' });
      
      // Get first echo link
      const echoUrl = await page.evaluate(() => {
          const el = document.querySelector('.entry-wrapper a.common-link-wrapper');
          return el ? el.href : null;
      });

      if (echoUrl) {
          console.log(`Navigating to Echo: ${echoUrl}`);
          await page.goto(echoUrl, { waitUntil: 'networkidle2' });
          
          const echoInfo = await page.evaluate(() => {
              const text = document.body.innerText;
              // Look for Set Name / Sonata Effect
              // "合鸣效果" (Sonata Effect)
              const sonataMatch = text.match(/合鸣效果[:：]\s*([^\n]+)/); // Maybe?
              // Or look for headers
              return {
                  textSample: text.substring(0, 1500),
                  sonata: sonataMatch ? sonataMatch[1] : 'Not Found'
              };
          });
          console.log('Echo Info:', echoInfo);
      } else {
          console.log('No Echo link found in list.');
      }

  } catch (e) {
      console.error(e);
  } finally {
      await browser.close();
  }
})();
