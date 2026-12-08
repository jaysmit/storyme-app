const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const IMAGES_DIR = path.join(__dirname, '../public/images');

async function optimizeImage(inputPath, outputPath, options = {}) {
  const { maxWidth = 600, quality = 75 } = options;

  try {
    const metadata = await sharp(inputPath).metadata();
    const originalSize = fs.statSync(inputPath).size;

    let pipeline = sharp(inputPath);

    if (metadata.width > maxWidth) {
      pipeline = pipeline.resize(maxWidth, null, { withoutEnlargement: true });
    }

    pipeline = pipeline.jpeg({ quality, mozjpeg: true });
    await pipeline.toFile(outputPath);

    const newSize = fs.statSync(outputPath).size;
    const savings = ((originalSize - newSize) / originalSize * 100).toFixed(1);

    console.log(`✅ ${path.basename(inputPath)}: ${(originalSize / 1024).toFixed(0)}KB → ${(newSize / 1024).toFixed(0)}KB (${savings}% smaller)`);

    // Replace original
    fs.renameSync(inputPath, inputPath.replace('.jpg', '-original.jpg'));
    fs.renameSync(outputPath, inputPath);

    return { original: originalSize, optimized: newSize };
  } catch (error) {
    console.error(`❌ ${inputPath}:`, error.message);
    return null;
  }
}

async function main() {
  console.log('🖼️  Optimizing remaining style images...\n');

  const remaining = [
    'pencil-sketch.jpg',
    'paper-cut.jpg',
    'toy-bricks.jpg',
    'shadow-silhouette.jpg',
    '3d-animated.jpg',
  ];

  for (const file of remaining) {
    const inputPath = path.join(IMAGES_DIR, 'styles', file);
    const outputPath = inputPath.replace('.jpg', '-opt.jpg');
    if (fs.existsSync(inputPath)) {
      await optimizeImage(inputPath, outputPath);
    }
  }

  console.log('\n✅ Done!');
}

main().catch(console.error);
