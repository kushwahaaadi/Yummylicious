'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const dir = __dirname;
const SUPPORTED_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const SKIP_FILES = ['bennett uni ig.webp'];

async function processImages() {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const isSupported = SUPPORTED_EXTS.includes(ext);
    const isSkipped = SKIP_FILES.includes(file) || file.startsWith('temp_');

    if (!isSupported || isSkipped) continue;

    const filePath = path.join(dir, file);
    const tempPath = path.join(dir, 'temp_' + file);

    try {
      console.log(`Optimizing ${file}...`);

      // Read into buffer so sharp doesn't lock the file
      const buffer = fs.readFileSync(filePath);
      let pipeline = sharp(buffer).resize(800, null, { withoutEnlargement: true });

      if (ext === '.webp') {
        pipeline = pipeline.webp({ quality: 80 });
      } else if (ext === '.png') {
        pipeline = pipeline.png({ quality: 80, compressionLevel: 8 });
      } else {
        pipeline = pipeline.jpeg({ quality: 80, mozjpeg: true });
      }

      await pipeline.toFile(tempPath);

      // Replace original with optimized version
      fs.unlinkSync(filePath);
      fs.renameSync(tempPath, filePath);

      console.log(`Finished ${file}`);
    } catch (err) {
      console.error(`Error on ${file}:`, err);

      // Clean up temp file on failure
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    }
  }
}

processImages().catch((err) => {
  console.error('Image optimization failed:', err);
  process.exit(1);
});
