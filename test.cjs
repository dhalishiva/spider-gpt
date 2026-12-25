// Run the actual controller headlessly, replacing only browser surfaces and scene assets.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const js=buildSync({
  stdin:{contents:fs.readFileSync('src/game.js','utf8')+`
    city={templates:{train:new T.Group(),jump:new T.Group(),gate:new T.Group()},
      update(){},anchor(){return new T.Vector3(12,20,-21)}};
    export function begin(){reset();mode='run';return state}
    export function status(){return mode}
    export {attach,detach,tick,move,pause,resume};
  `,resolveDir:__dirname+'/src'},bundle:true,platform:'node',format:'cjs',
  loader:{'.webp':'empty'},write:false
}).outputFiles[0].text;
const mock={classList:{toggle(){}},addEventListener(){},prepend(){},blur(){}};
const doc={body:mock,createElement:()=>mock,getElementById:()=>mock,addEventListener(){}};
const m={};
new Function('module','document','window','addEventListener','requestAnimationFrame',js)(m,doc,mock,()=>{},()=>{});
const {begin,tick,status,move,attach,detach,pause,resume}=m.exports;
let s;
function until(distance){
  for(let i=0;s.d<distance&&status()==='run'&&i<4000;i++)tick(.01);
}
s=begin();until(63);assert.equal(status(),'over');assert.equal(Math.floor(s.d),54);
s=begin();until(49);move('up');until(92);assert.equal(status(),'over');assert.equal(Math.floor(s.d),87);
s=begin();until(49);move('up');until(82);move('down');until(133);assert.equal(status(),'over');assert.equal(Math.floor(s.d),123);
s=begin();until(49);move('up');until(82);move('down');until(105);attach(1);until(125);
assert.ok(s.swing&&s.y>8);detach();attach(1);assert.equal(s.swing,null);
until(143);assert.ok(s.ground&&s.y>3);assert.ok(s.count>18);pause();assert.equal(status(),'pause');resume();
until(165);assert.ok(s.ground&&s.y===0);assert.equal(status(),'run');
s=begin();until(35);move('left');until(140);assert.equal(s.col,-1);assert.equal(status(),'run');
move('right');until(146);assert.equal(status(),'over');
s=begin();until(36);move('left');until(41);move('right');until(46);assert.equal(s.x,0);
console.log('Passed jump, slide, train, swing, cooldown, roof landing, rings, pause, restart and steering checks.');
