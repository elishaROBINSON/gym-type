/* Eight user-selected pixel-art backgrounds. See credits.html. */
(() => {
  const canvas=document.getElementById('landscapeCanvas'),ctx=canvas.getContext('2d',{alpha:false});
  const buffers=[document.createElement('canvas'),document.createElement('canvas')];
  const sceneButton=document.getElementById('landscapeScene');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),pace=new TypingPace();
  let allScenes=[],scenes=[],w=0,h=0,time=0,characterTime=0,scene=0,from=0,blend=1,elapsed=0,last=0,lastDraw=0,dirty=true;
  const mod=(x,n)=>((x%n)+n)%n;
  function resize(){w=Math.max(200,Math.ceil(innerWidth/3));h=Math.max(170,Math.ceil(innerHeight/3));canvas.width=w;canvas.height=h;buffers.forEach(b=>{b.width=w;b.height=h;});ctx.imageSmoothingEnabled=false;dirty=true;}
  function render(c,s,showCharacter=true){
    c.globalAlpha=1;c.imageSmoothingEnabled=false;c.fillStyle=s.sky;c.fillRect(0,0,w,h);
    s.images.forEach((image,index)=>{
      const tileWidth=image.naturalWidth*h/image.naturalHeight;
      const offset=mod(time*s.speeds[index],tileWidth);
      for(let x=-offset;x<w;x+=tileWidth){
        const tileX=Math.round(x),drawWidth=Math.ceil(tileWidth)+1;
        c.drawImage(image,tileX,0,drawWidth,h);
      }
      const anchor=s.characterAnchor;
      if(showCharacter&&s.character&&anchor&&s.layers[index]===anchor.layer){
        const scale=h/image.naturalHeight,margin=32*scale;
        // Repeat the ground freely, but give its single resident a much longer loop.
        // A whole number of ground tiles keeps his feet attached to the same terrain.
        const period=Math.ceil((w+2*margin)/tileWidth)*tileWidth;
        const x=mod(anchor.x*tileWidth/image.naturalWidth-time*s.speeds[index]+margin,period)-margin;
        if(x>-margin&&x<w+margin)FieldCharacter.draw(c,s.character,characterTime,x,anchor.y*scale,scale);
      }
    });
    if(showCharacter&&s.character&&!s.characterAnchor){
      const scale=Math.max(1,Math.floor(h/324));
      FieldCharacter.draw(c,s.character,characterTime,w*.84,h*(s.character==='train'?.83:.92),scale);
    }
  }
  function applyTheme(){
    const theme=document.body.classList.contains('light')?'light':'dark';
    scenes=allScenes.filter(s=>s.theme===theme);
    // Swap immediately: never blend daytime artwork into the night rotation.
    if(theme==='dark')scenes.sort((a,b)=>(a.id==='moon'?-1:b.id==='moon'?1:0));
    scene=0;from=0;blend=1;elapsed=0;dirty=true;
    if(scenes.length){sceneButton.disabled=false;sceneButton.textContent=scenes[0].name;}
    canvas.dataset.theme=theme;
  }
  addEventListener('pythonloop:theme',applyTheme);
  function change(){
    if(scenes.length<2)return;
    from=scene;scene=(scene+1)%scenes.length;blend=0;elapsed=0;
    sceneButton.textContent=scenes[scene].name;dirty=true;
    if(reduced.matches||document.body.classList.contains('motion-paused'))blend=1;
  }
  sceneButton.onclick=change;
  addEventListener('pythonloop:typed',()=>{if(!document.body.classList.contains('motion-paused')&&!document.hidden&&!reduced.matches)pace.pulse();});
  function frame(now){
    requestAnimationFrame(frame);
    const elapsedFrame=last?(now-last)/1000:0,dt=Math.min(elapsedFrame,.1);last=now;
    const paused=document.body.classList.contains('motion-paused')||reduced.matches||document.hidden;
    if(paused)pace.reset();
    const speed=paused?0:pace.step(elapsedFrame);
    if(!scenes.length){if(dirty){ctx.fillStyle=document.body.classList.contains('light')?'#65b8d3':'#111322';ctx.fillRect(0,0,w,h);dirty=false;}return;}
    if(!paused){characterTime+=dt;time+=dt*speed;elapsed+=dt;if(blend<1)blend=Math.min(1,blend+dt/3);if(elapsed>=32)change();}
    if(!dirty&&(paused||now-lastDraw<33))return;lastDraw=now;dirty=false;
    render(buffers[0].getContext('2d'),scenes[blend<1?from:scene],blend===1||blend<.5);ctx.globalAlpha=1;ctx.drawImage(buffers[0],0,0);
    if(blend<1){render(buffers[1].getContext('2d'),scenes[scene],blend>=.5);ctx.globalAlpha=blend;ctx.drawImage(buffers[1],0,0);ctx.globalAlpha=1;}
    canvas.dataset.character=scenes[scene].character||'none';canvas.dataset.characterPose=scenes[scene].character==='train'?FieldCharacter.phase(characterTime):scenes[scene].character||'none';
    canvas.dataset.scene=scenes[scene].id;canvas.dataset.speed=speed.toFixed(2);canvas.dataset.sceneCount=String(scenes.length);
  }
  fetch('scenes.json').then(r=>{if(!r.ok)throw Error('Scene manifest unavailable');return r.json();}).then(async entries=>{
    // Decode every layer before enabling the rotation: no incomplete scenes or image flashes.
    allScenes=await Promise.all(entries.map(async entry=>{
      const images=entry.layers.map(n=>{const image=new Image();image.src='assets/'+entry.folder+'/'+n+'.png';return image;});
      await Promise.all(images.map(image=>image.decode()));return {...entry,images};
    }));applyTheme();
  }).catch(()=>{sceneButton.textContent='background unavailable';sceneButton.disabled=true;});
  addEventListener('resize',resize);document.getElementById('motion').addEventListener('click',()=>dirty=true);reduced.addEventListener('change',()=>dirty=true);
  sceneButton.disabled=true;resize();requestAnimationFrame(frame);
})();
