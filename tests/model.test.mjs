import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observation,gamePair,drawPlate,endpoints,matching,select,trend,exportRows} from '../web/model.mjs';
const read=f=>JSON.parse(readFileSync(new URL('../web/'+f+'.json',import.meta.url)));
const d=read('food'),config=read('presets'),s=d.series;
test('derive a lasting lead from complete annual sequences',()=>{
 assert.deepEqual(config.pairs.map(p=>gamePair(p,s,2025).answer),[2012,1976,1995,2009,1974]);
 const broken=structuredClone(s);delete broken.v108963.years[2013];
 assert.throws(()=>gamePair(config.pairs[0],broken,2025),/Incomplete/);
});
test('every example uses a common measure and unit',()=>{
 for(const [,a,b] of config.examples)if(b){assert.equal(s[a].unit,s[b].unit);assert.equal(s[a].mode,s[b].mode)}
});
test('endpoints share a scale, use exact dates, and preserve source qualifiers',()=>{
 const range={a:'v108963',b:'v109592',start:1985,end:2025};
 const result=endpoints(s,range);
 assert.deepEqual(result.foods.map(t=>t.delta),[2.45,-2.01]);
 assert.equal(result.max,2.7);
 assert.equal(result.foods[0].ratio,10.8);
 assert.deepEqual(result.foods[0].rows.map(r=>r.row),[12019,34714]);
 const gap=endpoints(s,{...range,start:1960}).foods[0];
 assert.equal(gap.delta,null);
 assert.equal(gap.ratio,null);
 assert.equal(gap.rows[0].note,'No row');
 for(const [a,end,note] of [['v110013',2025,'Rounded to zero'],['v110302',1984,'Negative estimate'],['v108264',2025,'Unavailable']]){
   const [food]=endpoints(s,{a,start:1960,end}).foods;
   assert.equal(food.delta,null);
   assert.equal(food.rows[1].note,note);
   assert.equal(food.rows[1].plot,false);
 }
 const series={custom:{unit:'L',years:{2000:[0,1,'p'],2001:[0,2,'t']}}};
 const zero=endpoints(series,{a:'custom',start:2000,end:2001});
 assert.equal(zero.max,0);
 assert.equal(zero.foods[0].delta,0);
 assert.equal(zero.foods[0].ratio,null);
 assert.deepEqual(zero.foods[0].rows.map(row=>row.note),['Preliminary','Terminated']);
});
test('a new quiz pair skips ties and draws a different year on replay',()=>{
 const make=values=>({unit:'kg',mode:0,years:Object.fromEntries(values.map((v,i)=>[2019+i,[v,1+i,'']]))});
 const series={first:make([3,4,6]),second:make([4,4,5])};
 const p=gamePair({ids:['first','second'],choices:[2019,2021]},series,2021);
 assert.deepEqual(drawPlate(p,series,2021,null,()=>0),{year:2019,winner:1});
 assert.deepEqual(drawPlate(p,series,2021,2019,()=>0),{year:2021,winner:0});
 for(const pair of config.pairs){
   const current=gamePair(pair,s,d.source.end);
   const seen=new Set();
   for(let i=0;i<100;i++){
     const {year,winner}=drawPlate(current,s,d.source.end,null,()=>i/100);
     assert.ok(s[pair.ids[winner]].years[year][0]>s[pair.ids[1-winner]].years[year][0]);
     seen.add(year);
   }
   assert.ok(seen.size>1);
 }
});
test('new names, units, shares and missing values',()=>{
 assert.deepEqual(matching({...s,v777:{name:'New test food',unit:'kg',mode:1}},'food test',1,'kg'),['v777']);
 assert.equal(matching(s,'',0).length,379);
 for(const b of ['v108562','v41356547','__proto__','v108951'])assert.equal(select(d,'#a=v108951&b='+b,['v108999']).b,'');
 assert.equal(observation(s.v110013,2025).label,'Rounded to zero');
 assert.equal(observation(s.v108264,2025).value,null);
 assert.equal(observation(s.v110302,1984).value,-0.15);
 assert.equal(trend(s.v108264,2020,2025).count,0);
 assert.equal(observation(s.v108999,2025).row,34720);
 assert.match(exportRows(d,['v110013'],2025,2025),/"","0s","Rounded to zero"/);
});
