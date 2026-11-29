import { day, dailySeed, plantTimes, staples } from '../../public/seeds.js';
const cookie = request => (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-slow-vill=([a-f0-9-]{36})(?:;|$)/)?.[1];
const reply = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const season = now => Math.floor(now / (15 * day));
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0,max) : '';

export class Village {
  constructor(ctx) { this.ctx=ctx; this.store=ctx.storage; }
  fetch(request) { return this.ctx.blockConcurrencyWhile(()=>this.handle(request)); }

  async handle(request) {
    const id = request.headers.get('X-Villager');
    const now = Date.now();
    const today = Math.floor(now/day);
    const open = today % 15 === 14;
    const special = dailySeed(now);
    let plot = await this.store.get('plot:'+id);
    let shared = await this.store.get('commons') ?? {visitors:[],notes:[],flowers:[],season:season(now)};
    if (shared.season !== season(now)) shared={...shared,flowers:[],season:season(now)};
    if (shared.bouquet?.day !== today) shared.bouquet={day:today,count:0};
    if (request.method === 'POST') {
      const data = await request.json().catch(()=>null);
      if (!data) return reply({error:'Invalid village action.'},400);
      const {action,index} = data;
      if (plot?.seen && now - plot.seen < 420) return reply({error:'Give it a moment and try again.'},429);
      if(action==='join'){
        const name=text(data.name,22);
        if(!name)return reply({error:'Choose a display name.'},400);
        if(!plot)plot={name,tiles:[null,null,null,null],harvests:0};
      } else {
        if(!plot)return reply({error:'Join the village first.'},401);
        const tile=Number.isInteger(index) && index>=0 && index<4 ? plot.tiles[index] : undefined;
        const growth = tile ? plantTimes(tile,now) : null;
        if(action==='plant' && tile===null && (staples.includes(data.seed) || data.seed === special)){
          plot.tiles[index]={seed:data.seed,at:now,watered:false,daily:data.seed===special};
        } else if(action==='water' && growth?.canWater){
          tile.watered=true;
        } else if((action==='harvest' || action==='festival' && open) && growth?.stage===3){
          plot.tiles[index]=null;
          plot.harvests++;
          plot.book ??= {};
          plot.book[tile.seed]=(plot.book[tile.seed] ?? 0)+1;
          shared.harvests=(shared.harvests ?? 0)+1;
          if(tile.daily && tile.seed===special && Math.floor(tile.at/day)===today && plot.bouquetDay!==today){
            plot.bouquetDay=today;
            shared.bouquet.count++;
          }
          if(action==='festival') shared.flowers=[...shared.flowers,{name:plot.name,seed:tile.seed}].slice(-36);
        } else if(action==='sit'){
          plot.sittingUntil=(plot.sittingUntil ?? 0)>now ? 0 : now + 5 * 60_000;
        } else if(action==='bench' || action==='note'){
          const value=text(data.text,140);
          const to=action==='note' ? shared.visitors.find(visitor=>visitor.id===data.to) : null;
          if(!value || (action==='note' && !to))return reply({error:'Choose a neighbor and write a note.'},400);
          if(now-(plot.lastMessage ?? 0)<10_000)return reply({error:'Please wait before writing another note.'},429);
          plot.lastMessage=now;
          shared.notes=[...shared.notes,{id:crypto.randomUUID(),from:plot.name,to:to?.id ?? null,text:value}].slice(-160);
        } else {
          return reply({error:'That garden action is not available yet.'},409);
        }
      }
      plot.seen=now;
      shared.visitors=[{id,name:plot.name,sittingUntil:plot.sittingUntil ?? 0},...shared.visitors.filter(visitor=>visitor.id!==id)].slice(0,80);
      await this.store.put({['plot:'+id]:plot,commons:shared});
    }
    const visitors=shared.visitors.filter(visitor=>visitor.id!==id).slice(0,24);
    const ids=visitors.slice(0,3).map(visitor=>'plot:'+visitor.id);
    const neighbors=ids.length ? await this.store.get(ids) : new Map();
    return reply({
      name:plot?.name ?? null,
      tiles:plot ? plot.tiles.map(t=>t && {seed:t.seed,...plantTimes(t,now)}) : [],
      book:plot?.book ?? {},
      daily:{seed:special,count:shared.bouquet.count,contributed:plot?.bouquetDay===today},
      harvests:plot?.harvests ?? 0,
      villageHarvests:shared.harvests ?? 0,
      sitting:(plot?.sittingUntil ?? 0)>now,
      atBench:visitors.filter(v=>v.sittingUntil>now).map(v=>v.name),
      neighbors:visitors.map(v=>({id:v.id,name:v.name,blooms:neighbors.get('plot:'+v.id)?.tiles.filter(t=>t && plantTimes(t,now).stage===3).length ?? 0})),
      notes:shared.notes.filter(note=>!note.to || note.to===id).slice(-24).reverse(),
      flowers:shared.flowers, day:today%15+1, open
    });
  }
}

export default {
  async fetch(request,{ASSETS,VILLAGE}) {
    const url = new URL(request.url);
    if(url.pathname==='/api/health') return reply({ok:true,game:'slow-vill'});
    if(url.pathname!=='/api/village') return ASSETS.fetch(request);
    if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
    if(request.method==='POST' && request.headers.get('Origin')!==url.origin)return reply({error:'Wrong origin'},403);
    const existing=cookie(request);
    const id=existing || crypto.randomUUID();
    let body;
    if(request.method==='POST'){
      if(Number(request.headers.get('Content-Length')||0)>2048) return reply({error:'Message too long'},413);
      body=await request.text();
      if(body.length>2048)return reply({error:'Message too long'},413);
    }
    const room=VILLAGE.get(VILLAGE.idFromName('commons'));
    const result=await room.fetch(new Request('https://village.internal/',{method:request.method,headers:{'X-Villager':id},body}));
    if(existing)return result;
    const headers=new Headers(result.headers);
    headers.set('Set-Cookie','__Host-slow-vill='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000');
    return new Response(result.body,{status:result.status,headers});
  }
};
