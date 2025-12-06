import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  const targetUrl = 'https://wiki.kurobbs.com/mc/item/1240073643014045696';
  console.log(`Navigating to ${targetUrl}...`);
  await page.goto(targetUrl, { waitUntil: 'networkidle2' });

  // Wait for content
  await new Promise(r => setTimeout(r, 5000));

  // Extract Tables
  const tables = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('table')).map((table, index) => {
      const rows = Array.from(table.rows).map(row => {
        return Array.from(row.cells).map(cell => cell.innerText.trim());
      });
      return {
        index,
        rows
      };
    });
  });

  console.log('Extracted Tables:', JSON.stringify(tables, null, 2));
  
  // Extract Resonance Chain Text
  const resonanceChain = await page.evaluate(() => {
      // Look for the Resonance Chain component
      // This is tricky, but usually they are in a specific order or have specific text
      // Based on the dump, there was a component title "共鸣链"
      
      const titles = Array.from(document.querySelectorAll('.component-title-text'));
      const rcTitle = titles.find(t => t.innerText.includes('共鸣链'));
      
      if (rcTitle) {
          // The content is likely in the sibling or parent's sibling component-content
          // Traverse up to .component-wrapper then find .component-content
          const wrapper = rcTitle.closest('.component-wrapper');
          if (wrapper) {
              const table = wrapper.querySelector('table');
              if (table) {
                  return Array.from(table.rows).map(row => Array.from(row.cells).map(c => c.innerText.trim()));
              }
          }
      }
      return [];
  });
  
  console.log('Extracted Resonance Chain:', JSON.stringify(resonanceChain, null, 2));

  await browser.close();
})();