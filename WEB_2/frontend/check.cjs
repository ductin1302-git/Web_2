const fs = require('fs');
const content = fs.readFileSync('src/App.jsx', 'utf8');
const regex = /import\s+([A-Z][a-zA-Z0-9]*)\s+from\s+['"](\.\/[^'"]+)['"]/g;
let match;
while ((match = regex.exec(content)) !== null) {
  const name = match[1];
  let path = match[2];
  if (!path.endsWith('.jsx') && !path.endsWith('.js')) {
    path += '.jsx';
  }
  const fullPath = 'src/' + path.replace('./', '');
  if (!fs.existsSync(fullPath)) {
    console.log('MISSING FILE:', name, fullPath);
  } else {
    const fileContent = fs.readFileSync(fullPath, 'utf8');
    if (!fileContent.includes('export default')) {
      console.log('MISSING EXPORT DEFAULT:', name, fullPath);
    }
  }
}
console.log('Check finished.');
