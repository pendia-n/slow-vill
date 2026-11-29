import { seeds } from './seeds.js';

export function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}

export function ellipse(ctx,x,y,rx,ry,color,angle=0) {
  ctx.fillStyle=color;
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
}

function leaf(ctx,x,y,w,h,angle,color){
  ellipse(ctx,x,y,w,h,color,angle);
}

export function plant(ctx,x,y,seed,stage,size,phase=0) {
  const spec = seeds[seed] ?? seeds.Sunflower;
  const s=size;
  ellipse(ctx,x,y+1,11*s,4*s,'#28383233');
  if (!stage) {
    ellipse(ctx,x,y-1,4*s,3*s,'#b98753',-.3);
    return;
  }
  const tipX=x+Math.sin(phase)*s*2;
  const h=(stage===1?17:stage===2?29:35)*s;
  const top=y-h;
  ctx.strokeStyle='#477044';ctx.lineWidth=2.45*s;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+1.7*s,y-h*.6,tipX,top);ctx.stroke();
  leaf(ctx,x-5*s,y-h*.34,7*s,3.2*s,.48,'#749059');
  leaf(ctx,x+5*s,y-h*.56,7.5*s,3.15*s,-.54,'#82a76b');
  if(stage===1)return;
  if(spec.shape==='leaf'){
    for(let i=0;i<4;i++){
      const yy=top+i*7*s, xx=tipX+(i%2?1:-1)*4*s;
      leaf(ctx,xx,yy,(stage===2?6.1:9.3)*s,3.5*s,(i%2?-1:1)*.55,i%2?spec.color:spec.shade);
      leaf(ctx,xx+1*s,yy-1*s,4*s,1*s,(i%2?-1:1)*.55,'#d0e8a275');
    }
    return;
  }
  if(spec.shape==='spire'){
    for(let i=0;i<(stage===2?4:8);i++){
      const yy=top-i*s*2.35+5*s, xx=tipX+(i%2?1:-1)*(2.25-i*.12)*s;
      ellipse(ctx,xx,yy,(stage===2?2.7:4.6)*s,2.1*s,i%3===1?spec.shade:spec.color,(i%2?-.2:.2));
    }
    return;
  }
  const count=spec.shape==='cup'?6:spec.shape==='sun'?12:9;
  const radius=(stage===2?4.8:8.6)*s;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count;
    const px=tipX+Math.cos(a)*radius,py=top+Math.sin(a)*radius*.79;
    ellipse(ctx,px,py,radius*(spec.shape==='sun'?.72:.92),radius*.49,i%3===0?spec.shade:spec.color,a);
    if(stage===3 && i%3!==0)ellipse(ctx,px-.45*s,py-.45*s,radius*.34,.82*s,'#fffde17d',a);
  }
  ellipse(ctx,tipX,top,radius*.53,radius*.46,spec.shape==='cup'?'#795059':'#a06c41');
  ellipse(ctx,tipX-.8*s,top-.7*s,radius*.29,radius*.24,'#f5c56d');
}
