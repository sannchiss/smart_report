import { execSync } from 'child_process';

const xlsxPath = 'C:/Users/sannc/.gemini/antigravity/brain/4a0ca04c-4cdf-41d2-bde2-849e9f85182a/.user_uploaded/media_1791492120703_17fa9b43.xlsx';

for (let i = 1; i <= 9; i++) {
  try {
    const f = `xl/worksheets/sheet${i}.xml`;
    const content = execSync(`tar -xOf "${xlsxPath}" ${f}`).toString();
    const matches = content.match(/<conditionalFormatting[\s\S]*?<\/conditionalFormatting>/g) || [];
    if (matches.length > 0) {
      console.log(`Sheet${i} has ${matches.length} CF rules:`);
      for (const m of matches) {
        if (m.includes('iconSet') || m.includes('3Symbols') || m.includes('3TrafficLights')) {
          console.log(`  Rule:`, m);
        }
      }
    }
  } catch (e) {
    // ignore
  }
}
