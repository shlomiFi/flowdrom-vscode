#!/usr/bin/env node
/**
 * Update script for flowdrom web assets.
 * Downloads the latest main.js and json5.min.js from the flowdrom GitHub repo
 * and places them in the extension's web/ directory.
 *
 * Run this whenever the flowdrom web rendering engine is updated.
 *
 * Usage:
 *   node scripts/update-flowdrom.js
 *
 * After running, rebuild the extension:
 *   npm run compile && npm run package
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const REPO_BASE = 'https://raw.githubusercontent.com/inventiview/flowdrom/main/src/js';
const DEST_DIR = path.join(__dirname, '..', 'web');

const FILES = [
  { name: 'main.js',      url: `${REPO_BASE}/main.js` },
  { name: 'json5.min.js', url: `${REPO_BASE}/json5.min.js` },
];

function download(url, destPath) {
  return new Promise((resolve, reject) => {
    // Try Node.js https first
    https.get(url, { headers: { 'User-Agent': 'flowdrom-vscode-updater' } }, (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location, destPath).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', (err) => {
      // Fallback: try PowerShell (Windows) or curl
      console.log(`(Node.js https failed, trying fallback...)`);
      const { execSync } = require('child_process');
      try {
        if (process.platform === 'win32') {
          execSync(`powershell -Command "Invoke-WebRequest -Uri '${url}' -OutFile '${destPath}' -UseBasicParsing"`, { stdio: 'pipe' });
        } else {
          execSync(`curl -sL -o "${destPath}" "${url}"`, { stdio: 'pipe' });
        }
        const content = fs.readFileSync(destPath, 'utf-8');
        resolve(content);
      } catch (fallbackErr) {
        reject(new Error(`All download methods failed for ${url}: ${err.message}`));
      }
    });
  });
}

async function main() {
  console.log('Flowdrom web assets updater');
  console.log('==========================\n');

  if (!fs.existsSync(DEST_DIR)) {
    fs.mkdirSync(DEST_DIR, { recursive: true });
    console.log(`Created directory: ${DEST_DIR}\n`);
  }

  for (const file of FILES) {
    process.stdout.write(`Downloading ${file.name}... `);
    try {
      const content = await download(file.url, destPath);
      const destPath = path.join(DEST_DIR, file.name);

      // Back up existing file if it exists
      if (fs.existsSync(destPath)) {
        const backupPath = destPath + '.bak';
        fs.copyFileSync(destPath, backupPath);
      }

      fs.writeFileSync(destPath, content, 'utf-8');
      console.log(`OK (${content.length} bytes)`);
    } catch (err) {
      console.error(`FAILED: ${err.message}`);
      process.exit(1);
    }
  }

  // Write a timestamp file for tracking
  const metaPath = path.join(DEST_DIR, '.update-meta.json');
  fs.writeFileSync(metaPath, JSON.stringify({
    updatedAt: new Date().toISOString(),
    source: REPO_BASE,
    files: FILES.map(f => f.name),
  }, null, 2), 'utf-8');

  console.log('\nDone! Web assets updated successfully.');
  console.log('Now rebuild the extension:');
  console.log('  npm run compile && npm run package');
}

main();
