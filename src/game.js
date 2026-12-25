import {lite} from './lite.js';
import * as T from 'three';
import {runner,mesh,put,PI} from './models.js';
import {world,roof,lane} from './world.js';
import {enable,effect} from './audio.js';

const $=id=>document.getElementById(id);
const web=$('web'),canvas=document.createElement('canvas');
document.body.prepend(canvas);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(70,1,.08,310);
const read=k=>{try{return localStorage.getItem('sr-'+k)}catch{return null}};
function save(k,v){try{localStorage.setItem('sr-'+k,v)}catch{}}
let muted=read('muted')==='yes',best=Number(read('best'))||0;
const sfx=k=>{if(!muted)effect(k)};
const label=()=>{$('best').textContent=best.toLocaleString('en')+' M';$('sound').classList.toggle('off',muted)};
label();
$('sound').onclick=()=>{muted=!muted;save('muted',muted?'yes':'no');label();if(!muted){enable();sfx('ring')}};
$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})};
let mode='menu',renderer,city,pose,state,quality=1,slow=0,ready;
let last=0,camY=roof,camX=0,foot=0,holdId=null;
let obstacles=[],rings=[],sparks=[],stock={train:[],jump:[],gate:[],ring:[]};
const tip=new T.Vector3(),end=new T.Vector3(),up=new T.Vector3(0,1,0);
const thread=mesh(scene,new T.CylinderGeometry(.024,.015,1,7),new T.MeshBasicMaterial({color:0xf8fcff}));
const ringGeo=new T.TorusGeometry(.368,.076,8,26);
const ringMat=new T.MeshPhongMaterial({color:0xffc000,emissive:0xb55c00,shininess:45,specular:0xfff6a8});
const sparkGeom=new T.OctahedronGeometry(.049),sparkMat=new T.MeshBasicMaterial({color:0xffe570});
const damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const clamp=T.MathUtils.clamp;
function fit(){
  if(!renderer)return;
  const w=innerWidth,h=innerHeight;
  camera.aspect=w/h;camera.fov=clamp(77-(camera.aspect-.5)*22,55,80);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.85,Math.sqrt(1550000/(w*h)))*quality);
  renderer.setSize(w,h,false);
  if(state&&city)draw(0);
}
addEventListener('resize',fit);
async function init(){
  const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false});
  renderer=context?new T.WebGLRenderer({canvas,context}):lite(canvas,()=>({city,pose,state,obstacles,rings,sparks,tip}));
  fit();city=await world(scene);pose=runner(scene);
  reset();draw(0);
}
function recycle(item){
  item.o.visible=false;stock[item.type].push(item.o);
}
function obstacle(type,col,d,velocity=0){
  const o=stock[type].pop()||put(scene,city.templates[type].clone());
  o.visible=true;o.position.set(col*lane,0,state.d-d);
  obstacles.push({type,col,d,o,velocity});
}
function ring(col,d,y){
  const o=stock.ring.pop()||mesh(scene,ringGeo,ringMat);
  o.visible=true;o.position.set(col*lane,y,state.d-d);
  rings.push({type:'ring',d,o});
}
function line(col,d,y=.96,n=5){
  for(let i=0;i<n;i++)ring(col,d+2.95*i,y);
}
function reset(){
  for(const a of [...obstacles,...rings])recycle(a);
  for(const a of sparks)a.life=0;
  obstacles=[];rings=[];camY=roof;camX=0;foot=0;
  state={d:0,time:0,x:0,col:0,y:roof,floor:roof,ground:true,vy:0,lean:0,phase:1,slide:0,
    speed:15,swing:null,cool:0,count:0,next:176,side:1,buffer:0,grace:.1};
  obstacle('train',0,-6);obstacle('train',-1,9,3);obstacle('train',1,57,4);
  line(0,6,roof+.96,6);line(0,37,.96,4);
  obstacle('jump',0,55);obstacle('gate',0,88);
  for(let i=-2;i<=2;i++)ring(0,55+i*2.6,3.04-i*i*.31);
  line(0,71,.96,4);line(0,94,.96,4);
  obstacle('train',0,124);obstacle('jump',1,131);
  line(0,124,10.02,4);line(0,139,roof+.96,5);line(-1,122,.96,6);
  fill();city.update(state);
}
function fill(){
  const st=state;
  while(st.next<st.d+159){
    const d=st.next,free=Math.floor(Math.random()*3)-1;
    const other=[-1,0,1].filter(k=>k!==free);
    if(Math.random()<.5)other.reverse();
    const train=Math.random()<.66;
    if(train){
      const moving=Math.random()<.42;
      // Offset the spawn for oncoming trains so the nose crosses near the row.
      const v=moving?4:0;
      obstacle('train',other[0],d+v*(d-st.d)/st.speed,v);
      if(!moving)line(other[0],d+6,roof+.96,7);
      // High rings reward launching about a second before the train arrives.
      line(other[0],d+2,10.02,5);
    }else obstacle(Math.random()<.5?'jump':'gate',other[0],d);
    if(Math.random()<.8)obstacle(Math.random()<.5?'gate':'jump',other[1],d);
    line(free,d-7,.96,train?9:6);
    st.next+=train?49+Math.random()*12:31+Math.random()*9;
  }
}
function burst(o){
  for(let i=0;i<8;i++){
    let a=sparks.find(v=>v.life<=0);
    if(!a){a={o:mesh(scene,sparkGeom,sparkMat),v:new T.Vector3()};sparks.push(a)}
    a.life=.25+Math.random()*.13;a.o.position.copy(o.position);
    a.v.set(Math.random()*8-4,Math.random()*7-1,Math.random()*6-3);
  }
}
function detach(){
  if(!state?.swing)return;
  state.swing=null;state.cool=1.45;state.vy=clamp(state.vy,-8,4);holdId=null;
}
function attach(id){
  const st=state;
  if(mode!=='run'||st.swing||st.cool>0)return;
  let side=st.col||st.side;
  const point=city.anchor(side,st.speed*1.37);
  if(!point)return;
  st.swing={side,point,time:0,start:st.y};st.side=-side;
  st.slide=0;st.grace=0;st.buffer=0;st.ground=false;
  holdId=id;sfx('swing');
}
function move(key){
  if(mode!=='run')return;
  const st=state;
  if(key==='left'||key==='right')st.col=clamp(st.col+(key==='right'?1:-1),-1,1);
  if(key==='up'){if(st.swing)detach();else st.buffer=.16}
  if(key==='down'){
    detach();st.buffer=0;st.slide=.78;if(!st.ground)st.vy=-21;sfx('slide');
  }
}
function tick(dt){
  const st=state;
  st.time+=dt;
  st.speed=15+Math.min(13,st.d*.009);
  const step=dt*st.speed*(st.swing?1.19:1);
  st.d+=step;st.cool=Math.max(0,st.cool-dt);
  st.slide=Math.max(0,st.slide-dt);
  const dx=st.col*lane-st.x;
  st.x+=clamp(dx,-dt*16,dt*16);st.lean=damp(st.lean,clamp(dx,-1,1),15,dt);
  if(st.buffer>0&&st.grace>0&&!st.swing){
    st.grace=0;st.buffer=0;st.ground=false;st.vy=11.8;st.slide=0;sfx('jump');
  }
  st.buffer-=dt;st.grace-=dt;
  const prev=st.y;
  if(st.swing){
    const a=st.swing;
    a.time+=dt;a.point.z+=step;
    // A powered reel pulls up the runner, then pays out into a gravity-driven drop.
    const t=a.time/1.87;
    st.y=a.start+(9.3-a.start)*Math.sin(t*PI*.8);
    st.vy=(st.y-prev)/dt;
    if(t>=1)detach();
  }else{st.vy-=29*dt;st.y+=st.vy*dt}
  let floor=0;
  for(const a of obstacles){
    a.d-=a.velocity*dt;
    const z=st.d-a.d;a.o.position.z=z;
    // Retire each obstacle as it passes the athlete, before it can block the chase camera.
    a.o.visible=z<(a.type==='train'?32.65:1.2);
    if(a.type==='train'&&z>-6&&!a.heard){a.heard=true;sfx('train')}
    if(Math.abs(st.x-a.col*lane)>1.611)continue;
    if(a.type==='train'&&z>=-.17&&z<32.6){
      if(prev<roof-.1&&st.y<roof-.1)return crash('Train impact');
      floor=roof;
    }
    if(a.type==='jump'&&Math.abs(z)<.44&&st.y<1.085)return crash('Swipe up to jump the barrier');
    if(a.type==='gate'&&Math.abs(z)<.45&&st.y<2.4&&st.y+(st.slide>0?1.08:1.94)>1.53)return crash('Swipe down to slide under the gate');
  }
  st.floor=floor;
  if(!st.swing&&st.y<=floor+.001&&st.vy<=0){
    if(!st.ground&&st.vy<-4)sfx('land');
    st.vy=0;st.y=floor;st.ground=true;st.grace=.095;
  }else st.ground=false;
  if(st.ground&&st.slide<=0){
    st.phase+=dt*(13+st.speed*.21);
    if(foot!==Math.floor(st.phase/PI)){foot=Math.floor(st.phase/PI);sfx('foot')}
  }
  for(const a of sparks){
    a.life-=dt;
    if(a.life>0){a.o.position.addScaledVector(a.v,dt);a.o.position.z+=step*.32;a.v.y-=dt*12}
  }
  for(let i=rings.length-1;i>=0;i--){
    const a=rings[i],p=a.o.position;
    p.z=st.d-a.d;a.o.rotation.y=Math.sin(st.time*3+a.d*.15)*.89;
    if(Math.abs(p.z)<.73&&Math.abs(p.x-st.x)<1.07&&Math.abs(p.y-st.y-.97)<1.24){
      st.count++;burst(a.o);sfx('ring');recycle(a);rings.splice(i,1);
    }else if(p.z>8){recycle(a);rings.splice(i,1)}
  }
  for(let i=obstacles.length-1;i>=0;i--)if(st.d-obstacles[i].d>43){recycle(obstacles[i]);obstacles.splice(i,1)}
  fill();city.update(st);
}
function draw(dt){
  const st=state;
  pose(st,tip);
  thread.visible=!!st.swing;
  if(st.swing){
    end.copy(st.swing.point).sub(tip).multiplyScalar(Math.min(1,st.swing.time*10));
    thread.position.copy(tip).addScaledVector(end,.5);
    thread.scale.y=end.length();thread.quaternion.setFromUnitVectors(up,end.normalize());
  }
  for(const a of sparks){a.o.visible=a.life>0;a.o.scale.setScalar(Math.max(0,a.life*4))}
  camX=damp(camX,st.x*.88,10,dt);camY=damp(camY,st.y,st.swing?8:10,dt);
  const wide=camera.aspect>1.05;
  const height=wide?3.25:3.55;
  camera.position.set(camX,camY+height+Math.min(1.06,Math.max(0,camY-3.4)*.2),(wide?6.35:4.98)+Math.min(.75,Math.max(0,camY-3.4)*.15));
  camera.lookAt(camX*.74,camY*.69+.56,-8.6);
  camera.rotateZ(st.lean*.037+(st.swing?st.swing.side*.056*Math.sin(st.swing.time*1.66):0));
  renderer.render(scene,camera);
  $('distance').textContent=Math.floor(st.d);$('count').textContent=st.count;
  web.classList.toggle('active',!!st.swing);
  web.style.setProperty('--p',(100*(st.swing?1-st.swing.time/1.87:1-st.cool/1.45))+'%');
  $('hold').textContent=st.swing?'Release':st.cool>0?'Charging':'Hold';
  const d=st.d;
  const hint=st.swing?'Release to drop':d<25?'Swipe sideways to steer':d>30&&d<54?'Swipe up to jump':d>65&&d<87?'Swipe down to slide':d>95&&d<124?'Hold web to swing':'';
  $('hint').hidden=!hint;$('hint').textContent=hint;
}
function frame(now){
  requestAnimationFrame(frame);
  if(mode!=='run')return;
  let dt=Math.min(.09,(now-last)*.001);last=now;
  if(dt>.034)slow++;else slow=Math.max(0,slow-1);
  if(slow>38&&quality>.68){quality*=.81;slow=0;fit()}
  for(let t=dt;t>0&&mode==='run';t-=1/100)tick(Math.min(t,1/100));
  if(mode==='run')draw(dt);
}
function panel(kind,title,body,action){
  mode=kind;$('alt').hidden=false;$('modal').hidden=false;$('hud').hidden=true;
  $('heading').textContent=title;$('info').innerHTML=body;$('go').textContent=action;
}
function crash(reason){
  const n=Math.floor(state.d),record=n>best;
  if(record){best=n;save('best',best);label()}
  sfx('crash');holdId=null;touches.clear();
  panel('over','RUN OVER','<div class="yellow">'+(record?'NEW BEST':'DISTANCE')+'</div><div class="score">'+n+' M</div>'+state.count+' rings &nbsp; / &nbsp; Best '+best+' m<br><br>'+reason,'Run again');
}
function pause(){
  if(mode!=='run')return;
  detach();touches.clear();panel('pause','PAUSED',Math.floor(state.d)+' m &nbsp; / &nbsp; '+state.count+' rings','Resume');
}
function resume(){
  $('menu').hidden=$('modal').hidden=true;$('hud').hidden=false;
  document.activeElement?.blur();last=performance.now();mode='run';
}
async function start(){
  if(mode==='loading'||mode==='run')return;
  mode='loading';$('start').textContent='Loading…';$('go').textContent='Loading…';$('alt').hidden=true;
  if(!muted)enable();
  try{
    await (ready??=init());reset();draw(0);sfx('launch');resume();
  }catch(error){console.error(error);$('failure').hidden=false}
}
$('start').onclick=start;
$('pause').onclick=pause;
$('help').onclick=()=>panel('help','HOW TO PLAY',
  '<div class="row"><b>← →</b>Swipe sideways to change tracks.</div>'+
  '<div class="row"><b>↑</b>Swipe up to jump a barrier.</div>'+
  '<div class="row"><b>↓</b>Swipe down to slide or dive.</div>'+
  '<div class="row"><b>WEB</b>Hold to swing. Release to land on a train. Wait for the button to refill.</div>'+
  (matchMedia('(pointer:fine)').matches?'<br>Arrows or WASD · Space to swing · Esc to pause':''),'Start run');
$('go').onclick=()=>mode==='pause'?resume():start();
$('alt').onclick=()=>{
  if(mode==='loading')return;
  mode='menu';$('modal').hidden=true;$('menu').hidden=false;
  $('start').innerHTML='Start run';
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
const touches=new Map();
web.onpointerdown=e=>{e.preventDefault();web.setPointerCapture(e.pointerId);attach(e.pointerId)};
canvas.onpointerdown=e=>{
  if(mode!=='run')return;
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
};
canvas.onpointermove=e=>{
  const p=touches.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p[0],dy=e.clientY-p[1];
  if(Math.max(Math.abs(dx),Math.abs(dy))>Math.min(35,innerWidth*.061)){
    move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
    touches.delete(e.pointerId);
  }
};
function release(e){touches.delete(e.pointerId);if(e.pointerId===holdId)detach()}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
window.addEventListener('contextmenu',e=>e.preventDefault());
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
window.onkeydown=e=>{
  if(e.repeat){if(e.code==='Space')e.preventDefault();return}
  if(e.code==='Escape'||e.code==='KeyP'){if(mode==='pause')resume();else pause()}
  if(mode==='run'){
    if(keys[e.code])move(keys[e.code]);
    if(e.code==='Space'){e.preventDefault();attach('space')}
  }else if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){
    if(mode==='pause')resume();else start()
  }
};
window.onkeyup=e=>{if(e.code==='Space'&&holdId==='space')detach()};
requestAnimationFrame(frame);
