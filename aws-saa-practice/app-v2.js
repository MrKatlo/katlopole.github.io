'use strict';
(() => {
  const domains=[{id:'secure',title:'Secure architectures',weight:30},{id:'resilient',title:'Resilient architectures',weight:26},{id:'performance',title:'High-performing architectures',weight:24},{id:'cost',title:'Cost-optimized architectures',weight:20}];
  const official=window.AWS_DOCS;
  const pool=[...(window.COMMUNITY || []),...official.questions];
  const guideRoot='https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/';
  const domainLinks={secure:'solutions-architect-associate-03-domain1.html',resilient:'solutions-architect-associate-03-domain2.html',performance:'solutions-architect-associate-03-domain3.html',cost:'solutions-architect-associate-03-domain4.html'};
  const topicFor=q=>official.topics.find(t=>t.id===q.doc)||official.topics.find(t=>t.related.includes(q.id));
  const keyQuestions=new Map(pool.map(q=>[q.id,q]));
  const pace=120;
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
  function selectSet(n,selected,weighted,source="all"){
    const eligible=pool.filter(q=>selected.includes(q.domain)&&(source!=="docs"||q.source==="aws-docs"));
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
  function format(seconds){
    const secs=Math.max(0,Math.floor(seconds));
    const min=Math.floor(secs/60), second=String(secs%60).padStart(2,'0');
    return min+':'+second;
  }
  const timeSpent=start=>Math.max(0,Math.floor((Date.now()-start)/1000));
  const currentSize=()=>Number(get('config').querySelector('input[name=size]:checked')?.value||0);
  function options(){
    const ids=selected(), docs=get('sourceMode').value==='docs';
    const count=pool.filter(q=>ids.includes(q.domain)&&(!docs||q.source==='aws-docs')).length;
    get('custom-size')?.remove();
    let radios=[...get('config').querySelectorAll('input[name=size]')];
    radios.forEach(i=>{i.disabled=+i.value>count;i.closest('label').hidden=docs;});
    if(docs){
      const label=el('label');label.id='custom-size';
      const i=el('input');i.type='radio';i.name='size';i.value=count;i.checked=true;
      const copy=el('span');copy.append(el('b',String(count)),el('small','All matching docs questions'));
      label.append(i,copy);get('config').querySelector('.sizes').append(label);
    }else if(!radios.some(i=>i.checked&&!i.disabled)){
      const preferred=radios.find(i=>!i.disabled);if(preferred)preferred.checked=true;
    }
    get('start').disabled=!count||!currentSize();
    get('weighted').disabled=ids.length<2||docs;
    get('all-domains').textContent=ids.length===domains.length?'Clear all':'Select all';
    get('available').textContent=!ids.length?'Select at least one domain.':
      count+' available'+(get('timeMode').value==='paced'&&currentSize()?' · '+(currentSize()*2)+' min limit':'');
  }
  function updateHistory(){
    const box=get('history');box.replaceChildren();
    if(!history.length){box.append(el('p','Finish a set to save your score and see which topics need work.','muted'));return;}
    for(const item of history.slice(0,4)){
      const row=el('div',undefined,'history-row');
      const label=el('span',item.good+'/'+item.n+' correct'+(typeof item.total==='number'?' · '+format(item.total):''));
      row.append(label);
      if(Array.isArray(item.review)){
        const open=btn('Review',()=>{const data=unpack(item.review);if(!data.length)return;get('setup').hidden=true;get('session').hidden=false;renderResults(item,data);});
        open.setAttribute('aria-label','Review '+item.good+' of '+item.n+' correct on '+new Date(item.at).toLocaleString());row.append(open);
      }
      box.append(row);
    }
  }
  function unpack(review){
    return review.flatMap(({id,picks,order,sec,seen,num})=>{
      const q=keyQuestions.get(id);if(!q||!Array.isArray(picks)||!Array.isArray(order))return [];
      return [{q:{...q,order},record:{picks,good:isCorrect(q,picks),sec,seen},num}];
    });
  }
  function showView(){
    const name=location.hash.slice(1),view=['practice','flashcards','resources'].includes(name)?name:'practice';
    document.querySelectorAll('.page').forEach(s=>s.hidden=s.id!==view);
    document.querySelectorAll('[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(view==='flashcards'&&!deck.length)resetDeck(false);
  }
  let tickId;
  function begin(list,exam,timed=false){
    if(!list.length)return;
    clearInterval(tickId);
    const now=Date.now();
    state={questions:list.map(q=>({...q,order:shuffled(q.choices.map((_,i)=>i))})),exam,timed,started:now,qStart:now,deadline:timed?now+list.length*pace*1000:null,idx:0,records:[],done:false};
    get('setup').hidden=true;get('session').hidden=false;
    tickId=setInterval(renderTimer,250);
    question(true);
  }
  function renderTimer(){
    if(!state||state.done)return;
    const remaining=state.timed?Math.ceil((state.deadline-Date.now())/1000):null;
    if(state.timed&&remaining<=0){finish(true);return;}
    const setTime=get('set-time'), questionTime=get('question-time');
    const record=state.records[state.idx];
    if(setTime){
      setTime.textContent=format(state.timed?remaining:timeSpent(state.started));
      setTime.parentElement.classList.toggle('urgent',state.timed&&remaining<=60);
    }
    if(questionTime){
      const sec=record?.sec??timeSpent(state.qStart);
      questionTime.textContent=format(sec);
      questionTime.parentElement.classList.toggle('urgent',sec>pace);
    }
  }
  function timeBadge(label,id){
    const badge=el('span',label,'timer');badge.setAttribute('role','timer');badge.setAttribute('aria-live','off');
    const b=el('b','0:00');b.id=id;badge.append(b);return badge;
  }
  function scrollFocus(node){node.tabIndex=-1;node.focus({preventScroll:true});window.scrollTo(0,0);}
  function answerText(q,indices){return indices.map(i=>q.choices[i]).join(' · ');}
  function isCorrect(q,picks){return picks.length===q.answers.length&&q.answers.every(i=>picks.includes(i));}
  function reasonPanel(q,record){
    const good=record.good, topic=topicFor(q);
    const box=el('div',undefined,'feedback '+(good?'correct':'wrong'));
    box.append(el('b',record.picks.length?(good?'Correct':'Not quite'):(record.seen?'Skipped or unanswered':'Not reached')));
    const pair=el('div',undefined,'answer-pair');
    const response=el('p'), correct=el('p');
    response.append(el('strong','Your answer'),answerText(q,record.picks)||'No answer saved.');
    correct.append(el('strong',q.answers.length>1?'Correct answers':'Correct answer'),answerText(q,q.answers));
    pair.append(response,correct);box.append(pair);
    if(q.why)box.append(el('p',q.why));
    if(q.reasons){
      if(!good){
        const why=el('ul');
        const relevant=[...record.picks.filter(i=>!q.answers.includes(i)),...q.answers];
        for(const i of relevant)why.append(el('li',(q.answers.includes(i)?'Why it fits: ':'Why your choice falls short: ')+q.reasons[i]));
        box.append(why);
      }
      const det=el('details'), list=el('ul');
      det.append(el('summary','Compare every option'));
      q.order.forEach((i,j)=>list.append(el('li',String.fromCharCode(65+j)+'. '+q.reasons[i])));
      det.append(list);box.append(det);
    }
    if(!good||topic){
      const next=el('div',undefined,'next-study');
      next.append(el('b',good?'Read the source':'What to do next'));
      if(!good)next.append(el('p',topic?.tip||'Name the deciding constraint before looking at the answers. Then explain why the closest alternative fails that constraint.'+(q.reasons?' Use the option explanations above to check your reasoning.':'')));
      if(topic)next.append(anchor(topic.title+' · AWS docs ↗',topic.url));
      else if(q.ref?.startsWith('https://docs.aws.amazon.com/'))next.append(anchor('AWS documentation ↗',q.ref));
      else next.append(anchor(domainOf(q.domain).title+' · AWS exam guide ↗',guideRoot+domainLinks[q.domain]));
      box.append(next);
    }
    return box;
  }
  function question(moveFocus){
    const q=state.questions[state.idx],record=state.records[state.idx];
    const host=get('session'), pane=el('article',undefined,'panel question');host.replaceChildren(pane);
    const strip=el('div',undefined,'meta'), progress=el('progress');progress.max=state.questions.length;progress.value=state.idx+1;progress.setAttribute('aria-label','Question progress');
    const timers=el('div',undefined,'timer-group');
    timers.append(timeBadge('Question','question-time'),timeBadge(state.timed?'Set left':'Set elapsed','set-time'));
    strip.append(el('p',(state.idx+1)+' / '+state.questions.length+' · '+domainOf(q.domain).title,'eyebrow'),timers);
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
    function commit(picks){
      if(state.timed&&Date.now()>=state.deadline){finish(true);return;}
      state.records[state.idx]={picks,good:isCorrect(q,picks),sec:timeSpent(state.qStart),seen:true};if(state.exam)next();else{question(false);get('session').querySelector('.actions .primary')?.focus();}}
    function next(){
      if(state.timed&&Date.now()>=state.deadline){finish(true);return;}
      if(state.idx+1===state.questions.length)finish();else{state.idx++;state.qStart=Date.now();question(true);}
    }
    if(moveFocus)scrollFocus(heading);
    renderTimer();
  }
  function finish(expired=false){
    if(!state||state.done)return;
    state.done=true;clearInterval(tickId);
    const total=state.timed?Math.min(timeSpent(state.started),state.questions.length*pace):timeSpent(state.started);
    const data=state.questions.map((q,i)=>({q,num:i+1,record:state.records[i]||{picks:[],good:false,sec:i===state.idx?Math.min(total,timeSpent(state.qStart)):0,seen:i===state.idx}}));
    const good=data.filter(x=>x.record.good).length, n=data.length;
    const dom={};for(const {q,record} of data){dom[q.domain]??={n:0,good:0};dom[q.domain].n++;dom[q.domain].good+=Number(record.good);}
    const result={good,n,dom,at:Date.now(),total,expired,timed:state.timed,review:data.map(({q,num,record})=>({id:q.id,order:q.order,num,picks:record.picks,sec:record.sec,seen:record.seen}))};
    saveHistory(result);
    renderResults(result,data);
  }
  function renderResults(result,data){
    const {good,n,dom,total,expired,timed}=result;
    const wrong=data.filter(x=>!x.record.good),slow=data.filter(x=>x.record.seen&&x.record.sec>pace).sort((a,b)=>b.record.sec-a.record.sec);
    const answered=data.filter(x=>x.record.picks.length).length;
    const panel=el('article',undefined,'summary'), top=el('div',undefined,'panel');
    const heading=el('h2',good+' / '+n+' correct','score');
    const meta=[Math.round(100*good/n)+'%',format(total)+' total',answered+' answered'];
    const seen=data.filter(x=>x.record.seen);
    if(seen.length)meta.push(format(seen.reduce((a,x)=>a+x.record.sec,0)/seen.length)+' avg. per question seen');
    top.append(el('p',expired?'TIME EXPIRED':'PRACTICE RESULT','eyebrow'),heading,el('p',meta.join(' · '),'result-meta'),el('p',expired?'Only answers submitted before the clock ran out were saved.':timed?'Timed at 2:00 per question across the set. This is a raw practice score.':'This is a raw practice score, not the AWS scaled exam score.','muted tiny'));
    for(const d of domains){
      if(!dom[d.id])continue;
      const row=el('div',undefined,'score-row'), bar=el('progress');
      bar.max=dom[d.id].n;bar.value=dom[d.id].good;bar.setAttribute('aria-label',d.title+' score');
      row.append(el('span',d.title),bar,el('strong',dom[d.id].good+'/'+dom[d.id].n));top.append(row);
    }
    const actions=el('div',undefined,'actions');
    actions.style.marginTop='.75rem';
    actions.append(btn('New practice set',()=>home(),'primary'));
    if(wrong.length)actions.append(btn('Retry missed ('+wrong.length+')',()=>begin(shuffled(wrong.map(x=>x.q)),false,false)));
    top.append(actions);panel.append(top);
    if(wrong.length){
      const next=el('section',undefined,'panel'), ranked=domains.filter(d=>dom[d.id]&&dom[d.id].good<dom[d.id].n).sort((a,b)=>(dom[b.id].n-dom[b.id].good)-(dom[a.id].n-dom[a.id].good)||(dom[a.id].good/dom[a.id].n)-(dom[b.id].good/dom[b.id].n)), weakest=ranked[0];
      const counts=new Map();
      for(const {q} of wrong){const topic=topicFor(q);if(topic)counts.set(topic,(counts.get(topic)||0)+1);}
      next.append(el('p','YOUR NEXT STUDY STEP','eyebrow'),el('h2','Start with '+weakest.title.toLowerCase()),el('p','Read the suggested pages, then retry the missed questions or start a fresh 15-question drill.','muted compact'));
      const list=el('ul');
      for(const [topic,c] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,3)){
        const li=el('li');li.append(anchor(topic.title+' ↗',topic.url),' · '+c+' to revisit');list.append(li);
      }
      if(!counts.size){const li=el('li');li.append(anchor('Review this domain in the AWS exam guide ↗',guideRoot+domainLinks[weakest.id]));list.append(li);}
      next.append(list,btn('Drill this domain (15)',()=>begin(selectSet(15,[weakest.id],true),false,false)));
      panel.append(next);
    }
    const review=el('section',undefined,'panel');
    review.append(el('h2','Answer review'));
    const tabs=el('div',undefined,'review-tabs'), body=el('div');
    const filters=[['Missed',wrong],['All questions',data],['Over 2:00',slow]];
    const buttons=filters.map(([title,list],index)=>btn(title+' ('+list.length+')',()=>filter(index)));
    tabs.append(...buttons);review.append(tabs,body);panel.append(review);
    function filter(index){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      body.replaceChildren();
      const items=filters[index][1];
      if(!items.length){body.append(el('p',index===0?'Nothing missed in this set.':'No question took more than two minutes.','muted'));return;}
      for(const {q,record,num} of items){
        const d=el('details',undefined,'result-item'), summary=el('summary'), prompt=q.prompt.replace(/\s*\n+\s*/g,' ');
        const status=record.good?'Correct':record.picks.length?'Missed':record.seen?'Skipped':'Not reached';
        summary.append(el('span',status,'tag'+(record.good?'':' missed')),el('span','#'+num+(record.seen?' · '+format(record.sec):''),'dot'),document.createTextNode(prompt.length>140?prompt.slice(0,137)+'…':prompt));
        d.append(summary,el('p',prompt),reasonPanel(q,record));body.append(d);
      }
    }
    filter(wrong.length?0:1);
    get('session').replaceChildren(panel);scrollFocus(heading);
  }
  function home(){clearInterval(tickId);state=null;get('session').hidden=true;get('setup').hidden=false;updateHistory();scrollFocus(get('practice-title'));}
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
  get('all-domains').addEventListener('click',()=>{
    const checked=selected().length!==domains.length;
    get('domains').querySelectorAll('input').forEach(i=>i.checked=checked);options();
  });
  get('config').addEventListener('change',options);get('config').addEventListener('submit',e=>{
    e.preventDefault();
    begin(selectSet(currentSize(),selected(),get('weighted').checked,get('sourceMode').value),get('endReview').checked,get('timeMode').value==='paced');
  });
  const docsHost=get('doc-guide');
  for(const domain of domains){
    const section=el('details',undefined,'panel');section.open=true;
    section.append(el('summary',domain.title+' · '+domain.weight+'%'));
    const grid=el('div',undefined,'doc-grid');
    for(const t of official.topics.filter(t=>t.domain===domain.id)){
      const item=el('article');
      item.append(anchor(t.title+' ↗',t.url),el('p',t.tip,'muted'));grid.append(item);
    }
    section.append(grid);docsHost.append(section);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderTimer();});
  get('flashDomain').addEventListener('change',()=>resetDeck(false));
  get('shuffleCards').addEventListener('click',()=>resetDeck(true));
  get('bank-count').textContent=pool.length+' practice questions';
  get('card-count').textContent=cards.length+' flashcards';
  window.addEventListener('hashchange',showView);
  options();updateHistory();showView();
})();
