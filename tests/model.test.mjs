import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observation,gamePair,matching,select,trend,exportRows} from '../web/model.mjs';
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
