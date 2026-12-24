export const status = {'..':'Unavailable', x:'Suppressed', F:'Too unreliable to publish', '0s':'Rounded to zero', absent:'No row'};
export const years = (start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
export function observation(item,year) {
  const [v,row,flags] = item.years[year] ?? ['absent',null,''];
  const value = typeof v === 'number' ? v : null;
  const warnings = [value < 0 && 'Negative estimate',flags.includes('p') && 'Preliminary',flags.includes('t') && 'Terminated'].filter(Boolean);
  const note = [status[v],...warnings].filter(Boolean).join(' · ');
  return {value,row,note,flag:[value===null?v:'',flags].filter(Boolean).join(' '),
    label:value===null?note:[value.toFixed(2)+' '+item.unit,...warnings].join(' · ')};
}
export function gamePair(config,series,end) {
  const [left,right]=config.ids.map(id=>series[id]);
  if (!left || !right || left.unit!==right.unit || left.mode || right.mode) throw Error('Check quiz units');
  const start=years(1960,end).find(y=>[left,right].every(t=>observation(t,y).value!==null));
  if(!start)throw Error('No overlap');
  const signs=years(start,end).map(y=>{
    const [a,b]=[left,right].map(t=>observation(t,y));
    if(a.value===null||b.value===null||a.note||b.note)throw Error('Incomplete or flagged quiz data');
    return Math.sign(a.value-b.value);
  });
  const answer=start+1+signs.findLastIndex(n=>n<=0);
  if(answer===start||answer>end||!config.choices.includes(answer)||new Set(config.choices).size!==config.choices.length
    ||config.choices.some(x=>x<start||x>end))throw Error('Check quiz years');
  return {...config,start,answer};
}
export function matching(all,query,mode,unit) {
  const words=query.trim().toLowerCase().split(/\s+/);
  return Object.keys(all).filter(k=>{
    const t=all[k];
    return (mode===''||t.mode===Number(mode)) && (!unit||unit===t.unit) &&
      words.every(w=>(t.name+' '+k).toLowerCase().includes(w));
  }).sort((a,b)=>all[a].name.localeCompare(all[b].name)||all[a].mode-all[b].mode);
}
export function select(data,hash,defaultIds) {
  const args=new URLSearchParams(hash.replace(/^#/,''));
  const {series,source}=data;
  const a=Object.hasOwn(series,args.get('a'))?args.get('a'):defaultIds[0];
  const b=args.has('b')?args.get('b'):args.has('a')?'':defaultIds[1];
  const other=Object.hasOwn(series,b)&&a!==b&&series[b].unit===series[a].unit&&series[b].mode===series[a].mode;
  const range=(key,min,max,def)=>{
    const v=Number(args.get(key));
    return Number.isInteger(v)&&v>=min&&v<=max?v:def;
  };
  const start=range('start',source.start,source.end-1,source.start);
  const end=range('end',start+1,source.end,source.end);
  return {a,b:other?b:'',start,end,year:range('year',start,end,end)};
}
export function trend(item,start,end) {
  const values=years(start,end).map(year=>({year,...observation(item,year)})).filter(p=>p.value!==null);
  const peak=values.reduce((best,p)=>!best||p.value>best.value?p:best,null);
  return {peak,count:values.length,first:values.at(0),last:values.at(-1)};
}
export function exportRows(data,ids,start,end) {
  const rows=[['year','commodity','measure','unit_per_person','value','flags','meaning','vector','CSV_record','released']];
  for(const y of years(start,end))for(const id of ids){
    const t=data.series[id],o=observation(t,y);
    if(o.row!==null)rows.push([y,t.name,data.modes[t.mode],t.unit,o.value?.toFixed(2)??'',o.flag,o.note,id,o.row,data.source.released]);
  }
  return rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
