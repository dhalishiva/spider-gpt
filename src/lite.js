// Low-power renderer for browsers without WebGL 2. Project the same world and skeleton
// into the 2D canvas, using depth strips for facades and a painter's pass for obstacles.
import {Vector3} from 'three';
import {lane,roof} from './world.js';
export function lite(canvas,get){
  const c=canvas.getContext('2d',{alpha:false});
  let ratio=1;
  function render(scene,camera){
    const {city,pose,state:s,obstacles,rings,sparks,tip}=get();
    const {sky,front,sides,facades,ground,signs}=city.art;
    const W=canvas.width,H=canvas.height,X=camera.position.x,Y=camera.position.y,Z=camera.position.z;
    const f=H*.5/Math.tan(camera.fov*Math.PI/360);
    const horizon=H*.5-f*(Y-s.y*.69-.56)/(Z+8.6);
    function P(x,y,z){
      const k=f/Math.max(1.4,Z-z);
      return {x:W*.5+(x-X)*k,y:horizon+(Y-y)*k,k};
    }
    function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function line(a,b,w,col){
      c.strokeStyle=col;c.lineWidth=Math.max(.6,w);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
    function oval(p,w,h,color){
      c.beginPath();c.ellipse(p.x,p.y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    function quad(col,a,b,d,e){
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);c.closePath();c.fillStyle=col;c.fill();
    }
    const sh=Math.max(H,W*.5);
    c.drawImage(sky.image,W/2-sh,Math.min(0,horizon-sh*.65),sh*2,sh);
    function wall(img,x,base,h,z,len,n=16){
      const dz=len/n;
      for(let i=0;i<n;i++){
        const a=P(x,base+h,z-len+i*dz),b=P(x,base+h,z-len+(i+1)*dz);
        if(a.x<0&&b.x<0||a.x>W&&b.x>W)continue;
        const w=Math.abs(b.x-a.x),start=Math.min(a.x,b.x);
        const v=a.x>b.x?n-i-1:i;
        c.drawImage(img,img.width*v/n,0,img.width/n,img.height,start,(a.y+b.y)/2,w+1,h*(a.k+b.k)/2+1);
      }
    }
    for(const b of [...facades].sort((a,b)=>a.tile.position.z-b.tile.position.z)){
      const z=b.tile.position.z+b.dep/2,x=b.x*b.s;
      if(z<-130||z-b.dep>4)continue;
      const img=b.tile.children[0].material.map.image;
      c.globalAlpha=Math.min(1,Math.max(.12,1+z*.009));
      for(let h=-14;h<b.top&&h<Y+30;h+=15){
        const p=P(x,h+15,z);
        if(p.y>H&&P(x,h+15,z-b.dep).y>H||p.y+p.k*15<0&&P(x,h,z-b.dep).y<0)continue;
        if(z<4){
          const a=p.x+(b.s<0?-p.k*17:0);
          c.drawImage(img,a,p.y,p.k*17,p.k*15+1);
          rect('#361e1555',a,p.y,p.k*17,p.k*15+1);
        }
        wall(img,x,h,15,z,b.dep,z<-35?4:18);
      }
    }
    c.globalAlpha=1;
    quad('#514848',P(-5.7,0,5),P(5.7,0,5),P(5.7,0,-125),P(-5.7,0,-125));
    const t=ground.image;
    for(let i=0;i<=35;i++){
      const z=(s.d%lane)-i*lane+lane;
      for(let j=0;j<5;j++){
        const a=P(-lane*1.5,0,z-lane*j/5),b=P(-lane*1.5,0,z-lane*(j+1)/5);
        if(a.y<0||b.y>H)continue;
        for(let k=0;k<3;k++)c.drawImage(t,0,j*t.height/5,t.width,t.height/5,a.x+k*lane*a.k,b.y,lane*a.k+1,a.y-b.y+1);
      }
    }
    for(let i=-1;i<=1;i++)for(const dir of [-1,1]){
      const x=lane*(i+dir*.25);
      quad('#cdbca7',P(x-.07,0,4),P(x+.07,0,4),P(x+.07,0,-125),P(x-.07,0,-125));
    }
    for(const dir of [-1,1]){
      const x=dir*5.6;
      for(const h of [0,.88])line(P(x,h,-110),P(x,h,4),H*.007,h?'#18202a':'#ffc249');
      for(let i=0;i<35;i++){
        const z=s.d%3-3*i,p=P(x,0,z);
        line(p,P(x,1,z),p.k*.102,'#17202a');
        if(!(i%6)){
          const q=P(x,5.1,z);line(p,q,p.k*.16,'#17202a');line(q,P(x-dir*.8,5.1,z),p.k*.106,'#ffbd55');
        }
      }
    }
    const fog=c.createLinearGradient(0,horizon-H*.16,0,horizon+H*.2);
    fog.addColorStop(0,'#ffda9100');fog.addColorStop(.43,'#ffd5876e');fog.addColorStop(1,'#ffda9100');
    rect(fog,0,0,W,H);
    const items=[];
    for(const a of obstacles)if(a.o.visible){
      for(let j=0;j<(a.type==='train'?2:1);j++)items.push({a,z:a.o.position.z-j*16.35});
    }
    for(const a of rings)items.push({a,z:a.o.position.z});
    for(const {a,z} of items.sort((a,b)=>(a.z-(a.a.type==='train'?16.4:0))-(b.z-(b.a.type==='train'?16.4:0)))){
      if(z<-117)continue;
      const x=a.o.position.x,p=P(x,0,z),k=p.k;
      c.globalAlpha=Math.min(1,Math.max(.19,1+z*.007));
      if(a.type==='ring'){
        if(z>1)continue;
        const pt=P(x,a.o.position.y,z);
        c.lineWidth=.134*k;c.strokeStyle='#ffb315';
        c.beginPath();c.ellipse(pt.x,pt.y,k*.36*Math.cos(a.o.rotation.y),k*.36,0,0,Math.PI*2);c.stroke();
        c.lineWidth=.044*k;c.strokeStyle='#fff393';c.stroke();continue;
      }
      if(a.type==='train'){
        const w=1.534;
        for(const dir of [-1,1]){
          const xx=x+dir*w;
          if((X-xx)*dir>0)for(let j=0;j<2;j++)wall(sides.image,xx,.24,3.05,z-8.14*j,8.14,18);
        }
        const left=P(x-w,roof,z),right=P(x+w,roof,z);
        quad('#afa6a2',left,right,P(x+w,roof,z-16.3),P(x-w,roof,z-16.3));
        for(const j of [-1.41,-1.12,1.12,1.41])line(P(x+j,roof,z),P(x+j,roof,z-16.3),Math.min(5,k*.035),Math.abs(j)>1.3?'#eab457':'#837776');
        for(let j=0;j<3;j++){
          const r=z-2-j*5;
          quad('#434148',P(x-.67,roof,r),P(x+.67,roof,r),P(x+.67,roof,r-2),P(x-.67,roof,r-2));
        }
        if(z<3)c.drawImage(front.image,left.x,left.y,2*w*k,3.14*k);
      }else{
        const top=a.type==='gate'?2.4:1.1,v=P(x,top,z);
        for(const dir of [-1,1])rect('#212835',p.x+dir*k*1.36-.092*k,v.y-.13*k,.184*k,(top+.13)*k);
        c.drawImage(signs[a.type],v.x-k*1.54,v.y,k*3.08,.85*k);
      }
    }
    c.globalAlpha=1;
    const {hips,head,limbs}=pose.rig;
    const project=v=>P(v.x,v.y,v.z),joint=o=>project(o.getWorldPosition(new Vector3()));
    const mid=joint(hips),h=joint(head),u=mid.k;
    c.lineCap='round';
    oval(P(s.x,s.floor,0),.52*u,.13*u,'#07090d76');
    if(s.swing)line(project(tip),project(s.swing.point),.028*u,'white');
    function armor(a,b,w,light=false){
      const g=c.createLinearGradient(a.x-u*w*.5,0,a.x+u*w*.5,0);
      g.addColorStop(0,light?'#b96f08':'#070e17');g.addColorStop(.42,light?'#ffd235':'#414a54');g.addColorStop(1,light?'#c67b04':'#111722');
      line(a,b,u*(w+.025),'#080e17');line(a,b,u*w,g);
    }
    for(const l of limbs){
      const knee=joint(l.shin),foot=joint(l.shoe);
      armor(joint(l.thigh),knee,.207);armor(knee,foot,.148);
      oval(foot,.102*u,.103*u,'#10141a');
      rect('#ffb610',foot.x-.061*u,foot.y,.122*u,.033*u);
    }
    const shoulders=limbs.map(l=>joint(l.upper));
    const neck={x:h.x,y:h.y+.145*u};
    armor(mid,neck,.38);line(shoulders[0],shoulders[1],u*.22,'#182533');
    for(const l of limbs){
      const arm=joint(l.upper),elbow=joint(l.lower),wrist=joint(l.hand);
      armor(arm,elbow,.173);armor(elbow,wrist,.124,true);
      oval(arm,.111*u,.102*u,'#ffa905');oval(wrist,.071*u,.089*u,'#111722');
      line({x:arm.x-l.s*.08*u,y:arm.y+.021*u},{x:neck.x,y:neck.y+.153*u},u*.046,'#ffbe0a');
    }
    armor(h,{x:h.x,y:h.y-u*.116},.301);
    rect('#ffc222',h.x-.073*u,h.y-.04*u,.146*u,.02*u);
    for(const a of sparks)if(a.life>0)oval(project(a.o.position),3,3,'#ffce31');
  }
  return {render,setPixelRatio(r){ratio=Math.min(1.3,r,Math.sqrt(730000/(innerWidth*innerHeight)))},setSize(w,h){canvas.width=w*ratio;canvas.height=h*ratio}};
}
