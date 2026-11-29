const $ = id => document.getElementById(id);
const canvas=$('village'), ctx=canvas.getContext('2d');
const flowerColors={Sunflower:'#ffca54',Lavender:'#9c80c8',Mint:'#a5e190'};
let state, submitting=false;
const walker={x:2.7,y:3.4,tx:2.7,ty:3.4};
const keys=new Set();
const directions={ArrowLeft:[-1,1],ArrowRight:[1,-1],ArrowUp:[-1,-1],ArrowDown:[1,1]};
let lastFrame=0;
canvas.tabIndex=0;
canvas.addEventListener('pointerdown',event=>{
 const r=canvas.getBoundingClientRect();
 const overlapX=(event.clientX-r.left)*canvas.width/r.width;
 const overlapY=(event.clientY-r.top)*canvas.height/r.height;
 const a=(overlapX-ox)/dx,b=(overlapY-oy)/dy;
 walker.tx=(a+b)/2; walker.ty=(b-a)/2;
 canvas.focus({preventScroll:true});
});
canvas.addEventListener('keydown',event=>{if(directions[event.key]){event.preventDefault();keys.add(event.key);}});
window.addEventListener('keyup',event=>keys.delete(event.key));
canvas.addEventListener('blur',()=>keys.clear());
function walk(now){
 const dt=Math.min(.05,(now-(lastFrame||now))/1000);lastFrame=now;
 let a=0,b=0;
 for(const key of keys){a+=directions[key][0];b+=directions[key][1];}
 if(keys.size){walker.tx=walker.x+a;walker.ty=walker.y+b;}
 const x=Math.max(.3,Math.min(6.7,walker.tx)),y=Math.max(.3,Math.min(6.7,walker.ty));
 const distance=Math.hypot(x-walker.x,y-walker.y);
 if(distance>.02){
  const step=Math.min(distance,dt*2.25);
  const nx=walker.x+(x-walker.x)*step/distance,ny=walker.y+(y-walker.y)*step/distance;
  if(nx>=2||ny<=3.1){walker.x=nx;walker.y=ny;}
  if(keys.size){walker.tx=walker.x;walker.ty=walker.y;}
 }
 paint();
 requestAnimationFrame(walk);
}
const shades=['#6a8350','#91a65a','#759653'];
const ox=462,oy=140,dx=58,dy=28;
const position=(x,y)=>[ox+(x-y)*dx,oy+(x+y)*dy];
function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);ctx.closePath();ctx.fill();}
function tile(x,y,color){polygon([position(x,y),position(x+1,y),position(x+1,y+1),position(x,y+1)],color);}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function house(x,y,roof){
 const [a,b]=position(x,y);
 polygon([[a-45,b-23],[a,b],[a,b-51],[a-45,b-72]],'#f0c78d');
 polygon([[a,b],[a+41,b-22],[a+41,b-69],[a,b-51]],'#ba875f');
 polygon([[a-52,b-70],[a,b-46],[a+48,b-69],[a+15,b-111],[a-22,b-104]],roof);
 polygon([[a+8,b-7],[a+25,b-16],[a+25,b-47],[a+8,b-38]],'#6e574d');
 circle(a-24,b-41,7,'#ffdf80');
}
function tree(x,y){
 const [a,b]=position(x,y);
 ctx.fillStyle='#694d38';ctx.fillRect(a-3,b-27,6,29);
 for(let l=0;l<3;l++)polygon([[a-27+l*4,b-18-l*12],[a+27-l*4,b-18-l*12],[a,b-60-l*13]],['#396944','#468353','#5c9c60'][l]);
}
function flower(x,y,seed,stage){
 const [a,b]=position(x,y);
 circle(a,b-2,3,'#564842');
 if(!stage)return;
 ctx.strokeStyle='#385e29';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a,b-stage*8-3);ctx.stroke();
 circle(a-3,b-7,4,'#8bb356');
 if(stage>1){const yy=b-stage*8-3, r=stage===3?11:6;for(let i=0;i<5;i++)circle(a+Math.cos(i*1.256)*r,yy+Math.sin(i*1.256)*r,r,flowerColors[seed]);circle(a,yy,r*.6,'#9d6632');}
}
function paint(){
 const sky=ctx.createLinearGradient(0,0,0,485);sky.addColorStop(0,'#8dbbbb');sky.addColorStop(1,'#ebddac');ctx.fillStyle=sky;ctx.fillRect(0,0,920,485);
 circle(716,78,48,'#f8df9b');
 polygon([[0,205],[110,125],[208,190],[345,120],[475,193],[638,130],[795,189],[920,129],[920,485],[0,485]],'#8ca99a');
 polygon([[0,235],[185,160],[340,223],[549,158],[700,228],[920,159],[920,485],[0,485]],'#859e76');
 for(let x=0;x<7;x++)for(let y=0;y<7;y++)tile(x,y,x===3||y===3?'#d5af79':(x<2&&y>3?'#73a5a4':shades[(x*19+y*11)%3]));
 const [pondX,pondY]=position(1,5);
 ctx.strokeStyle='#a7d4ce';ctx.lineWidth=2;for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(pondX-10+i*10,pondY+i*8,13-i,4,0,0,Math.PI*2);ctx.stroke();}
 house(1.35,1.35,'#b46b55');house(5.1,1.4,'#d2975a');house(1.3,4,'#845f59');
 for(const [x,y] of [[.3,.3],[3.1,.4],[6.25,1.1],[.4,6],[6.4,4.2],[4.1,6.2]])tree(x,y);
 for(let i=0;i<4;i++){
  const x=4+i%2,y=4+Math.floor(i/2);
  tile(x,y,'#82604a');
  const t=state?.tiles?.[i];
  for(const [a,b] of [[.25,.25],[.72,.3],[.31,.69],[.68,.72]]){if(t)flower(x+a,y+b,t.seed,t.stage);else circle(...position(x+a,y+b),2,'#c19a6e');}
 }
 const [bx,by]=position(2.1,3.6);polygon([[bx-20,by-1],[bx+1,by+10],[bx+22,by-1],[bx,by-11]],'#92623d');ctx.strokeStyle='#63492f';ctx.beginPath();ctx.moveTo(bx-20,by);ctx.lineTo(bx-20,by+10);ctx.moveTo(bx+19,by);ctx.lineTo(bx+19,by+9);ctx.stroke();
 const occupants=Math.min(3,(state?.atBench?.length ?? 0)+Number(Boolean(state?.sitting)));
 for(let i=0;i<occupants;i++){const x=bx-12+i*10,y=by-12-i*2;circle(x,y,5,'#d29a65');circle(x,y+8,6,['#845f59','#54786d','#a48243'][i]);}
 const [wx,wy]=position(walker.x,walker.y);
 circle(wx,wy+3,10,'#334837');
 ctx.fillStyle='#a44636';ctx.fillRect(wx-9,wy-28,18,24);
 circle(wx,wy-34,9,'#d7a776');
 ctx.fillStyle='#e9bd59';ctx.fillRect(wx-13,wy-42,26,5);
 circle(wx,wy-44,8,'#e9bd59');
 for(const [i,item] of (state?.flowers??[]).slice(-10).entries())flower(5.05+(i%5)*.28,2.35+Math.floor(i/5)*.35,item.seed,3);
}
function label(tag, value){const el=document.createElement(tag);el.textContent=value;return el;}
function button(value,action){const el=label('button',value);el.type='button';el.addEventListener('click',action);return el;}
function list(node,items){node.replaceChildren(...items.map(item=>label('li',item)));}
function render(){
 if(!state)return;
 $('join').hidden=Boolean(state.name);$('district').hidden=!state.name;
 $('name-label').textContent=state.name ? state.name+' · '+state.harvests+' harvested' : '';
 $('village-harvest').textContent=state.villageHarvests+' harvested across the village';
 $('sit').textContent=state.sitting?'Leave the bench':'Sit at the bench';
 $('bench-status').textContent=state.atBench.length ? 'Sitting nearby: '+state.atBench.join(', ') : 'The bench is quiet.';
 $('season').textContent=state.open?'Festival day':'Season · Day '+state.day+' of 15';
 $('plots').replaceChildren(...state.tiles.map((t,index)=>{
  const el=document.createElement('article');
  el.append(label('h3','Plot '+(index+1)),label('p',t?t.seed+' · '+['Planted','Sprouting','Budding','Bloomed'][t.stage]:'Ready for a seed'));
  if(!t)el.append(button('Plant',()=>change('plant',{index,seed:$('seed').value})));
  if(t?.canWater)el.append(button('Water',()=>change('water',{index})));
  if(t?.stage===3){el.append(button('Harvest',()=>change('harvest',{index})));if(state.open)el.append(button('Bring to festival',()=>change('festival',{index})));}
  return el;
 }));
 const select=$('neighbor'), prior=select.value;
 select.replaceChildren(new Option('Public bench',''),...state.neighbors.map(n=>new Option(n.name,n.id)));
 if(Array.from(select.options).some(o=>o.value===prior))select.value=prior;
 list($('notes'),state.notes.map(n=>n.from+(n.to?' · private note':'')+' — '+n.text));
 $('festival-label').textContent=state.open?'Bring an open flower from your garden to the village display.':'The festival opens on day 15. Plant now to have something ready.';
 list($('festival-flowers'),state.flowers.map(f=>f.name+' brought '+f.seed.toLowerCase()));
 paint();
}
async function get(){
 const result=await fetch('/api/village',{cache:'no-store'});
 if(!result.ok)throw Error('Could not reach the village.');
 state=await result.json();render();
}
async function change(action,values){
 if(submitting)return false;
 submitting=true;$('status').textContent='';
 try{
  const result=await fetch('/api/village',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values})});
  const body=await result.json();
  if(!result.ok)throw Error(body.error);
  state=body;render();
  $('status').textContent=action==='water'?'Watered for today.':action==='plant'?'Planted.':action==='join'?'Welcome to the village.':'Done.';
  return true;
 }catch(error){$('status').textContent=error.message;return false;}
 finally{submitting=false;}
}
$('join').addEventListener('submit',event=>{event.preventDefault();void change('join',{name:new FormData(event.currentTarget).get('name')});});
$('sit').addEventListener('click',()=>void change('sit',{}));
$('message').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,to=$('neighbor').value;if(await change(to?'note':'bench',{to,text:new FormData(form).get('text')}))form.reset();});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
 document.querySelectorAll('[data-view]').forEach(option=>{const active=b===option;option.setAttribute('aria-pressed',String(active));$(option.dataset.view).hidden=!active;});
}));
requestAnimationFrame(walk);get().catch(e=>$('status').textContent=e.message);
setInterval(()=>{if(state?.name && !document.hidden && !submitting) get().catch(()=>{});},18000);
