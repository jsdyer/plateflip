import {years,gamePair,drawPlate,matching,select,exportRows} from './model.mjs';
import {chart} from './chart.mjs';
import {showComparison,showFlip} from './comparison.mjs';
const $=id=>document.getElementById(id);
const button=(label,run)=>{
  const el=document.createElement('button');el.textContent=label;el.onclick=run;return el;
};
function start(data,presets){
  const {source,series}=data;
  const pairs=presets.pairs.map(p=>gamePair(p,series,source.end));
  const defaults=presets.examples[0].slice(1,3);
  let round=0,points=0,view='play',reveal=null,state=select(data,'',defaults);
  const initial=()=>select(data,'#start='+Math.max(source.start,source.end-presets.compareYears),pairs[0].ids);
  let comparison=initial(),editedFoods=false;
  const ids=()=>[state.a,state.b].filter(Boolean);
  const url=()=> '#'+new URLSearchParams(state);
  function route(hash){
    const dest=location.pathname+location.search+hash;
    if(hash!==location.hash) history.replaceState(null,'',dest);
  }
  function switchView(next){
    view=next;
    for(const [tab,panel] of [['play','quiz'],['compare','snapshot'],['explore','pick']]){
      $(tab).setAttribute('aria-pressed',String(tab===next));
      $(panel).hidden=tab!==next;
    }
    $('again').hidden=next!=='explore';
    $('graph').hidden=true;
  }
  let picking=false;
  const previous=new Map();
  function showQuiz(){
    switchView('play');
    if(reveal)chart(data,reveal,()=>{});
    route(picking?'#pick-a-plate':'#play');
  }
  function question(){
    const p=pairs[round];
    const draw=picking?drawPlate(p,series,source.end,previous.get(p)):null;
    if(draw)previous.set(p,draw.year);
    reveal=null;
    $('feedback').hidden=$('graph').hidden=true;$('tip').hidden=false;
    $('swap-game').hidden=round!==0;
    $('swap-game').textContent=picking?'Switch to Guess the year →':'Try Pick a plate · new years each game →';
    $('round').textContent=(round+1)+' of '+pairs.length+' · '+p.kind;
    $('tip').textContent=picking?'Choose the plate with more food available per person in Canada before losses.':
      'Pick the year a lasting lead began. Compare food available per person before losses, '+p.start+'–'+source.end+'.';
    $('score').textContent=points+' correct';
    const [a,b]=p.names.map(v=>v.toLowerCase());
    $('prompt').textContent=picking?'Which had more available per person in '+draw.year+'?':
      'When did '+a+' pass '+b+' and stay ahead?';
    const plates=p.names.map((label,i)=>{
      const el=picking?button('',()=>answer(i)):document.createElement('div');
      const img=new Image();img.src='./art/'+p.art[i]+'.svg';img.alt='';
      el.append(img,label);return el;
    });
    const vs=document.createElement('em');vs.textContent='vs';
    $('plates').replaceChildren(plates[0],vs,plates[1]);
    $('choices').replaceChildren(...(picking?[]:p.choices.map((year,i)=>button(year,()=>answer(i)))));
    function answer(index){
      if(reveal)return;
      const labels=picking?p.names:p.choices;
      const correct=picking?draw.winner:p.choices.indexOf(p.answer);
      const win=index===correct;
      if(win)points++;
      const last=round===pairs.length-1;
      $('score').textContent=points+' correct';
      const controls=picking?plates:[...$('choices').children];
      controls.forEach((btn,i)=>{
        btn.disabled=true;
        if(i===correct)btn.className='correct';
        else if(i===index)btn.className='wrong';
      });
      $('feedback').hidden=false;$('tip').hidden=true;$('swap-game').hidden=!last;
      $('message').textContent=(win?'You got it! ':'You chose '+labels[index]+'. The answer is ')+labels[correct]+'.'+(last?' Final score '+points+' / '+pairs.length+'.':'');
      showFlip(series,p,draw?.year);
      const year=draw?.year??p.answer;
      const start=year===p.start?year:year-1;
      const end=start+1;
      $('flip').textContent='Compare '+start+' & '+end;
      $('flip').onclick=()=>openComparison({...reveal,start,end});
      $('next').textContent=last?'Play again ↻':'Next pair →';
      reveal={a:p.ids[0],b:p.ids[1],start:p.start,end:source.end,year};
      chart(data,reveal,()=>{});
      $('next').focus({preventScroll:true});
      if($('graph').getBoundingClientRect().top>innerHeight-90)$(picking?'plates':'choices').scrollIntoView({block:'start'});
    }
  }
  function nextRound(index){
    round=index;if(!round)points=0;
    question();$('prompt').focus({preventScroll:true});$('quiz').scrollIntoView({block:'start'});
  }
  $('next').onclick=()=>nextRound((round+1)%pairs.length);
  $('swap-game').onclick=()=>{picking=!picking;nextRound(0);showQuiz()};
  const first=()=>series[state.a];
  function fillSelect(key,choices,current){
    const list=$(key);
    list.replaceChildren(...choices.map(([id,name])=>new Option(name,id)));
    list.value=current;
  }
  function dates(from,to,range){
    fillSelect(from,years(source.start,source.end-1).map(n=>[n,n]),range.start);
    fillSelect(to,years(range.start+1,source.end).map(n=>[n,n]),range.end);
  }
  const compareUrl=()=> '#compare&'+new URLSearchParams(comparison);
  function compare(next=comparison){
    switchView('compare');
    editedFoods=false;
    const {a,b,start,end}=next;
    comparison={a,b,start,end};
    dates('then','now',comparison);
    pairs.forEach(({ids},i)=>{
      $('menu').children[i].setAttribute('aria-pressed',String(ids[0]===a&&ids[1]===b));
    });
    showComparison(data,comparison,pairs);
    $('share').textContent='Copy link';$('shared').textContent='';
    route(compareUrl());
  }
  function openComparison(next,focus=true){
    compare(next);
    $('compare').scrollIntoView({block:'start'});
    if(focus)$('duration').focus({preventScroll:true});
  }
  for(const {ids,names,art} of pairs){
    const chip=button(names.join(' & '),()=>compare({...comparison,a:ids[0],b:ids[1]}));
    const img=new Image();img.src='./art/'+art[0]+'.svg';img.alt='';
    chip.prepend(img);$('menu').append(chip);
  }
  $('then').onchange=()=>{
    const start=+$('then').value;
    compare({...comparison,start,end:Math.max(start+1,comparison.end)});
  };
  $('now').onchange=()=>compare({...comparison,end:+$('now').value});
  $('compare').onclick=()=>{
    compare(view==='explore'&&editedFoods?state:comparison);
    if($('portions').getBoundingClientRect().bottom>innerHeight)$('compare').scrollIntoView({block:'start'});
  };
  $('compare-range').onclick=()=>openComparison(state);
  $('draw').onclick=()=>{explorer({...comparison,year:comparison.end});showChart()};
  $('other').onclick=()=>{explorer({...comparison,year:comparison.end});pickFoods()};
  // A deliberate change in the explorer can be compared using either entry point.
  $('pick').addEventListener('change',event=>{
    if(event.target.tagName==='SELECT')editedFoods=true;
  });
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
    dates('start','end',state);
    $('notice').textContent='';$('copy').textContent='Copy link';
    route(url());chart(data,state,()=>{route(url());$('copy').textContent='Copy link'});
  }
  function explorer(next=state){
    switchView('explore');state=next;$('query').value='';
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
  $('quick-picks').textContent='Quick picks · '+presets.examples.slice(0,2).map(([name])=>name).join(', ')+
    (presets.examples.length>2?' + '+(presets.examples.length-2)+' more':'');
  for(const [name,a,b,year] of presets.examples)$('examples').append(button(name,()=>{explorer({a,b,year,start:source.start,end:source.end});showChart()}));
  const showChart=()=>{$('graph').scrollIntoView({block:'start'});$('cursor').focus({preventScroll:true})};
  $('jump').onclick=showChart;
  function pickFoods(){$('pick').scrollIntoView({block:'start'});$('query').focus({preventScroll:true})}
  $('again').onclick=pickFoods;
  $('take').onclick=()=>{explorer({...reveal});pickFoods()};
  $('explore').onclick=()=>{
    explorer();
    if($('a').getBoundingClientRect().bottom>innerHeight)$('explore').scrollIntoView({block:'start'});
  };
  $('reset').onclick=()=>explorer(select(data,'',defaults));
  $('play').onclick=showQuiz;
  async function copy(hash,control,notice){
    route(hash);
    try{await navigator.clipboard.writeText(location.href);if(location.hash===hash)$(control).textContent='Copied!'}
    catch{$(notice).textContent='Copy the address from your browser to share this view.'}
  }
  $('copy').onclick=()=>copy(url(),'copy','notice');
  $('share').onclick=()=>copy(compareUrl(),'share','shared');
  $('csv').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([exportRows(data,ids(),state.start,state.end)],{type:'text/csv;charset=utf-8'}));
    a.download='plate-flip-'+ids().join('-')+'-'+state.start+'-'+state.end+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  function navigate(){
    if(location.hash==='#method'){$('method').open=true;$('method').scrollIntoView();return}
    if(location.hash==='#play'||location.hash==='#pick-a-plate'){
      const pick=location.hash==='#pick-a-plate';
      if(picking!==pick){picking=pick;round=points=0;question()}
      showQuiz();
    }
    else if(location.hash==='#compare')openComparison(initial(),false);
    else if(location.hash.startsWith('#compare&'))openComparison(select(data,location.hash,pairs[0].ids),false);
    else if(location.hash==='#explore')explorer(select(data,location.hash,defaults));
    else if(location.hash.startsWith('#a=')){explorer(select(data,location.hash,defaults));showChart()}
  }
  $('loading').hidden=true;question();$('quiz').hidden=false;navigate();
  window.addEventListener('hashchange',navigate);
  window.matchMedia('(max-width:560px)').addEventListener('change',()=>{
    if(view==='explore')refresh();else if(view==='play'&&reveal)chart(data,reveal,()=>{});
  });
}
Promise.all(['food','presets'].map(async file=>{
  const res=await fetch('./'+file+'.json');if(!res.ok)throw Error(file);return res.json();
})).then(([data,config])=>start(data,config)).catch(e=>{
  console.error(e);$('loading').hidden=false;$('loading').textContent='The food data could not be loaded. Please reload or use the Statistics Canada links below.';
});
