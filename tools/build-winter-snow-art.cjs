/* Original winter terrain cels. Development only: Node + sharp, no game runtime dependency. */
const path=require('node:path');
const sharp=require('sharp');
const W=256,H=112,COLS=4;
const profile=[
 // Ploughed curb banks: flowing over a curb with clumps of varied heights.
 [29,18,14,19,12,15,22,18,31], [31,25,15,22,18,14,20,27,32],
 [26,16,19,10,14,22,13,21,30], [30,24,20,15,10,17,13,21,26],
 // Garden/grass drifts: thicker asymmetrical top, powder-filled shoulders.
 [34,27,17,10,17,22,16,26,34], [33,17,11,19,25,20,25,28,35],
 [35,30,23,18,13,18,11,20,33], [33,20,13,19,12,13,20,27,32],
 // Translucent slush remnants: low, flat broken edges.
 [29,27,23,27,20,24,22,26,32], [29,26,28,21,23,20,27,27,32],
 [31,25,25,20,25,25,21,27,32], [29,27,24,22,25,21,22,27,29],
 // Snow on roof eaves, more continuous but broken in silhouette.
 [29,21,14,14,18,16,17,21,28], [30,23,19,18,12,17,14,20,29],
 [32,23,15,18,13,20,19,25,29], [29,23,19,13,14,18,17,22,30]
];
const f=n=>Math.round(n*100)/100;
function soft(points){
 return points.slice(0,-1).map(([x,y],i)=>{
  const [a,b]=points[i+1],p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+2)];
  return `C${f(x+(a-p[0])/5)},${f(y+(b-p[1])/5)} ${f(a-(q[0]-x)/5)},${f(b-(q[1]-y)/5)} ${f(a)},${f(b)}`;
 }).join(' ');
}
function shape(pts){return 'M'+pts[0].join(',')+' '+soft([...pts,pts[0]])+' Z';}
function seeded(state){return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function sprite(ylist,i){
 const rng=seeded(170107+i*1031),row=i>>2,flat=row===2;
 const top=ylist.map((y,j)=>[8+j*14+(rng()-.5)*4,y]),bottom=top.map(([x,y],j)=>[x+(rng()-.5)*4,34+Math.sin(j*Math.PI/8)*(flat?3:5)+(rng()-.5)*6]).reverse();
 top[0][1]=bottom.at(-1)[1]-1.3;top.at(-1)[1]=bottom[0][1]-1.7;
 const silhouette=shape([...top,...bottom]),opacity=flat?'.70':row===3?'.96':'.94';
 const ridge=top.map(([x,y],j)=>[x,y+(j===0||j===8?0:3+rng()*3)]);
 const shadow=shape([...top.map(([x,y],j)=>[x,y+7+(j%2)]),...bottom.map(([x,y],j)=>[x+2,y+3+(j%4)*.7])]);
 const foot=shape([...top.map(([x,y],j)=>[x*0.997,Math.max(y+1,30+Math.sin(j)*2)]),...bottom]);
 let detail='';
 for(let p=0;p<(flat?31:64);p++){
  let x=9+rng()*112,y=14+rng()*27,r=.19+rng()*(flat?.96:1.16);
  detail+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r*1.55)}" ry="${f(r*.6)}" fill="${p%3?'#f6fbff':'#6d93b0'}" opacity="${f(.08+rng()*.25)}"/>`;
 }
 for(let k=1;k<8;k++){
  const [x,y]=top[k],w=3+rng()*9;
  if(k%3!==i%3)detail+=`<path d="M${f(x-w)},${f(y+4)} q${f(w)},-3 ${f(w*1.68)},0" stroke="#f7fbff" stroke-opacity="${flat?.16:.31}" stroke-width="${flat?.6:1}" fill="none" stroke-linecap="round"/>`;
 }
 let crumbs='';
 if(row!==3)for(let j=0;j<(flat?15:7);j++){
  const x=10+rng()*110,y=35.5+rng()*(flat?10:8),w=.4+rng()*(flat?2.3:1.2);
  crumbs+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w*.42)}" transform="rotate(-13 ${f(x)} ${f(y)})" fill="${j%3?'#b3cfde':'#6486a0'}" opacity="${f(.2+rng()*.42)}"/>`;
 }
 const [hi,mid,low]=flat?['#b0ccd9','#a2bccb','#6e879d']:row===1?['#e1edf3','#bccfdd','#789bb5']:['#dbe9ee','#bacfdd','#7198b1'];
 return `<g transform="translate(${(i%COLS)*W},${row*H}) scale(2)">
 <defs><linearGradient id="g${i}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${hi}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient><clipPath id="c${i}"><path d="${silhouette}"/></clipPath></defs>
 <path d="${shadow}" fill="#253749" opacity="${flat?.14:.22}"/>
 ${crumbs}
 <path d="${silhouette}" fill="url(#g${i})" opacity="${opacity}"/>
 <g clip-path="url(#c${i})">
 <path d="${foot}" fill="#7194ad" opacity="${flat?.30:.35}"/>
 <path d="M${ridge[0].join(',')} ${soft(ridge)}" stroke="#f3f8fc" stroke-opacity="${flat?.21:.34}" stroke-width="${flat?1:1.5}" fill="none"/>
 ${detail}
 </g></g>`;
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W*COLS} ${H*4}" width="${W*COLS}" height="${H*4}">${profile.map(sprite).join('')}</svg>`;
sharp(Buffer.from(svg)).png({compressionLevel:9,adaptiveFiltering:true}).toFile(path.join(__dirname,'../client/winter-snow-atlas-v1.png')).catch(e=>{console.error(e);process.exitCode=1;});
