'use strict';
(() => {
  const domains=[{id:'secure',title:'Secure architectures',weight:30},{id:'resilient',title:'Resilient architectures',weight:26},{id:'performance',title:'High-performing architectures',weight:24},{id:'cost',title:'Cost-optimized architectures',weight:20}];
  const pool=[...(window.COMMUNITY || []),...(window.MATERIAL?.questions || [])];
  const cards=window.MATERIAL?.cards || [];
  const get=id=>document.getElementById(id);
  const domainOf=id=>domains.find(d=>d.id===id);
  const savedKey='saa-practice-lab:results:v1';
  let state=null, deck=[], at=0, reveal=false, history=readHistory();

  function readHistory(){
    try { let v=JSON.parse(localStorage.getItem(savedKey)||'[]'); return Array.isArray(v)?v.filter(x=>x&&Number.isInteger(x.n)&&Number.isInteger(x.good)&&x.dom&&typeof x.dom==='object').slice(0,15):[]; }catch{return [];}
  }
  function saveHistory(result){
    history=[result,...history].slice(0,15);
    try{localStorage.setItem(savedKey,JSON.stringify(history));}catch{}
  }
  function el(tag, content, className){
    const node=document.createElement(tag); if(content!==undefined)node.textContent=content;if(className)node.className=className;return node;
  }
  function btn(label,fn,cl='secondary'){const b=el('button',label,cl);b.type='button';b.addEventListener('click',fn);return b;}
  function anchor(label,url){const a=el('a',label);a.href=url;return a;}
  function shuffled(list){
    const x=[...list];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;
  }
  function selectSet(n,selected,weighted){
    const eligible=pool.filter(q=>selected.includes(q.domain));
    if(n<1||n>eligible.length)return [];
    if(!weighted||selected.length===1)return shuffled(eligible).slice(0,n);
    const data=selected.map(id=>({id,weight:domainOf(id).weight,sample:shuffled(eligible.filter(q=>q.domain===id)),used:0}));
    const sum=data.reduce((a,d)=>a+d.weight,0);
    data.forEach(d=>d.target=n*d.weight/sum);
    let out=[];
    while(out.length<n){
      const available=data.filter(d=>d.used<d.sample.length);
      const max=Math.max(...available.map(d=>d.target-d.used));
      const d=shuffled(available.filter(d=>Math.abs(d.target-d.used-max)<1e-9))[0];
      out.push(d.sample[d.used++]);
    }
    return shuffled(out);
  }
  function selected(){return [...get('domains').querySelectorAll('input:checked')].map(i=>i.value);}
  function options(){
    let ids=selected(), count=pool.filter(q=>ids.includes(q.domain)).length;
    let radios=[...get('config').querySelectorAll('input[name=size]')];
    radios.forEach(i=>i.disabled=+i.value>count);
    if(radios.find(i=>i.checked)?.disabled && radios.some(i=>!i.disabled)){
      radios.filter(i=>!i.disabled).at(-1).checked=true;
    }
    get('start').disabled=count<15;
    get('weighted').disabled=ids.length<2;
    get('available').textContent=!ids.length?'Select at least one domain.':count+' questions available'+(ids.length===1?' in this domain.':' across these domains.');
  }
  function updateHistory(){
    const box=get('history');box.replaceChildren();
    if(!history.length){box.append(el('p','Finish a set to see your recent scores and weakest domain.','muted'));return;}
    const last=history[0];box.append(el('p','Last set: '+last.good+'/'+last.n+' correct.'));
    for(const d of domains){
      const a=history.slice(0,5).reduce((s,h)=>{const x=h.dom[d.id];return x?[s[0]+x.good,s[1]+x.n]:s;},[0,0]);
      if(!a[1])continue;
      const row=el('div',undefined,'history-row');row.append(el('span',d.title),el('strong',a[0]+'/'+a[1]));box.append(row);
    }
  }
  function showView(){
    const name=location.hash.slice(1),view=['practice','flashcards','resources'].includes(name)?name:'practice';
    document.querySelectorAll('.page').forEach(s=>s.hidden=s.id!==view);
    document.querySelectorAll('[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(view==='flashcards'&&!deck.length)resetDeck(false);
  }
  function begin(list,exam){
    if(!list.length)return;
    state={questions:list.map(q=>({...q,order:shuffled(q.choices.map((_,i)=>i))})),exam,idx:0,records:[],done:false};
    get('setup').hidden=true;get('session').hidden=false;question(true);
  }
  function scrollFocus(node){node.tabIndex=-1;node.focus({preventScroll:true});window.scrollTo(0,0);}
  function answerText(q,indices){return indices.map(i=>q.choices[i]).join(' · ');}
  function isCorrect(q,picks){return picks.length===q.answers.length&&q.answers.every(i=>picks.includes(i));}
  function reasonPanel(q,record){
    const good=record.good;
    const box=el('div',undefined,'feedback '+(good?'correct':'wrong'));
    box.append(el('b',record.picks.length?(good?'Correct':'Not quite'):'Skipped'));
    if(!good){box.append(el('p','Your answer: '+(answerText(q,record.picks)||'No answer selected.')));}
    box.append(el('p','Correct '+(q.answers.length>1?'answers: ':'answer: ')+answerText(q,q.answers)));
    if(q.why)box.append(el('p',q.why));
    if(q.reasons){
      const det=el('details'), list=el('ul');
      det.append(el('summary','Why each option fits or doesn’t').cloneNode(true));
      q.order.forEach((i,j)=>list.append(el('li',String.fromCharCode(65+j)+'. '+q.reasons[i])));
      det.append(list);box.append(det);
    }
    if(q.ref&&/^https:\/\/docs\.aws\.amazon\.com\//.test(q.ref))box.append(anchor('AWS documentation ↗',q.ref));
    else if(q.source==='community')box.append(anchor('Community bank · zghanw (MIT) ↗','https://github.com/zghanw/aws-solutions-architect-associate'));
    return box;
  }
  function question(moveFocus){
    const q=state.questions[state.idx],record=state.records[state.idx];
    const host=get('session'), pane=el('article',undefined,'panel question');host.replaceChildren(pane);
    const strip=el('div',undefined,'meta'), progress=el('progress');progress.max=state.questions.length;progress.value=state.idx+1;progress.setAttribute('aria-label','Question progress');
    strip.append(el('p',domainOf(q.domain).title+' · '+q.topic,'eyebrow'),el('span',(state.idx+1)+' / '+state.questions.length,'dot'));
    pane.append(strip,progress);
    const heading=el('h2',q.prompt.replace(/\s*\n+\s*/g,' '));pane.append(heading);
    const form=el('form'), field=el('fieldset'), options=el('div',undefined,'options');
    field.append(el('legend',q.answers.length>1?'Choose '+q.answers.length+' answers':'Choose one answer'));
    const inputs=q.order.map((i,j)=>{
      const l=el('label',undefined,'option'),input=el('input');input.type=q.answers.length>1?'checkbox':'radio';input.name='choice';input.value=i;
      l.append(input,el('span',String.fromCharCode(65+j)+'. '+q.choices[i]));
      if(record){input.disabled=true;input.checked=record.picks.includes(i);
        if(!state.exam){if(q.answers.includes(i))l.classList.add('correct');else if(input.checked)l.classList.add('wrong');}}
      options.append(l);return input;
    });
    field.append(options);form.append(field);pane.append(form);
    if(record&&!state.exam)pane.append(reasonPanel(q,record));
    const message=el('p',undefined,'error');message.setAttribute('aria-live','polite');message.hidden=true;
    pane.append(message);
    const actions=el('div',undefined,'actions'), left=el('div',undefined,'toolbar'), right=el('div',undefined,'toolbar');
    left.style.marginBottom='0';right.style.marginBottom='0';actions.append(left,right);pane.append(actions);
    if(record){
      right.append(btn(state.idx+1===state.questions.length?'See results →':'Next question →',next,'primary'));
    }else{
      const check=el('button',state.exam?(state.idx+1===state.questions.length?'Finish set →':'Save and next →'):'Check answer','primary');
      check.type='submit';check.setAttribute('form','answer-form');form.id='answer-form';
      form.addEventListener('submit',e=>{
        e.preventDefault();const picks=inputs.filter(i=>i.checked).map(i=>Number(i.value));
        if(picks.length!==q.answers.length){message.hidden=false;message.textContent='Choose '+q.answers.length+' '+(q.answers.length===1?'answer':'answers')+' before continuing.';return;}
        commit(picks);
      });
      right.append(btn('Skip',()=>commit([])),check);
    }
    left.append(btn('End set',()=>{if(confirm('End this set? Unanswered questions count as incorrect.')) finish();}));
    function commit(picks){state.records[state.idx]={picks,good:isCorrect(q,picks)};if(state.exam)next();else{question(false);get('session').querySelector('.actions .primary')?.focus();}}
    function next(){if(state.idx+1===state.questions.length)finish();else{state.idx++;question(true);}}
    if(moveFocus)scrollFocus(heading);
  }
  function finish(){
    if(!state||state.done)return;
    state.done=true;
    const data=state.questions.map((q,i)=>({q,record:state.records[i]||{picks:[],good:false}}));
    const good=data.filter(x=>x.record.good).length, n=data.length;
    const dom={};for(const {q,record} of data){dom[q.domain]??={n:0,good:0};dom[q.domain].n++;dom[q.domain].good+=Number(record.good);}
    saveHistory({good,n,dom,at:Date.now()});
    const panel=el('article',undefined,'summary panel'), heading=el('h2',good+'/'+n+' correct · '+Math.round(100*good/n)+'%');
    panel.append(el('p','PRACTICE RESULT','eyebrow'),heading,el('p','This is a raw practice score, not the AWS scaled exam score.','muted'));
    for(const d of domains){if(!dom[d.id])continue;const row=el('div',undefined,'score-row');row.append(el('span',d.title),el('strong',dom[d.id].good+'/'+dom[d.id].n));panel.append(row);}
    const wrong=data.filter(x=>!x.record.good);
    const tools=el('div',undefined,'actions');tools.style.marginTop='1rem';
    tools.append(btn('New practice set',home,'primary'));if(wrong.length)tools.append(btn('Retry missed questions',()=>begin(shuffled(wrong.map(x=>x.q)),false)));panel.append(tools);
    const title=el('h3','Answer review');panel.append(title);
    for(const {q,record} of [...wrong,...data.filter(x=>x.record.good)]){
      const d=el('details'); d.append(el('summary',(record.good?'Correct · ':record.picks.length?'Missed · ':'Skipped · ')+q.prompt.replace(/\n/g,' ')),reasonPanel(q,record));panel.append(d);
    }
    get('session').replaceChildren(panel);scrollFocus(heading);
  }
  function home(){state=null;get('session').hidden=true;get('setup').hidden=false;updateHistory();scrollFocus(get('practice-title'));}
  function resetDeck(mix){
    const val=get('flashDomain').value;deck=cards.filter(c=>val==='all'||c.domain===val);if(mix)deck=shuffled(deck);at=0;reveal=false;renderCard();
  }
  function renderCard(){
    const box=get('deck');box.replaceChildren();
    if(!deck.length){box.append(el('p','No cards in this domain.'));return;}
    const c=deck[at], face=el('article',undefined,'card'), status=el('p',(at+1)+' / '+deck.length,'dot');
    status.setAttribute('aria-live','polite');
    face.append(el('p',domainOf(c.domain).title+' · '+c.topic,'eyebrow'),el('h2',c.front));
    const answer=el('p',c.back,'card-answer');answer.id='card-answer';answer.hidden=!reveal;answer.setAttribute('aria-live','polite');face.append(answer);
    const top=el('div',undefined,'actions'), controls=el('div',undefined,'actions');top.append(status);
    const toggle=btn(reveal?'Hide answer':'Reveal answer',()=>{reveal=!reveal;answer.hidden=!reveal;toggle.textContent=reveal?'Hide answer':'Reveal answer';toggle.setAttribute('aria-expanded',String(reveal));},'primary');
    toggle.setAttribute('aria-controls','card-answer');toggle.setAttribute('aria-expanded',String(reveal));
    const move=delta=>{at=(at+delta+deck.length)%deck.length;reveal=false;renderCard();get('deck').querySelector(delta===1?'[data-next]':'[data-prev]')?.focus();};
    const prev=btn('← Previous',()=>move(-1)),next=btn('Next card →',()=>move(1));prev.dataset.prev='';next.dataset.next='';
    controls.append(prev,toggle,next);box.append(top,face,controls);
  }
  for(const d of domains){
    const l=el('label',undefined,'tile'), i=el('input');i.type='checkbox';i.value=d.id;i.checked=true;
    l.append(i,el('span',d.title),el('b',d.weight+'%'));get('domains').append(l);
  }
  get('flashDomain').append(new Option('All domains','all'));for(const d of domains)get('flashDomain').append(new Option(d.title,d.id));
  get('config').addEventListener('change',options);get('config').addEventListener('submit',e=>{
    e.preventDefault();const n=Number(new FormData(e.currentTarget).get('size'));
    begin(selectSet(n,selected(),get('weighted').checked),get('endReview').checked);
  });
  get('flashDomain').addEventListener('change',()=>resetDeck(false));
  get('shuffleCards').addEventListener('click',()=>resetDeck(true));
  get('bank-count').textContent=pool.length+' practice questions';
  get('card-count').textContent=cards.length+' flashcards';
  window.addEventListener('hashchange',showView);
  options();updateHistory();showView();
})();
