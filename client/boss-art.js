(() => {
  "use strict";
  const cell=112, atlas=new Image(), sashaAtlas=new Image();
  const cache=new Map();
  const profiles={
    spider:[0,89,19,11.5,"#c29de8"], vampire:[1,83,13,9,"#ff6b93"],
    dragon:[2,110,22,12,"#ffad46"], iceking:[3,104,22,9,"#80e4ff"],
    mirror:[4,78,11,12,"#fff087"], alien:[5,100,22,8,"#a6ffba"]
  };
  // Each polygon is traced in the source cell, with its hinge in those same
  // coordinates. Parts are composited around the original actor/foot anchor.
  const L=(motion,x,y,...poly)=>({motion,x,y,poly});
  const box=(m,x,y,l,u,r,b)=>L(m,x,y,l,u,r,u,r,b,l,b);
  const masks={
    spider:[
      [
        L("left",35,43,5,23,34,26,38,41,28,53,26,69,35,88,29,111,1,110,0,74),
        L("right",76,43,76,26,109,24,112,73,110,112,84,111,78,88,88,71,86,53,73,43),
        L("head",56,62,40,48,64,46,79,52,84,67,78,90,62,97,47,96,32,82,30,62)
      ],[
        L("left",34,45,0,35,31,35,40,48,33,58,32,110,0,111),
        L("right",62,50,50,42,71,47,79,61,71,72,72,112,36,112,32,97,37,65),
        L("head",74,54,62,38,79,29,97,40,110,56,111,76,97,87,77,82,65,66)
      ],[
        L("left",35,49,4,33,30,27,42,43,30,57,23,75,34,102,33,112,0,112,0,52),
        L("right",79,49,85,30,111,33,112,111,80,112,78,101,90,76,82,55,72,45),
        L("head",57,38,25,34,24,20,42,5,65,5,82,19,87,35,74,45,53,47,34,41)
      ]
    ],
    vampire:[
      [
        L("cape",54,57,2,57,31,46,28,68,39,86,36,105,16,111,0,104),
        L("capeR",59,56,81,45,109,55,112,98,101,109,76,105,71,88,83,68),
        L("left",40,75,33,71,43,73,44,88,35,94,26,86,27,76),
        L("right",73,75,76,72,86,75,88,84,79,93,70,88,69,78),
        box("stepL",49,88,37,89,55,112),box("stepR",64,88,56,89,74,112),
        L("head",57,61,4,46,23,36,24,14,38,0,79,0,94,22,92,37,109,47,97,67,72,61,59,66,45,63,24,67)
      ],[
        L("cape",54,52,12,43,46,44,62,61,67,90,58,110,18,111,17,102,31,82),
        box("stepR",62,88,55,93,82,112),
        L("right",70,71,68,66,81,68,81,90,71,91,66,82),
        L("head",63,59,25,36,26,19,43,1,72,1,88,8,96,22,97,42,105,50,98,63,78,65,56,60)
      ],[
        L("cape",54,51,15,50,32,59,80,58,96,49,95,70,110,102,92,109,76,106,60,110,48,105,29,110,8,103),
        box("stepL",42,96,30,102,48,112),box("stepR",67,96,59,102,77,112),
        L("head",56,53,14,48,25,42,22,26,32,9,46,2,72,1,86,10,96,25,92,44,105,52,92,60,47,63,20,58)
      ]
    ],
    dragon:[
      [ // Facing the camera: broad shoulder hinges and four individually keyed paws.
        L("wingL",42,57,0,73,9,48,24,40,43,43,50,54,44,69,32,67,24,76,14,69,6,78),
        L("wingR",69,56,69,44,88,41,101,49,112,73,108,80,97,70,88,76,76,68,66,68),
        L("tail",42,88,38,80,47,86,43,94,35,103,20,105,12,96,15,85,28,81),
        L("dhL",36,82,31,78,41,76,48,85,45,96,40,100,29,99,28,91),
        L("dhLToe",35,98,30,94,39,94,44,100,43,104,28,104,27,100),
        L("dhR",75,80,69,75,79,75,85,83,83,96,75,101,66,94),
        L("dhRToe",78,97,73,94,81,93,87,98,88,102,74,104,70,100),
        L("dfL",45,72,37,72,44,67,51,72,53,84,50,100,43,102,39,94),
        L("dfLToe",46,99,42,95,49,95,54,101,54,108,36,108,36,102),
        L("dfR",65,73,60,68,68,69,73,77,72,91,69,102,59,101,60,89),
        L("dfRToe",66,99,62,95,70,95,75,100,77,108,57,108,58,102),
        L("head",55,66,21,33,22,16,40,15,55,39,67,18,87,20,90,33,77,49,69,64,61,76,45,72,39,56)
      ],[ // Side: the far legs carry a shorter stride and sit behind the near limbs.
        L("wingL",56,52,2,64,9,48,28,34,52,27,70,34,73,46,55,63,49,55,37,64,27,60,14,69,1,72),
        L("tail",43,81,49,79,44,97,34,108,12,110,1,102,4,85,13,73,33,69,43,71),
        L("dhR",52,83,51,80,59,82,55,91,58,100,54,102,47,98,46,91),
        L("dhRToe",55,99,51,97,57,96,62,99,63,103,53,104,50,101),
        L("dfR",82,82,82,77,89,79,88,91,90,99,88,101,80,96,79,88),
        L("dfRToe",87,99,84,96,89,96,96,99,96,103,86,104,82,101),
        L("dhL",49,78,42,72,52,70,59,79,54,88,42,93,41,102,34,104,32,98,33,89,42,84),
        L("dhLToe",38,101,34,97,41,97,45,101,47,108,33,108,31,104),
        L("dfL",76,73,69,71,78,66,84,74,83,84,79,92,80,101,74,104,68,98,67,87,70,80),
        L("dfLToe",76,101,71,97,78,97,83,101,85,108,67,108,68,103),
        L("head",77,62,68,48,53,26,62,16,77,21,89,27,101,35,112,51,112,66,99,63,91,56,85,70)
      ],[ // From behind: hind legs frame the tail; forward paws peek through.
        L("wingL",45,53,1,68,13,41,29,35,44,37,52,50,46,66,33,60,25,69,15,65,1,77),
        L("wingR",68,54,67,38,86,35,100,41,112,69,111,78,101,67,88,72,79,63,66,66),
        L("head",54,54,25,33,24,15,39,14,52,28,68,15,83,17,86,30,75,43,64,55,46,55),
        L("dfL",43,74,36,73,42,68,48,72,52,80,49,91,43,94,39,88),
        L("dfLToe",45,89,40,87,48,86,53,91,53,96,41,97,40,92),
        L("dfR",65,74,61,70,68,68,74,72,77,86,72,94,64,94,62,85),
        L("dfRToe",69,90,64,87,72,87,78,90,80,96,67,97,63,94),
        L("dhL",38,76,34,73,44,70,49,78,46,88,42,95,41,101,35,103,30,98,32,91,29,85),
        L("dhLToe",37,99,32,95,40,95,43,99,43,103,31,104,27,102,29,98),
        L("dhR",74,77,69,73,76,72,83,78,87,85,83,93,84,101,77,102,72,97,75,91,70,86),
        L("dhRToe",80,99,75,96,83,95,88,99,88,103,78,104,75,101),
        L("tail",56,70,55,62,62,71,61,85,73,97,90,102,84,110,51,112,43,103,62,101,52,91,47,81)
      ]
    ],
    iceking:[
      [
        L("cape",45,51,5,49,23,41,33,47,29,70,36,104,31,110,0,112,0,88),
        L("capeR",73,49,76,42,92,46,102,82,112,109,85,112,76,102,83,79),
        L("right",77,62,83,25,91,10,103,14,112,27,104,46,101,107,94,112,85,102,88,76,76,73),
        L("head",57,49,27,32,30,10,43,0,70,0,81,16,84,39,74,55,63,72,46,65,38,56)
      ],[
        L("cape",47,48,16,47,44,38,65,45,61,63,54,67,58,109,40,112,3,112,5,99,18,75),
        L("right",76,61,86,38,85,22,94,5,107,12,112,29,105,42,102,105,92,111,85,100,87,79,75,73),
        L("head",56,47,28,37,28,20,43,10,52,1,73,0,86,15,85,32,78,44,70,55,60,59,41,53)
      ],[
        L("cape",52,51,13,56,37,43,77,46,88,57,94,85,107,110,7,111,4,102,16,76),
        L("right",85,53,88,30,85,20,89,9,103,8,111,22,105,41,107,99,102,105,93,99,96,78,86,67),
        L("head",55,44,22,36,24,21,42,13,47,1,66,1,78,10,88,31,85,43,68,57,46,54,32,50)
      ]
    ],
    mirror:[
      [
        L("cape",52,53,16,54,37,44,45,50,34,78,45,99,13,108,7,101,17,79),
        L("left",37,63,31,61,25,54,23,44,18,44,16,54,21,75,31,82,40,72),
        L("right",77,63,78,54,88,53,94,65,92,77,81,81,74,73),
        box("stepL",48,91,36,92,55,112),box("stepR",65,91,56,93,76,112),
        L("head",55,55,8,40,12,24,30,20,40,4,68,0,78,18,100,25,99,41,86,47,71,56,59,64,43,61,32,52,23,49)
      ],[
        L("cape",55,51,25,49,44,45,62,47,58,65,62,92,54,106,26,108,15,97,28,72),
        L("right",74,63,86,51,100,49,105,61,96,72,86,83,73,82,69,72),
        box("stepR",69,90,60,92,86,112),
        L("head",63,58,17,38,19,22,43,12,52,3,73,2,83,18,96,24,106,35,102,45,92,46,94,57,77,64,58,60,37,53)
      ],[
        L("cape",57,55,29,50,61,48,82,53,81,72,96,101,82,106,60,104,48,110,23,106,15,101,26,81),
        L("right",83,64,86,53,100,44,108,50,104,65,96,79,86,70),
        box("stepL",44,90,33,97,52,112),box("stepR",69,91,61,98,82,112),
        L("head",55,55,10,37,15,19,32,16,40,6,62,0,74,8,80,22,97,26,105,41,92,51,78,59,59,62,39,59,22,48)
      ]
    ]
  };
  // The alternate illustrated source is a one-column directional atlas.
  const shadowSashaMasks=[
    [ // Front: both hands readable; the left picture-side hand holds a Y toy.
      L("schoolLegL",49,80,43,76,54,78,53,85,47,94,50,103,48,109,32,108,32,103,37,97,39,88),
      L("schoolLegR",64,81,57,78,69,77,72,85,76,95,83,101,83,109,65,109,61,103,64,94,61,87),
      L("schoolSling",46,49,28,38,39,37,44,43,48,46,48,54,43,60,42,67,34,66,29,59),
      L("schoolPipe",69,48,75,35,81,35,83,50,83,58,79,66,70,67,68,57,65,52),
      L("schoolHead",56,43,33,22,39,6,51,2,62,2,76,8,81,23,76,34,69,40,64,46,49,48,43,42,36,38)
    ],[
      L("schoolPack",49,53,43,47,50,48,54,56,53,64,49,74,44,77,39,75,40,64,42,58),
      L("schoolLegR",51,79,43,77,59,77,58,85,55,92,56,97,64,98,71,102,72,109,42,109,41,104,44,94,44,85),
      L("schoolPipe",63,51,69,42,70,37,78,33,81,38,77,46,78,52,74,58,68,61,62,59,59,54),
      L("schoolSling",51,55,51,54,60,57,63,62,71,62,76,65,77,70,71,74,70,79,63,81,61,76,54,76,48,69,44,64),
      L("schoolHead",58,43,32,23,37,9,45,4,60,2,76,9,80,23,77,32,72,37,72,42,63,46,53,47,44,42,38,37)
    ],[
      L("schoolLegL",43,80,38,77,51,78,50,87,45,96,45,101,47,106,46,111,28,110,28,101,35,96,38,86),
      L("schoolLegR",62,80,58,76,67,77,68,85,67,95,70,100,75,105,74,111,56,111,54,106,56,98,57,91),
      L("schoolPack",52,51,41,49,61,48,69,55,70,69,65,77,41,77,36,70,37,57),
      L("schoolPipe",40,53,28,40,35,39,37,45,42,48,44,55,40,63,36,68,30,68,26,62,27,56),
      L("schoolSling",65,55,70,49,81,47,85,53,84,64,82,70,73,70,68,65,62,62),
      L("schoolHead",53,43,32,22,35,9,44,3,57,3,70,8,78,20,75,31,71,39,62,46,47,46,38,43,33,35)
    ]
  ];
  function canvas(){
    const c=document.createElement("canvas");c.width=c.height=cell;
    const g=c.getContext("2d");return [c,g];
  }
  function path(g,p){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();
  }
  function crop(g,col,row,image){g.drawImage(image,col*cell,row*cell,cell,cell,0,0,cell,cell);}
  function plate(g,x,y,rx,ry,colors,edge){
    const grad=g.createLinearGradient(0,y-ry,0,y+ry);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=grad;g.fill();
    if(edge){g.strokeStyle=edge;g.lineWidth=1.65;g.stroke();}
  }
  function makeAlien(row){
    const specs=[
      ["cape",56,69,g=>{
        const beam=g.createLinearGradient(0,70,0,108);
        beam.addColorStop(0,"#bcff94ba");beam.addColorStop(1,"#34e0b000");
        path(g,[46,68,66,68,89,107,24,107]);g.fillStyle=beam;g.fill();
        plate(g,56,71,20,8,["#aaff94","#38ceaa"],"#285965");
      }],
      ["left",26,63,g=>{
        plate(g,23,64,11,7,["#9eead4","#538e8e","#314756"],"#1b334d");
        plate(g,20,65,5,3,["#e4ffaf","#65f5a8"]);
      }],
      ["right",86,63,g=>{
        plate(g,89,64,11,7,["#9eead4","#538e8e","#314756"],"#1b334d");
        plate(g,92,65,5,3,["#e4ffaf","#65f5a8"]);
      }],
      ["body",56,61,g=>{
        plate(g,56,63,39,12,["#c9f6e7","#63aaae","#283857"],"#172d41");
        plate(g,56,58,38,9,["#e8fff0","#8df0cc","#4d8997"],"#365966");
        for(let i=-3;i<=3;i++){
          const yy=63+3*(1-Math.abs(i)/3);
          plate(g,56+i*9,yy,2.7,2.1,["#f0ffc9",i%2?"#7fe9c4":"#e3da98"],"#416b6b");
        }
      }],
      ["head",56,58,g=>{
        plate(g,56,49,20,16,["#e0fff3","#92ddd1","#43868a"],"#244969");
        plate(g,56+(row===1?3:0),49,12,10,["#d0ff9d","#78d376","#377a56"],"#396a55");
        const cx=56+(row===1?5:0);
        if(row!==2){
          for(const i of row===1?[-2,5]:[-5,5]){
            plate(g,cx+i,47,2.8,3.7,["#35455b","#13293f"]);
            plate(g,cx+i-.7,46,1,1.2,["#f4ffda","#94dccc"]);
          }
          plate(g,cx+1,53,1.7,.8,["#24614b","#5cad66"]);
        }else{
          path(g,[48,46,59,52,66,46,63,56,50,56]);g.fillStyle="#337654";g.fill();
        }
        plate(g,48,42,3,1.4,["#f4fff0","#c4fff2"]);
      }]
    ];
    return specs.map(([motion,x,y,paint])=>{const [img,g]=canvas();paint(g);return {img,motion,x,y}});
  }
  function bake(kind,col,row,image=atlas,art=null){
    if(kind==="alien")return makeAlien(row);
    const specs=(art??masks[kind])[row];
    const [body,g]=canvas();crop(g,col,row,image);g.globalCompositeOperation="destination-out";
    const parts=specs.map(spec=>{
      const [img,layer]=canvas();
      layer.save();path(layer,spec.poly);layer.clip();crop(layer,col,row,image);layer.restore();
      const [cut,h]=canvas();
      path(h,spec.poly);h.fill();
      h.globalCompositeOperation="destination-out";h.lineWidth=4;h.lineJoin="round";h.stroke();
      g.drawImage(cut,0,0);
      return {...spec,img};
    });
    // Clip overlaps only once: front layers own shared pixels. Taken together
    // the exact source silhouettes are intact when all transforms are neutral.
    for(let i=0;i<parts.length;i++){
      const h=parts[i].img.getContext("2d");h.globalCompositeOperation="destination-out";
      for(let j=i+1;j<parts.length;j++){path(h,parts[j].poly);h.fill();}
    }
    if(art===shadowSashaMasks&&row===1){
      // The profile illustration contains one visible shoe. Layer a duplicate
      // of that actual textured sneaker behind it to reveal the far leg in stride.
      const at=parts.findIndex(part=>part.motion==="schoolLegR");
      if(at>=0){const far={...parts[at],motion:"schoolLegL",far:true};return [far,{motion:"body",img:body,x:56,y:71},...parts];}
    }
    return [{motion:"body",img:body,x:56,y:71},...parts];
  }
  function warm(alienOnly=false){
    for(const [kind,p] of Object.entries(profiles)){
      if(alienOnly!==(kind==="alien"))continue;
      for(let row=0;row<3;row++){
        const k=kind+row;if(!cache.has(k))cache.set(k,bake(kind,p[0],row));
      }
    }
  }
  atlas.addEventListener("load",()=>{ if(atlas.naturalWidth===cell*5&&atlas.naturalHeight===cell*3)warm(); },{once:true});
  const scriptUrl=document.currentScript.src;
  atlas.src=new URL("boss-atlas-v1.png",scriptUrl).href;
  sashaAtlas.addEventListener("load",()=>{
    if(sashaAtlas.naturalWidth!==cell||sashaAtlas.naturalHeight!==cell*3)return;
    const replacement=Array.from({length:3},(_,row)=>bake("mirror",0,row,sashaAtlas,shadowSashaMasks));
    replacement.forEach((parts,row)=>cache.set("mirror"+row,parts));
  },{once:true});
  sashaAtlas.src=new URL("sasha-atlas-v2.png",scriptUrl).href;
  warm(true);
  const TAU=2*Math.PI;
  // In stance, a foot travels backwards at exactly the actor's forward speed.
  // In swing it moves forward in one continuous arc, with zero lift at contact.
  // Renderer units here are atlas pixels, so normalize by each live sprite scale.
  function strideAt(phase,cycleLength,contact){
    const u=(phase/TAU%1+1)%1,len=cycleLength*contact;
    if(u<contact)return {advance:len*.5-u*cycleLength,lift:0,stance:true};
    const q=(u-contact)/(1-contact),rise=Math.sin(q*Math.PI);
    return {advance:len*(q*q*(3-2*q)-.5),lift:Math.max(0,rise)**1.15,stance:false};
  }
  function dragonStep(m,cycle,moving,row,bob){
    if(!moving)return [0,0,0,1,1];
    const toe=m.endsWith("Toe"),front=m[1]==="f",left=m[2]==="L";
    const step=strideAt(cycle+(left===front?0:Math.PI)+(front?0:.17),18/(110/cell),.62);
    const track=step.advance, lift=step.lift, side=row===1, vertical=row===2?-1:1;
    const visible=side&&!left?.74:1, width=toe?1:.44;
    const dx=side?track*width:(left?-1:1)*lift*(toe?1.8:.63);
    const dy=(toe?bob:0)+(side?0:vertical*track*width)-lift*(toe?7.6:3.0)*visible;
    const tilt=toe?-.11*lift:.038*track;
    return [dx,dy,tilt*(side?1:(left?-1:1)*.66),1,1];
  }
  function schoolStep(m,cycle,moving,row,bob){
    const far=row===1&&m.endsWith("L");
    const bias=far?-2.8:0;
    if(!moving)return [far?-1.8:0,bias,far?-.05:0,1,1];
    const step=strideAt(cycle+(m.endsWith("L")?0:Math.PI),21/(78/cell),.54);
    const side=row===1,vertical=row===2?-1:1,len=step.advance,h=step.lift;
    if(side){
      // The artwork has only one visible leg. Swing two copies from the HIP,
      // not by sliding the entire pixel strip sideways underneath the shorts.
      // No stretch: the angle moves the foot; a gentle lift clears the ground.
      const arm=23,angle=-Math.asin(Math.max(-.83,Math.min(.83,(len+(far?1.5:0))/arm)));
      const dx=far?-2.7:0;
      const dy=bob/(78/cell)+bias+arm*(1-Math.cos(angle))-h*(far?5.8:8);
      return [dx,dy,angle,1,1];
    }
    const dx=(m.endsWith("L")?-1:1)*h*2.4;
    const dy=bob/(78/cell)+bias+vertical*len-h*(far?9.3:12.3);
    return [dx,dy,(m.endsWith("L")?-.08:.08)*h,1,1];
  }
  function schoolPose(m,phase,actor,row,bob){
    if(m==='schoolLegL'||m==='schoolLegR')return schoolStep(m,phase,actor.moving,row,bob);
    const moving=actor.moving?1:.25, swing=Math.sin(phase)*moving;
    const motion=String(actor.attack||"");
    const pipe=motion==="stormBolt",slingshot=motion==="stormBurst";
    const other=!!motion&&!pipe&&!slingshot;
    const active=pipe||slingshot||other;
    // A warning can give its exact in-game timestamp. Old render callers have
    // only its identifier, so they still show a held, readable tell.
    const impact=actor.attackAt;
    const lead=Number.isFinite(impact)?impact-actor.now:1;
    const send=active&&lead<=.045&&lead>-.28?Math.sin((.045-lead)/.325*Math.PI):0;
    const set=active?Math.max(.55,1-Math.min(1,Math.max(0,lead))*.32):0;
    const direction=row===0?-1:1;
    if(m==="schoolPipe"){
      if(!pipe)return [0,swing*.7,.09*swing,1,1];
      return [direction*(2+send*2),-3.7*set+send*1.0,-direction*(.19*set-.09*send),1,1];
    }
    if(m==="schoolSling"){
      if(!slingshot)return [0,-swing*.7,-.09*swing,1,1];
      return [-direction*(3.9*set-3.1*send),-2.8*set-1.2*send,direction*(.26*set-.48*send),1,1];
    }
    if(m==="schoolPack")return [-swing*.49,Math.abs(swing)*.8,swing*.045,1,1];
    if(m==="schoolHead")return [direction*(pipe?.76:slingshot?.47:0)*set,-.9*set+send*.6,-direction*(pipe?.075:slingshot?.037:0)*set+swing*.017,1,1];
    return pose(m,phase,actor.moving,active);
  }
  function pose(m,cycle,moving,cast){
    const a=Math.sin(cycle),b=Math.cos(cycle),run=moving?1:.29,fire=cast?1:0;
    switch(m){
      case "stepL": return [.5*a,1.45*b*run,.068*a*run,1,1];
      case "stepR": return [-.5*a,-1.45*b*run,-.068*a*run,1,1];
      case "left": return [0,-.66*b*run-.65*fire,-.108*a*run-.07*fire,1,1];
      case "right": return [0,.66*b*run-.8*fire,.108*a*run+.10*fire,1,1];
      case "wingL":return [0,.45*a,-.10*b*(run+fire),1,1+.045*a];
      case "wingR":return [0,-.45*a,.10*b*(run+fire),1,1-.045*a];
      case "cape": return [0,0,.055*a*run-.048*fire,1,1+.03*a*run];
      case "capeR":return [0,0,-.055*a*run+.048*fire,1,1-.03*a*run];
      case "tail": return [0,0,.088*a*run-.09*fire,1,1];
      case "head": return [.52*a*run,-.58*b*run-1.1*fire,.035*a+.032*fire,1+.026*fire,1];
      default: return [0,0,0,1,1];
    }
  }
  function draw(ctx, actor){
    const p=profiles[actor.kind];if(!p)return false;
    const [,size,anchor,cadence,tint]=p;
    const side=actor.dir==="left"||actor.dir==="right";
    const row=side?1:actor.dir==="up"?2:0;
    const parts=cache.get(actor.kind+row);if(!parts)return false;
    const cast=!!actor.attack;
    const isDragon=actor.kind==="dragon", school=actor.kind==="mirror"&&parts.some(part=>part.motion==="schoolHead");
    const phase=actor.moving&&(isDragon||school)&&Number.isFinite(actor.stepPhase)?actor.stepPhase:
      (Number.isFinite(actor.now)?actor.now:0)*(actor.moving?cadence:3.2);
    const bob=actor.kind==="alien"?3.4+Math.sin(phase)*2:actor.moving?
      Math.abs(Math.sin(phase))*(isDragon?1.36:school?1.85:2.35):Math.sin(phase)*.69;
    ctx.save();ctx.translate(actor.x,actor.y);
    ctx.fillStyle="rgba(10,14,27,.30)";ctx.beginPath();
    ctx.ellipse(0,anchor-7,size*.35*(1-bob*.022),size*.092,0,0,Math.PI*2);ctx.fill();
    if(cast){
      ctx.save();ctx.strokeStyle=tint;ctx.globalAlpha*=.58;ctx.lineWidth=1.4;
      ctx.beginPath();ctx.ellipse(0,anchor-6,size*.42,size*.14,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(isDragon&&actor.moving){
      ctx.save();
      ctx.scale(actor.dir==="left"?-1:1,1);ctx.translate(-size/2,anchor-size);ctx.scale(size/cell,size/cell);
      for(const leg of parts)if(leg.motion.endsWith("Toe")){
        const [dx,dy]=dragonStep(leg.motion,phase,true,row,bob);
        ctx.fillStyle=dy< -3?"rgba(16,15,24,.13)":"rgba(16,15,24,.29)";
        ctx.beginPath();ctx.ellipse(leg.x+dx,leg.y+5,5.2,2.15,0,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    ctx.translate(0,-bob);
    ctx.scale(actor.dir==="left"?-1:1,1);
    ctx.translate(-size/2,anchor-size);ctx.scale(size/cell,size/cell);ctx.imageSmoothingEnabled=true;
    for(const part of parts){
      const [dx,dy,r,sx,sy]=school?schoolPose(part.motion,phase,actor,row,bob):isDragon&&/^d[fh][LR]/.test(part.motion)?
        dragonStep(part.motion,phase,actor.moving,row,bob):isDragon&&row===2&&part.motion==="tail"&&actor.moving?
        [0,0,.142*Math.sin(phase)-.07*Number(cast),1,1]:pose(part.motion,phase,actor.moving,cast);
      ctx.save();if(part.far)ctx.filter="brightness(.78) saturate(.84)";ctx.translate(part.x+dx,part.y+dy);ctx.rotate(r);ctx.scale(sx,sy);
      ctx.drawImage(part.img,-part.x,-part.y);ctx.restore();
    }
    ctx.restore();return true;
  }
  window.NightmareBossArt={draw};
})();

