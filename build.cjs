const fs = require('node:fs');
const read = path => fs.readFileSync(path, 'utf8');
const embed = (mime, path) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64');
const modules = 'node_modules/';
const font = (name, weight) => embed('font/woff2', modules+'@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-normal.woff2');
const script = require('esbuild').buildSync({
  entryPoints:['src/game.js'], write:false, minify:true, bundle:true, format:'iife',
  loader:{'.webp':'dataurl'}, target:'es2020', legalComments:'none'
}).outputFiles[0].text;
const licenses=['three','@fontsource/anton','@fontsource/barlow'].map(p=>read(modules+p+'/LICENSE')).join('\n');
const html=read('src/index.html').replace('COVER_ART',embed('image/webp','assets/cover.webp'))
  .replace('HEADING_FONT',font('anton',400)).replace('UI_FONT',font('barlow',700))
  .replace('/*GAME*/',()=>script.replaceAll('</script','<\\/script'))
  .replace('LICENSES',()=>licenses.replaceAll('-->', '-- >'));
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',html);
