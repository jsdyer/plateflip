import {years,observation,trend} from './model.mjs';
const $=id=>document.getElementById(id);
function tag(kind,text){
  const node=document.createElement(kind);node.textContent=text;return node;
}
function shape(kind,attrs,text=''){
  const node=document.createElementNS('http://www.w3.org/2000/svg',kind);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  node.textContent=text;
  $('plot').append(node);
}
const colors=['#00694d','#b22e18'];
export function chart(data,state,onYear){
  const ids=[state.a,state.b].filter(Boolean),foods=ids.map(k=>data.series[k]);
  const {start,end}=state, span=years(start,end);
  const values=foods.map(t=>span.map(y=>observation(t,y)));
  const numbers=values.flat().map(o=>o.value).filter(x=>x!==null);
  const min=Math.min(0,...numbers),max=Math.max(0,...numbers);
  const top=max>min?max:1;
  const small=window.matchMedia('(max-width:560px)').matches;
  const width=small?420:780, margin=small?57:68, right=width-21;
  const x=i=>margin+(right-margin)*i/(end-start);
  const height=small?208:230, y=v=>height-30-(height-48)*(v-min)/(top-min);
  const plot=$('plot');
  plot.setAttribute('viewBox','0 0 '+width+' '+height);
  $('scale').textContent='Canada · '+foods[0].unit+' per person · '+(foods[0].mode?'After losses':'Food available');
  const metadata=[...new Set(foods.flatMap(t=>t.notes))].map(n=>data.notes[n]);
  if(foods[0].mode)metadata.unshift('Experimental estimates. Allowances for food loss can change between releases.');
  if(numbers.some(v=>v<0))metadata.unshift('Statistics Canada reports a negative value here. Its cause is unconfirmed. It cannot describe a negative quantity eaten.');
  if(numbers.length<values.flat().length)metadata.unshift('A gap means no numeric value was supplied for that year.');
  $('warning').textContent=metadata.join(' ');
  $('summary').replaceChildren();
  for(const t of foods){
    const {peak,count}=trend(t,start,end);
    $('summary').append(tag('span',t.name+' · '+(peak?'Peak '+peak.value.toFixed(2)+' '+t.unit+' in '+peak.year+' · '+count+' of '+span.length+' years with figures':'No figures in these years')));
  }
  const slider=$('cursor');
  slider.min=start;slider.max=end;
  function paint(year){
    state.year=Math.max(start,Math.min(end,year));year=state.year;
    const k=year-start;
    $('year').textContent=year;
    slider.value=year;
    $('prev').disabled=year===start;$('plus').disabled=year===end;
    $('legend').replaceChildren();$('evidence').replaceChildren();
    const zip=tag('a','32100054.csv (ZIP)');zip.href=data.source.url;
    const citation=tag('p',data.source.id+' · '+data.source.released+' · ');
    citation.append(zip);$('evidence').append(citation);
    const marks=[];
    foods.forEach((t,i)=>{
      const row=values[i][k], box=tag('div',t.name);
      box.append(tag('b',row.label));$('legend').append(box);
      marks.push(t.name+' '+row.label);
      const link=tag('a',ids[i]+' · '+year+(row.row?' · record '+row.row.toLocaleString('en-CA'):' · no CSV row'));
      link.href='#'+new URLSearchParams(state);
      $('evidence').append(link);
    });
    slider.setAttribute('aria-valuetext',year+'. '+marks.join('. '));
    plot.replaceChildren();
    const font=small?14:16;
    const label=(cx,cy,text,anchor='middle')=>shape('text',{x:cx,y:cy,'text-anchor':anchor,'font-size':font,fill:'#244439'},text);
    if(numbers.length){
      for(const v of [...new Set([min,0,top])]){
        shape('line',{x1:margin,x2:right,y1:y(v),y2:y(v),stroke:v===0?'#667768':'#d1cfaf'});
        if(v===min&&min<0&&y(min)-y(0)<16)continue;
        label(margin-6,y(v)+4,Number(v.toFixed(2)),'end');
      }
      if(min===0){
        shape('line',{x1:margin,x2:right,y1:y(top/2),y2:y(top/2),stroke:'#e0dac1'});
        label(margin-6,y(top/2)+4,Number((top/2).toFixed(2)),'end');
      }
    }else label(width/2,height/2,'No numeric values in this range');
    shape('line',{x1:x(k),x2:x(k),y1:9,y2:height-28,stroke:'#263e31','stroke-width':1.5});
    const every=Math.max(1,Math.ceil((end-start)/(small?4:8)));
    for(let i=0;i<=end-start;i+=every)if(i===0||i+every<=end-start)label(x(i),height-7,start+i);
    label(right,height-7,end);
    values.forEach((obs,i)=>{
      let path='',active=false;
      obs.forEach(({value},j)=>{
        if(value===null){active=false;return}
        path+=(active?' L':' M')+x(j)+' '+y(value);
        if(!active&&obs[j+1]?.value==null)shape('circle',{cx:x(j),cy:y(value),r:3,fill:colors[i]});
        active=true;
      });
      shape('path',{d:path,stroke:colors[i],fill:'none','stroke-width':3,'stroke-linejoin':'round','stroke-dasharray':i?'8 4':'none'});
      if(obs[k].value!==null)shape('circle',{cx:x(k),cy:y(obs[k].value),r:i?4:6,stroke:'white','stroke-width':1.5,fill:colors[i]});
    });
  }
  const move=year=>{paint(year);onYear(state)};
  slider.oninput=()=>move(+slider.value);
  $('prev').onclick=()=>move(state.year-1);$('plus').onclick=()=>move(state.year+1);
  plot.onclick=e=>{const rect=plot.getBoundingClientRect();move(start+Math.round(((e.clientX-rect.left)/rect.width*width-margin)/(right-margin)*(end-start)))};
  const table=tag('table',''),thead=table.createTHead(),tr=thead.insertRow();
  for(const name of ['Year',...foods.map(t=>t.name)])tr.append(tag('th',name));
  const body=table.createTBody();
  span.forEach((year,i)=>{
    const row=body.insertRow(),btn=tag('button',year);
    btn.onclick=()=>{move(year);$('year').scrollIntoView({block:'center'});slider.focus({preventScroll:true})};
    row.insertCell().append(btn);
    for(const series of values){
      const o=series[i];row.insertCell().textContent=o.label+(o.row?' · #'+o.row:'');
    }
  });
  $('table').replaceChildren(table);paint(state.year);$('graph').hidden=false;
}
