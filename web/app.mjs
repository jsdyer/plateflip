import {years,observation,gamePair,matching,select,exportRows} from './model.mjs';
import {chart} from './chart.mjs';
const $=id=>document.getElementById(id);
const button=(label,run)=>{
  const el=document.createElement('button');el.textContent=label;el.onclick=run;return el;
};
function start(data,presets){
  const {source,series}=data;
  const pairs=presets.pairs.map(p=>gamePair(p,series,source.end));
  const defaults=presets.examples[0].slice(1,3);
  let round=0,points=0,quiz=true,reveal=null,state=select(data,location.hash,defaults);
  const ids=()=>[state.a,state.b].filter(Boolean);
  const url=()=> '#'+new URLSearchParams(state);
  function route(hash){
    const dest=location.pathname+location.search+hash;
    if(hash!==location.hash) history.replaceState(null,'',dest);
  }
  function showQuiz(){
    quiz=true;$('again').hidden=true;
    $('quiz').hidden=false;$('pick').hidden=true;$('play').setAttribute('aria-pressed','true');$('explore').setAttribute('aria-pressed','false');
    $('graph').hidden=!reveal;
    if(reveal)chart(data,reveal,()=>{});
    route('#play');
  }
  function question(){
    const p=pairs[round];
    reveal=null;
    $('feedback').hidden=$('graph').hidden=true;$('tip').hidden=false;
    $('round').textContent='Pair '+(round+1)+' of '+pairs.length+' · '+p.kind+' · '+p.start+'–'+source.end;
    $('score').textContent=points+' correct';
    const [a,b]=p.names.map(v=>v.toLowerCase());
    $('prompt').textContent='When did '+a+' overtake '+b+' and stay ahead through '+source.end+'?';
    const plates=p.names.map((label,i)=>{
      const div=document.createElement('div'),img=new Image();img.src='./art/'+p.art[i]+'.svg';img.alt='';
      div.append(img,label);return div;
    });
    const vs=document.createElement('em');vs.textContent='vs';
    $('plates').replaceChildren(plates[0],vs,plates[1]);
    $('choices').replaceChildren(...p.choices.map(year=>button(year,()=>{
      const win=year===p.answer;
      if(win)points++;
      const last=round===pairs.length-1;
      $('score').textContent=points+' correct';
      for(const btn of $('choices').children){
        btn.disabled=true;
        if(+btn.textContent===p.answer)btn.className='correct';
        else if(+btn.textContent===year)btn.className='wrong';
      }
      $('feedback').hidden=false;$('tip').hidden=true;
      $('message').textContent=(win?'You got it! ':'You chose '+year+'. The answer is ')+p.answer+'.'+(last?' Final score '+points+' / '+pairs.length+'.':'');
      const snapshot=y=>p.ids.map((k,i)=>p.names[i]+' '+observation(series[k],y).label).join(' vs ');
      $('change').textContent=(p.answer-1)+' · '+snapshot(p.answer-1)+'. '+p.answer+' · '+snapshot(p.answer)+'.';
      $('next').textContent=last?'Play again ↻':'Next pair →';
      reveal={a:p.ids[0],b:p.ids[1],start:p.start,end:source.end,year:p.answer};
      chart(data,reveal,()=>{});
      $('next').focus({preventScroll:true});
      if($('graph').getBoundingClientRect().top>innerHeight-90)$('choices').scrollIntoView({block:'start'});
    })));
  }
  $('next').onclick=()=>{
    round=(round+1)%pairs.length;if(!round)points=0;
    question();$('prompt').focus({preventScroll:true});$('quiz').scrollIntoView({block:'start'});
  };
  const first=()=>series[state.a];
  function fillSelect(key,choices,current){
    const list=$(key);
    list.replaceChildren(...choices.map(([id,name])=>new Option(name,id)));
    list.value=current;
  }
  function lists(){
    const term=$('query').value;
    const matches=matching(series,term,first().mode);
    const choices=matches.map(k=>[k,series[k].name+' · '+series[k].unit]);
    const ensure=(list,key)=>key&&!list.some(([k])=>k===key)?[[key,'Selected · '+series[key].name+' · '+series[key].unit],...list]:list;
    const seconds=choices.filter(([k])=>k!==state.a&&series[k].unit===first().unit);
    fillSelect('a',ensure(choices,state.a),state.a);
    fillSelect('b',[['','Show one food'],...ensure(seconds,state.b)],state.b);
    $('found').textContent=matches.length+' matches for this measure. '+(term?'Choose in either list. Your current selection stays visible.':'Choose a food below.');
    $('mode').value=first().mode;
  }
  function refresh(){
    lists();
    fillSelect('start',years(source.start,source.end-1).map(n=>[n,n]),state.start);
    fillSelect('end',years(state.start+1,source.end).map(n=>[n,n]),state.end);
    $('notice').textContent='';$('copy').textContent='Copy link';
    route(url());chart(data,state,()=>{route(url());$('copy').textContent='Copy link'});
  }
  function explorer(next=state){
    quiz=false;$('again').hidden=false;state=next;$('query').value='';
    $('quiz').hidden=true;$('pick').hidden=false;$('play').setAttribute('aria-pressed','false');$('explore').setAttribute('aria-pressed','true');
    refresh();
  }
  $('query').oninput=lists;
  $('mode').onchange=()=>{
    const mode=+$('mode').value;
    const equivalent=id=>Object.keys(series).find(k=>series[k].mode===mode&&series[k].name===series[id]?.name);
    const [a,b]=[equivalent(state.a),equivalent(state.b)];
    const changed=!a||(!b&&state.b);
    state.a=a||b||matching(series,'',mode)[0];state.b=(a&&b&&series[a].unit===series[b].unit)?b:'';
    $('query').value='';refresh();
    if(changed)$('notice').textContent='Some selections lack this measure. Check the new selection above.';
  };
  $('a').onchange=()=>{
    const prev=state.a,priorB=state.b;state.a=$('a').value;
    if(state.b===state.a)state.b=prev;
    if(state.b&&series[state.b].unit!==first().unit)state.b='';
    $('query').value='';refresh();
    if(priorB&&!state.b)$('notice').textContent='The previous comparison used different units. Choose another food to compare.';
  };
  $('b').onchange=()=>{state.b=$('b').value;$('query').value='';refresh()};
  for(const key of ['start','end'])$(key).onchange=()=>{
    state[key]=+$(key).value;
    state.end=Math.max(state.start+1,state.end);state.year=Math.max(state.start,Math.min(state.end,state.year));refresh();
  };
  $('coverage').textContent=source.labels+' commodity labels · '+source.series+' series · '+source.start+'–'+source.end+'. Search either measure, then select one or two foods.';
  for(const [name,a,b,year] of presets.examples)$('examples').append(button(name,()=>{explorer({a,b,year,start:source.start,end:source.end});showChart()}));
  const showChart=()=>{$('graph').scrollIntoView({block:'start'});$('cursor').focus({preventScroll:true})};
  $('jump').onclick=showChart;
  $('again').onclick=()=>{$('pick').scrollIntoView({block:'start'});$('query').focus({preventScroll:true})};
  $('take').onclick=()=>{explorer({...reveal});$('pick').scrollIntoView({block:'start'})};
  $('explore').onclick=()=>explorer();
  $('reset').onclick=()=>explorer(select(data,'',defaults));
  $('play').onclick=showQuiz;
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);$('copy').textContent='Copied!'}
    catch{$('notice').textContent='Copy the address from your browser to share this chart.'}
  };
  $('csv').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([exportRows(data,ids(),state.start,state.end)],{type:'text/csv;charset=utf-8'}));
    a.download='plate-flip-'+ids().join('-')+'-'+state.start+'-'+state.end+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  function navigate(){
    if(location.hash==='#method'){$('method').open=true;$('method').scrollIntoView();return}
    if(location.hash==='#play')showQuiz();
    else if(location.hash==='#explore')explorer(select(data,location.hash,defaults));
    else if(location.hash.startsWith('#a=')){explorer(select(data,location.hash,defaults));showChart()}
  }
  $('loading').hidden=true;question();$('quiz').hidden=false;navigate();
  window.addEventListener('hashchange',navigate);
  window.matchMedia('(max-width:560px)').addEventListener('change',()=>{
    if(!quiz)refresh();else if(reveal)chart(data,reveal,()=>{});
  });
}
Promise.all(['food','presets'].map(async file=>{
  const res=await fetch('./'+file+'.json');if(!res.ok)throw Error(file);return res.json();
})).then(([data,config])=>start(data,config)).catch(e=>{
  console.error(e);$('loading').hidden=false;$('loading').textContent='The food data could not be loaded. Please reload or use the Statistics Canada links below.';
});
