(function(root){'use strict';
const data=root.NightmareSkillTreeV3,rules=root.NightmareSkillV3Rules,nodes=Object.fromEntries(data.trees.flatMap(a=>a.nodes.map(n=>[n.id,n]))),types={point:'Точечный удар',area:'Зона',beam:'Луч / линия',push:'Отталкивание',chain:'Цепной удар',self:'Личная пассивка',team:'Командная аура',enemy:'Боевая пассивка',summon:'Спутник · пассивный',wall:'Преграда',heal:'Лечение',shield:'Защита',revive:'Воскрешение',utility:'Поддержка'},labels={damage:'Урон',cd:'Откат',radius:'Радиус',resist:'Снижение урона',heal:'Лечение',healRate:'Лечение в секунду',bonusHeal:'Бонус лечения',bonusDmg:'Бонус урона',shield:'Щит',revive:'HP после подъёма',echo:'Доля урона повтора',trailTime:'Время жизни следа',freezeTime:'Полная заморозка',healCap:'Лимит лечения'},unit={cd:' с',radius:' м',resist:'%',bonusHeal:'%',bonusDmg:'%',echo:'%',heal:' HP',healRate:' HP/с',shield:' HP',revive:' HP',trailTime:' с',freezeTime:' с',healCap:' HP'};
const METRE=32,HP_UNIT=25,balance=root.NightmarePassiveBalanceV1,rebalance=!!balance&&root.NightmarePassiveRebalanceEnabled!==false;
const stats=(k,r=1)=>{const n=nodes[k],s={...rules[k],id:k,rank:r,school:k.split(':')[0],passive:n.passive,cd:n.cd||rules[k].cd||0};s[n.stat]=n.ranks[Math.max(0,Math.min(4,r-1))];if(rebalance&&n.passive)for(const [field,value] of Object.entries(balance.profiles[k]))s[field]=Array.isArray(value)?value[Math.max(0,Math.min(4,r-1))]:value;return s};
function effectiveStats(k,r=1,mods={}){const s=stats(k,r),rf=1+Math.max(0,Math.min(35,mods.rangePct||0))/100,af=1+Math.max(0,Math.min(25,mods.radiusPct||0))/100;
 if(s.range!=null)s.range*=rf;if(s.radius!=null)s.radius*=af;else if(s.mode==='decoy')s.radius=168/METRE*af;s._rangeFactor=rf;s._radiusFactor=af;return s}
function geometry(k,r=1,mods={}){const s=effectiveStats(k,r,mods),m=s.mode,rf=s._rangeFactor,af=s._radiusFactor;
 const reach=m==='line'?(s.range??200*rf):m==='blink'?s.range*METRE:['target','chain','targetTicks'].includes(m)?180*rf:['healTarget','healTargetTicks','shieldTarget','revive'].includes(m)?160*rf:192*rf;
 return {mode:m,range:reach,radius:(m==='firewall'?1.5*af:s.radius??1.8*af)*METRE}}
const equippedMods=()=>typeof skillGearModifiers==='function'?skillGearModifiers():{};
const permitted=(side,k)=>!!nodes[k]&&(!['light','dark'].includes(k.split(':')[0])||k.startsWith(side+':'));
const starter=side=>side==='dark'?'dark:bite':'light:spark';
const roots=side=>Object.keys(nodes).filter(k=>permitted(side,k)&&nodes[k].requires.length===0&&!nodes[k].passive);
function install(catalog,sp,text){for(const [k,n] of Object.entries(nodes)){const t=data.trees.find(t=>k.startsWith(t.id+':')),s=stats(k),mode=s.mode;
 const aim=['line','blink'].includes(mode)?'line':['area','areaTicks','stoneWall','thornWall','firewall','grove','healAreaTicks','resistArea','decoy'].includes(mode)?'ground':['target','targetTicks','chain','healTarget','healTargetTicks','shieldTarget'].includes(mode)?'target':'self';
 catalog[k]={school:k.split(':')[0],requires:n.requires,note:n.desc,mode:mode==='revive'?'reviveTarget':mode,cd:s.cd,damage:(s.damage||0)/HP_UNIT,heal:s.heal||0,icon:t.icon,label:n.name,radius:(s.radius||1.8)*METRE,width:s.width||18,range:s.range||180,passive:n.passive,v3:true};sp[k]=[t.icon,n.name,s.cd,aim];text[k]=[types[n.type],n.desc,t.color]}}
function fact(k,r,mods={}){const s=effectiveStats(k,r,mods),n=nodes[k],g=geometry(k,r,mods);return [s.damage!=null?'Урон '+s.damage:null,s.heal!=null?'Лечение '+s.heal:null,s.healRate!=null?'Лечение '+s.healRate+' HP/с':null,s.bonusDmg!=null?'Урон +'+s.bonusDmg+'%':null,s.bonusHeal!=null?'Лечение +'+s.bonusHeal+'%':null,s.resist!=null?'Снижение '+s.resist+'%':null,s.shield!=null?'Щит '+s.shield+' HP':null,s.interval?'Интервал '+s.interval+' с':null,s.cd?'Откат '+s.cd+' с':n.passive?'Пассивно':null,s.radius!=null?'Радиус '+Number(s.radius.toFixed(3))+' м':null,!n.passive&&['target','targetTicks','chain','line','area','areaTicks','healAreaTicks','healTarget','healTargetTicks','shieldTarget','revive','resistArea','blink','firewall','stoneWall','thornWall','grove','decoy'].includes(s.mode)?'Дальность '+Number((g.range/METRE).toFixed(3))+' м':n.passive&&s.range!=null?'Дальность выбора цели '+Number(s.range.toFixed(3))+' м':null].filter(Boolean).join(' · ')}
let detailReturn=null;
function openDetail(k){
 const outer=$('treeScroll'),inner=$('treeBranches').querySelector('.v3-tree-scroll');
 if(!treeDetail||!detailReturn)detailReturn={branch,top:outer.scrollTop,left:inner?.scrollLeft||0,gridY:inner?inner.getBoundingClientRect().top-outer.getBoundingClientRect().top:null,key:k};
 branch=k.split(':')[0];treeDetail=k;renderTree();$('talentDetails')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function closeDetail(){
 const saved=detailReturn,outer=$('treeScroll');treeDetail=null;detailReturn=null;
 if(saved)branch=saved.branch;
 renderTree();
 if(saved){
  const inner=$('treeBranches').querySelector('.v3-tree-scroll');if(inner)inner.scrollLeft=saved.left;
  const card=Array.from($('treeBranches').querySelectorAll('[data-talent]')).find(b=>b.dataset.talent===saved.key);
  if(card)card.focus({preventScroll:true});outer.scrollTop=saved.top;
  if(inner&&saved.gridY!==null){const delta=inner.getBoundingClientRect().top-outer.getBoundingClientRect().top-saved.gridY;outer.scrollTop+=delta;}
 }
}
function render(){
 $('treeStatus').textContent='Уровень '+level+' · Опыт '+xpText(xp)+'/'+xpNeed()+' · Очки: '+skillPoints;
 $('treeReset').disabled=!refundableSkills()||!!net?.training;if($('treeReset').disabled)showSkillReset(false);else refreshSkillResetInfo();
 $('treePanel').classList.remove('starter-pick');$('treeTitle').textContent='Дерево навыков';$('treeClose').disabled=false;$('treeClose').textContent=twilight?'В бой':'В город';
 const known=Object.keys(ranks).filter(k=>permitted(mage,k)&&allocation(k).power),active=known.filter(k=>!nodes[k].passive),passives=known.filter(k=>nodes[k].passive),deck=$('learnedDeck'),lib=$('learnedLibrary'),tabs=$('treeTabs'),area=$('treeBranches');
 if(!known.includes(equippedChoice))equippedChoice=null;const choose=k=>{equippedChoice=k;renderTree()};deckUI(deck,learnedSlots,equippedChoice,choose,assignLearned,!!net?.training,clearLearned,undefined,v3SlotLimit()===3);
 tabs.replaceChildren();lib.replaceChildren();area.replaceChildren();lib.append(ui('h3','section-label','Активные · '+active.length));const inv=ui('div','spell-inventory');for(const k of active)inv.append(spellTile(k,true,equippedChoice,choose,assignLearned,deck));lib.append(inv);
 if(passives.length){lib.append(ui('h3','section-label','Пассивные · '+passives.length));const list=ui('div','spell-inventory');for(const k of passives)list.append(spellTile(k,true,equippedChoice,choose,assignLearned,deck));lib.append(list)}
 const available=data.trees.filter(t=>!['light','dark'].includes(t.id)||t.id===mage);if(!available.some(t=>t.id===branch))branch=mage;
 for(const school of available){const b=tap('mini',school.icon+' '+school.name,()=>{branch=school.id;treeDetail=null;detailReturn=null;$('treeScroll').scrollTop=0;renderTree()});b.setAttribute('aria-pressed',String(branch===school.id));tabs.append(b)}
 const tree=available.find(a=>a.id===branch);area.append(ui('h3','school-title',tree.name),ui('p','school-guide',tree.desc));
 const scroll=ui('div','v3-tree-scroll'),grid=ui('div','v3-tree-grid');grid.style.setProperty('--v3-cols',Math.max(...tree.nodes.map(n=>n.x))+1);grid.style.setProperty('--v3-rows',Math.max(...tree.nodes.map(n=>n.y))+1);grid.style.setProperty('--v3-tone',tree.color);scroll.append(grid);area.append(scroll);if(detailReturn&&detailReturn.branch===branch)scroll.scrollLeft=detailReturn.left;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','v3-tree-lines');grid.append(svg);const cards=new Map();
 for(const n of tree.nodes){const current=allocation(n.id).power,locked=n.requires.some(p=>!allocation(p).power),s=stats(n.id,current||1);const b=tap('v3-talent','',()=>openDetail(n.id));b.style.gridColumn=n.x+1;b.style.gridRow=n.y+1;b.dataset.talent=n.id;b.classList.toggle('locked',locked);b.classList.toggle('selected',treeDetail===n.id);b.append(ui('strong','',n.name),ui('small','',types[n.type]),ui('div','v3-cardstats',(s.damage!=null?'Урон '+s.damage:s.heal!=null?'Леч. '+s.heal:'Урон 0')+' · '+(s.cd?'Откат '+s.cd+' с':'пасс.')),ui('small','',current+'/5'));grid.append(b);cards.set(n.id,b)}
 const lines=()=>{svg.replaceChildren();const rect=grid.getBoundingClientRect();for(const n of tree.nodes){const to=cards.get(n.id).getBoundingClientRect();for(const dep of n.requires){const from=cards.get(dep).getBoundingClientRect();const l=document.createElementNS('http://www.w3.org/2000/svg','path'),x1=from.left+from.width/2-rect.left,y1=from.bottom-rect.top,x2=to.left+to.width/2-rect.left,y2=to.top-rect.top;l.setAttribute('d',`M${x1} ${y1} C${x1} ${(y1+y2)/2} ${x2} ${(y1+y2)/2} ${x2} ${y2}`);l.setAttribute('stroke',allocation(dep).power?tree.color:'#625a76');l.setAttribute('fill','none');l.setAttribute('stroke-width','1.8');svg.append(l)}}};requestAnimationFrame(lines);
 const n=tree.nodes.find(n=>n.id===treeDetail);if(!n){detailReturn=null;return;}const rr=allocation(n.id).power,locked=n.requires.filter(k=>!allocation(k).power);const detail=ui('section','talent-details v3-detail-card');detail.id='talentDetails';detail.style.setProperty('--tone',tree.color);
 const close=tap('v3-detail-close','\u00d7',closeDetail);close.type='button';close.setAttribute('aria-label','\u0417\u0430\u043a\u0440\u044b\u0442\u044c \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0443 \u043d\u0430\u0432\u044b\u043a\u0430');detail.append(close);detail.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeDetail()}});
 detail.append(ui('h3','',n.name+' · '+rr+'/5'),ui('strong','target-label',types[n.type]),ui('p','',n.desc),ui('strong','spell-data',fact(n.id,rr||1,equippedMods())),ui('p','',n.passive&&rebalance?'Калиброванные параметры растут с рангом; текущие значения показаны выше.':labels[n.stat]+' растёт с рангом; остальные параметры неизменны.'));
 const mods=equippedMods();if(mods.rangePct||mods.radiusPct)detail.append(ui('p','','Экипировка: дальность +'+(mods.rangePct||0)+'%, радиус +'+(mods.radiusPct||0)+'%. Таблица рангов показывает базовые параметры.'));const table=ui('div','v3-rank-table');for(let i=1;i<=5;i++){const row=ui('span','',i+': '+stats(n.id,i)[n.stat]+(unit[n.stat]||''));row.classList.toggle('active',rr===i);table.append(row)}detail.append(table);
 if(n.stat==='radius'){const radii=ui('div','v3-radii');const svg2=document.createElementNS('http://www.w3.org/2000/svg','svg');svg2.setAttribute('viewBox','0 0 80 80');for(const [v,dashed] of [[stats(n.id,Math.min(5,rr+1)).radius,true],[stats(n.id,Math.max(1,rr)).radius,false]]){const o=document.createElementNS('http://www.w3.org/2000/svg','circle');o.setAttribute('cx','40');o.setAttribute('cy','40');o.setAttribute('r',String(v/Math.max(...[1,2,3,4,5].map(i=>stats(n.id,i).radius))*35));o.setAttribute('stroke',tree.color);o.setAttribute('fill',dashed?'none':tree.color);o.setAttribute('fill-opacity','.18');if(dashed)o.setAttribute('stroke-dasharray','3 3');svg2.append(o)}radii.append(svg2,ui('span','','Радиус текущего и следующего ранга'));detail.append(radii)}
 if(locked.length)detail.append(ui('p','','Сначала: '+locked.map(k=>nodes[k].name+' I').join(', ')));
 const upgrade=tap('skill-node',rr?'Повысить ранг · 1 очко':'Изучить · 1 очко',()=>{if(purchase(n.id,'power'))renderTree()});upgrade.disabled=rr>=5||skillPoints<1||locked.length>0||!!net?.training;detail.append(upgrade);
 if(n.passive)detail.append(ui('p','','Работает только после изучения, установки в боевой слот и ручного включения в кошмаре. Занимает место удара.'));if(rr){const equip=tap('skill-node','В боевой слот',()=>{choose(n.id);$('treeScroll').scrollTop=0});detail.append(equip)}
 area.append(detail);
}
root.NightmareSkillV3Runtime={nodes,data,stats,rules,types,labels,permitted,starter,roots,install,fact,render,METRE,HP_UNIT,balance,rebalance,effectiveStats,geometry};
})(globalThis);
