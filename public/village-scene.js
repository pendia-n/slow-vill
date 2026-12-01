import { ellipse, plant, random } from './garden-art.js';

const MAP = {
  garden:{x:6.35,y:7.4,name:'Cottage Garden'},
  square:{x:9.6,y:4.45,name:'Bouquet Square'},
  pond:{x:3.4,y:4.95,name:'Willow Pond'},
  bench:{x:10.6,y:7.75,name:'Riverside Bench'}
};
export const beds=[{x:6.75,y:6.15},{x:8.15,y:6.15},{x:6.75,y:7.55},{x:8.15,y:7.55}];
const cottages=[
  {x:5.5,y:5.6,roof:'#995743',walls:'#f7d6a0',scale:1.08}, {x:9.8,y:2.5,roof:'#a66e54',walls:'#e8c58a',scale:.94},
  {x:2.45,y:7.8,roof:'#6c8771',walls:'#efca99',scale:.88}, {x:11.8,y:5.8,roof:'#bb7f52',walls:'#ecbf84',scale:.98}
];
const trees=[
  [1.7,3.1,1.35],[3.1,2.9,.96],[2.8,5.45,.85],[4.1,8.65,1.23],[.8,6.8,1.03],[6.85,3.55,1.20],
  [8.2,2.2,1.41],[10.95,3.6,1.09],[12.2,8.25,1.23],[11.75,9.75,1.35],[7.8,9.7,.89],[9.4,10.15,1.23],
  [2.4,9.65,1.04],[3.9,1.6,1.18],[5.9,2.1,.85],[6.5,9.35,.83],[5.0,1.5,1.21],[12.3,1.3,1.15]
];
const grasses=random(6329);
const specks=Array.from({length:960},()=>[grasses()*13,grasses()*11,grasses(),grasses()]);
const shrubs=Array.from({length:60},()=>[grasses()*13,grasses()*11,grasses()]);
const yardTones=['#93b17d','#92ad7b','#95af7b','#8eaa78','#99b27d'];
const arrows={
  ArrowLeft:[-1,1], KeyA:[-1,1],ArrowRight:[1,-1], KeyD:[1,-1],
  ArrowUp:[-1,-1], KeyW:[-1,-1],ArrowDown:[1,1], KeyS:[1,1]
};
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const onPath=(x,y)=>(Math.abs(y-5)<.45 && x>3.2)||(Math.abs(x-5.95)<.42 && y>4.8)||
  (Math.abs(y-8.6)<.4&&x>2.5)||(Math.abs(x-9.85)<.42&&y>2.2&&y<8.9);
const water=(x,y)=>x>0 && x<3.35 && y>3.14 && y<6.55 && Math.hypot((x-1.68)/1.82,(y-4.84)/1.78)<1.02;
const passable=(x,y)=>x>=.48&&x<=12.5&&y>=.48&&y<=10.55&&!water(x,y)&&
  !cottages.some(c=>Math.abs(c.x-x)<.43&&Math.abs(c.y-y)<.51);
const cellSize=.35;

function pathTo(x,y,tx,ty) {
  const toCell=(a,b)=>Math.round(a/cellSize)+'/'+Math.round(b/cellSize);
  const search=[{x:Math.round(x/cellSize),y:Math.round(y/cellSize),prev:null}];
  const seen=new Set([toCell(x,y)]);
  let best=search[0], bestDistance=Infinity;
  for(let i=0;i<search.length;i++){
    const cell=search[i];
    const d=Math.hypot(tx-cell.x*cellSize,ty-cell.y*cellSize);
    if(d<bestDistance){best=cell;bestDistance=d;}
    if(d<cellSize*.72)break;
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [dx,dy] of dirs){
      const xn=cell.x+dx,yn=cell.y+dy,id=xn+'/'+yn;
      if(seen.has(id)||!passable(xn*cellSize,yn*cellSize))continue;
      seen.add(id);search.push({x:xn,y:yn,prev:cell});
    }
  }
  const steps=[];
  for(let cell=best;cell?.prev;cell=cell.prev)steps.push([cell.x*cellSize,cell.y*cellSize]);
  return steps.reverse();
}

export function createVillage(canvas, data, selectBed, arrived, overlay) {
 const ctx=canvas.getContext('2d');
 let w=0,h=0,unit=56,px=1,time=0,last=0;
 const avatar={x:6.36,y:7.86,step:0,face:1};
 const camera={x:7.06,y:6.9};
 let route=[],destination='',marker=null,moving=false, pebbles=[], lastSkip=-4;
 const keys=new Set();

 function resize(){
  const rect=canvas.getBoundingClientRect();
  w=rect.width;h=rect.height;px=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.floor(w*px);canvas.height=Math.floor(h*px);
  unit=clamp(w*.069,32,62);
 }
 new ResizeObserver(resize).observe(canvas);resize();
 const view=(x,y)=>[w*.47+(x-camera.x-y+camera.y)*unit,h*.47+(x-camera.x+y-camera.y)*unit*.48];
 const world=(x,y)=>{const a=(x-w*.47)/unit,b=(y-h*.47)/(unit*.48);return [camera.x+(a+b)/2,camera.y+(b-a)/2];};
 function polygon(points,fill,stroke,width=1){
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 }
 function grid(x,y,width,depth,fill,stroke){
  polygon([view(x,y),view(x+width,y),view(x+width,y+depth),view(x,y+depth)],fill,stroke);
 }
 function line(points,color,width=1){
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
 }
 function nearby(x,y,r=95){
  const [a,b]=view(x,y);
  return a>-r&&a<w+r&&b>-r&&b<h+r;
 }
 function location(name) {
   const spot=MAP[name];
   if(!spot)return;
   route=pathTo(avatar.x,avatar.y,spot.x,spot.y);destination=name;marker=[spot.x,spot.y];
   canvas.focus({preventScroll:true});
   if(!route.length)arrived(name);
 }
 canvas.addEventListener('pointerdown',event=>{
   const rect=canvas.getBoundingClientRect();
   const [tx,ty]=world(event.clientX-rect.left,event.clientY-rect.top);
   const bed=beds.findIndex(p=>Math.abs(p.x-tx)<.65&&Math.abs(p.y-ty)<.55);
   if(bed>=0)selectBed(bed);
   const x=clamp(tx,.52,12.47),y=clamp(ty,.52,10.52);
   route=pathTo(avatar.x,avatar.y,x,y);marker=route.at(-1)??null;destination='';
   canvas.focus({preventScroll:true});
 });
 canvas.addEventListener('keydown',event=>{
   if(arrows[event.code]){event.preventDefault();keys.add(event.code);route=[];destination='';marker=null;}
 });
 window.addEventListener('keyup',event=>keys.delete(event.code));
 canvas.addEventListener('blur',()=>keys.clear());
 window.addEventListener('blur',()=>keys.clear());

 function landscape(){
   const bg=ctx.createLinearGradient(0,0,0,h);
   bg.addColorStop(0,'#b4d0be');bg.addColorStop(.47,'#c4d18f');bg.addColorStop(1,'#729687');
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   const glow=ctx.createRadialGradient(w*.83,h*.09,2,w*.83,h*.09,w*.52);
   glow.addColorStop(0,'#ffe5aaae');glow.addColorStop(1,'#ffe8b000');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
   polygon([[0,h*.39],[w*.14,h*.12],[w*.25,h*.23],[w*.445,h*.09],[w*.56,h*.24],[w*.72,h*.12],[w,h*.36],[w,h],[0,h]],'#89a895');
   polygon([[0,h*.52],[w*.135,h*.30],[w*.24,h*.41],[w*.39,h*.25],[w*.52,h*.34],[w*.69,h*.25],[w*.87,h*.38],[w,h*.28],[w,h],[0,h]],'#79a187');
   grid(-1.3,-1.2,15.7,13.5,'#759b77');
   polygon([view(0,11),view(13,11),[view(13,11)[0],view(13,11)[1]+38],[view(0,11)[0],view(0,11)[1]+38]],'#68866b');
   polygon([view(13,0),view(13,11),[view(13,11)[0],view(13,11)[1]+38],[view(13,0)[0],view(13,0)[1]+38]],'#7c9573');
   grid(0,0,13,11,'#94b582');
   for(let i=0;i<49;i++){
     const x=(i*2.17)%14.7-.9;
     const y=11.05+(i%3)*.22;
     if(!nearby(x,y,20))continue;
     const [a,b]=view(x,y);ellipse(ctx,a,b,4+(i%4)*1.8,3.2,'#648663');
     if(i%3===0)ellipse(ctx,a-1,b-2,2.2,1.8,i%2?'#e2bb91':'#dddbc1');
   }
   for(let y=0;y<11;y++)for(let x=0;x<13;x++){
     if(!nearby(x+.5,y+.5,unit*1.5))continue;
     grid(x,y,1.01,1.01,yardTones[(x*11+y*7)%yardTones.length]);
   }
   for(const [x,y,a,b] of specks){
     if(!nearby(x,y,8))continue;
     const [sx,sy]=view(x,y);
     ellipse(ctx,sx,sy,1.15+a*2.5,.75+b*.7,a<.52?'#e9e7a86a':'#557b5555',-.04);
   }
   grid(3.15,4.57,9.85,.86,'#d4b486');
   grid(5.52,4.78,.9,6.1,'#d4b486');
   grid(2.5,8.17,10.5,.84,'#d4b486');
   grid(9.39,2.28,.92,6.6,'#d4b486');
   for(let i=0;i<70;i++){
     const x=1.4+(i*3.177%11.2),y=1+(i*6.471%9.4);
     if(!onPath(x,y)||!nearby(x,y))continue;
     grid(x,y,.16+(i%3)*.06,.16,i%2?'#e1c498':'#c39f7b');
   }

   const shore=[],inset=[];
   for(let i=0;i<49;i++){
     const a=i/48*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
     const f=1+.036*Math.cos(a*5);
     shore.push(view(1.68+dx*1.91*f,4.85+dy*1.9*f));
     inset.push(view(1.68+dx*1.77*f,4.85+dy*1.71*f));
   }
   polygon(shore,'#527957', '#a5bd7f',3);
   const [ax,ay]=view(1.2,4.05),[bx,by]=view(2.7,5.85);
   const pond=ctx.createLinearGradient(ax,ay,bx,by);pond.addColorStop(0,'#a4cbaf');pond.addColorStop(.35,'#79ae9f');pond.addColorStop(1,'#4d8c86');
   polygon(inset,pond,'#bdca9060',3);
   for(let i=0;i<14;i++){
     const a=i*2.399, len=(i%5)*.28;
     const [x,y]=view(1.67+Math.cos(a)*len,4.8+Math.sin(a)*len);
     const drift=Math.sin(time*1.2+i)*6;
     line([[x+drift-10,y],[x+drift+6,y-.8]],i%3?'#c8e5c987':'#e2f1bcaa',1.5);
     if(i%5===0){ellipse(ctx,x+12,y-5,9,4,'#6c9a68',-.25);ellipse(ctx,x+10,y-6,3.4,2,'#eababb');}
   }
   for(let i=0;i<8;i++)grid(3.02+i*.15,4.64,.135,.68,i%2?'#ac825b':'#c19360','#996f53');
   for(const [x,y,a] of shrubs)if(!onPath(x,y)&&!water(x,y)&&nearby(x,y,10)){
     const [sx,sy]=view(x,y);ellipse(ctx,sx,sy,5+a*5,3+a*3,'#729960');
     if(a>.6)ellipse(ctx,sx-2,sy-1,2.4,1.9,a>.8?'#f4bd75':'#efe2c6');
   }
 }
 function cottage(c){
   const [x,y]=view(c.x,c.y), s=unit/49*c.scale;
   ctx.save();ctx.translate(x,y);ctx.scale(s,s);
   ellipse(ctx,6,4,55,15,'#40564038');
   polygon([[-45,-21],[0,2],[0,-54],[-45,-79]],c.walls,'#9c7457');
   polygon([[0,2],[47,-22],[47,-76],[0,-54]],'#c4946a','#966d53');
   polygon([[-53,-76],[1,-47],[50,-76],[48,-85],[-28,-119]],c.roof,'#705446',2);
   polygon([[-29,-120],[49,-85],[39,-101],[-8,-136]],'#bc805e','#705446',2);
   polygon([[9,-6],[24,-14],[24,-44],[9,-37]],'#6e5448','#89684f');
   polygon([[13,-7],[25,-13],[30,-10],[17,-3]],'#c0a47d');
   ellipse(ctx,20,-28,1.6,1.9,'#e5bd76');
   polygon([[-34,-48],[-17,-39],[-17,-57],[-34,-65]],'#634f46');
   polygon([[-32,-49],[-19,-42],[-19,-55],[-32,-62]],'#f7dc9c');
   line([[-26,-58],[-26,-46]],'#87634b');
   line([[-32,-56],[-19,-48]],'#87634b');
   polygon([[33,-52],[42,-57],[42,-67],[33,-62]],'#f5d58e','#88664e');
   for(let i=0;i<5;i++){
     const dy=i*5.4;line([[-47+i*2,-77-dy*.74],[-12,-57-dy*.73],[5,-53-dy*.7],[46,-78-dy*.26]],'#714e504f',1.3);
   }
   line([[-43,-75],[-43,-23],[0,0],[45,-23]],'#876248',2.1);
   ellipse(ctx,-30,-47,2.3,2.3,'#fff5cc8a');
   for(let i=0;i<3;i++)ellipse(ctx,35+i*4,-7-i*2,3,2,i%2?'#f1b9a5':'#f5cc66');
   ctx.restore();
 }
 function tree(x,y,scale){
   const [a,b]=view(x,y);const size=scale*unit/59;
   ctx.save();ctx.translate(a,b);ctx.scale(size,size);
   ellipse(ctx,4,1,29,10,'#314f4133');line([[-1,2],[-3,-40],[2,-72]],'#755e49',7);
   line([[-3,-40],[-22,-61]],'#755e49',3.5);line([[-1,-47],[23,-63]],'#755e49',3.5);
   const shades=['#587b56','#628859','#779a62','#94ad6e','#a8ba73'];
   for(let i=0;i<13;i++){
     const angle=i*2.399,rad=9+i*1.67;
     const cx=Math.cos(angle)*rad,cy=-70+Math.sin(angle)*rad*.64;
     ellipse(ctx,cx,cy,16+(i%3)*3,12+(i%4)*2,shades[i%shades.length],angle*.15);
     ellipse(ctx,cx-3,cy-3,6,2.7,'#b5bf7575',-.3);
   }
   ctx.restore();
 }
 function flowerbed(b,index,t){
   const [x,y]=view(b.x,b.y),s=unit/50;
   grid(b.x-.56,b.y-.55,1.15,1.09,'#8b5f4c','#e0b18c');
   grid(b.x-.49,b.y-.48,1.01,.95,'#a7775b');
   for(let i=0;i<3;i++){
     const a=b.x-.31+i*.3;
     line([view(a,b.y-.35),view(a,b.y+.34)],'#805846',1.7);
   }
   const tint=data().selected===index ? '#fce8a4' : '#e0bb7e';
   ellipse(ctx,x+15*s,y+19*s,9*s,7*s,tint);
   ctx.fillStyle='#594634';ctx.font='700 '+Math.max(9,10*s)+'px system-ui';ctx.textAlign='center';ctx.fillText(index+1,x+15*s,y+23*s);
   const growth=t?.stage??0;
   if(!t){
     for(const [a,b] of [[-.27,-.22],[.16,-.22],[-.25,.22],[.19,.23]])ellipse(ctx,...view(a + beds[index].x,b + beds[index].y),2.5*s,1.8*s,'#60493d');
     return;
   }
   plant(ctx,x-13*s,y-2*s,t.seed,growth,1.04*s,time);
   plant(ctx,x+13*s,y+5*s,t.seed,growth,.8*s,time+1.8);
   if(growth===3)plant(ctx,x+1*s,y-15*s,t.seed,3,.68*s,time+1);
   if(growth===3&&Math.sin(time*2.5+index)>.65)ellipse(ctx,x+16*Math.sin(time+index),y-48*s,2.4*s,1.9*s,'#ffe6a4');
 }
 function plaza(){
   grid(8.62,3.52,2.24,1.98,'#ceba8f','#d8c19b');
   for(let x=0;x<5;x++)for(let y=0;y<4;y++)grid(8.7+x*.41,3.6+y*.44,.38,.41,(x+y)%3?'#e6ceaa':'#ecd8ac');
   const [x,y]=view(9.63,4.06),s=unit/52;
   line([[x-16*s,y],[x-16*s,y-35*s],[x,y-47*s],[x+18*s,y-34*s],[x+18*s,y]],'#8e6855',4*s);
   ellipse(ctx,x,y+5*s,21*s,8*s,'#c69260');
   ellipse(ctx,x,y+2*s,19*s,6*s,'#ac724d');
   const snapshot = data();
   const count = snapshot.daily?.count ?? 0;
   for(let i=0;i<Math.min(7,count);i++)plant(ctx,x+((i*13)%37-18)*s,y+((i*9)%13-7)*s,snapshot.daily.seed,3,.56*s,time+i);
 }
 function bench(){
   grid(10.03,7.16,1.45,1.02,'#ccb48f');
   const [x,y]=view(10.65,7.62),s=unit/52;
   ellipse(ctx,x,y+4*s,28*s,9*s,'#46644637');
   line([[x-17*s,y+7*s],[x-17*s,y-7*s],[x+17*s,y-7*s],[x+19*s,y+5*s]],'#795e4d',4*s);
   polygon([[x-22*s,y-11*s],[x+9*s,y-22*s],[x+24*s,y-12*s],[x-11*s,y]],'#bd8b60','#896344');
   if(data().sitting)ellipse(ctx,x,y-18*s,6*s,6*s,'#fac486');
   if(data().atBench?.length)ellipse(ctx,x+11*s,y-23*s,6*s,6*s,'#d39272');
 }
 function walker(){
   const [x,y]=view(avatar.x,avatar.y),s=unit/57;
   const bob=moving?Math.sin(avatar.step*15)*2:0;
   ctx.save();ctx.translate(x,y);ctx.scale(s,s);
   ellipse(ctx,0,2,12,5,'#31504055');
   const gait=moving?Math.sin(avatar.step*13)*3.2:0;
   line([[-5,-13],[-5-gait,-1]],'#493f4a',5.5);
   line([[5,-13],[5+gait,-1]],'#554656',5.5);
   ellipse(ctx,-4-gait,0,4.2,2.6,'#413b49');
   ellipse(ctx,5+gait,0,4.2,2.6,'#413b49');
   ellipse(ctx,0,-19+bob,9.7,12,'#af6656');
   ellipse(ctx,-5,-19+bob,4.4,7.6,'#d88e67',-.17);
   ellipse(ctx,3*avatar.face,-29+bob,7.5,8,'#e4b789');
   ellipse(ctx,4.3*avatar.face,-30+bob,1.1,1.4,'#564338');
   ellipse(ctx,0,-37+bob,8.7,6.6,'#ddad63');
   ellipse(ctx,0,-33+bob,13.4,3.7,'#e5bd76');
   ellipse(ctx,-5,-37+bob,4,1.2,'#f7d593');
   ctx.restore();
 }
 function pondEffects(){
   pebbles=pebbles.filter(pebble=>time-pebble.start<1.5);
   for(const pebble of pebbles){
     const age=time-pebble.start;
     if(age<0)continue;
     const [x,y]=view(pebble.x,pebble.y);
     ctx.save();ctx.globalAlpha=(1-age/1.5)*.8;
     const radius=3+age*unit*.32;
     ctx.beginPath();ctx.ellipse(x,y,radius,radius*.42,0,0,Math.PI*2);
     ctx.strokeStyle='#e7fae6';ctx.lineWidth=1.6;ctx.stroke();
     if(age<.17)ellipse(ctx,x,y-4,2,2,'#efe5c3');
     ctx.restore();
   }
   for(let i=0;i<5;i++){
     const [x,y]=view(1.7+Math.sin(time*.49+i*1.6)*1.13,4.8+Math.cos(time*.61+i)*1.07);
     ellipse(ctx,x,y,2.1,1.3,'#e3f3cda0');
   }
 }
 function atPond(){return Math.hypot(avatar.x-MAP.pond.x,avatar.y-MAP.pond.y)<.64;}
 function skip(){
   if(!atPond()||time-lastSkip<1.4)return 0;
   lastSkip=time;
   const timing=(1-Math.cos(time*3.4))*.5;
   const count=1+Math.round(6*(1-2*Math.abs(timing-.5)));
   pebbles=Array.from({length:count},(_,i)=>({x:3-i*.38,y:4.89+Math.sin(i*.65)*.39,start:time+i*.14}));
   return count;
 }
 function draw(){
   if(!w||!h)return;
   ctx.setTransform(px,0,0,px,0,0);
   landscape();pondEffects();plaza();
   if(marker){const [x,y]=view(...marker);ellipse(ctx,x,y,8+Math.sin(time*4)*2,4,'#fdf0b6ab');}
   const snapshot=data();
   const objects=[...cottages.map(c=>[c.x,c.y,()=>cottage(c)]),
    ...trees.map(([x,y,z])=>[x,y,()=>tree(x,y,z)]),
    ...beds.map((p,i)=>[p.x,p.y,()=>flowerbed(p,i,snapshot.tiles?.[i])]),
    [10.65,7.62,bench],[avatar.x,avatar.y,walker]];
   for(const [x,y,render] of objects.sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])))if(nearby(x,y,unit*3))render();
 }
 function update(now){
   const dt=last ? Math.min(.05,(now-last)/1000):0;last=now;time=now/1000;
   let x=0,y=0;
   for(const key of keys){x+=arrows[key][0];y+=arrows[key][1];}
   if(!keys.size&&route.length) {
     [x,y]=[route[0][0]-avatar.x,route[0][1]-avatar.y];
     if(Math.hypot(x,y)<.07){
       route.shift();
       if(!route.length){marker=null;if(destination)arrived(destination);destination='';}
     }
   }
   const distance=Math.hypot(x,y);
   const pace=keys.size?dt*3.25:Math.min(distance,dt*3.55);
   moving=distance>.024;
   if(moving){
     const l=avatar.x+x/distance*pace,m=avatar.y+y/distance*pace;
     if(passable(l,avatar.y))avatar.x=l;
     if(passable(avatar.x,m))avatar.y=m;
     if(Math.abs(x-y)>.05)avatar.face=x>y?1:-1;
     avatar.step+=dt*1.28;
   }
   const ease=1-Math.exp(-dt*4);
   camera.x+=(avatar.x+.39-camera.x)*ease;
   camera.y+=(avatar.y-.28-camera.y)*ease;
   draw();
   const [sx,sy]=view(avatar.x,avatar.y);
   canvas.parentElement.style.setProperty('--skip-beat',String((1-Math.cos(time*3.4))*.5));
   overlay(Math.max(100,Math.min(w-100,sx)),Math.max(58,sy-unit*.85),atPond());
   requestAnimationFrame(update);
 }
 requestAnimationFrame(update);
 return {location,skip};
}
