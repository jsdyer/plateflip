import {endpoints} from './model.mjs';

const $=id=>document.getElementById(id);
function tag(type,label,className){
  const element=document.createElement(type);
  if(label)element.textContent=label;
  if(className)element.className=className;
  return element;
}

export function showFlip(series,pair,year){
  const [a,b]=pair.ids,end=year??pair.answer;
  const {foods}=endpoints(series,{a,b,start:end-1,end});
  const table=tag('table');
  table.append(tag('caption','Food available per person'));
  const header=table.createTHead().insertRow();
  for(const label of ['Year',...pair.names])header.append(tag('th',label));
  const body=table.createTBody();
  for(const index of year?[1]:[0,1]){
    const row=body.insertRow(),values=foods.map(food=>food.rows[index]);
    row.append(tag('th',values[0].year));
    values.forEach((value,i)=>{
      const cell=row.insertCell();
      cell.textContent=value.label;
      if(value.value>values[1-i].value)cell.className='ahead';
    });
  }
  $('change').replaceChildren(table);
}

function comparisonText(ratio,year){
  if(ratio===null||ratio===1)return '';
  if(ratio>=2)return ratio.toFixed(1)+'× as much as in '+year;
  const percent=Math.round(Math.abs(1-ratio)*100);
  const label=percent===0?'<1':percent===100&&ratio>0&&ratio<1?'>99':percent;
  return label+'% '+(ratio>1?'more':'less')+' than in '+year;
}

function card({item,rows,delta,ratio},art,max){
  const box=tag('article'),heading=tag('div',null,'line');
  if(art){
    const img=new Image();
    img.src='./art/'+art+'.svg';img.alt='';
    heading.append(img);
  }
  const title=art&&item.name.endsWith(' fresh')?'Fresh '+item.name.slice(0,-6).toLowerCase():item.name;
  heading.append(tag('h3',title));
  if(delta!==null){
    const amount=delta===0?'No change':(delta>0?'+':'')+delta.toFixed(2)+' '+item.unit;
    heading.append(tag('b',amount,'difference'));
  }
  box.append(heading);
  for(const row of rows){
    const mark=tag('div',null,'mark');
    mark.append(tag('span',row.year));
    if(row.plot){
      const track=tag('span',null,'track'),bar=tag('span');
      track.setAttribute('aria-hidden','true');
      bar.style.width=(max?100*row.value/max:0)+'%';
      track.append(bar);mark.append(track);
    }
    mark.append(tag('b',row.plot?row.value.toFixed(2)+' '+item.unit:row.label));
    box.append(mark);
    if(row.plot&&row.note)box.append(tag('small',row.note));
  }
  const text=comparisonText(ratio,rows[0].year);
  if(text)box.append(tag('div',rows[1].year+' · '+text,'relative'));
  return box;
}

export function showComparison(data,state,pairs){
  const {a,start,end}=state,{foods,max}=endpoints(data.series,state);
  const {mode,unit}=data.series[a];
  const years=end-start;
  $('duration').textContent=years+(years===1?' year':' years')+' of change';
  const measure=mode?'After losses · experimental':'Food available before losses';
  $('basis').textContent=measure+' · '+unit+' per person in Canada. Supply can differ from what people ate.';
  const art=new Map(pairs.flatMap(pair=>pair.ids.map((id,i)=>[id,pair.art[i]])));
  const source=tag('a','Statistics Canada · '+data.source.id+' · '+data.source.released);
  source.href=data.source.page;
  const zip=tag('a','Original CSV (ZIP)');zip.href=data.source.url;
  $('records').replaceChildren(source,' · ',zip);
  $('portions').replaceChildren();
  for(const food of foods){
    $('portions').append(card(food,art.get(food.id),max));
    const records=tag('p',food.item.name+' · '+food.id);
    for(const row of food.rows){
      const link=tag('a',row.year+' · '+(row.row?'record '+row.row.toLocaleString('en-CA'):'no CSV row'));
      link.href='#'+new URLSearchParams({...state,year:row.year});
      records.append(tag('br'),link,' · '+row.label);
    }
    $('records').append(records);
  }
  const notes=[];
  if(foods.some(f=>f.delta===null))notes.push('Change needs two reported, non-negative amounts. Try other years.');
  if(foods.length===2&&!pairs.some(pair=>pair.ids.includes(a)&&pair.ids.includes(state.b)))
    notes.push('Check weight types, populations and definitions before comparing different foods.');
  const keys=new Set(foods.flatMap(f=>f.item.notes));
  $('caution').textContent=[...notes,...Array.from(keys,k=>data.notes[k])].join(' ');
}
