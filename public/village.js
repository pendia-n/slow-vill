import { duration, seeds, staples, waterBoost } from './seeds.js';
import { ellipse, plant } from './garden-art.js';
import { createVillage } from './village-scene.js';

const byId = id => document.getElementById(id);
let state, snapshotAt=0, selected=-1, visiblePlotStages='', sequence=0, pending=false;
let liveTiles=[];
const stages=['Planted','Sprouting','In bud','Ready to pick'];
const placeLabel={garden:'Cottage Garden',square:'Bouquet Square',pond:'Willow Pond',bench:'Riverside Bench'};

function node(tag,text){const item=document.createElement(tag);if(text!==undefined)item.textContent=text;return item;}
function button(label,action){const item=node('button',label);item.type='button';item.addEventListener('click',action);return item;}
function list(target,values){target.replaceChildren(...values.map(s=>node('li',s)));}

function pickView(view) {
  for(const tab of document.querySelectorAll('[data-view]')){
    const active=tab.dataset.view===view;
    tab.setAttribute('aria-pressed',String(active));
    byId(tab.dataset.view).hidden=!active;
  }
}
const scene=createVillage(byId('village'),()=>({...state,selected,tiles:liveTiles}),index=>{
  selected=index;pickView('garden');renderPlots();
},place=>{
  byId('place-label').textContent=placeLabel[place];
  if(place==='bench')pickView('bench');
  if(place==='square')pickView('album');
  if(place==='garden')pickView('garden');
});

function drawFlower(canvas,seed,stage){
  const ctx=canvas.getContext('2d');
  const x=canvas.width/2,y=canvas.height*.78;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ellipse(ctx,x,y+1,canvas.width*.21,canvas.height*.07,'#bdb58a78');
  if(seed)plant(ctx,x,y,seed,stage,canvas.width*.016,0);
  else ellipse(ctx,x,y,9,3,'#ac855c');
}

function refreshTimers(){
  if(!state?.name)return;
  liveTiles=state.tiles.map(tile=>{
    if(!tile)return null;
    const time=Math.max(0,tile.remaining-(performance.now()-snapshotAt));
    const progress=1-time/duration(tile.seed);
    const stage=time===0?3:progress>=.65?2:progress>=.25?1:0;
    return {...tile,time,progress,stage,canWater:tile.canWater&&time>0};
  });
  const key=liveTiles.map(t=>t?t.seed+'/'+t.stage+'/'+t.canWater:'empty').join('|');
  if(key!==visiblePlotStages){
    visiblePlotStages=key;
    renderPlots();
  }
  byId('plots').querySelectorAll('.plot').forEach((card,index)=>{
    const tile=liveTiles[index];
    if(!tile || !tile.time)return;
    card.querySelector('progress').value=Math.max(0,tile.progress);
    card.querySelector('.time').textContent=Math.ceil(tile.time/1000)+' s to bloom';
  });
}

function renderPlots(){
  if(!state?.name)return;
  byId('plots').replaceChildren(...liveTiles.map((tile,index)=>{
    const item=node('article');
    item.className='plot'+(selected===index?' selected':'');
    item.append(node('h3',tile?.seed??'Bed '+(index+1)));
    const preview=node('canvas');preview.width=112;preview.height=90;preview.setAttribute('aria-hidden','true');
    drawFlower(preview,tile?.seed,tile?.stage);
    item.append(preview);
    if(!tile){item.append(button('Plant',()=>change('plant',{index,seed:byId('seed').value})));return item;}
    item.append(node('p',stages[tile.stage]));
    if(tile.stage===3){
      item.append(button('Harvest',()=>change('harvest',{index})));
      if(state.open)item.append(button('Bring to festival',()=>change('festival',{index})));
    }else{
      const progress=node('progress');progress.max=1;progress.value=tile.progress;progress.setAttribute('aria-label','Growth progress');
      const time=node('p',Math.ceil(tile.time/1000)+' s to bloom');time.className='time';
      item.append(progress,time);
      if(tile.canWater)item.append(button('Water',()=>change('water',{index})));
    }
    return item;
  }));
}

function render(){
  byId('district').hidden=!state.name;
  byId('join').hidden=Boolean(state.name);
  byId('name-label').textContent=state.name?state.name+' · '+state.harvests+' harvested':'';
  byId('season').textContent=state.open?'Festival day':'Village journal · Day '+state.day;
  byId('daily-title').textContent=state.daily.seed+' day';
  const count=state.daily.count;
  byId('daily-copy').textContent=(state.daily.contributed?'You added a stem.':'Harvest one for the village bouquet.')+' '+count+' '+(count===1?'stem':'stems')+' in the square.';
  drawFlower(byId('daily-flower'),state.daily.seed,3);
  if(state.name){
    const option=byId('seed'),prior=option.value;
    option.replaceChildren(new Option(state.daily.seed+' · today',state.daily.seed),...staples.filter(s=>s!==state.daily.seed).map(s=>new Option(s,s)));
    if(prior&&[...option.options].some(o=>o.value===prior))option.value=prior;
  }
  byId('sit').textContent=state.sitting?'Leave the bench':'Sit at the bench';
  byId('bench-status').textContent=state.atBench.length?'Sitting nearby: '+state.atBench.join(', '):'The bench is quiet.';
  const recipient=byId('neighbor'),previousRecipient=recipient.value;
  recipient.replaceChildren(new Option('Public bench',''),...state.neighbors.map(n=>new Option(n.name,n.id)));
  if([...recipient.options].some(o=>o.value===previousRecipient))recipient.value=previousRecipient;
  list(byId('notes'),state.notes.map(n=>n.from+(n.to?' · private note':'')+' — '+n.text));
  list(byId('collection'),Object.keys(seeds).map(seed=>seed+' · '+(state.book[seed]??0)+' picked'));
  byId('festival-label').textContent=state.open?'The festival is open. Bring a flower to the display.':'Visit the square for today’s bouquet. Festival day is day 15.';
  byId('village-harvest').textContent=state.villageHarvests+' harvested across the village';
  list(byId('festival-flowers'),state.flowers.map(f=>f.name+' brought '+f.seed.toLowerCase()));
  visiblePlotStages='';
  refreshTimers();
}

async function get(){
  const version=++sequence;
  const answer=await fetch('/api/village',{cache:'no-store'});
  if(!answer.ok)throw new Error('Could not reach the village. Reload to try again.');
  const result=await answer.json();
  if(version!==sequence)return;
  state=result;snapshotAt=performance.now();render();
}
async function change(action, values){
  if(pending)return false;
  pending=true; ++sequence;
  try{
    const response=await fetch('/api/village',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'The change could not be saved.');
    state=result;snapshotAt=performance.now();render();
    const messages={
      join:'Your garden is open. Pick a seed to get started.',
      plant:'Planted. Water once to shave '+Math.round(waterBoost/1000)+' seconds off the wait.',
      water:'Watered. The shoots are growing faster.',
      harvest:state.daily.contributed?'Harvested. See what’s in the flower book.':'Harvested and saved in your flower book.',
      festival:'Your flower is in the village display.',sit:state.sitting?'You’re at the bench.':'You left the bench.'
    };
    byId('status').textContent=messages[action]??'Note left.';
    return true;
  }catch(error){
    byId('status').textContent=error.message;
    return false;
  }finally{pending=false;}
}
byId('join').addEventListener('submit',event=>{event.preventDefault();void change('join',{name:new FormData(event.currentTarget).get('name')});});
byId('sit').addEventListener('click',()=>{scene.location('bench');void change('sit',{});});
byId('message').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,to=byId('neighbor').value;
  if(await change(to?'note':'bench',{to,text:new FormData(form).get('text')}))form.reset();
});
for(const tab of document.querySelectorAll('[data-view]'))tab.addEventListener('click',()=>pickView(tab.dataset.view));
for(const spot of document.querySelectorAll('[data-go]'))spot.addEventListener('click',()=>scene.location(spot.dataset.go));

get().then(()=>{byId('status').textContent=state.name?'':'Choose a name to plant your first seed.';}).catch(error=>{byId('status').textContent=error.message;});
setInterval(()=>{if(!document.hidden){refreshTimers();}},250);
setInterval(()=>{if(!document.hidden&&!pending)get().catch(()=>{});},25_000);
