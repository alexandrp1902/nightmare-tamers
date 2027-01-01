/* Original soft-edged snow, rendered in the game's overhead 2.5D perspective.
 * Development only: Node + sharp. Vertical road banks are separately designed,
 * use the same world-space lighting, and are NEVER rotations of H sprites.
 */
const sharp=require('sharp'),path=require('node:path');
const W=1024,H=704,rgba=Buffer.alloc(W*H*4);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
function sm(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25;}
function hash(a,b,s){
 let n=(Math.imul(a+17,374761393)^Math.imul(b+29,668265263)^Math.imul(s+71,1274126177))>>>0;
 n=Math.imul(n^(n>>>13),1274126177)>>>0;return ((n^(n>>>16))>>>0)/4294967295;
}
// Each entry describes independent, overlapping rounded footprints as x,y,rx,ry,height
// in fractional local dimensions. Low height is actual simulated snow thickness.
const horizontal=[
 [[.18,.52,.14,.14,3],[.37,.49,.21,.20,4],[.60,.51,.19,.19,3.6],[.81,.46,.15,.16,3.8]],
 [[.22,.45,.16,.16,3.3],[.39,.55,.22,.18,4.6],[.64,.51,.19,.20,4],[.84,.60,.10,.12,2.3]],
 [[.16,.55,.11,.11,2.5],[.32,.49,.20,.21,4.2],[.57,.45,.22,.16,3.5],[.76,.50,.19,.17,3.9]],
 [[.20,.53,.16,.18,3.5],[.44,.48,.24,.18,4.2],[.66,.56,.16,.15,3],[.83,.48,.11,.11,2.7]],
 // Flat lawn accumulations, asymmetrical irregular contours, not mountain peaks.
 [[.23,.57,.20,.16,2.6],[.43,.44,.26,.25,5],[.67,.54,.20,.17,2.8],[.74,.41,.12,.12,2]],
 [[.20,.49,.15,.17,2.8],[.37,.45,.21,.21,3.3],[.57,.58,.24,.20,4.1],[.79,.52,.14,.14,2.4]],
 [[.27,.44,.23,.19,4.1],[.48,.55,.22,.24,4.6],[.72,.57,.20,.14,2.7],[.82,.43,.10,.13,2]],
 [[.22,.55,.16,.15,3],[.39,.43,.19,.20,4.1],[.59,.43,.17,.17,3.7],[.73,.57,.21,.20,4]],
 // Thin brushed-off snow crumbs and shallow, wet slush.
 [[.20,.48,.17,.09,.45],[.42,.54,.12,.075,.35],[.65,.46,.20,.11,.75],[.86,.60,.07,.06,.30]],
 [[.15,.56,.10,.09,.40],[.29,.48,.14,.10,.40],[.59,.53,.22,.11,.75],[.81,.46,.10,.055,.2]],
 [[.23,.51,.18,.085,.60],[.47,.45,.15,.11,.60],[.74,.59,.18,.10,.35]],
 [[.22,.51,.19,.11,.51],[.47,.53,.12,.065,.35],[.70,.48,.22,.09,.60],[.87,.60,.06,.045,.15]],
 // Thicker, still low rounded eave snow.
 [[.16,.51,.13,.21,4],[.37,.48,.23,.22,5],[.62,.50,.22,.22,4],[.83,.53,.13,.16,3]],
 [[.18,.53,.16,.18,3],[.42,.50,.25,.24,5],[.69,.49,.19,.19,4],[.84,.50,.10,.15,3]],
 [[.20,.48,.17,.21,4],[.42,.54,.22,.21,4.5],[.63,.47,.20,.22,4],[.82,.57,.14,.15,3]],
 [[.21,.52,.17,.18,3.7],[.46,.48,.25,.22,5],[.71,.57,.18,.20,4.3],[.86,.52,.07,.12,2.5]]
];
// Separate vertical footprints with winding curb profile, rounded shoulders and
// variations designed to fit the N/S edge as seen from the same camera.
const vertical=[
 [[.44,.16,.17,.12,3.1],[.51,.31,.20,.18,3.8],[.60,.51,.17,.22,4.2],[.44,.76,.20,.18,3.3],[.50,.88,.10,.07,2]],
 [[.56,.14,.13,.10,2.8],[.43,.30,.21,.18,4.2],[.40,.51,.18,.20,3.2],[.61,.70,.20,.22,4.1],[.57,.85,.14,.10,2.9]],
 [[.48,.20,.20,.17,3.5],[.54,.39,.18,.20,4.5],[.43,.59,.18,.18,3.7],[.52,.78,.21,.15,3.8]],
 [[.49,.13,.13,.09,2.5],[.59,.29,.19,.21,4.4],[.52,.51,.23,.17,3.7],[.39,.71,.18,.19,3.4],[.48,.86,.13,.09,2.7]],
 [[.49,.22,.12,.175,.6],[.60,.49,.09,.12,.4],[.45,.75,.12,.17,.55]],
 [[.43,.17,.09,.10,.4],[.48,.36,.12,.18,.6],[.60,.66,.08,.15,.3],[.50,.86,.095,.07,.3]],
 [[.61,.21,.12,.15,.55],[.45,.48,.11,.14,.45],[.51,.76,.13,.16,.65]],
 [[.48,.20,.13,.16,.55],[.57,.41,.08,.11,.30],[.46,.64,.13,.12,.50],[.63,.83,.08,.09,.25]]
];
function encode(ox,oy,w,h,raw,kind,id){
 const thin=kind==='slush',roof=kind==='roof';
 const nodes=raw.map(([x,y,rx,ry,z])=>[(.5+(x-.5)*.90)*w,(.5+(y-.5)*.90)*h,rx*w*.90,ry*h*.90,z]);
 function field(x,y){
  let d=-200,z=0;
  for(const [cx,cy,rx,ry,peak] of nodes){
   const r2=((x-cx)/rx)**2+((y-cy)/ry)**2;
   d=sm(d,(1-Math.sqrt(r2))*Math.min(rx,ry),thin?1.8:4.1);
   const cap=peak*Math.sqrt(clamp(1-r2));z=sm(z,cap,thin?.10:.80);
  }
  return [d,z];
 }
 function paint(x,y){
  const [d,z]=field(x,y),[shadowD]=field(x-1.8,y-3.1);
  // Faded powder edge plus blue-gray ambient contact shadow on the ground.
  const grit=(hash(x,y,id)-.5),cloud=(hash(x>>2,y>>2,id+23)-.5);
  const mask=smooth(-2.5,2.5,d+grit*.4+cloud*.85)*(thin?.68:roof?.98:.94);
  const shadow=smooth(-6,3,shadowD)*(thin?.05:.12);
  const localZ=z,dx=(field(x+1,y)[1]-field(x-1,y)[1])*.5,dy=(field(x,y+1)[1]-field(x,y-1)[1])*.5;
  // Low rounded relief lit consistently from upper-left in WORLD orientation.
  const lit=clamp(.81+(.46*dx+.62*dy),.35,1.15);
  const core=smooth(-1,8,d),bright=clamp(.60*lit+.24*core+.10*Math.min(localZ/4,1)+.022*grit+.050*cloud);
  const colors=thin?[113,145,165,210,229,238]:[135,166,191,245,249,253];
  const snow=colors.slice(0,3).map((a,i)=>a+(colors[i+3]-a)*bright);
  const a=mask+shadow*(1-mask);
  if(a<.004)return [0,0,0,0];
  const shade=[24,45,68];
  return [...shade.map((s,i)=>Math.round((snow[i]*mask+s*shadow*(1-mask))/a)),Math.round(a*255)];
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  // All shapes have an unused transparent margin; avoid clipped texture seams.
  const [r,g,b,a]=paint(x,y),i=((oy+y)*W+ox+x)*4;
  rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=Math.round(a*smooth(0,8,Math.min(x,y,w-1-x,h-1-y)));
 }
}
horizontal.forEach((p,i)=>encode((i%4)*256,(i>>2)*112,256,112,p,['curb','lawn','slush','roof'][i>>2],i));
vertical.forEach((p,i)=>encode(i*112,448,112,256,p,i<4?'curb':'slush',i+20));
sharp(rgba,{raw:{width:W,height:H,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true,palette:false}).toFile(path.join(__dirname,'../client/winter-snow-atlas-v1.png')).catch(e=>{console.error(e);process.exitCode=1;});
