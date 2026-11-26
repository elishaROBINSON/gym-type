/* Original pixel character: a quiet tribute to training in the wilderness. */
(function(root){
  const poses=['left punch','prayer','right punch','prayer'];
  const skin='#e3ad78', light='#f5c995', shade='#b77e58', ivory='#e6e6cf', cloth='#acae9d', belt='#514039', hair='#e6c45c';
  function phase(seconds){return poses[Math.floor(((seconds%8)+8)%8/2)];}
  function draw(c,mode,seconds,x,y,scale=1){
    c.save();c.translate(Math.round(x),Math.round(y));const size=scale*.5;
    c.scale(mode==='train'?-size:size,size);
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
    // Rasterized strokes keep every limb aligned with the background's pixel grid.
    function stroke(x0,y0,x1,y1,color,width=3){
      x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
      const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let err=dx+dy;
      for(;;){rect(x0-Math.floor(width/2),y0-Math.floor(width/2),width,width,color);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}
    }
    if(mode==='rest'){
      // Head on folded arms, one knee raised, a slow, nearly imperceptible breath.
      const breath=Math.sin(seconds*1.4)>.5?1:0;
      rect(-20,-2,43,3,'#35583e');
      stroke(-8,-7,6,-7-breath,skin,7);
      rect(-6,-10-breath,8,2,light);rect(-2,-7-breath,1,3,shade);rect(1,-7-breath,1,3,shade);stroke(4,-6,13,-6,cloth,5);
      stroke(11,-6,18,-13,ivory,5);stroke(18,-13,24,-4,ivory,4);
      stroke(11,-5,24,-3,ivory,4);rect(23,-4,5,3,shade);
      stroke(-10,-8,-18,-12,skin,3);stroke(-18,-12,-23,-8,skin,3);
      rect(-20,-11,8,7,skin);rect(-21,-12,9,3,hair);rect(-23,-10,3,4,hair);
      rect(-18,-13,4,2,'#f5db83');rect(-15,-7,2,1,'#5e4b3e');rect(-19,-5,5,2,'#dfce8d');
      rect(-5,-10,2,7,belt);
      // Stagger three pixel glyphs so they rise and fade above his head.
      for (let i = 0; i < 3; i++) {
        const drift = (seconds / 3 + i / 3) % 1;
        const x = -19 - drift * 9;
        const y = -19 - drift * 25;
        const size = 6 + Math.round(drift * 4);
        const ink = '#f6f2ff';
        c.save();
        c.globalAlpha = 0.35 + 0.65 * Math.sin(Math.PI * drift);
        rect(x, y, size, 2, ink);
        stroke(x + size - 2, y + 1, x + 1, y + size - 2, ink, 2);
        rect(x, y + size - 1, size, 2, ink);
        c.restore();
      }
      c.restore();return;
    }
    const cycle=((seconds%8)+8)%8,slot=Math.floor(cycle/2),p=cycle%2;
    // Punches settle into a held extension, then return softly to prayer.
    const punch=slot%2===0?Math.min(1,p/.22)*Math.min(1,(2-p)/.35):0;
    const bow=slot%2===1&&p>.4&&p<1.6?1:0;
    rect(-13,-1,29,3,'#35583e');
    // Side view of the low horse stance, with the far leg set behind the near leg.
    stroke(-2,-13,-9,-10,cloth,5);stroke(-9,-10,-10,-3,cloth,4);
    rect(-13,-3,7,3,shade);
    stroke(2,-13,10,-10,ivory,5);stroke(10,-10,10,-3,ivory,4);
    rect(8,-3,8,3,skin);
    // Bare chest and a narrow side plane of abdominal muscles above the trousers.
    rect(-4,-25,8,12,skin);rect(-3,-24,5,4,light);
    rect(-4,-21,2,7,shade);rect(3,-23,2,5,light);
    rect(1,-20,3,1,shade);rect(1,-17,3,1,shade);rect(0,-14,4,1,shade);
    rect(0,-20,1,7,'#c48d60');
    rect(-5,-14,10,3,belt);rect(3,-12,2,5,belt);
    // Profile geometry is mirrored at draw time to face left; loose hair falls to the nape.
    rect(-1,-28+bow,4,4,shade);rect(-3,-33+bow,7,7,skin);
    rect(-1,-32+bow,5,3,light);rect(4,-30+bow,2,2,light);
    rect(2,-31+bow,1,1,'#4b4543');rect(3,-27+bow,2,1,shade);
    rect(-4,-34+bow,8,3,hair);rect(-4,-32+bow,2,4,hair);
    rect(-5,-33+bow,3,9,hair);rect(-6,-29+bow,2,6,'#bc9946');
    rect(-3,-35+bow,6,2,'#fae393');rect(-4,-25+bow,2,3,hair);
    rect(1,-26+bow,4,2,'#e9d38a');rect(3,-24+bow,2,2,'#e9d38a');
    // Both fists travel forward in profile; shade separates the far and near arms.
    const far=slot===0?punch:0,near=slot===2?punch:0;
    stroke(0,-23,5+6*far,-19-3*far,shade,3);
    stroke(5+6*far,-19-3*far,8+14*far,-23,shade,3);
    stroke(0,-23,3+6*near,-18-4*near,skin,3);
    stroke(3+6*near,-18-4*near,8+16*near,-22,light,3);
    if(punch<.15){rect(8,-27+bow,2,6,light);rect(10,-26+bow,1,5,shade);}
    else rect(slot===0?21:23,-24,4,4,slot===0?skin:light);
    c.restore();
  }
  const api={draw,phase};root.FieldCharacter=api;if(typeof module==='object')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
