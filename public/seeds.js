export const seeds = {
  Sunflower:{ ms:58_000,color:'#ffca55',shade:'#d78b35',shape:'sun' },
  Lavender:{ ms:78_000,color:'#ad84ce',shade:'#704e9d',shape:'spire' },
  Mint:{ ms:48_000,color:'#a6db87',shade:'#427856',shape:'leaf' },
  Poppy:{ ms:68_000,color:'#f58b83',shade:'#ac514f',shape:'cup' },
  Cornflower:{ ms:72_000,color:'#83b5ef',shade:'#5373aa',shape:'star' },
  Marigold:{ ms:75_000,color:'#f7a56b',shade:'#b76b4e',shape:'sun' },
  Foxglove:{ ms:82_000,color:'#e6a9c6',shade:'#b56b8e',shape:'spire' }
};
export const staples = ['Sunflower','Lavender','Mint'];
const rotation = ['Poppy','Cornflower','Marigold','Foxglove','Lavender','Sunflower','Mint'];
export const day = 86_400_000;
export const dailySeed = now => rotation[Math.floor(now / day) % rotation.length];
export const waterBoost = 21_000;
export const duration = seed => (seeds[seed] ?? seeds.Sunflower).ms;

export function plantTimes(flower, now) {
  const total = duration(flower.seed);
  const boosted = Boolean(flower.watered || flower.water);
  const elapsed = Math.max(0,now-flower.at)+(boosted?waterBoost:0);
  const progress = Math.min(1,elapsed/total);
  const stage = progress>=1 ? 3 : progress>=.65 ? 2 : progress>=.25 ? 1 : 0;
  return {stage,progress,remaining:Math.max(0,total-elapsed),canWater:stage<3&&!boosted};
}
