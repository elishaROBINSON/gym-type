const $ = id => document.getElementById(id);
let problems = [], current, target = '', previous = '', mistakes = 0, busy = false, timeout;
let stored; try {stored = JSON.parse(localStorage.getItem('pythonloop-v1'));} catch {}
const progress = stored && stored.items ? stored : {items:{}, history:[], total:0, seconds:0};
let session = {solved:0, chars:0, errors:0, seconds:0, started:false};
const input = $('input');
function persist(){try{localStorage.setItem('pythonloop-v1',JSON.stringify(progress));}catch{}}
function filtered(){return problems.filter(p => ($('topic').value === 'All patterns' || p.topic === $('topic').value) && ($('level').value === 'All levels' || p.level === $('level').value));}
function setFeedback(message, state=''){$('feedback').textContent=message;$('feedback').className=state;}
const dailyWordGoal = 10_000;
const dailyWordsKey = 'gymtype-daily-words-v1';
const wordNumber = new Intl.NumberFormat('en-US');
let dailyWords;
let attemptWordEnds = [];
let countedAttemptWords = 0;

function syncDailyWords(increment = 0) {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
  if (dailyWords?.day !== day) dailyWords = { day, count: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(dailyWordsKey));
    if (saved?.day === day && Number.isSafeInteger(saved.count) && saved.count >= 0) {
      dailyWords.count = Math.max(dailyWords.count, saved.count);
    }
  } catch {}
  if (increment > 0) {
    dailyWords.count += increment;
    try { localStorage.setItem(dailyWordsKey, JSON.stringify(dailyWords)); } catch {}
  }
  const label = wordNumber.format(dailyWords.count) + ' / ' + wordNumber.format(dailyWordGoal) + ' words today';
  const counter = $('dailyWords');
  if (counter.textContent !== label) counter.textContent = label;
}

function countAttemptWords(correctLength, creditWords) {
  const before = countedAttemptWords;
  while (countedAttemptWords < attemptWordEnds.length && attemptWordEnds[countedAttemptWords] <= correctLength) {
    countedAttemptWords++;
  }
  if (creditWords && countedAttemptWords > before) syncDailyWords(countedAttemptWords - before);
}

syncDailyWords();
setInterval(syncDailyWords, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncDailyWords(); });
window.addEventListener('storage', event => { if (event.key === dailyWordsKey) syncDailyWords(); });

let lastCompletedDrillId;
let attemptStarted = false;
let attemptErrored = false;
let attemptRecovered = false;
let nextMilestone = 25;

function practiceSignal(event, properties = {}) {
  window.dispatchEvent(new CustomEvent('gymtype:practice-action', {
    detail: { event, properties: { drill_id: current?.id, topic: current?.topic, difficulty: current?.level, ...properties } },
  }));
}

function openProblem(problem, focus=true, reason='opened'){
  const previousDrill = current?.id;
  attemptStarted = false;
  attemptErrored = false;
  attemptRecovered = false;
  nextMilestone = 25;
  for(const id of ['topic','level','order'])$(id).dispatchEvent(new Event('ui:sync'));
  clearTimeout(timeout); current=problem; target=problem.code; previous=''; mistakes=0; busy=false; input.readOnly=false; input.value='';
  attemptWordEnds = [...target.matchAll(/\S+/g)]
    .filter(match => /[\p{L}\p{N}_]/u.test(match[0]))
    .map(match => match.index + match[0].length);
  countedAttemptWords = 0;
  $('title').textContent=problem.title; $('prompt').textContent=problem.prompt; $('problemTopic').textContent=problem.topic;
  $('difficulty').textContent=problem.level; $('difficulty').className='badge '+problem.level.toLowerCase();
  $('example').textContent=problem.example;
  $('exampleSteps').replaceChildren(...problem.exampleSteps.map(step=>{
    const item=document.createElement('li');
    item.textContent=step;
    return item;
  }));
  $('time').textContent=problem.time; $('space').textContent=problem.space;
  $('explain').textContent=problem.explain; $('explanation').open=false; $('tested').textContent=problem.testCount+' example & edge-case tests passed';
  const lines=target.split('\n').length; $('numbers').textContent=Array.from({length:lines},(_,i)=>i+1).join('\n');
  input.style.height=lines*parseFloat(getComputedStyle(input).lineHeight)+'px'; $('next').textContent='skip problem';
  $('practiceHandoff').textContent = 'Type the highlighted character to begin.';
  setFeedback('Ready'); paint(); updatePosition();
  $('editorShell').scrollTop=0; $('editorShell').scrollLeft=0; if(focus)input.focus({preventScroll:true});
  practiceSignal('practice_drill_opened', { reason, previous_drill_id: previousDrill });
}
function paint(follow=true){
  if(!current)return;
  const value=input.value, start=input.selectionStart, end=input.selectionEnd;
  const caretPosition=input.selectionDirection==='backward'?start:end;
  const frag=document.createDocumentFragment();
  const display=value+target.slice(value.length);
  for(let i=0;i<=display.length;i++){
    if(i===caretPosition){const caret=document.createElement('span');caret.className='typing-caret';caret.setAttribute('aria-hidden','true');frag.append(caret);}
    if(i===display.length)break;
    const span=document.createElement('span');span.textContent=display[i];
    span.className=i<value.length?(value[i]===target[i]?'ok':'bad'):'ghost';
    if(i>=start&&i<end)span.classList.add('selected-code');
    frag.append(span);
  }
  $('code').replaceChildren(frag);
  const lineHeight=parseFloat(getComputedStyle(input).lineHeight);
  const lines=Math.max(display.split('\n').length,value.split('\n').length);
  input.style.height=lines*lineHeight+'px';
  $('numbers').textContent=Array.from({length:lines},(_,i)=>i+1).join('\n');
  if(follow){
    const activeLine=value.slice(0,caretPosition).split('\n').length-1;
    $('editorShell').scrollTop=Math.max(0,(activeLine-2)*lineHeight);
    const caret=$('code').querySelector('.typing-caret');
    if(caret){const shell=$('editorShell');const x=caret.offsetLeft;if(x<shell.scrollLeft+35||x>shell.scrollLeft+shell.clientWidth-60)shell.scrollLeft=Math.max(0,x-shell.clientWidth/2);}
  }
  const correct=[...value].reduce((sum,c,i)=>sum+(c===target[i]?1:0),0);
  const pct=Math.round(Math.min(correct,target.length)/target.length*100);$('percent').textContent=pct+'%';$('fill').style.width=pct+'%';
}
function syncCaret(){if(document.activeElement===input)paint(false);}
// The transparent textarea is an input layer, not a second scroll container.
// Route wheel/trackpad movement to the shared code-and-line-number viewport.
const editorViewport=$('editorShell');
editorViewport.addEventListener('wheel',event=>{
  if(event.ctrlKey)return;
  const unit=event.deltaMode===1?(parseFloat(getComputedStyle(input).lineHeight)||40):event.deltaMode===2?editorViewport.clientHeight:1;
  let dx=event.deltaX*unit,dy=event.deltaY*unit;
  if(event.shiftKey&&!dx){dx=dy;dy=0;}
  const top=editorViewport.scrollTop,left=editorViewport.scrollLeft;
  const nextTop=Math.max(0,Math.min(editorViewport.scrollHeight-editorViewport.clientHeight,top+dy));
  const nextLeft=Math.max(0,Math.min(editorViewport.scrollWidth-editorViewport.clientWidth,left+dx));
  if(nextTop!==top||nextLeft!==left){
    event.preventDefault();editorViewport.scrollTop=nextTop;editorViewport.scrollLeft=nextLeft;
  }
},{passive:false});
input.addEventListener('click',syncCaret);
input.addEventListener('select',syncCaret);
input.addEventListener('keyup',event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))paint();});
document.addEventListener('selectionchange',syncCaret);
input.addEventListener('focus',()=>{$('codeArea').classList.add('focused');syncCaret();});
input.addEventListener('blur',()=>{$('codeArea').classList.remove('focused');});

function updateStats(){
  $('sessionSolved').replaceChildren(document.createTextNode(session.solved),Object.assign(document.createElement('span'),{textContent:session.solved===1?' problem':' problems'}));
  $('accuracy').textContent=(session.chars?Math.round((session.chars-session.errors)/session.chars*100):100)+'% accuracy';
  $('timer').textContent=String(Math.floor(session.seconds/60)).padStart(2,'0')+':'+String(session.seconds%60).padStart(2,'0');
}
function updatePosition(){const list=filtered();const i=list.findIndex(p=>p.id===current.id);$('position').textContent=(i>=0?'problem '+(i+1)+' of '+list.length:current.topic)+' · Python 3';}
function changed(count=true, creditWords=true){
  if(busy)return;
  const value=input.value;
  if(count){const m=TypingEngine.measure(previous,value,target);session.chars+=m.chars;session.errors+=m.errors;mistakes+=m.errors;}
  previous=value; if(value)session.started=true; paint();updateStats();
  const mismatch=TypingEngine.mismatch(value,target);
  countAttemptWords(mismatch < 0 ? value.length : mismatch, creditWords);
  if (value && !attemptStarted) {
    attemptStarted = true;
    $('practiceHandoff').textContent = 'Match the highlighted solution.';
    practiceSignal('practice_typing_started', { is_repeat_drill: Boolean(lastCompletedDrillId && current.id !== lastCompletedDrillId) });
  }
  if (mismatch >= 0 && !attemptErrored) {
    attemptErrored = true;
    practiceSignal('practice_typing_error');
  } else if (value && mismatch < 0 && attemptErrored && !attemptRecovered) {
    attemptRecovered = true;
    practiceSignal('practice_typing_recovered');
  }
  if (mismatch < 0 && value !== target) {
    const percent = Math.floor(100 * value.length / target.length);
    const milestone = Math.min(75, Math.floor(percent / 25) * 25);
    if (milestone >= nextMilestone) {
      practiceSignal('practice_typing_progress', { milestone });
      nextMilestone = milestone + 25;
    }
  }
  if(value===target){complete();return;}
  if(mismatch>=0){const line=target.slice(0,mismatch).split('\n').length;setFeedback('Typo on line '+line+' — move the caret to edit or backspace','bad');}
  else if(value.length){setFeedback('Looking good. Keep your rhythm.');}
  else setFeedback('Type the highlighted character to begin');
}
function complete(){
  busy=true;input.readOnly=true;session.solved++; progress.total++;
  const item=progress.items[current.id] ||= {completions:0,clean:0,errors:0};item.completions++;item.errors+=mistakes;if(!mistakes)item.clean++;
  progress.history.unshift({id:current.id,title:current.title,clean:!mistakes,date:new Date().toISOString()});progress.history=progress.history.slice(0,30);persist();
  updateStats();$('next').textContent='next problem';
  window.dispatchEvent(new CustomEvent('gymtype:drill-completed',{detail:{sessionCompletions:session.solved}}));
  lastCompletedDrillId = current.id;
  practiceSignal('practice_drill_finished', { had_errors: mistakes > 0 });
  setFeedback(mistakes?'✓ Solution complete — well corrected':'✓ Solution complete — clean typing','good');
  const completedTitle=current.title;
  if ($('autoNext').checked) {
    next('auto_advance');
    const advanceHint = current.title === completedTitle
      ? 'Type the highlighted character to begin.'
      : 'Next: ' + current.title + '. Type the highlighted character to begin.';
    $('practiceHandoff').textContent = 'Completed: ' + completedTitle + '. ' + advanceHint;
  } else {
    $('practiceHandoff').textContent = 'Completed: ' + completedTitle + '. Press Enter or choose next problem.';
  }
}
function next(reason = busy ? 'advance' : 'skip'){
  let list=filtered();if(!list.length){setFeedback('No problems at this level. Choose another filter.');return;}
  const candidates=list.filter(p=>p.id!==current?.id);const options=candidates.length?candidates:list;
  let chosen;
  if($('order').value==='shuffle')chosen=options[Math.floor(Math.random()*options.length)];
  else if($('order').value==='weak')chosen=[...options].sort((a,b)=>{
    const pa=progress.items[a.id],pb=progress.items[b.id];
    return ((pb?.errors||0)/(1+(pb?.clean||0)))-((pa?.errors||0)/(1+(pa?.clean||0))) || (pa?.completions||0)-(pb?.completions||0);
  })[0];
  else chosen=list[(list.findIndex(p=>p.id===current?.id)+1)%list.length];
  openProblem(chosen, true, reason);
}
input.addEventListener('input',event=>{
  if(!busy&&event.inputType==='insertText'&&!event.isComposing&&event.data?.length===1)window.dispatchEvent(new Event('pythonloop:typed'));
  const pastedOrDropped = ['insertFromPaste', 'insertFromPasteAsQuotation', 'insertFromDrop'].includes(event.inputType);
  changed(true, !pastedOrDropped);
});
input.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();openProblem(current, true, 'restart');return;}
  if(busy){if(event.key==='Enter'){event.preventDefault();next();}return;}
  if(event.key==='Tab'){
    event.preventDefault();input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end');changed();
  }
  if(event.key==='Enter'){
    event.preventDefault();window.dispatchEvent(new Event('pythonloop:typed'));const pos=input.selectionStart;const indent=$('autoIndent').checked&&target[pos]==='\n'?TypingEngine.indent(target,pos):'';
    input.setRangeText('\n'+indent,pos,input.selectionEnd,'end');
    // Newline is typed; indentation is supplied by the editor and excluded from accuracy.
    const m=TypingEngine.measure(previous,input.value,target);session.chars+=1;const error=target[pos]!=='\n'?1:0;session.errors+=error;mistakes+=error;changed(false);

  }
});
$('restartProblem').onclick=()=>openProblem(current, true, 'restart');
$('next').onclick=()=>next();
$('autoNext').onchange=()=>{if(!$('autoNext').checked)clearTimeout(timeout);};
$('resetSession').onclick=()=>{session={solved:0,chars:0,errors:0,seconds:0,started:false};updateStats();openProblem(filtered()[0]||problems[0], true, 'reset_session');};
for(const id of ['topic','level'])$(id).onchange=()=>{
  const list=filtered();if(list.length)openProblem(list[0], true, 'filter_change');else{ $('level').value='All levels';openProblem(filtered()[0], true, 'filter_change');setFeedback('No problems at that level; showing all levels.');}
};
$('order').onchange=()=>next('order_change');
function show(view){
  const previousView = ['practice','library','progress'].find(id => !$(id+'View').hidden);
  if (view !== previousView) practiceSignal('practice_view_changed', { from_view: previousView, to_view: view });
  clearTimeout(timeout);
  for(const id of ['practice','library','progress']){$(id+'View').hidden=id!==view;$(id+'Tab').classList.toggle('selected',id===view);$(id+'Tab').setAttribute('aria-selected',String(id===view));$(id+'Tab').tabIndex=id===view?0:-1;}
  if(view==='practice'){if(busy)setFeedback('✓ Complete — select next problem to continue','good');else input.focus({preventScroll:true});}
  if(view==='library')renderLibrary();if(view==='progress')renderProgress();
}
for(const name of ['practice','library','progress']){
  $(name+'Tab').onclick=()=>show(name);
  $(name+'Tab').onkeydown=event=>{
    const names=['practice','library','progress'];let index=names.indexOf(name);
    if(event.key==='ArrowRight')index=(index+1)%3;
    else if(event.key==='ArrowLeft')index=(index+2)%3;
    else if(event.key==='Home')index=0;
    else if(event.key==='End')index=2;
    else return;
    event.preventDefault();show(names[index]);$(names[index]+'Tab').focus();
  };
}
function renderLibrary(){
  const root=$('library');root.replaceChildren();
  const search=$('librarySearch').value.trim().toLowerCase();
  const selectedTopic=$('libraryTopic').value,selectedLevel=$('libraryLevel').value;
  const matches=problems.filter(problem=>problem.title.toLowerCase().includes(search)
    && (!selectedTopic||problem.topic===selectedTopic)
    && (!selectedLevel||problem.level===selectedLevel));
  $('libraryResults').textContent=matches.length
    ? matches.length+' of '+problems.length+' problems'
    : 'No matching problems. Try another title or reset a filter.';
  for(const topic of [...new Set(matches.map(p=>p.topic))]){
    const heading=document.createElement('h2');heading.className='topic-heading';heading.textContent=topic;root.append(heading);
    for(const p of matches.filter(p=>p.topic===topic)){
      const row=document.createElement('div');row.className='problem-row';
      const title=document.createElement('strong');title.textContent=p.title;
      const level=document.createElement('span');level.textContent=p.level;
      const status=document.createElement('span');status.textContent=progress.items[p.id]?.completions?'practised '+progress.items[p.id].completions+'×':'not yet';
      const button=document.createElement('button');button.textContent='practice';button.setAttribute('aria-label','Practice '+p.title);button.onclick=()=>{$('topic').value='All patterns';$('level').value='All levels';show('practice');openProblem(p, true, 'library');window.scrollTo({top:0,behavior:'smooth'});};row.append(title,level,status,button);root.append(row);
    }
  }
}
$('librarySearch').addEventListener('input',renderLibrary);
for(const id of ['libraryTopic','libraryLevel'])$(id).addEventListener('change',renderLibrary);
function renderProgress(){
  const root=$('progressStats');root.replaceChildren();root.className='progress-totals';
  const practiced=problems.filter(p=>progress.items[p.id]?.completions).length;
  for(const [v,label]of [[progress.total,'solutions completed'],[practiced+'/'+problems.length,'problems practised'],[Math.floor(progress.seconds/60),'practice minutes']]){
    const div=document.createElement('div');const strong=document.createElement('strong');strong.textContent=v;const span=document.createElement('span');span.textContent=label;div.append(strong,span);root.append(div);
  }
  $('progressTopics').replaceChildren();
  for(const topic of [...new Set(problems.map(p=>p.topic))]){
    const rows=problems.filter(p=>p.topic===topic),done=rows.filter(p=>progress.items[p.id]?.completions).length,clean=rows.filter(p=>progress.items[p.id]?.clean).length;
    const div=document.createElement('div');div.className='progress-row';const name=document.createElement('span');name.textContent=topic;const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('span');fill.style.width=100*done/rows.length+'%';bar.append(fill);const count=document.createElement('span');count.textContent=done+'/'+rows.length+' practised · '+clean+' clean';div.append(name,bar,count);$('progressTopics').append(div);
  }
  $('history').replaceChildren();if(!progress.history.length)$('history').textContent='Your first solution starts here.';
  for(const h of progress.history.slice(0,12)){const div=document.createElement('div');div.className='history-row';const title=document.createElement('strong');title.textContent=h.title;const date=document.createElement('span');date.textContent=(h.clean?'clean':'corrected')+' · '+new Date(h.date).toLocaleDateString();div.append(title,date);$('history').append(div);}
}
function setTheme(light){
  document.body.classList.toggle('light',light);
  $('theme').setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
  $('theme').setAttribute('aria-pressed',String(light));
  window.dispatchEvent(new Event('pythonloop:theme'));
}
$('theme').onclick=()=>{const light=!document.body.classList.contains('light');setTheme(light);try{localStorage.setItem('pythonloop-theme',light?'light':'dark');}catch{}};
try{setTheme(localStorage.getItem('pythonloop-theme')==='light');}catch{setTheme(false);}
setInterval(()=>{if(session.started&&!busy&&!document.hidden&&!$('practiceView').hidden){session.seconds++;progress.seconds++;updateStats();persist();}},1000);
fetch('problems.json').then(r=>{if(!r.ok)throw Error('load');return r.json();}).then(data=>{
  problems=data;
  $('libraryCount').textContent=problems.length;
  $('libraryDescription').textContent=problems.length+' practice problems.';
  $('footerCount').textContent=problems.length+' problems';
  for(const topic of [...new Set(problems.map(p=>p.topic))]){const option=document.createElement('option');option.textContent=topic;$('topic').append(option);$('libraryTopic').append(option.cloneNode(true));}openProblem(problems[0],!$('practiceView').hidden);updateStats();if(!$('libraryView').hidden)renderLibrary();
}).catch(()=>{$('practiceView').hidden=true;$('error').hidden=false;});
function setMotion(paused){document.body.classList.toggle('motion-paused',paused);$('motion').textContent=paused?'motion off':'motion on';$('motion').setAttribute('aria-pressed',String(paused));$('motion').setAttribute('aria-label',paused?'Resume background animation':'Pause background animation');}
$('motion').onclick=()=>{const paused=!document.body.classList.contains('motion-paused');setMotion(paused);try{localStorage.setItem('pythonloop-motion',paused?'paused':'on');}catch{}};
try{setMotion(localStorage.getItem('pythonloop-motion')==='paused');}catch{}
