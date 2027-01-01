(() => {
"use strict";
const layout={
  "bounds": {
    "l": -270,
    "r": 630,
    "u": -440,
    "d": 395
  },
  "spawn": {
    "x": 170,
    "y": 78
  },
  "bossSpawn": {
    "x": 180,
    "y": 254
  },
  "rooms": [
    {
      "id": "class-a",
      "x": -260,
      "y": -430,
      "w": 350,
      "h": 220,
      "title": "Класс 7А",
      "sub": "Алгебра и геометрия",
      "tone": "classA"
    },
    {
      "id": "class-b",
      "x": -260,
      "y": -200,
      "w": 350,
      "h": 292,
      "title": "Класс 7Б",
      "sub": "Контрольная",
      "tone": "classB"
    },
    {
      "id": "library",
      "x": 244,
      "y": -430,
      "w": 376,
      "h": 220,
      "title": "Библиотека",
      "sub": "Книги возвращать в срок",
      "tone": "library"
    },
    {
      "id": "canteen",
      "x": 244,
      "y": -200,
      "w": 376,
      "h": 292,
      "title": "Столовая",
      "sub": "Большая перемена",
      "tone": "canteen"
    },
    {
      "id": "hallway",
      "x": 100,
      "y": -430,
      "w": 134,
      "h": 540,
      "title": "Главный коридор",
      "sub": "↑ Классы · Библиотека →",
      "tone": "corridor"
    },
    {
      "id": "hall",
      "x": -260,
      "y": 112,
      "w": 880,
      "h": 273,
      "title": "Актовый зал",
      "sub": "Финальный звонок",
      "tone": "hall"
    }
  ],
  "walls": [
    [
      -270,
      -440,
      900,
      10
    ],
    [
      -270,
      385,
      900,
      10
    ],
    [
      -270,
      -440,
      10,
      835
    ],
    [
      620,
      -440,
      10,
      835
    ],
    [
      90,
      -430,
      10,
      98
    ],
    [
      90,
      -246,
      10,
      132
    ],
    [
      90,
      -32,
      10,
      134
    ],
    [
      234,
      -430,
      10,
      105
    ],
    [
      234,
      -239,
      10,
      137
    ],
    [
      234,
      -16,
      10,
      118
    ],
    [
      -260,
      -210,
      350,
      10
    ],
    [
      244,
      -210,
      376,
      10
    ],
    [
      -260,
      102,
      371,
      10
    ],
    [
      225,
      102,
      395,
      10
    ]
  ],
  "furniture": [
    {
      "kind": "chalkboard",
      "x": -153,
      "y": -420,
      "w": 118,
      "h": 10
    },
    {
      "kind": "chalkboard",
      "x": -155,
      "y": -187,
      "w": 120,
      "h": 10
    },
    {
      "kind": "teacherDesk",
      "x": -140,
      "y": -383,
      "w": 86,
      "h": 25
    },
    {
      "kind": "teacherDesk",
      "x": -142,
      "y": -145,
      "w": 86,
      "h": 23
    },
    {
      "kind": "desk",
      "x": -219,
      "y": -335,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -139,
      "y": -335,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -58,
      "y": -335,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -219,
      "y": -285,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -139,
      "y": -285,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -58,
      "y": -285,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -219,
      "y": -90,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -139,
      "y": -90,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -58,
      "y": -90,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -219,
      "y": -35,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -139,
      "y": -35,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -58,
      "y": -35,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -219,
      "y": 27,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -139,
      "y": 27,
      "w": 40,
      "h": 16
    },
    {
      "kind": "desk",
      "x": -58,
      "y": 27,
      "w": 40,
      "h": 16
    },
    {
      "kind": "shelves",
      "x": 277,
      "y": -372,
      "w": 97,
      "h": 15
    },
    {
      "kind": "shelves",
      "x": 451,
      "y": -372,
      "w": 112,
      "h": 15
    },
    {
      "kind": "shelves",
      "x": 277,
      "y": -301,
      "w": 97,
      "h": 15
    },
    {
      "kind": "shelves",
      "x": 451,
      "y": -301,
      "w": 112,
      "h": 15
    },
    {
      "kind": "readingTable",
      "x": 366,
      "y": -254,
      "w": 80,
      "h": 24
    },
    {
      "kind": "counter",
      "x": 443,
      "y": -178,
      "w": 155,
      "h": 18
    },
    {
      "kind": "lunch",
      "x": 279,
      "y": -114,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 375,
      "y": -114,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 476,
      "y": -114,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 559,
      "y": -114,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 279,
      "y": -57,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 375,
      "y": -57,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 476,
      "y": -57,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 559,
      "y": -57,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 279,
      "y": 12,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 375,
      "y": 12,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 476,
      "y": 12,
      "w": 34,
      "h": 19
    },
    {
      "kind": "lunch",
      "x": 559,
      "y": 12,
      "w": 34,
      "h": 19
    },
    {
      "kind": "bench",
      "x": -214,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -214,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -214,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -156,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -156,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -156,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -98,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -98,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": -98,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 422,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 422,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 422,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 480,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 480,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 480,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 538,
      "y": 202,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 538,
      "y": 252,
      "w": 35,
      "h": 16
    },
    {
      "kind": "bench",
      "x": 538,
      "y": 303,
      "w": 35,
      "h": 16
    },
    {
      "kind": "stage",
      "x": -42,
      "y": 329,
      "w": 451,
      "h": 33
    }
  ],
  "solid": [
    [
      -270,
      -440,
      900,
      10
    ],
    [
      -270,
      385,
      900,
      10
    ],
    [
      -270,
      -440,
      10,
      835
    ],
    [
      620,
      -440,
      10,
      835
    ],
    [
      90,
      -430,
      10,
      98
    ],
    [
      90,
      -246,
      10,
      132
    ],
    [
      90,
      -32,
      10,
      134
    ],
    [
      234,
      -430,
      10,
      105
    ],
    [
      234,
      -239,
      10,
      137
    ],
    [
      234,
      -16,
      10,
      118
    ],
    [
      -260,
      -210,
      350,
      10
    ],
    [
      244,
      -210,
      376,
      10
    ],
    [
      -260,
      102,
      371,
      10
    ],
    [
      225,
      102,
      395,
      10
    ],
    [
      -153,
      -420,
      118,
      10
    ],
    [
      -155,
      -187,
      120,
      10
    ],
    [
      -140,
      -383,
      86,
      25
    ],
    [
      -142,
      -145,
      86,
      23
    ],
    [
      -219,
      -335,
      40,
      16
    ],
    [
      -139,
      -335,
      40,
      16
    ],
    [
      -58,
      -335,
      40,
      16
    ],
    [
      -219,
      -285,
      40,
      16
    ],
    [
      -139,
      -285,
      40,
      16
    ],
    [
      -58,
      -285,
      40,
      16
    ],
    [
      -219,
      -90,
      40,
      16
    ],
    [
      -139,
      -90,
      40,
      16
    ],
    [
      -58,
      -90,
      40,
      16
    ],
    [
      -219,
      -35,
      40,
      16
    ],
    [
      -139,
      -35,
      40,
      16
    ],
    [
      -58,
      -35,
      40,
      16
    ],
    [
      -219,
      27,
      40,
      16
    ],
    [
      -139,
      27,
      40,
      16
    ],
    [
      -58,
      27,
      40,
      16
    ],
    [
      277,
      -372,
      97,
      15
    ],
    [
      451,
      -372,
      112,
      15
    ],
    [
      277,
      -301,
      97,
      15
    ],
    [
      451,
      -301,
      112,
      15
    ],
    [
      366,
      -254,
      80,
      24
    ],
    [
      443,
      -178,
      155,
      18
    ],
    [
      279,
      -114,
      34,
      19
    ],
    [
      375,
      -114,
      34,
      19
    ],
    [
      476,
      -114,
      34,
      19
    ],
    [
      559,
      -114,
      34,
      19
    ],
    [
      279,
      -57,
      34,
      19
    ],
    [
      375,
      -57,
      34,
      19
    ],
    [
      476,
      -57,
      34,
      19
    ],
    [
      559,
      -57,
      34,
      19
    ],
    [
      279,
      12,
      34,
      19
    ],
    [
      375,
      12,
      34,
      19
    ],
    [
      476,
      12,
      34,
      19
    ],
    [
      559,
      12,
      34,
      19
    ],
    [
      -214,
      202,
      35,
      16
    ],
    [
      -214,
      252,
      35,
      16
    ],
    [
      -214,
      303,
      35,
      16
    ],
    [
      -156,
      202,
      35,
      16
    ],
    [
      -156,
      252,
      35,
      16
    ],
    [
      -156,
      303,
      35,
      16
    ],
    [
      -98,
      202,
      35,
      16
    ],
    [
      -98,
      252,
      35,
      16
    ],
    [
      -98,
      303,
      35,
      16
    ],
    [
      422,
      202,
      35,
      16
    ],
    [
      422,
      252,
      35,
      16
    ],
    [
      422,
      303,
      35,
      16
    ],
    [
      480,
      202,
      35,
      16
    ],
    [
      480,
      252,
      35,
      16
    ],
    [
      480,
      303,
      35,
      16
    ],
    [
      538,
      202,
      35,
      16
    ],
    [
      538,
      252,
      35,
      16
    ],
    [
      538,
      303,
      35,
      16
    ],
    [
      -42,
      329,
      451,
      33
    ]
  ]
};
const script=document.currentScript;
const atlas=new Image(),cache=new Map();
let stage=null,stageEnvironment=null;
const N=112, columns={book:0,ghost:1,teacher:2};
const colors={
 classA:["#c4a481","#b49a7c","#4a7768","#726585"],classB:["#ab9aa7","#a593a4","#437374","#7b6896"],
 library:["#9f735e","#987264","#6b566d","#7d5470"],canteen:["#c6a893","#ac8790","#7b5060","#bb7a58"],
 corridor:["#8a9fa1","#a6b6b4","#536a83","#658489"],hall:["#9e7a76","#926968","#644c6a","#9d6e87"]
};
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function line(c,x,y,a,b,ink,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}
function disk(c,x,y,rx,ry,ink){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=ink;c.fill();
}
function room(c,r){
 const [floor,tile,trimR,accent]=colors[r.tone];
 rect(c,r.x,r.y,r.w,r.h,floor);
 c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();
 if(!globalThis.NightmareEnvironment?.school()?.floor(c,r)){
 const board=r.tone.startsWith("class")||r.tone==="library"||r.tone==="hall";
 if(board){
  for(let y=r.y+17;y<r.y+r.h;y+=17){
   line(c,r.x,y,r.x+r.w,y,"#463c4a39",1);
   for(let x=r.x+((y+34)%51+51)%51;x<r.x+r.w;x+=62)line(c,x,y-16,x,y,"#4a3d4c29",.8);
  }
 }else{
  const step=r.tone==="corridor"?22:25;
  for(let y=r.y;y<r.y+r.h;y+=step)for(let x=r.x;x<r.x+r.w;x+=step){
   if((((x-r.x)/step+(y-r.y)/step)|0)%2===0)rect(c,x,y,step,step,tile);
   line(c,x,y,x+step,y,"#5f566a33",1);line(c,x,y,x,y+step,"#5f566a33",1);
  }
 }
 }
 const glow=c.createLinearGradient(r.x,r.y,r.x+40,r.y+r.h);
 glow.addColorStop(0,"#fff2bb22");glow.addColorStop(.55,"#00000000");glow.addColorStop(1,"#34184c22");
 rect(c,r.x,r.y,r.w,r.h,glow);
 if(r.tone==="corridor"){
  line(c,r.x+r.w/2,r.y+13,r.x+r.w/2,r.y+r.h-14,"#e1cc9f5c",1.5);
  for(let y=r.y+54;y<r.y+r.h;y+=87){disk(c,r.x+r.w/2,y,19,8,"#f5e7c144");line(c,r.x+r.w/2-10,y,r.x+r.w/2+10,y,"#f4e7c9a6",2);}
 }
 if(r.tone==="hall"){
  c.strokeStyle="#f1d0a262";c.lineWidth=2;c.strokeRect(r.x+22,r.y+18,r.w-44,r.h-42);
  c.beginPath();c.arc(r.x+r.w/2,r.y+122,50,0,Math.PI*2);c.stroke();
  line(c,r.x+r.w/2-125,r.y+122,r.x+r.w/2+125,r.y+122,"#ffe0ac6e",1.5);
 }
 c.textAlign="center";c.textBaseline="middle";
 const mx=r.x+r.w/2, ly=r.tone==="corridor"?r.y+33:r.y+r.h-29;
 const w=Math.min(r.w-20,r.tone==="corridor"?125:245);
 if(!globalThis.NightmareEnvironment?.school()?.sign(c,mx-w/2,ly-12,w,25)){ rect(c,mx-w/2,ly-12,w,25,trimR+"d9");rect(c,mx-w/2+2,ly-10,w-4,21,"#1b243c36");
 }
 c.fillStyle="#fff0cb";c.font=(r.tone==="corridor"?"bold 10":"bold 16")+"px system-ui,sans-serif";c.fillText(r.title,mx,ly);
 if(r.tone!=="corridor"){c.fillStyle="#fff3d6eb";c.font="9px system-ui,sans-serif";c.fillText(r.sub,mx,ly+19);}
 c.restore();
}
function prop(c,p){
 const {kind,x,y,w,h}=p;
 if(kind!=="chalkboard"&&globalThis.NightmareEnvironment?.school()?.prop(c,p))return;
 if(kind==="chalkboard"){
  if(!globalThis.NightmareEnvironment?.school()?.prop(c,p)){  rect(c,x-3,y-2,w+6,h+5,"#675260");rect(c,x,y,w,h,"#437365");
  line(c,x+2,y+h-2,x+w-2,y+h-2,"#b39877",1.2);
  }
  c.fillStyle="#c7ebba";c.font="7px Georgia";c.textAlign="left";c.fillText("x² + y²     △      2x = 12",x+5,y+7);return;
 }
 if(kind==="stage"){
  rect(c,x-2,y+4,w+4,h+3,"#5a3e55");rect(c,x,y,w,h-3,"#785067");
  for(let i=x+4;i<x+w-2;i+=13)line(c,i,y+2,i,y+h-4,"#ad7b91",2);
  rect(c,x,y,w,3,"#e2a1b7");return;
 }
 const schemes={teacherDesk:["#6c4756","#b68378"],desk:["#6c5a62","#d2b18c"],shelves:["#594452","#936958"],readingTable:["#684961","#b89370"],counter:["#6c627d","#bfb4ba"],lunch:["#87697a","#e3c1a4"],bench:["#685268","#a6808f"]};
 const [a,b]=schemes[kind]||["#675b72","#a78591"];
 rect(c,x-1,y+3,w+2,h+1,"#35304b4b");rect(c,x,y,w,h,a);rect(c,x+2,y+2,w-4,h-5,b);
 line(c,x+2,y+2,x+w-2,y+2,"#ffe8caa0",1);
 if(kind==="desk"){rect(c,x+6,y+4,11,7,"#dbc0d7");line(c,x+24,y+4,x+31,y+7,"#a26579",1.2);rect(c,x+w/2-8,y+h+2,16,5,"#728d8e");}
 if(kind==="teacherDesk"){rect(c,x+13,y+6,14,9,"#d7dccc");rect(c,x+16,y+7,9,1,"#8797b0");disk(c,x+w-14,y+9,5,4,"#9b735f");}
 if(kind==="shelves"){
  const picks=["#836a99","#d9957f","#b1c998","#d6b878","#7e99b0"];
  for(let i=0;i<w-10;i+=7){const q=picks[((i/7)+Math.round(y))%5<0?((i/7)+Math.round(-y))%5:((i/7)+Math.round(y))%5];rect(c,x+4+i,y+4,5,7,q||"#d4a38e");}
  line(c,x+1,y+h-3,x+w-1,y+h-3,"#5b4557",1.4);
 }
 if(kind==="readingTable"){rect(c,x+10,y+7,12,8,"#f0dfb6");rect(c,x+w-24,y+8,10,7,"#b8a7cc");}
 if(kind==="counter"){for(let i=10;i<w-10;i+=21)disk(c,x+i,y+8,5,4,i%2?"#ece9d4":"#e7bca4");}
 if(kind==="lunch"){disk(c,x+10,y+7,4,3,"#f5e6d1");disk(c,x+23,y+7,4,3,"#f5e6d1");}
}
function bakeStage(){
 const b=layout.bounds, layer=document.createElement("canvas");layer.width=b.r-b.l;layer.height=b.d-b.u;
 const c=layer.getContext("2d");c.translate(-b.l,-b.u);
 rect(c,b.l,b.u,layer.width,layer.height,"#575069");
 for(const r of layout.rooms)room(c,r);
 // Warm threshold plates at the four doors and the door to the exam hall.
 for(const v of [[92,-332,9,86],[92,-114,9,82],[233,-325,10,86],[233,-102,10,86],[111,103,114,9]]){if(!globalThis.NightmareEnvironment?.school()?.threshold(c,v))rect(c,...v,"#e2ad899c");}
 for(const p of layout.furniture)prop(c,p);
 for(const [x,y,w,h] of layout.walls){
  if(globalThis.NightmareEnvironment?.school()?.wall(c,x,y,w,h))continue;
  rect(c,x+2,y+3,w+3,h+4,"#30254053");rect(c,x,y,w,h,"#4c3a57");
  rect(c,x,y,w>h?w:3,w>h?3:h,"#82718e");
  if(w>h)line(c,x+2,y+4,x+w-2,y+4,"#b4a7b358",1);
  else line(c,x+4,y+1,x+4,y+h-1,"#b4a7b358",1);
 }
 return layer;
}
function paint(ctx,state){
 const b=layout.bounds;
 const env=!!globalThis.NightmareEnvironment?.school();
 if(!stage||stageEnvironment!==env){stage=bakeStage();stageEnvironment=env;}
 ctx.fillStyle="#202037";ctx.fillRect(b.l-900,b.u-900,b.r-b.l+1800,b.d-b.u+1800);
 ctx.drawImage(stage,b.l,b.u);
 const t=state?.now??0;
 ctx.save();
 ctx.globalAlpha=.055+(1+Math.sin(t*2.35))*.02;
 for(const [x,y] of [[167,-331],[167,-169],[167,6],[166,170],[398,-404],[-80,-403]]){
  if(globalThis.NightmareEnvironment?.school()?.light(ctx,x,y))continue;
  const g=ctx.createRadialGradient(x,y,2,x,y,59);g.addColorStop(0,"#ffe6a7");g.addColorStop(1,"#fff7af00");rect(ctx,x-59,y-59,118,118,g);
 }
 ctx.restore();
 return true;
}
function bakeParts(kind,row){
 if(!atlas.complete||atlas.naturalWidth!==N*3||atlas.naturalHeight!==N*3)return null;
 const input=document.createElement("canvas");input.width=input.height=N;
 const sample=input.getContext("2d",{willReadFrequently:true});
 sample.drawImage(atlas,columns[kind]*N,row*N,N,N,0,0,N,N);
 const raw=sample.getImageData(0,0,N,N).data;
 const labs=new Uint8Array(N*N);let minX=N,minY=N,maxX=0,maxY=0;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(raw[(y*N+x)*4+3]>45){minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);}
 if(maxX<minX||maxY<minY)return null;
 const w=maxX-minX+1,h=maxY-minY+1,mx=minX+w/2;const px=label=>[mx+(label===5?(row===0?-1:1)*w*.19:label===2?-w*.18:label===3?w*.18:0),minY+h*(label===5?.56:label===1?.49:label===4?.5:.67)];
 const regions=kind==="book"?[2,3,1,4]:kind==="ghost"?[4,2,3,1]:[7,6,1,4,5,3];
 // Fixed source coordinates traced against the three teacher paintings. The
 // front and rear have a solid skirt between the shoes; the right view has
 // a near heel in front of the further toe. Never split that skirt into legs.
 const feet=[[[48,96],[73,96]],[[40,95],[56,95]],[[37,94],[68,94]]][row];
 function footAt(x,y){
  if(row===1){if(y>=95&&x<=46)return 6;if(y>=95&&x>=47)return 7;}
  else if(row===0){if(y>=96&&x<55)return 6;if(y>=96&&x>=68)return 7;}
  else if(y>=94){if(x<46)return 6;if(x>62)return 7;}
  return 0;
 }
 function rule(x,y){
  const u=(x-minX)/w,v=(y-minY)/h;
  if(kind==="book"){if(v>.67)return u<.5?2:3;if(v<.55&&Math.abs(u-.5)>.30)return 4;return 1;}
  if(kind==="ghost"){if(v>.71)return 4;if(v>.35&&v<.71&&Math.abs(u-.5)>.32)return u<.5?2:3;return 1;}
  if(v>.20&&v<.71&&(row===0?u<.26:row===1?u>.77:u>.78))return 5;
  if(v<.51)return 4;
  const foot=footAt(x,y);if(foot)return foot;
  if(v<.75&&(row===1?u>.72:Math.abs(u-.5)>.30))return 3;
  return 1;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(raw[(y*N+x)*4+3])labs[y*N+x]=rule(x,y);
 function part(label){
  // A one-pixel overlap acts as an underlap at a rotating joint.
  const layer=document.createElement("canvas");layer.width=layer.height=N;
  const c=layer.getContext("2d"),im=c.createImageData(N,N);let has=false;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const j=y*N+x,k=j*4;if(!raw[k+3])continue;
   const footUnderlap=kind==="teacher"&&label>=6&&y<feet[label-6][1]&&y>=feet[label-6][1]-3&&Math.abs(x-feet[label-6][0])<5;
   const contains=labs[j]===label||footUnderlap||(label===1&&((x>0&&labs[j-1]===1)||(y>0&&labs[j-N]===1)||(x+1<N&&labs[j+1]===1)||(y+1<N&&labs[j+N]===1)));
   if(!contains)continue;im.data[k]=raw[k];im.data[k+1]=raw[k+1];im.data[k+2]=raw[k+2];im.data[k+3]=raw[k+3];has=true;
  }
  if(!has)return null;c.putImageData(im,0,0);return {img:layer, label, pivot:kind==="teacher"&&label>=6?feet[label-6]:px(label)};
 }
 return regions.map(part).filter(Boolean);
}
function get(kind,row){const k=kind+":"+row;if(cache.has(k))return cache.get(k);const p=bakeParts(kind,row);if(p)cache.set(k,p);return p;}
function draw(ctx,o){
 if(!Object.hasOwn(columns,o.kind))return false;
 const row=o.dir==="up"?2:o.dir==="left"||o.dir==="right"?1:0,p=get(o.kind,row);
 if(!p)return false;
 const t=o.now??0,phase=o.phase??0,k=o.kind,m=o.moving?1:0,attack=o.attack?1:0;
 const seed=t*(k==="book"?9.2:k==="ghost"?5.2:11.2)+phase;
 const gait=Number.isFinite(o.stepPhase)?o.stepPhase:seed;
 const hop=k==="book"?Math.max(0,Math.sin(seed))**1.6*(m?15:4):k==="ghost"?7+Math.sin(seed)*3.7:Math.abs(Math.sin(gait))*1.35*m;
 const s=k==="teacher"?.83:k==="ghost"?.43:.36;
 const anchor=k==="teacher"?17:5;
 ctx.save();ctx.translate(o.x,o.y);
 disk(ctx,0,anchor-1,(k==="teacher"?25:13)*(1-hop*.018),k==="teacher"?7:4,"#29224077");
 if(k==="ghost")ctx.globalAlpha*=.91;
 ctx.translate(0,-hop);
 if(o.dir==="left")ctx.scale(-1,1);
 ctx.translate(-N*s*.5,anchor-N*s);ctx.scale(s,s);
 for(const {img,label,pivot:[x,y]} of p){
  let angle=0,dx=0,dy=0;
  if(k==="book"){angle=label===4?.18*Math.sin(seed):label===2||label===3?(label===2?-1:1)*.38*Math.cos(seed)*m:.05*Math.cos(seed);dy=label===3?2*Math.cos(seed):0;}
  if(k==="ghost"){angle=label===4?.14*Math.sin(seed):label===2||label===3?.2*Math.sin(seed+(label===2?2:0)):.048*Math.cos(seed);}
  if(k==="teacher"){
   angle=label===5?(row===0?1:-1)*(.17*attack+.07*Math.sin(seed)):label===4?.038*Math.sin(seed*.39)+(attack?.055:0):label===3?-.17*attack+.07*Math.sin(gait)*m:0;
   if(label>=6&&m){
    const q=((gait/(2*Math.PI)+(label===7?.5:0))%1+1)%1;
    const swing=q>=.59, u=swing?(q-.59)/.41:0;
    const lift=swing?Math.sin(u*Math.PI):0;
    const reach=swing?6.5*(2*(u*u*(3-2*u))-1):6.5*(1-2*q/.59);
    if(row===1){dx=reach;dy=hop/s-lift*3.1;angle=-reach*.020;}
    else{dx=(label===6?-1:1)*lift*.9;dy=hop/s+(row===2?-1:1)*reach*.29-lift*2.8;angle=0;}
   }
  }
  ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(angle);ctx.drawImage(img,-x,-y);ctx.restore();
 }
 ctx.restore();return true;
}
atlas.src=new URL("school-atlas-v1.png",script.src).href;
window.NightmareSchool={layout,paint,draw};
})();
