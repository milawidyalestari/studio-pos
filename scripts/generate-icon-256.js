const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const iconDir = path.join(__dirname, '..', 'electron', 'assets');
const inputIcon = path.join(iconDir, 'icon.png');
const outputIcon = path.join(iconDir, 'icon-256.png');

console.log('🎨 Generating 256x256 icon...');
console.log('Input:', inputIcon);
console.log('Output:', outputIcon);

// Check if input exists
if (!fs.existsSync(inputIcon)) {
  console.error('❌ Input icon not found:', inputIcon);
  process.exit(1);
}

// Generate 256x256 icon
sharp(inputIcon)
  .resize(256, 256, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 }
  })
  .png()
  .toFile(outputIcon)
  .then(info => {
    console.log('✅ Icon generated successfully!');
    console.log('   Size:', info.width, 'x', info.height);
    console.log('   File:', outputIcon);
    
    // Also create a backup of original
    const backupIcon = path.join(iconDir, 'icon-original.png');
    if (!fs.existsSync(backupIcon)) {
      fs.copyFileSync(inputIcon, backupIcon);
      console.log('✅ Original icon backed up to:', backupIcon);
    }
    
    // Replace original with 256x256 version
    fs.copyFileSync(outputIcon, inputIcon);
    console.log('✅ Replaced original icon with 256x256 version');
    console.log('');
    console.log('Now you can run: npm run electron:dist');
  })
  .catch(err => {
    console.error('❌ Error generating icon:', err);
    process.exit(1);
  });
