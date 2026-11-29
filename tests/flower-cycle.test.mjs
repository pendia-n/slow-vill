import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Village } from '../src/worker/index.js';
import { day, dailySeed, duration, waterBoost, plantTimes } from '../public/seeds.js';

test('watering accelerates the first visit and existing flowers still bloom',()=>{
  const flower={seed:'Sunflower',at:10_000,watered:false};
  assert.equal(plantTimes(flower,20_000).stage,0);
  assert.equal(plantTimes({...flower,watered:true},50_000).stage,3);
  assert.equal(plantTimes({...flower,at:0,water:2},2*day).stage,3);
});

test('a daily stem reaches the shared bouquet only once while every harvest saves to the book',async()=>{
  const storage=new Map(),real=Date.now;
  const actor=new Village({blockConcurrencyWhile:fn=>fn(),storage:{
    get:async key=>Array.isArray(key)?new Map(key.map(k=>[k,structuredClone(storage.get(k))])):structuredClone(storage.get(key)),
    put:async data=>{for(const [k,v] of Object.entries(data))storage.set(k,structuredClone(v));}
  }});
  let now=day*80+60_000;
  Date.now=()=>now;
  const seed=dailySeed(now);
  async function send(body,id='gardener'){
    now+=500;
    const response=await actor.fetch(new Request('https://village.test/',{method:body?'POST':'GET',headers:{'X-Villager':id},body:body?JSON.stringify(body):undefined}));
    return [response.status,await response.json()];
  }
  try{
    assert.equal((await send({action:'join',name:'Gardener'}))[0],200);
    for(let i=0;i<2;i++){
      assert.equal((await send({action:'plant',index:0,seed}))[0],200);
      assert.equal((await send({action:'water',index:0}))[0],200);
      assert.equal((await send({action:'water',index:0}))[0],409);
      now+=duration(seed)-waterBoost;
      const [status,snapshot]=await send({action:'harvest',index:0});
      assert.equal(status,200);
      assert.equal(snapshot.book[seed],i+1);
      assert.equal(snapshot.daily.count,1);
    }
    assert.equal((await send(undefined,'other'))[1].daily.count,1);
    now+=day;
    assert.notEqual((await send())[1].daily.seed,seed);
    assert.equal((await send())[1].daily.count,0);
  } finally{
    Date.now=real;
  }
});
