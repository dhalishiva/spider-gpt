import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const PI=Math.PI;
export function put(p,o,x=0,y=0,z=0){
  p.add(o);o.position.set(x,y,z);return o;
}
export function group(p,...xyz){return put(p,new T.Group(),...xyz)}
export function mesh(p,g,m,...xyz){return put(p,new T.Mesh(g,m),...xyz)}
const cube=new T.BoxGeometry();
export function box(p,c,x,y,z,w,h,d,angle=0){
  const o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;return o;
}
// Combine static pieces in each local coordinate system. Articulated groups remain independent.
export const painted=new T.MeshPhongMaterial({vertexColors:true,specular:0x434553,shininess:30});
export function bake(p,material=painted){
  const pieces=[];
  for(const o of [...p.children]){
    if(!o.isMesh||typeof o.material!=='number')continue;
    o.updateMatrix();
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(o.matrix);
    const c=new T.Color(o.material),n=g.attributes.position.count,a=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(a,i*3);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    pieces.push(g);p.remove(o);
  }
  if(pieces.length)mesh(p,mergeGeometries(pieces),material);
  return p;
}

const dark=0x101822, carbon=0x242e39,trim=0x485260, gold=0xffb400,lemon=0xffdd43;
const sphere=new T.SphereGeometry(1,18,12);
function oval(p,c,x,y,z,w,h,d){
  const o=mesh(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o;
}
// Elliptical cross sections fit the plates to the suit.
function shell(p,c,sections){
  const pos=[],indices=[],uv=[],N=20;
  sections.forEach(([y,w,d,z=0],r)=>{
    for(let i=0;i<N;i++){
      const a=i*2*PI/N;
      pos.push(w*Math.cos(a),y,z+d*Math.sin(a));uv.push(i/N,r/sections.length);
      const a0=r*N+i,b=r*N+(i+1)%N;
      if(r)indices.push(a0-N,a0,b,b,b-N,a0-N);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();mesh(p,g,c);
}
export function runner(scene){
  const root=group(scene),hips=group(root),chest=group(hips),head=group(chest,0,.654,-.012),limbs=[];
  oval(hips,dark,0,0,0,.194,.155,.137);
  shell(chest,carbon,[[0,.17,.115],[.19,.154,.12],[.36,.228,.151],[.49,.242,.14],[.55,.193,.117],[.61,.07,.09]]);
  oval(chest,dark,0,.62,0,.087,.11,.09);
  shell(chest,dark,[[.035,.196,.147],[.1,.19,.144]]);
  shell(head,dark,[[-.055,.068,.082],[.01,.113,.141,-.021],[.14,.152,.163],[.24,.132,.145],[.294,.076,.082],[.31,0,0]]);
  oval(head,0x343b42,0,.182,.018,.154,.143,.157);
  oval(head,gold,0,.126,-.065,.154,.073,.127);
  oval(head,0x121925,0,.125,.04,.159,.064,.141);
  box(head,lemon,0,.135,.181,.105,.012,.006);
  for(const s of [-1,1]){
    oval(head,trim,s*.15,.091,.031,.016,.042,.048);
    oval(head,gold,s*.152,.102,.032,.018,.018,.026);
    box(chest,0x090f15,s*.135,.34,.124,.05,.435,.034,s*-.23);
    box(chest,trim,s*.16,.412,.147,.061,.055,.018,s*-.23);
    box(chest,dark,s*.141,.072,.094,.08,.083,.093,s*.1);
    box(chest,gold,s*.081,.384,.16,.193,.048,.022,s*.55);
    box(chest,lemon,s*.05,.312,.161,.127,.025,.022,s*.55);
    oval(chest,carbon,s*.092,.492,.049,.121,.085,.091);
    const thigh=group(hips,s*.112,-.02,0),shin=group(thigh,0,-.462,0),shoe=group(shin,0,-.454,0);
    shell(thigh,dark,[[-.478,.069,.073],[-.4,.083,.09],[-.217,.101,.109,-.017],[-.09,.106,.119],[0,.086,.094]]);
    oval(thigh,carbon,.042*s,-.203,-.011,.076,.192,.1);
    box(thigh,gold,s*.102,-.216,.03,.019,.189,.034);
    shell(thigh,trim,[[-.354,.09,.095],[-.318,.094,.101]]);
    oval(shin,dark,0,0,0,.082,.092,.091);
    oval(shin,gold,0,-.022,-.052,.088,.101,.071);
    shell(shin,carbon,[[-.46,.056,.063],[-.32,.061,.07],[-.159,.081,.096,.018],[-.078,.081,.084],[0,.062,.074]]);
    oval(shin,trim,0,-.155,.051,.056,.123,.069);
    shell(shin,gold,[[-.362,.068,.079],[-.33,.067,.077]]);
    oval(shoe,dark,0,-.003,-.056,.086,.089,.157);
    oval(shoe,0x73777b,0,-.056,-.071,.088,.043,.169);
    oval(shoe,0x131722,0,-.075,-.071,.082,.03,.168);
    box(shoe,gold,0,-.01,.094,.112,.052,.016);
    for(let j=0;j<5;j++)box(shoe,trim,0,-.102,-.152+.042*j,.101,.011,.019);
    const upper=group(chest,s*.255,.482,0),lower=group(upper,0,-.34,0),hand=group(lower,0,-.315,0);
    oval(upper,dark,0,-.134,0,.091,.211,.101);
    oval(upper,carbon,0,-.007,0,.109,.128,.113);
    oval(upper,gold,s*.025,.008,0,.098,.122,.119);
    oval(upper,dark,s*.104,.008,0,.022,.05,.045);
    shell(upper,trim,[[-.26,.077,.087],[-.224,.086,.096]]);
    oval(lower,carbon,0,0,0,.071,.082,.072);
    shell(lower,dark,[[-.32,.051,.054],[-.08,.081,.082],[0,.063,.067]]);
    oval(lower,gold,s*.023,-.144,0,.069,.131,.078);
    shell(lower,trim,[[-.31,.057,.064],[-.262,.063,.068]]);
    oval(lower,dark,0,-.359,0,.059,.084,.066);
    oval(lower,carbon,-s*.051,-.346,-.026,.031,.043,.034);
    for(const p of [upper,lower,thigh,shin,shoe])bake(p);
    limbs.push({s,upper,lower,hand,thigh,shin,shoe});
  }
  bake(head);bake(chest);bake(hips);
  const down=new T.Vector3(0,-1,0),target=new T.Vector3(),q=new T.Quaternion();
  function pose(st,tip){
    const {x,y,phase,slide,ground,lean,swing,vy}=st;
    const flying=!ground, low=slide>0&&!flying, wave=Math.sin(phase);
    const arc=swing?Math.sin(swing.time*2.4):0;
    root.position.set(x,y,0);
    root.rotation.z=-lean*.18-(swing?swing.side*.25*arc:0);
    hips.position.y=low?.24:flying?.98:1.003+.058*Math.cos(phase*2);
    hips.rotation.y=swing?swing.side*(.18+.35*arc):flying?.22:wave*.15;
    chest.rotation.set(low?1.17:swing?.24*arc:flying?-.31:-.30,low?.3:flying?-.29:-wave*.34,lean*.06);
    head.rotation.x=low?-1:.17;
    for(const {s,upper,lower,hand,thigh,shin,shoe} of limbs){
      const a=s*wave,c=s*Math.cos(phase), bent=Math.max(0,-c);
      thigh.rotation.set(low?1.65:flying?(s===1?1.3+.39*arc:-.27-.51*arc):a*.86+.23,0,s*(flying?.24:.08));
      shin.rotation.x=low?(s===1?-.22:-.65):flying?(s===1?-1.18-.22*arc:-.95+.34*arc):-.27-1.54*bent;
      shoe.rotation.x=low?.2:flying?-.5:-.15-.53*bent;
      upper.rotation.set(low?-.98:flying?.08:-a*.98-.37,0,s*(flying?(1.15-.43*arc):.165));
      lower.rotation.x=flying?.21:1.21+.22*a;
      if(swing&&s===swing.side){
        upper.parent.updateWorldMatrix(true,false);
        target.copy(swing.point);upper.parent.worldToLocal(target);
        upper.quaternion.copy(q.setFromUnitVectors(down,target.sub(upper.position).normalize()));
        lower.rotation.x=0;
        hand.getWorldPosition(tip);
      }
    }
  }
  pose.rig={hips,head,limbs};return pose;
}
