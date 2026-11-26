const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const errors=[];const dom=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:'https://pythonloop.test',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;
 w.addEventListener('error',e=>errors.push(e.error));
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLElement.prototype.hasPointerCapture=()=>false;w.HTMLElement.prototype.setPointerCapture=()=>{};w.HTMLElement.prototype.releasePointerCapture=()=>{};
 w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},drawImage(){},save(){},restore(){},translate(){},scale(){}});
 w.requestAnimationFrame=callback=>{w.nextFrame=callback;return 0;};
 w.Image=class{constructor(){this.naturalWidth=576;this.naturalHeight=324;}decode(){return Promise.resolve();}};
 w.fetch=async path=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('dist/'+path,'utf8'))});
 for(const name of ['ui','pace','field-character','landscape','engine','app'])require('node:vm').runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),dom.getInternalVMContext());
 const tick=()=>new Promise(r=>setTimeout(r,35));await tick();
 assert.equal(d.querySelectorAll('.toolbar [role=combobox]').length,3);
 assert.equal(d.querySelector('#error').hidden,true);
 const canvas=d.querySelector('#landscapeCanvas');
 let frameTime=1000;const render=()=>{frameTime+=100;w.nextFrame(frameTime);};
 render();assert.equal(canvas.dataset.theme,'dark');assert.equal(canvas.dataset.scene,'moon');
 const entries=JSON.parse(fs.readFileSync('dist/scenes.json','utf8'));
 for(let i=0;i<5;i++){d.querySelector('#landscapeScene').click();render();assert.equal(entries.find(s=>s.id===canvas.dataset.scene).theme,'dark');}
 assert.equal(d.querySelector('.landscape-shade'),null);
 assert.equal(d.querySelector('#topic').options.length,11);
 d.querySelector('#libraryTab').click();assert.equal(d.querySelector('#libraryView').hidden,false);
 d.querySelector('#libraryTab').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
 assert.equal(d.querySelector('#progressTab').getAttribute('aria-selected'),'true');
 d.querySelector('#practiceTab').click();
 d.querySelector('#theme').click();assert.equal(d.body.classList.contains('light'),true);
 render();assert.equal(canvas.dataset.theme,'light');assert.equal(canvas.dataset.scene,'nature');assert.equal(canvas.dataset.sceneCount,'4');
 for(let i=0;i<5;i++){d.querySelector('#landscapeScene').click();render();assert.equal(entries.find(s=>s.id===canvas.dataset.scene).theme,'light');}
 assert.equal(w.localStorage.getItem('pythonloop-theme'),'light');
 d.querySelector('#motion').click();assert.equal(d.body.classList.contains('motion-paused'),true);
 const sceneButton=d.querySelector('#landscapeScene');let scene=sceneButton.textContent;sceneButton.click();assert.notEqual(sceneButton.textContent,scene);
 // Updating native filter values must update the visible shadcn trigger too.
 const topic=d.querySelector('#topic');topic.value='Searching';topic.dispatchEvent(new w.Event('change',{bubbles:true}));await tick();
 assert.equal(d.querySelector('.toolbar [aria-label=Topic][role=combobox]').textContent,'Searching');
 assert.equal(d.querySelector('#problemTopic').textContent,'Searching');
 const oldTitle=d.querySelector('#title').textContent;d.querySelector('#next').click();assert.notEqual(d.querySelector('#title').textContent,oldTitle);
 // Open the real Radix dropdown and choose a difficulty via its option.
 const difficulty=d.querySelector('.toolbar [aria-label=Difficulty][role=combobox]');
 difficulty.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));await tick();
 const medium=Array.from(d.querySelectorAll('[role=option]')).find(e=>e.textContent==='Medium');assert.ok(medium,'Radix menu opens with keyboard');
 medium.click();await tick();assert.equal(d.querySelector('#level').value,'Medium');
 assert.equal(d.querySelector('#difficulty').textContent,'Medium');
 assert.equal(d.querySelector('.toolbar [aria-label=Difficulty][role=combobox]').getAttribute('aria-expanded'),'false');
 assert.equal(d.body.hasAttribute('data-scroll-locked'),false,'Dropdown releases page scroll lock');
 const viewport=d.querySelector('#editorShell'),typingInput=d.querySelector('#input');
 Object.defineProperties(viewport,{scrollHeight:{value:1000,configurable:true},clientHeight:{value:240,configurable:true},scrollWidth:{value:1400,configurable:true},clientWidth:{value:700,configurable:true}});
 viewport.scrollTop=0;viewport.scrollLeft=0;
 const wheel=new w.WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true});typingInput.dispatchEvent(wheel);
 assert.equal(viewport.scrollTop,120);assert.equal(wheel.defaultPrevented,true);
 typingInput.dispatchEvent(new w.WheelEvent('wheel',{deltaX:80,bubbles:true,cancelable:true}));assert.equal(viewport.scrollLeft,80);
 typingInput.dispatchEvent(new w.WheelEvent('wheel',{deltaY:40,shiftKey:true,bubbles:true,cancelable:true}));assert.equal(viewport.scrollLeft,120);
 const zoom=new w.WheelEvent('wheel',{deltaY:100,ctrlKey:true,bubbles:true,cancelable:true});typingInput.dispatchEvent(zoom);assert.equal(zoom.defaultPrevented,false);assert.equal(viewport.scrollTop,120);
 viewport.scrollTop=760;
 const atEnd=new w.WheelEvent('wheel',{deltaY:80,bubbles:true,cancelable:true});typingInput.dispatchEvent(atEnd);assert.equal(atEnd.defaultPrevented,false,'Page scrolling remains available at the editor boundary');

 const topicFilter=d.querySelector('#topic'), levelFilter=d.querySelector('#level');
 for(const name of ['Recursion','Backtracking']){
   topicFilter.value=name;levelFilter.value='Hard';
   levelFilter.dispatchEvent(new w.Event('change',{bubbles:true}));await tick();
   assert.equal(d.querySelector('#problemTopic').textContent,name);
   assert.equal(d.querySelector('#difficulty').textContent,'Hard');
 }
 assert.equal(d.querySelector('#libraryCount').textContent,String(JSON.parse(fs.readFileSync('dist/problems.json','utf8')).length));
 // Library search and filters compose without changing the practice selection.
 d.querySelector('#libraryTab').click();
 const librarySearch=d.querySelector('#librarySearch');
 d.querySelector('#libraryTopic').value='Backtracking';
 d.querySelector('#libraryLevel').value='Hard';
 librarySearch.value='queens';
 librarySearch.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(d.querySelectorAll('#library .problem-row').length,1);
 assert.match(d.querySelector('#library').textContent,/N-Queens/);
 librarySearch.value='no such problem';
 librarySearch.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(d.querySelectorAll('#library .problem-row').length,0);
 assert.match(d.querySelector('#libraryResults').textContent,/No matching/);
 assert.equal(d.querySelector('#topic').value,'Backtracking');
 assert.equal(d.querySelector('#level').value,'Hard');
 librarySearch.value='queens';
 librarySearch.dispatchEvent(new w.Event('input',{bubbles:true}));
 d.querySelector('#library .problem-row button').click();
 const workedExample=d.querySelector('.worked-example');
 assert.equal(workedExample.previousElementSibling.id,'prompt');
 assert.match(workedExample.querySelector('li').textContent,/column 1/);
 assert.equal(workedExample.querySelectorAll('li').length,2);
 d.querySelector('#next').click();
 assert.doesNotMatch(workedExample.querySelector('li').textContent,/column 1/);
 d.querySelector('#libraryTab').click();
 librarySearch.value='';
 d.querySelector('#libraryTopic').value='';
 d.querySelector('#libraryLevel').value='';
 // Library navigation resets filters and keeps both shadcn controls synchronized.
 d.querySelector('#libraryTab').click();d.querySelector('#library button').click();await tick();
 assert.equal(d.querySelector('.toolbar [aria-label=Topic][role=combobox]').textContent,'All patterns');
 assert.equal(d.querySelector('.toolbar [aria-label=Difficulty][role=combobox]').textContent,'All levels');
 d.querySelector('#theme').click();render();assert.equal(canvas.dataset.theme,'dark');assert.equal(canvas.dataset.scene,'moon');
 assert.equal(canvas.dataset.speed,'0.00'); // Theme swapping also works with motion paused.
 // Wide screens expose several ground tiles: only one character may be drawn,
 // including during a crossfade and after the scrolling position wraps.
 d.querySelector('#theme').click();d.querySelector('#motion').click();
 w.innerWidth=3200;w.innerHeight=600;w.dispatchEvent(new w.Event('resize'));
 const originalDraw=w.FieldCharacter.draw;let characterDraws=0;
 w.FieldCharacter.draw=(...args)=>{characterDraws++;return originalDraw(...args);};
 for(let i=0;i<1600;i++){
   characterDraws=0;
   if(i%80===0)d.querySelector('#landscapeScene').click();
   w.dispatchEvent(new w.Event('pythonloop:typed'));render();
   assert.ok(characterDraws<=1,'At most one character across repeated tiles and scene transitions');
 }
 // Complete a drill through the real input handler and verify advance and persistence.
 const entriesByTitle=JSON.parse(fs.readFileSync('dist/problems.json','utf8'));
 const drill=entriesByTitle.find(p=>p.title===d.querySelector('#title').textContent);
 const currentInput=d.querySelector('#input');
 const sendInput=(value,type,data)=>{
   currentInput.value=value;
   currentInput.dispatchEvent(new w.InputEvent('input',{bubbles:true,inputType:type,data}));
 };
 sendInput(drill.code[0]==='x'?'y':'x','insertText','x');
 assert.ok(d.querySelector('#code .bad'));
 sendInput('','deleteContentBackward',null);
 assert.equal(d.querySelector('#code .bad'),null);
 const firstLine=drill.code.split('\n')[0];
 sendInput(firstLine,'insertText',firstLine.at(-1));
 currentInput.setSelectionRange(firstLine.length,firstLine.length);
 currentInput.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 assert.ok(currentInput.value.startsWith(firstLine+'\n    '));
 sendInput(drill.code,'insertText',drill.code.at(-1));
 assert.notEqual(d.querySelector('#title').textContent,drill.title);
 assert.equal(JSON.parse(w.localStorage.getItem('pythonloop-v1')).items[drill.id].completions,1);
 await tick();assert.deepEqual(errors,[]);dom.window.close();
 console.log('UI integration passed: filters, Radix keyboard menu, tabs, scene, motion, theme, skip and library reset.');
})().catch(e=>{console.error(e);process.exit(1);});
