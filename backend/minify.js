const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const distDir = path.join(__dirname, 'dist');

const getAllJsFiles = (dir, files) => {
  files = files || [];
  const items = fs.readdirSync(dir);

  items.forEach(item => {
    const fullPath = path.join(dir, item);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllJsFiles(fullPath, files);
    } else if (fullPath.endsWith('.js')) {
      files.push(fullPath);
    }
  });

  return files;
};

const minifyFiles = async () => {
  const jsFiles = getAllJsFiles(distDir);

  for (const file of jsFiles) {
    try {
      const code = fs.readFileSync(file, 'utf-8');
      const result = await minify(code, {
        compress: false,
        mangle: false,
        format: {
          beautify: false,
          comments: false
        }
      });

      fs.writeFileSync(file, result.code, 'utf-8');
      console.log(`Minified: ${file}`);
    } catch (err) {
      console.error(`Error minifying ${file}:`, err);
    }
  }
};

minifyFiles();
