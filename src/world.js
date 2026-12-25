import * as T from 'three';
import {group,box,mesh,bake,PI,put} from './models.js';
import walls from '../assets/facades.webp';
import cab from '../assets/express.webp';
import skyline from '../assets/sky.webp';

export const lane=3.65,roof=3.38;
const dark=0x192331,steel=0x5e6266,silver=0xb6b8b6;
const basic=opts=>new T.MeshBasicMaterial(opts);
const plane=(p,mat,x,y,z,w,h,ry=0)=>{const o=mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z);o.rotation.y=ry;return o};
function texture(t){
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  return t;
}
function paint(w,h,f){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');f(c,w,h);return texture(new T.CanvasTexture(canvas));
}
function glow(){
  return paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    ['#ffffffff','#ffffff88','#ffffff32','#ffffff0a','#ffffff00'].forEach((s,i)=>g.addColorStop([0,.1,.32,.68,1][i],s));
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
}
function sidePaint(c){
  const gr=c.createLinearGradient(0,0,0,512);
  ['#454852','#ffd2a5','#777f8c','#eee1c8','#5c6470','#282d37'].forEach((n,i)=>gr.addColorStop(i/5,n));
  c.fillStyle=gr;c.fillRect(0,0,1024,512);
  c.fillStyle='#f4681e';c.fillRect(0,277,1024,29);
  for(let i=320;i<478;i+=12){
    c.fillStyle='#23283188';c.fillRect(0,i,1024,3);
    c.fillStyle='#fff1ce66';c.fillRect(0,i+4,1024,3);
  }
  for(let j=0;j<4;j++){
    let x=j*256;
    if(j===2){
      c.fillStyle='#1c232a';c.fillRect(x,39,251,466);
      c.fillStyle=gr;c.fillRect(x+6,45,239,453);
      c.fillStyle='#141a25';c.fillRect(x+121,42,7,459);
    }
    for(let k=0;k<(j===2?2:1);k++){
      const w=j===2?91:226,a=x+15+k*123;
      c.fillStyle='#121924';c.beginPath();c.roundRect(a,83,w,182,17);c.fill();
      const g=c.createLinearGradient(0,90,0,254);
      g.addColorStop(0,'#394455');g.addColorStop(.56,'#151d2b');g.addColorStop(1,'#82543c');
      c.fillStyle=g;c.fillRect(a+8,96,w-16,154);
      c.fillStyle='#ffddb395';c.fillRect(a+12,111,w-24,6);
      c.fillStyle='#182330aa';c.fillRect(a+42,100,7,153);
    }
  }
}
function metal(c,w,h){
  const g=c.createLinearGradient(0,0,w,0);
  ['#726f73','#e9caa9','#c5b7a8','#abafb6','#bbc1c7','#7d8085'].forEach((v,i)=>g.addColorStop(i/5,v));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<4800;i++){
    c.fillStyle=i%2?'#4337290e':'#fff8d610';c.fillRect(Math.random()*w,Math.random()*h,1,Math.random()*200);
  }
  for(let y=0;y<h;y+=128){
    c.fillStyle='#191c2466';c.fillRect(0,y,w,3);c.fillStyle='#f3d9c5';c.fillRect(0,y+3,w,1);
    for(let i=0;i<13;i++){c.fillStyle='#27263066';c.fillRect(i*21,y+6,2,2)}
  }
}
function ballast(c,w,h){
  c.fillStyle='#292a2f';c.fillRect(0,0,w,h);
  for(let j=0;j<32000;j++){
    const v=Math.floor(22+Math.random()*69);
    c.fillStyle='rgb('+(v+7)+','+v+','+v+')';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*8+2,Math.random()*6+1);
  }
  for(let j=0;j<6;j++){
    const y=85*j;c.fillStyle='#150f10bb';c.fillRect(36,y,440,43);
    c.fillStyle='#615148';c.fillRect(42,y+4,428,28);
    for(let i=0;i<170;i++){
      c.fillStyle=Math.random()<.5?'#160e0d55':'#ffe2ae29';c.fillRect(42+Math.random()*380,y+4+Math.random()*27,Math.random()*46,1);
    }
    for(let x of [128,384]){c.fillStyle='#26242a';c.fillRect(x-25,y+1,50,33);c.fillStyle='#969495';c.fillRect(x+16,y+12,6,6)}
  }
}
function warning(c,w,h,over){
  c.fillStyle='#181c21';c.fillRect(0,0,w,h);
  for(let i=-2;i<10;i++){
    c.fillStyle=i%2?'#ff561a':'#fff2d6';c.beginPath();c.moveTo(i*64,8);c.lineTo(i*64+65,8);c.lineTo(i*64,120);c.lineTo(i*64-65,120);c.fill();
  }
  c.fillStyle='#161a22';c.fillRect(188,0,136,128);
  c.lineWidth=17;c.strokeStyle='#ffdd27';c.beginPath();
  for(let y of [50,95]){
    c.moveTo(217,over?128-y:y);c.lineTo(256,over?160-y:y-32);c.lineTo(295,over?128-y:y);
  }c.stroke();
}
export async function world(scene){
  const loader=new T.TextureLoader();
  const [atlas,front,sky]=await Promise.all([walls,cab,skyline].map(src=>loader.loadAsync(src).then(texture)));
  scene.background=new T.Color(0xffdfa7);
  scene.fog=new T.Fog(0xffd9ac,13,128);
  const sun=put(scene,new T.DirectionalLight(0xffd098,3.25),-11,14,-20);
  put(scene,new T.HemisphereLight(0xfff5f1,0x747b9a,1.57));
  put(scene,new T.DirectionalLight(0xa7cffa,.92),4,9,8);
  const skyPlane=plane(scene,basic({map:sky,fog:false}),0,7,-157,432,288);
  const soft=glow();
  function light(p,x,y,z,size,color,opacity=1){
    const o=put(p,new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);
    o.scale.setScalar(size);return o;
  }
  const sunHalo=light(scene,0,7,-76,38,0xffbb73,.35);
  sunHalo.material.depthTest=false;sunHalo.renderOrder=2;
  const facadeMats=[];
  for(let n=0;n<4;n++){
    const tex=paint(640,640,c=>{const h=atlas.image.height/2;c.drawImage(atlas.image,(n%2)*h+3,Math.floor(n/2)*h+3,h-6,h-6,0,0,640,640)});
    facadeMats.push(new T.MeshLambertMaterial({map:tex}));
  }
  const city=[], facades=[];
  // Each tile has a near and a far building. Store the facade plane for real tether anchors.
  for(const s of [-1,1])for(let i=0;i<10;i++){
    const tile=group(scene),offset=i*18+(s>0?7:0);
    const x=9.6+Math.random()*4+(i%4===2?6:0),height=21+Math.floor(Math.random()*5)*15;
    for(let tier=0;tier<2;tier++){
      const h=tier?height+36:height,dep=tier?23:15.5+Math.random()*2.2;
      const b=mesh(tile,new T.BoxGeometry(17,h,dep),facadeMats[(i+(s>0?1:0)+tier*2)%4],s*(x+8.5+tier*19),h/2-14,tier?10:0);
      const uv=b.geometry.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*Math.round(h/16));
      if(!tier){
        facades.push({s,x,tile,dep,top:h-14});
        for(let y=h-14;y>-6;y-=15){
          box(tile,steel,s*(x+8.45),y,0,17.6,.32,dep+.35);
          box(tile,dark,s*(x+8.45),y-.25,0,17.5,.19,dep+.26);
        }
        for(let z of [-1,1])box(tile,steel,s*x,h/2-14,z*(dep/2-.29),.33,h,.2);
        if(i%3===1){
          for(let j=0;j<7;j++){
            const y=j*3.2-5;
            box(tile,dark,s*(x-.7),y,0,1.5,.14,5.6);
            for(let k=0;k<10;k++)box(tile,dark,s*(x-1.42),y+.5,k*.6-2.7,.05,1,.05);
            box(tile,dark,s*(x-1.42),y+1,0,.07,.07,5.6);
          }
        }
        box(tile,dark,s*(x+5),h-12,0,6,4,6);
        box(tile,steel,s*(x+6),h-10,0,.15,12,.15);
      }
    }
    bake(tile);city.push({tile,offset});
  }
  const ground=paint(512,512,ballast);ground.repeat.set(3,6);
  const trackMat=new T.MeshLambertMaterial({map:ground}),tracks=[];
  const track=group(scene),len=lane*6;
  const bed=plane(track,trackMat,0,-.11,0,lane*3,len);bed.rotation.x=-PI/2;
  box(track,dark,0,-.52,0,12.6,.8,len);
  for(let i=-1;i<=1;i++)for(let s of [-1,1]){
    const x=lane*(i+s*.25);
    box(track,0x55423c,x,-.046,0,.136,.138,len);
    box(track,0xaaa6a1,x,.023,0,.144,.023,len);
  }
  for(const s of [-1,1]){
    box(track,steel,s*5.9,.02,0,.78,.18,len);
    box(track,0xf7b339,s*5.62,.12,0,.103,.025,len);
    for(let h of [.51,1.04])box(track,dark,s*6,h,0,.11,.107,len);
    for(let j=0;j<8;j++)box(track,dark,s*6,.49,(j-3.5)*len/8,.11,1.13,.12);
    box(track,dark,s*6.1,2.74,0,.21,5.8,.2);
    box(track,steel,s*6.1,2.71,.106,.1,5.88,.05);
    box(track,dark,s*5.55,5.54,0,1.35,.18,.26);
    box(track,0xffdc8a,s*5.47,5.43,0,.99,.062,.2);
    light(track,s*5.44,5.33,0,1.3,0xffaf46);
    box(track,dark,s*5.87,2.5,0,.48,1.2,.35);
    for(let j=0;j<2;j++){
      const d=0x41ff9a;
      mesh(track,new T.CircleGeometry(.133,12),basic({color:j?d:0x582b2c}),s*5.86,2.29+.45*j,.19);
    }
    light(track,s*5.86,2.74,.21,.84,0x3dff93);
  }
  const shade=basic({color:0x131729,transparent:true,opacity:.29,depthWrite:false});
  for(const z of [0,6,-7]){
    const strip=plane(track,shade,0,.049,z,13,z===0?4.2:.46);
    strip.rotation.x=-PI/2;strip.rotation.z=.39;
  }
  bake(track);tracks.push(track);
  for(let i=1;i<8;i++)tracks.push(put(scene,track.clone()));
  const frontMat=basic({map:front}),sides=paint(1024,512,sidePaint);sides.repeat.x=2;
  const sideMat=new T.MeshPhongMaterial({map:sides,specular:0x4e5157,shininess:15});
  const train=new T.Group();
  const metalMat=new T.MeshPhongMaterial({map:paint(256,1024,metal),specular:0x999188,shininess:12});
  for(let j=0;j<2;j++){
    const z=-8.15-j*16.4;
    box(train,steel,0,1.8,z,3.05,3,16.23);
    box(train,dark,0,.29,z,2.7,.43,16);
    box(train,silver,0,3.306,z,2.89,.148,16.25);
    plane(train,metalMat,0,3.382,z,2.89,16.25).rotation.x=-PI/2;
    plane(train,frontMat,0,1.808,z+8.156,3.07,3.098);
    plane(train,frontMat,0,1.808,z-8.16,3.07,3.098,PI);
    for(let s of [-1,1]){
      plane(train,sideMat,s*1.532,1.79,z,16.21,3.019,s*PI/2);
      for(let n=0;n<4;n++)box(train,n%2?0x828588:0x929597,s*(1.29-.126*n),3.391,z,.059,.035,16.12);
      box(train,0xe2a537,s*1.4,3.393,z,.071,.021,16.16);
      if(!j)light(train,s*.989,1.413,.062,1.89,0xffb34e,.99);
    }
    for(let n=-1;n<=1;n++){
      box(train,steel,0,3.393,z+n*5,1.3,.041,2.13);
      for(let k=-4;k<=4;k++)box(train,dark,0,3.421,z+n*5+k*.19,1.19,.018,.076);
    }
  }
  bake(train);
  const signs={};
  function barrier(over){
    const g=new T.Group(),y=over?1.97:.673;
    for(let s of [-1,1]){
      box(g,dark,s*1.36,y/2,0,.17,y+.58,.38);
      box(g,steel,s*1.36,.12,0,.39,.24,1.2);
      box(g,0xff4610,s*1.36,y+.46,0,.19,.19,.19);
      light(g,s*1.36,y+.52,.12,.93,0xff370b);
    }
    box(g,dark,0,y,0,3.1,.872,.41);
    const sign=paint(512,128,(...args)=>warning(...args,over));signs[over?'gate':'jump']=sign.image;
    plane(g,basic({map:sign}),0,y,.21,3.1,.855);
    return bake(g);
  }
  const templates={train,gate:barrier(true),jump:barrier(false)};
  const footprint=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,3,64,64,64);
    g.addColorStop(0,'#000e');g.addColorStop(.34,'#000b');g.addColorStop(.7,'#0003');g.addColorStop(1,'#0000');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadow=plane(scene,basic({map:footprint,transparent:true,depthWrite:false,color:0x02020b}),0,.1,0,1.31,2.65);
  shadow.rotation.x=-PI/2;
  function update(st){
    for(const {tile,offset} of city)tile.position.z=(st.d-offset+1800+155)%180-155;
    tracks.forEach((o,i)=>o.position.z=(st.d+i*len+len*7)% (len*8)-len*7);
    shadow.position.set(st.x,st.floor+.079,.29);
    shadow.material.opacity=Math.max(.14,1-(st.y-st.floor)*.18);
    skyPlane.position.y=54+st.y*.35;
  }
  function anchor(side,aim){
    let best,score=Infinity;
    for(const f of facades){
      if(f.s!==side||f.top<14)continue;
      const z=T.MathUtils.clamp(-aim,f.tile.position.z-f.dep*.46,f.tile.position.z+f.dep*.46);
      if(Math.abs(z+aim)<score){score=Math.abs(z+aim);best=new T.Vector3(side*(f.x-.18),Math.min(23,f.top-1),z)}
    }
    return best;
  }
  return {templates,update,anchor,soft,art:{sky,front,sides,facades,ground,signs}};
}
