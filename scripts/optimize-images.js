const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const IMAGES_DIR = path.join(__dirname, '../public/images');

async function optimizeImage(inputPath, outputPath, options = {}) {
  const { maxWidth = 1200, quality = 80 } = options;

  try {
    const metadata = await sharp(inputPath).metadata();
    const originalSize = fs.statSync(inputPath).size;

    let pipeline = sharp(inputPath);

    // Resize if wider than maxWidth
    if (metadata.width > maxWidth) {
      pipeline = pipeline.resize(maxWidth, null, { withoutEnlargement: true });
    }

    // Convert to JPEG with quality setting
    pipeline = pipeline.jpeg({ quality, mozjpeg: true });

    await pipeline.toFile(outputPath);

    const newSize = fs.statSync(outputPath).size;
    const savings = ((originalSize - newSize) / originalSize * 100).toFixed(1);

    console.log(`✅ ${path.basename(inputPath)}`);
    console.log(`   ${(originalSize / 1024).toFixed(0)}KB → ${(newSize / 1024).toFixed(0)}KB (${savings}% smaller)`);

    return { original: originalSize, optimized: newSize };
  } catch (error) {
    console.error(`❌ Error optimizing ${inputPath}:`, error.message);
    return null;
  }
}

async function main() {
  console.log('🖼️  Optimizing landing page images...\n');

  const optimizations = [
    // Critical - create-own-story.png (2.3MB -> target ~150KB)
    {
      input: path.join(IMAGES_DIR, 'create-own-story.png'),
      output: path.join(IMAGES_DIR, 'create-own-story-optimized.jpg'),
      options: { maxWidth: 800, quality: 75 }
    },
    // Hero image
    {
      input: path.join(IMAGES_DIR, 'hero.jpg'),
      output: path.join(IMAGES_DIR, 'hero-optimized.jpg'),
      options: { maxWidth: 1200, quality: 80 }
    },
    // Large style images
    {
      input: path.join(IMAGES_DIR, 'styles/comic-book.jpg'),
      output: path.join(IMAGES_DIR, 'styles/comic-book-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
    {
      input: path.join(IMAGES_DIR, 'styles/anime-adventure.jpg'),
      output: path.join(IMAGES_DIR, 'styles/anime-adventure-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
    {
      input: path.join(IMAGES_DIR, 'styles/pixel-adventure.jpg'),
      output: path.join(IMAGES_DIR, 'styles/pixel-adventure-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
    {
      input: path.join(IMAGES_DIR, 'styles/claymation.jpg'),
      output: path.join(IMAGES_DIR, 'styles/claymation-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
    // Medium style images
    {
      input: path.join(IMAGES_DIR, 'styles/enchanted-glow.jpg'),
      output: path.join(IMAGES_DIR, 'styles/enchanted-glow-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
    {
      input: path.join(IMAGES_DIR, 'styles/watercolour-dream.jpg'),
      output: path.join(IMAGES_DIR, 'styles/watercolour-dream-optimized.jpg'),
      options: { maxWidth: 600, quality: 75 }
    },
  ];

  let totalOriginal = 0;
  let totalOptimized = 0;

  for (const opt of optimizations) {
    if (fs.existsSync(opt.input)) {
      const result = await optimizeImage(opt.input, opt.output, opt.options);
      if (result) {
        totalOriginal += result.original;
        totalOptimized += result.optimized;
      }
    } else {
      console.log(`⚠️  Skipping ${path.basename(opt.input)} - file not found`);
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`📊 Total savings: ${(totalOriginal / 1024 / 1024).toFixed(2)}MB → ${(totalOptimized / 1024 / 1024).toFixed(2)}MB`);
  console.log(`   ${((totalOriginal - totalOptimized) / totalOriginal * 100).toFixed(1)}% reduction`);
  console.log('\n⚠️  Next steps:');
  console.log('   1. Review optimized images for quality');
  console.log('   2. Replace original files with optimized versions');
  console.log('   3. Update page.tsx to use new filenames if needed');
}

main().catch(console.error);
