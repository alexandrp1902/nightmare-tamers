(() => {
  "use strict";
  const palette = {
    "spider-dream": ["#ebb692","#674051","#777fbb","#9ea9e7"],
    "bat-dream":    ["#c4876c","#553047","#ba80a7","#ed97bb"],
    "snake-dream":  ["#f0be95","#855237","#438d79","#a3d09a"],
    "bone-dream":   ["#d7a27b","#654751","#aa685d","#e5a178"],
    "alien-dream":  ["#a46e55","#462e4d","#488e85","#91dbad"],
    "mirror-dream": ["#e7b894","#ece3d5","#715291","#aa86c6"],
    "school-dream": ["#d7a183","#4b3557","#6d7a9c","#e0bc80"]
  };
  const cache = new Map();
  function surface(w,h,brush) {
    const c=document.createElement("canvas");
    c.width=w*3;c.height=h*3;
    const g=c.getContext("2d");
    if(!g)return null;
    g.scale(3,3);brush(g);return c;
  }
  function oval(g,x,y,rx,ry,fill,stroke) {
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
    if(stroke){g.lineWidth=1;g.strokeStyle=stroke;g.stroke();}
  }
  function rect(g,x,y,w,h,r,fill,stroke) {
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
    if(stroke){g.lineWidth=1;g.strokeStyle=stroke;g.stroke();}
  }
  function stripe(g,x1,y1,x2,y2,color,width=1) {
    g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=color;
    g.lineCap="round";g.lineWidth=width;g.stroke();
  }
  function make(kind) {
    const colors=palette[kind];
    if(!colors)return null;
    const [skin,hair,fabric,accent]=colors, seam="#43334f";
    const head=surface(22,21,g=>{
      oval(g,5,11,2.6,2.8,skin,seam);oval(g,17,11,2.6,2.8,skin,seam);
      oval(g,11,10,7.4,8.2,skin,seam);
      oval(g,7.5,13.2,1.6,.9,"#d98982");oval(g,14.5,13.2,1.6,.9,"#d98982");
      stripe(g,7,10,9,10.5,"#54344a");stripe(g,13,10.5,15,10,"#54344a");
      stripe(g,10.4,13,11.6,13,"#a96868",.65);
    });
    const hairline=surface(22,15,g=>{
      oval(g,11,9,8.4,6.1,hair,seam);
      if(kind==="mirror-dream"){oval(g,6.2,6,3,2.1,hair,seam);stripe(g,9,5,14,5,"#fff3dc",.6);}
      else if(kind==="bone-dream"||kind==="bat-dream"){oval(g,4.2,12,3,2.6,hair,seam);oval(g,17.6,11.2,2.3,3.2,hair,seam);}
      else {oval(g,13.6,5.8,4,2.2,hair,seam);stripe(g,8,5,12,4,"#ffffff45",.7);}
    });
    const torso=surface(26,21,g=>{
      rect(g,3,2,20,17,4,fabric,seam);
      stripe(g,6,6,20,6,accent,1.6);
      stripe(g,13,7,13,16,"#f4e8ff66",1.1);
      oval(g,16,11,.7,.7,accent);oval(g,16,14,.7,.7,accent);
    });
    const hand=surface(10,16,g=>{
      rect(g,2,1,6,9,2.6,fabric,seam);stripe(g,3,8,7,8,accent,.9);
      oval(g,5,11,2.5,2.8,skin,seam);
    });
    const feet=surface(22,14,g=>{
      rect(g,2,2,7,9,3,accent,seam);rect(g,13,2,7,9,3,accent,seam);
      stripe(g,4,8,7,8,"#fff1ed",.85);stripe(g,15,8,18,8,"#fff1ed",.85);
    });
    const blanket=surface(36,19,g=>{
      rect(g,1,1,34,17,3,fabric,seam);
      rect(g,2,2,32,4,1.6,accent);stripe(g,4,15,32,15,accent,1);
      for(let x=6;x<32;x+=6)for(let y=8;y<15;y+=5) {
        oval(g,x,y,.7,.7,"#f9e6db8c");
      }
    });
    const bed=surface(46,52,g=>{
      rect(g,2,2,42,48,5,"#51445f","#322c48");
      rect(g,4,4,38,42,4,"#d4aec8","#76556e");
      rect(g,8,6,30,15,4,"#f6e3cb","#b89388");
      stripe(g,12,9,33,9,"#fff5dc",.8);stripe(g,7,44,39,44,"#e3c3dc",1.5);
    });
    if(![head,hairline,torso,hand,feet,blanket,bed].every(Boolean))return null;
    return {head,hairline,torso,hand,feet,blanket,bed};
  }
  function sprite(ctx,part,x,y,angle=0) {
    if(!angle){ctx.drawImage(part,x,y,part.width/3,part.height/3);return;}
    ctx.save();ctx.translate(x+part.width/6,y+1.5);ctx.rotate(angle);
    ctx.drawImage(part,-part.width/6,-1.5,part.width/3,part.height/3);ctx.restore();
  }
  function drawSleep(ctx,{kind,x,y,now,phase=0}) {
    let p=cache.get(kind);
    if(!p){p=make(kind);if(!p)return false;cache.set(kind,p);}
    const breath=Math.sin(now*2.65+phase)*.62;
    const shift=Math.sin(now*1.33+phase)*.85;
    sprite(ctx,p.bed,x-23,y-21);
    sprite(ctx,p.feet,x-11,y+14);
    sprite(ctx,p.torso,x-13,y+1+breath);
    sprite(ctx,p.head,x-11+shift*.15,y-13+breath*.3);
    sprite(ctx,p.hairline,x-11+shift*.15,y-17+breath*.3);
    sprite(ctx,p.blanket,x-18,y+6+breath);
    sprite(ctx,p.hand,x-16,y+3+breath,shift*.10);
    sprite(ctx,p.hand,x+6,y+5+breath,-shift*.14);
    return true;
  }
  window.NightmareTownRig={drawSleep};
})();
