/* Publish only the recovered browser demo and its required original assets. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, {recursive:true, force:true});
fs.mkdirSync(dist, {recursive:true});
for(const name of ['index.html', 'demo']) fs.cpSync(path.join(root,name),path.join(dist,name),{recursive:true});
const assets = '2.0/app/assets';
fs.mkdirSync(path.join(dist,assets,'js'),{recursive:true});
fs.mkdirSync(path.join(dist,assets,'css'),{recursive:true});
for (const name of ['bootstrap.min.css', 'adventurecode.css']) fs.copyFileSync(path.join(root,assets,'css',name),path.join(dist,assets,'css',name));
fs.cpSync(path.join(root,assets,'demo-blockly.html'),path.join(dist,assets,'demo-blockly.html'));
fs.cpSync(path.join(root,assets,'images'),path.join(dist,assets,'images'),{recursive:true});
for(const name of ['blockly_compressed.js','adventurecode_blocks.js','javascript.js','adventurecode_generator.js','en.js']) {
  fs.copyFileSync(path.join(root,assets,'js',name),path.join(dist,assets,'js',name));
}
fs.writeFileSync(path.join(dist,'.nojekyll'),'');
console.log('Static AdventureCode demo built in dist/');
