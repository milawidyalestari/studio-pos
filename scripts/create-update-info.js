/**
 * Create update info file for auto-updater
 * This file contains version information and download URLs
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const packageJson = require('../package.json');

const outputDir = path.join(__dirname, '..', 'build-output', 'updates');
const version = packageJson.version;

// Find the installer file
const files = fs.readdirSync(outputDir);
const installerFile = files.find(f => f.endsWith('.exe') && f.includes('Update'));

if (!installerFile) {
    console.error('❌ Update installer file not found!');
    process.exit(1);
}

const installerPath = path.join(outputDir, installerFile);
const fileBuffer = fs.readFileSync(installerPath);
const fileSize = fs.statSync(installerPath).size;

// Calculate SHA512 hash
const hash = crypto.createHash('sha512');
hash.update(fileBuffer);
const sha512 = hash.digest('base64');

// Create update info
const updateInfo = {
    version: version,
    releaseDate: new Date().toISOString(),
    files: [
        {
            url: installerFile,
            sha512: sha512,
            size: fileSize
        }
    ],
    path: installerFile,
    sha512: sha512,
    releaseNotes: `
    <h2>Studio POS v${version}</h2>
    <h3>Pembaruan:</h3>
    <ul>
      <li>Perbaikan bug dan peningkatan performa</li>
      <li>Peningkatan keamanan</li>
      <li>Fitur baru dan penyempurnaan UI</li>
    </ul>
    <p><strong>Catatan:</strong> Data Anda akan tetap aman selama proses update.</p>
  `
};

// Write latest.yml for electron-updater
const latestYml = `version: ${version}
files:
  - url: ${installerFile}
    sha512: ${sha512}
    size: ${fileSize}
path: ${installerFile}
sha512: ${sha512}
releaseDate: ${new Date().toISOString()}
`;

// Write update-info.json
const updateInfoPath = path.join(outputDir, 'update-info.json');
fs.writeFileSync(updateInfoPath, JSON.stringify(updateInfo, null, 2));

// Write latest.yml
const latestYmlPath = path.join(outputDir, 'latest.yml');
fs.writeFileSync(latestYmlPath, latestYml);

console.log('✅ Update info files created successfully!');
console.log('📦 Installer:', installerFile);
console.log('📊 Version:', version);
console.log('💾 Size:', (fileSize / 1024 / 1024).toFixed(2), 'MB');
console.log('🔐 SHA512:', sha512.substring(0, 32) + '...');
console.log('\n📁 Files created:');
console.log('  - update-info.json');
console.log('  - latest.yml');
