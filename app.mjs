import {fresh4DefaultHeadwind,magnusDefaults,validMagnus,calculate,categories,normalize,carryDriftDefaults,defaultLongWindMultiplier,referenceWindPerRing,spinCorrections,estimateRollout,distanceFromRingOffset,secondaryWind,secondaryCurlDefaults,validSecondaryCurlSettings,secondaryCalibration,secondaryLateralMethods,secondarySpinLimits,maxFreshElevationPercent,freshPullStarts} from './engine.mjs';
const db=await (await fetch('./clubs.json')).json();
const keys=Object.keys(categories), $=id=>document.getElementById(id);
const stats=['power','accuracy','topspin','backspin','curl','ballguide'];
const defaults=()=>({longIronCalibration:2,ringAnchorsVersion:3,dynamic:true,sensitivity:0,precision:2,balls:[0,3,5,7,10,13],
 model:Object.fromEntries(keys.map(k=>[k,categories[k].slice(2)]))});
const types=['Star','Tri','Shield'];
const emptyPerks=()=>types.map(()=>({name:'',effects:{}}));
function validPerks(perks){
 return perks===undefined || (Array.isArray(perks)&&perks.length===3&&perks.every(p=>
  typeof p.name==='string'&&p.effects&&typeof p.effects==='object'&&!Array.isArray(p.effects)&&Object.entries(p.effects).every(([key,e])=>
   keys.includes(key)&&e&&typeof e==='object'&&!Array.isArray(e)&&Object.entries(e).every(([n,v])=>stats.includes(n)&&Number.isFinite(v)))));
}
function effectiveStat(bag,key,slot,stat,manual=true){
 if(manual&&slot.overrides[stat]!==undefined)return slot.overrides[stat];
 const base=db[key][slot.club][stat][slot.level-1];
 return Math.max(0,(bag.perks??[]).reduce((v,p)=>v+(p.effects[key]?.[stat]??0),base));
}
const freshClub=()=>({club:1,level:1,overrides:{},min:null,yards:null});
const freshSet=()=>Object.fromEntries(keys.map(k=>[k,freshClub()]));
const shotDefaults={wind:0,angle:0,elevation:0,freshElevation:0,ball:0,pct:100,secondaryMethod:'curl',autoCarrySpin:false,appliedSpin:null,appliedSide:null};
const fresh=()=>({version:1,bag:0,key:'drivers',...shotDefaults,settings:defaults(),
 challenge:freshSet(),bags:Array.from({length:5},freshSet)});
const bounded=(v,min,max=Infinity)=>Number.isFinite(v)&&v>=min&&v<=max;
const integer=(v,min,max)=>Number.isInteger(v)&&bounded(v,min,max);
function valid(s){
 try{
  const p=s.settings;
  return s.version===1&&integer(s.bag,0,4)&&keys.includes(s.key)&&bounded(s.wind,0)&&bounded(s.angle,0,360)&&integer(s.ball,0,5)&&integer(s.elevation,-50,100)&&bounded(s.pct,0,100)&&
  (s.freshElevation===undefined||integer(s.freshElevation*2,-2*maxFreshElevationPercent,2*maxFreshElevationPercent))&&
  (s.secondaryMethod===undefined||secondaryLateralMethods.includes(s.secondaryMethod))&&
  (s.autoCarrySpin===undefined||typeof s.autoCarrySpin==='boolean')&&
  (s.appliedSpin==null||bounded(s.appliedSpin,-secondarySpinLimits.longitudinal,secondarySpinLimits.longitudinal))&&
  (s.appliedSide==null||bounded(s.appliedSide,-secondarySpinLimits.lateral,secondarySpinLimits.lateral))&&
  (p.secondaryCurl===undefined||validSecondaryCurlSettings(p.secondaryCurl))&&
  integer(p.geometricCarryPercent??100,0,100)&&
  bounded(p.headMultiplier??defaultLongWindMultiplier,0)&&bounded(p.tailMultiplier??defaultLongWindMultiplier,0)&&
  bounded(p.lateralElevationSensitivity??1,0,1)&&
  (p.ringCalibration===undefined||typeof p.ringCalibration==='boolean')&&
  (p.linearWind===undefined||typeof p.linearWind==='boolean')&&
  (p.freshMode===undefined||typeof p.freshMode==='boolean')&&
  (p.freshLinearWind===undefined||typeof p.freshLinearWind==='boolean')&&
  (!p.freshLinearWind||p.freshMode===true)&&
  (p.freshProportionalAim===undefined||typeof p.freshProportionalAim==='boolean')&&
  (!p.freshProportionalAim||p.freshLinearWind===true)&&
  (p.freshMagnus===undefined||p.freshMagnus===false||(p.freshMagnus===true&&p.freshRecalculateWind===true))&&
  (p.magnus===undefined||validMagnus(p.magnus))&&
  (p.freshRecalculateWind===undefined||typeof p.freshRecalculateWind==='boolean')&&
  (p.fresh4CarryPercent===undefined||(bounded(p.fresh4CarryPercent,0,100)&&p.fresh4CarryPercent%5===0))&&
  (p.fresh4Headwind===undefined||bounded(p.fresh4Headwind,0.5,2))&&
  (p.freshPullStart===undefined||freshPullStarts.includes(p.freshPullStart))&&
  (!p.freshRecalculateWind||(p.freshLinearWind===true&&!p.freshProportionalAim))&&
  (!p.freshMode||!(p.carryDriftMode||p.fullBaseline||p.challengeMode))&&
  (p.carryDriftMode===undefined||typeof p.carryDriftMode==='boolean')&&
  (p.carryDriftRates===undefined||(Array.isArray(p.carryDriftRates)&&p.carryDriftRates.length===3&&p.carryDriftRates.every(rate=>bounded(rate,0))))&&
  (p.fullBaseline===undefined||typeof p.fullBaseline==='boolean')&&typeof p.dynamic==='boolean'&&bounded(p.sensitivity,0,1)&&integer(p.precision,0,4)&&p.balls.length===6&&p.balls.every(v=>bounded(v,0))&&
  keys.every(k=>{const [ref,i,c,ratio=referenceWindPerRing(k)]=p.model[k];return bounded(ratio,Number.MIN_VALUE)&& bounded(ref,Number.MIN_VALUE)&&bounded(c,0)&&Number.isFinite(i)&&i>100*c})&&
  (p.challengeMode===undefined||typeof p.challengeMode==='boolean')&&
  (!p.challengeMode||p.fullBaseline===true)&&
  (s.challenge===undefined||!s.challenge.perks)&&
  s.bags.length===5&&s.bags.concat(s.challenge===undefined?[]:[s.challenge]).every(b=>validPerks(b.perks)&&keys.every(k=>{const x=b[k],club=db[k][x.club];return integer(x.club,0,db[k].length-1)&&integer(x.level,1,club.power.length)&&
  (x.calibratedRingsPerMph===undefined||bounded(x.calibratedRingsPerMph,0))&&(x.ringOffset===undefined||Number.isFinite(x.ringOffset))&&[x.min,x.yards].every(v=>v===null||bounded(v,0))&&Object.entries(x.overrides).every(([n,v])=>stats.includes(n)&&bounded(v,0))&&
  (x.min===null||x.min<=(x.overrides.power??club.power[x.level-1]))}));
 }catch{return false}
}
function applyCalibration(state){
 state.challenge??=freshSet();
 state.freshElevation??=0;
 const settings=state.settings;
 if(settings.secondaryCurl)delete settings.secondaryCurl.yardsPerUnit;
 if(settings.carryDriftRates && settings.driftPercent!==true){
  const oldDrift=settings.carryDriftRates[2];
  const perMph=settings.driftPerMph===true?oldDrift:oldDrift/5;
  const oldDefault=settings.driftPerMph===true?1.33:1.333;
  settings.carryDriftRates[2]=oldDrift===oldDefault?carryDriftDefaults[2]:perMph*(100/150);
  settings.driftPercent=true;
 }
 if(settings.ringAnchorsVersion!==3){
  const previous={
   drivers:[.25,.001666666,196,285,240],
   woods:[.209,.00139,112,228,180],
   longirons:[.1919,.001395,63,171,135],
   shortirons:[.1397,.000875,42,114,90],
   wedges:[.137,.001033,14,57,45]
  };
  for(const [key,[intercept,coefficient,at100,at0,max]] of Object.entries(previous)){
   const model=settings.model[key];
   const usesPriorDefault=(model[1]===intercept&&model[2]===coefficient)||
    [90,92].some(d=>model[1]===at0*10/(d*max)&&model[2]===(at0-at100)/(d*10*max));
   if(usesPriorDefault){
    model[1]=categories[key][3];
    model[2]=categories[key][4];
   }
  }
  settings.ringAnchorsVersion=3;
 }
 if(settings.longIronCalibration!==2){
  const longIron=settings.model.longirons;
  if(longIron[3]===0.7)longIron[3]=referenceWindPerRing('longirons');
  settings.longIronCalibration=2;
 }
 return state;
}
let s=fresh();
try{const saved=JSON.parse(localStorage.getItem('fairway-v1'));if(valid(saved))s=applyCalibration(saved)}catch{}
function persist(){try{localStorage.setItem('fairway-v1',JSON.stringify(s))}catch{$('status').textContent='Device storage unavailable'}}
function btn(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b}
function options(el,labels){el.replaceChildren(...labels.map((l,i)=>new Option(l,i)))}
const equipment=(state=s)=>state.settings.challengeMode?state.challenge:state.bags[state.bag];
const slot=(key=s.key)=>equipment()[key];
function clubInfo(key){
 const x=slot(key),c=db[key][x.club],factor=1+s.settings.balls[s.ball]/100;
 const bag=equipment(),full=effectiveStat(bag,key,x,'power')*factor;
 const min=Math.min((x.min??categories[key][1])*factor,full);
 const accuracy=effectiveStat(bag,key,x,'accuracy');
 const [,intercept,coefficient]=s.settings.model[key];
 const ringAim=x.ringOffset===undefined?null:distanceFromRingOffset({
  rings:x.ringOffset,min,full,accuracy,category:key,intercept,coefficient,fresh:s.settings.freshMode,freshRecalculateWind:s.settings.freshRecalculateWind
 });
 return {name:c.name,accuracy,min,full,ringAim,
  selected:ringAim??x.yards??(min+(full-min)*s.pct/100)};
}
const fmt=v=>v==null?'—':Number(v.toFixed(s.settings.precision)).toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:4});
function axis(value,negative,positive){
 if(value==null)return '—';
 const amount=fmt(Math.abs(value));
 return amount==='0'?'0':amount+' '+(value<0?negative:positive);
}
function singlePullText(r){
 if(r.singleBearing==null)return r.singleRings===0?'0 rings':'—';
 return fmt(r.singleRings)+' rings at '+fmt(normalize(Number(r.singleBearing.toFixed(s.settings.precision))))+'°';
}
function pullCell(cell,r,distance){
 cell.textContent=axis(r.latPull,'←','→');
 const step=document.createElement('small');
 step.style.display='block';
 step.textContent=axis(r.longPull,'↓','↑');
 const single=document.createElement('small');
 single.style.display='block';
 single.textContent=fmt(r.singleRings);
 if(r.singleBearing!=null){
  const arrow=document.createElement('span');
  arrow.className='single-direction';
  arrow.textContent='↑';
  arrow.style.transform='rotate('+r.singleBearing+'deg)';
  arrow.setAttribute('aria-hidden','true');
  single.append(' ',arrow);
 }
 single.setAttribute('aria-label','Single pull '+singlePullText(r));
 cell.append(step,single);
 cell.title=r.error??(fmt(distance)+' yd · first '+axis(r.latPull,'left','right')+' · then '+axis(r.longPull,'toward tee','toward hole')+' · single '+singlePullText(r));
}
function appliedSpinFor(key){
 if(key===s.key&&s.appliedSpin!=null)return s.appliedSpin;
 return s.settings.freshRecalculateWind&&!s.autoCarrySpin?0:null;
}
function compute(key,distance,accuracy){
 const [reference,intercept,coefficient,mphPerRing]=s.settings.model[key];
 const carryDrift=s.settings.carryDriftMode?(s.settings.carryDriftRates??carryDriftDefaults):undefined;
 return calculate({carryDrift,appliedSpin:appliedSpinFor(key),spinSettings:s.settings.secondaryCurl,
  fresh4Carry:(s.settings.fresh4CarryPercent??10)/100,fresh4Headwind:s.settings.fresh4Headwind,freshMagnus:s.settings.freshMagnus,magnus:s.settings.magnus,fresh:s.settings.freshMode,freshLinearWind:s.settings.freshLinearWind,freshProportionalAim:s.settings.freshProportionalAim,freshRecalculateWind:s.settings.freshRecalculateWind,freshPullStart:s.settings.freshPullStart??freshPullStarts[0],freshElevation:(s.freshElevation??0)/100,geometricCarryCoefficient:(s.settings.geometricCarryPercent??100)/100,calibratedRingsPerMph:slot(key).calibratedRingsPerMph,lateralElevationSensitivity:s.settings.lateralElevationSensitivity,headMultiplier:s.settings.headMultiplier,tailMultiplier:s.settings.tailMultiplier,ringCalibration:s.settings.ringCalibration!==false,linearWind:s.settings.linearWind!==false,fullBaseline:s.settings.fullBaseline,category:key,clubName:db[key][slot(key).club].name,mphPerRing,distance,accuracy,reference,intercept,coefficient,wind:s.wind,angle:s.angle,elevation:s.elevation/100,sensitivity:s.settings.sensitivity,dynamic:s.settings.dynamic});
}
options($('ball'),Array.from({length:6},(_,i)=>'P'+i));
for(let i=0;i<5;i++)btn($('bags'),'Bag '+(i+1),()=>{s.bag=i;update()});
for(const e of [-20,-10,-5,0,5,10,20])btn($('quick'),(e>0?'+':'')+e+'%',()=>{s.elevation=e;update()});
const cardinalWinds={0:'Tailwind',90:'Crosswind →',180:'Headwind',270:'Crosswind ←'};
const windStep=11.25;
for(let i=0;i<360/windStep;i++){
 const a=i*windStep,rad=a*Math.PI/180,b=btn($('dial'),'↑',()=>{s.angle=a;update()});
 b.setAttribute('aria-label','Wind toward '+a+' degrees');b.title=(cardinalWinds[a] ? cardinalWinds[a]+' · ' : '')+a+'°';
 const intermediate=i%2!==0;
 b.classList.toggle('intermediate',intermediate);
 const radius=intermediate?30:42;
 Object.assign(b.style,{left:(50+radius*Math.sin(rad))+'%',top:(50-radius*Math.cos(rad))+'%',transform:'translate(-50%,-50%) rotate('+a+'deg)'});
}
for(const k of keys){
 const tr=$('rows').insertRow();tr.tabIndex=0;tr.setAttribute('aria-label','Select '+categories[k][0]);
 tr.onclick=()=>{s.key=k;update()};tr.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tr.click()}};
 for(let i=0;i<10;i++)tr.insertCell();
}
function update(){persist();render()}
function clearAimingYards(){
 for(const key of keys){
  slot(key).yards=null;
  delete slot(key).ringOffset;
 }
}
$('resetShot').onclick=()=>{
 Object.assign(s,shotDefaults);
 clearAimingYards();
 for(const id of ['remaining','appliedSpin','appliedSide'])$(id).value='';
 update();
};
$('remaining').oninput=render;
$('secondaryMethod').onchange=()=>{
 s.secondaryMethod=$('secondaryMethod').value;
 update();
};
$('autoCarrySpin').onchange=()=>{
 s.autoCarrySpin=$('autoCarrySpin').checked;
 s.appliedSpin=null;
 update();
};
for(const [id,max] of [['appliedSpin',secondarySpinLimits.longitudinal],['appliedSide',secondarySpinLimits.lateral]]){
 const input=$(id);
 input.oninput=()=>{
  if(input.validity.badInput)return;
  const bars=input.valueAsNumber;
  if(id==='appliedSpin'&&s.settings.freshRecalculateWind)s.autoCarrySpin=false;
  s[id]=input.value===''?null:Math.max(-max,Math.min(max,bars));
  update();
 };
 input.onchange=()=>{input.value=s[id]??'';};
 $('flip'+id[0].toUpperCase()+id.slice(1)).onclick=()=>{
  if(!s[id])return;
  s[id]=-s[id];
  update();
 };
}
function shotSpin(distance,pull,remaining){
 return spinCorrections({distance,lateralYards:pull.windLateralYards,
  longitudinalYards:pull.windLongitudinalYards,remaining});
}
function spinLabel(value,negative,positive,compact=false){
 if(value===null||!Number.isFinite(value))return '—';
 const bars=Number(Math.abs(value).toFixed(2));
 if(compact)return bars===0 ? '0' : bars+(value<0?negative:positive);
 return bars===0 ? '0 bars' : (value<0?negative:positive)+' '+bars+(bars===1?' bar':' bars');
}
function spinForRow(key,distance,pull){
 const override=$('remaining');
 return shotSpin(distance,pull,key===s.key&&(override.value!==''||override.validity.badInput)
  ? override.valueAsNumber : undefined);
}
function renderSpin(distance,spin){
 const rollout=estimateRollout(distance);
 $('remaining').placeholder=fmt(rollout.firstToSecond);
 $('rolloutEstimate').textContent=fmt(rollout.total)+' yd total · '+fmt(rollout.firstToSecond)+' yd first to second bounce · '+fmt(rollout.afterSecond)+' yd after second bounce';
 const {landingAngle,lateralOffset,side,windSpin}=spin;
 $('landingAngle').textContent=landingAngle===null ? '—' : landingAngle.toFixed(2)+'°';
 $('landingOffsetYards').textContent=lateralOffset===null ? '—'
  : lateralOffset===0 ? '0 yd' : fmt(Math.abs(lateralOffset))+' yd '+(lateralOffset<0?'left':'right');
 $('landingSpin').textContent=spinLabel(side,'Left','Right');
 $('windSpin').textContent=spinLabel(windSpin,'Remove backspin or add topspin','Add backspin');
}
const header=$('rows').closest('table').tHead.rows[0];
const standardColumns=Array.from(header.cells,cell=>cell.textContent);
const compactColumns=['Club','Accuracy','Pull rings','Top/Back','Side'];
function secondaryForRow(key,distance,pull){
 return secondaryWind({distance,windRings:pull.adjustedWindRings,ringWidth:pull.start,curlReferenceWidth:pull.curlReferenceWidth,angle:s.angle,
  flightLateralYards:pull.flightLateralYards,flightForwardYards:pull.flightForwardYards,
  method:s.secondaryMethod??'curl',linearWind:s.settings.freshLinearWind&&!s.settings.freshRecalculateWind,settings:s.settings.secondaryCurl,
  appliedSpin:appliedSpinFor(key),appliedSidespin:key===s.key?s.appliedSide??null:null
 });
}
const secondaryAmount=(value,negative,positive,unit='')=>{
 if(!Number.isFinite(value))return '—';
 const amount=Math.abs(value).toFixed(2);
 return unit ? (amount==='0.00'?amount+' '+unit:amount+' '+unit+' '+(value<0?negative:positive)):
  amount+' '+(amount==='0.00'?'NONE':value<0?negative:positive);
};
function renderSecondaryWind(distance,pull,spin){
 const method=s.secondaryMethod??'curl';
 $('secondaryMethod').value=method;
 $('appliedSideLabel').hidden=method==='curl';
 $('appliedSide').placeholder=method==='combined'?'0':'Auto';
 for(const id of ['appliedSpin','appliedSide'])
  if(document.activeElement!==$(id))$(id).value=s[id]??'';
 const bars=value=>secondaryAmount(value,'backspin','topspin','bars');
 const side=value=>secondaryAmount(value,'left','right','bars');
 const curl=value=>secondaryAmount(value,'LEFT','RIGHT');
 const yards=value=>value.toFixed(2)+' yd';
 $('requiredSpin').textContent=bars(spin?.requiredSpin);
 $('requiredSideLabel').textContent=method==='combined'?'Sidespin used':'Sidespin';
 $('requiredSide').textContent=side(spin?.recommendedSidespin);
 $('requiredCurl').textContent=curl(spin?.requiredCurl);
 $('curlSplit').hidden=method==='sidespin'||!spin;
 if(spin)$('curlSplit').textContent='Landing angle '+curl(spin.landingCurl)+' · Bounce wind '+curl(spin.bounceCurl)+(method==='combined'?' (before sidespin)':'');
 $('secondaryRollout').textContent=spin?spin.uncorrectedRollout.toFixed(2)+' → '+yards(spin.correctedRollout):'—';
 $('secondaryApplied').textContent=spin?
  'Modeled applied: '+bars(spin.actualSpin)+' · '+side(spin.actualSidespin)+
  '. Theoretical limits: 9 top/back, 5 side.': 'Secondary correction unavailable for this aim or ring width.';
 const rows=$('curlMetrics');
 rows.replaceChildren();
 if(!spin)return;
 for(const [label,value,unit] of [
  ['Actual aiming distance',distance,' yd'],['Physical ring width',pull.start,' yd/ring'],
  ['Primary longitudinal wind displacement',spin.longitudinal,' yd'],['Primary lateral wind displacement',spin.lateral,' yd'],
  ['Baseline rollout',spin.rollout,' yd'],['First to second landing',spin.firstBounce,' yd'],
  ['Remaining rollout',spin.remainingRollout,' yd'],['Longitudinal airborne wind deviation',spin.longitudinalAirborne,' yd'],
  ['Forward velocity displacement',spin.forwardVelocity,' yd'],['Combined longitudinal displacement',spin.longitudinalDeviation,' yd'],
  ['Predicted uncorrected rollout',spin.uncorrectedRollout,' yd'],['Predicted corrected rollout',spin.correctedRollout,' yd'],
  ['Uncorrected total distance',spin.uncorrectedTotalDistance,' yd'],['Corrected total distance',spin.correctedTotalDistance,' yd'],
  ['Horizontal landing angle',spin.landingAngle,'°'],['Landing-angle deviation',spin.landingDeviation,' yd'],
  ['Secondary airborne wind deviation',spin.airborneDeviation,' yd'],['Total lateral deviation',spin.totalDeviation,' yd'],
  ['Full sidespin equivalent',side(spin.requiredSidespin),''],['Applied sidespin displacement',spin.appliedSidespinDisplacement,' yd'],
  ['Lateral displacement before curl',spin.remainingLateralDisplacement,' yd'],['Remaining curl requirement',curl(spin.requiredCurl),''],
  ['Remaining longitudinal error',spin.remainingLongitudinalError,' yd'],['Remaining lateral error',spin.remainingLateralError,' yd']
 ]){
  const term=document.createElement('dt'),detail=document.createElement('dd');
  term.textContent=label;
  detail.textContent=(typeof value==='number'?fmt(value):value)+unit;
  rows.append(term,detail);
 }
}

function render(){
 const compact=!!s.settings.fullBaseline,challenge=!!s.settings.challengeMode;
 const freshMode=!!s.settings.freshMode;
 const columns=compact?compactColumns:standardColumns;
 if(header.cells.length!==columns.length){
  header.replaceChildren(...columns.map(label=>{const th=document.createElement('th');th.textContent=label;return th}));
  for(const row of $('rows').rows){
   row.replaceChildren();
   for(const label of columns)row.insertCell();
  }
 }
 $('bags').hidden=$('perks').hidden=challenge;
 $('tableTitle').textContent=challenge?'Checkpoint Challenge':'Bag adjustments';
 $('distanceControl').hidden=compact;
 $('accuracyControl').hidden=!compact;
 for(const [i,k] of keys.entries()){
  const c=clubInfo(k),row=$('rows').rows[i],ref=s.settings.model[k][0];
  row.classList.toggle('active',k===s.key);row.cells[0].textContent=c.name.replace(/^(The |Beginner )/,'');row.cells[0].title=categories[k][0]+' · '+c.name+' L'+slot(k).level;
  const selected=compute(k,c.selected,c.accuracy);
  if(compact){
   row.cells[1].textContent=fmt(c.accuracy);
   pullCell(row.cells[2],selected,c.selected);
  }else{
  const distances=[0,.25,.5,.75,1].map(f=>c.min+(c.full-c.min)*f).concat(c.selected,ref*(1+s.settings.balls[s.ball]/100));
  distances.forEach((d,j)=>{const r=compute(k,d,c.accuracy);pullCell(row.cells[j+1],r,d)});
  }
  const spin=freshMode?secondaryForRow(k,c.selected,selected):spinForRow(k,c.selected,selected);
  row.cells[columns.length-2].textContent=freshMode?spinLabel(spin?.requiredSpin,'B','T',true):spinLabel(spin.windSpin,'T','B',true);
  row.cells[columns.length-1].textContent=spinLabel(freshMode?spin?.recommendedSidespin:spin.side,'L','R',true);
 }
 const c=clubInfo(s.key),r=compute(s.key,c.selected,c.accuracy);
 for(const id of ['wind','angle','ball','elevation'])if(document.activeElement!==$(id)||Number($(id).value)!==s[id])$(id).value=s[id];
 const actualPct=c.full===c.min?s.pct:100*(c.selected-c.min)/(c.full-c.min);
 $('baselineMode').value=freshMode?(s.settings.freshMagnus?'fresh5':s.settings.freshRecalculateWind?'fresh4':s.settings.freshProportionalAim?'fresh3':s.settings.freshLinearWind?'fresh2':'fresh'):challenge?'challenge':compact?'full':s.settings.carryDriftMode?'carryDrift':'standard';
 $('spinCarryHint').hidden=!s.settings.freshRecalculateWind;
 $('autoCarrySpin').checked=!!s.autoCarrySpin&&s.appliedSpin==null;
 $('appliedSpin').placeholder=appliedSpinFor(s.key)===0?'0':'Auto';
 $('freshPullStartControl').hidden=!freshMode||!s.settings.freshRecalculateWind||r.startingYellowRadius===undefined;
 $('freshPullStart').value=s.settings.freshPullStart??freshPullStarts[0];
 $('elevationControl').hidden=$('quick').hidden=freshMode;
 $('freshElevationControl').hidden=$('freshElevationButtons').hidden=!freshMode;
 $('freshElevationLabel').textContent=s.settings.freshRecalculateWind?'Geometric / wind elevation':'Geometric / hang-time elevation';
 $('head4Control').hidden=!freshMode||!s.settings.freshRecalculateWind||!!s.settings.freshMagnus;
 const carry4=s.settings.fresh4CarryPercent??10;
 $('carry4').value=carry4;
 $('carry4Value').textContent=carry4+'%';
 const head4=s.settings.fresh4Headwind??fresh4DefaultHeadwind;
 $('head4').value=head4;
 $('head4Value').textContent=head4.toFixed(2)+'×';
 $('freshElevation').value=s.freshElevation??0;
 $('freshElevationValue').textContent=(s.freshElevation??0)+'%';
 $('freshBreakdown').hidden=$('secondaryCurl').hidden=!freshMode;
 $('legacySpin').hidden=freshMode;
 if(freshMode)renderSecondaryWind(c.selected,r,secondaryForRow(s.key,c.selected,r));
 else renderSpin(c.selected,spinForRow(s.key,c.selected,r));
 $('standardDetails').hidden=freshMode;
 $('accuracy').max=Math.max(challenge?100:120,Math.ceil(c.accuracy),Math.ceil(effectiveStat(equipment(),s.key,slot(),'accuracy',false)));
 const ringOffset=slot().ringOffset;
 if(document.activeElement!==$('ringOffset'))
  $('ringOffset').value=ringOffset===undefined?'':(ringOffset>0?'+':'')+ringOffset;
 let ringMessage='';
 if(ringOffset!==undefined){
  ringMessage=c.ringAim!==null?fmt(c.ringAim)+' yd from '+(ringOffset<0?'full distance':'minimum')
   :c.min===0&&ringOffset>0?'Minimum is 0 yd. Count back from full distance or set a positive minimum.'
   :'Unable to count rings at this ring width.';
 }
 $('ringOffsetStatus').textContent=ringMessage;
 $('accuracy').value=c.accuracy;
 $('accuracyValue').textContent=fmt(c.accuracy);
 $('resetAccuracy').disabled=slot().overrides.accuracy===undefined;
 $('distance').value=actualPct;$('pct').textContent=fmt(actualPct)+'%';if(document.activeElement!==$('yards'))$('yards').value=Number(c.selected.toFixed(4));
 $('perks').textContent='Perks '+(s.bags[s.bag].perks??[]).filter(p=>p.name||Object.keys(p.effects).length).length+'/3';
 $('ev').textContent=s.elevation+'%';$('selected').textContent=c.name+' · L'+slot().level;$('total').textContent=r.error??axis(r.latPull,'left','right');
 const heading=normalize(s.angle);
 $('windDirection').textContent=cardinalWinds[heading]??
  ((heading<90||heading>270 ? 'Quartering tailwind' : 'Quartering headwind')+(heading<180?' · wind right':' · wind left'));
 $('unadjustedArrow').hidden=s.wind<=0;
 $('unadjustedArrow').style.transform='rotate('+(r.flatPullBearing??normalize(heading+180))+'deg)';
 $('singleArrow').hidden=r.singleBearing==null;
 $('singleArrow').style.transform=r.singleBearing==null?'':'rotate('+r.singleBearing+'deg)';
 $('wa').style.transform='rotate('+s.angle+'deg)';
 $('pullSummary').textContent=r.error??('1. '+axis(r.latPull,'left','right')+' · 2. '+axis(r.longPull,'toward tee','toward hole'));
 const hasSpin=r.carrySpin!=null&&r.carrySpin!==0;
 const move=hasSpin?'Total pull with spin · '+singlePullText(r):'Single pull · '+singlePullText(r);
 $('singleMove').textContent=r.error?'':move;
 $('singleMove').style.fontWeight=hasSpin?'bold':'';
 $('spinPullTotal').hidden=!s.settings.freshRecalculateWind;
 $('spinPullTotal').textContent=r.error??move;
 $('carrySpinSummary').hidden=r.carrySpin==null;
 if(r.carrySpin!=null){
  const type=r.carrySpin>0?'topspin':'backspin';
  $('carrySpinSummary').textContent=hasSpin?
   'Includes '+fmt(Math.abs(r.carrySpin))+' bars of '+type:'No spin applied';
 }
 $('freshAngleChange').hidden=!freshMode;
 const angleChange=r.delta==null?'':(r.delta>0?'+':'')+fmt(r.delta)+'° from normal pull';
 $('freshAngleChange').textContent=r.singleBearing==null?(r.error?'':'No pull direction'):angleChange;
 $('elevationMove').textContent=r.error?'':'2. Long · '+axis(r.longPull,'toward tee','toward hole');
 [...$('bags').children].forEach((b,i)=>b.classList.toggle('active',i===s.bag));
 [...$('dial').querySelectorAll('button')].forEach((b,i)=>b.classList.toggle('active',i*windStep===normalize(s.angle)));
 $('freshMetrics').replaceChildren();
 if(freshMode){
  const breakdown=[
   ['Aiming distance',c.selected,' yd'],
   ['Effective accuracy',c.accuracy,''],
   ...(s.settings.freshRecalculateWind?[
    ['Applied spin · −back / +top',r.carrySpin,' bars'],
    ['Spin carry at 100 accuracy',r.spinReferenceRings,' rings'],
    ['Spin carry · forward (+)',r.spinCarryYards,' yd'],
    ['Spin carry at club accuracy',r.spinCarryRings,' rings']
   ]:[]),
   ...(r.solvedDistance!=null?[
    ['Adjusted aim along shot line',r.adjustedAim,' yd'],
    ['Wind + spin solved distance from tee',r.solvedDistance,' yd'],
    ['Solved headwind carry loss',r.headwindLossYards,' yd']
   ]:[]),
   ...(s.settings.freshProportionalAim?[
    ['Net carry change',r.carryRatio==null?null:r.carryRatio*100,'%'],
    ['Adjusted aim along shot line',r.adjustedAim,' yd']
   ]:[]),[r.startingYellowRadius==null?'Physical ring width':'Average ring width',r.start,' yd'],
   ...(r.startingYellowRadius==null?[]:[['Starting yellow radius',r.startingYellowRadius,' yd'],['Starting outer-ring width',r.startingOuterRingWidth,' yd']]),
   ...(s.settings.freshLinearWind&&!s.settings.freshRecalculateWind?[
    ['Flat wind before angle split',r.baseline,' rings'],
    ['Flat pull after angle split',r.flatMagnitude,' rings']
   ]:[['Flat baseline before dynamic sizing',r.baseline,' rings']]),
   ['Flat baseline after dynamic sizing',r.flatDynamicRings,' rings'],['Elevation',s.freshElevation??0,'%'],
   ...(s.settings.freshRecalculateWind?
    [['Effective wind after elevation',r.effectiveWind,' mph']]:
    [['Hang-time multiplier',r.hangTimeMultiplier,'×',4]]),
   ...(!$('head4Control').hidden?[[ 'Applied headwind multiplier',r.headwindFactor,'×',2]]:[]),
   ['Geometric carry coefficient',r.geometricCarryCoefficient*100,'%'],
   ['Theoretical geometric carry',r.theoreticalCarryYards,' yd'],
   ['Applied geometric carry',r.appliedCarryYards,' yd'],['Geometric carry',r.geometricCarryRings,' rings'],
   ['Headwind correction to geometric carry · forward (+)',r.headwindElevationCorrection,' rings'],
   ['Incremental rings vs flat',r.incrementalRings,' rings'],
   ['Additional wind exposure',r.extraWindRings,' rings'],['Adjusted wind',r.adjustedWindRings,' rings'],
   ['Lateral displacement · right (+)',r.combinedLateral,' rings'],
   ['Longitudinal displacement · forward (+)',r.combinedLongitudinal,' rings'],
   ['Combined before dynamic sizing',r.combinedRings,' rings'],['Final pull',r.singleRings,' rings'],
   ['Original wind angle',heading,'°'],['Corrected displacement angle',r.displacementAngle,'°'],
   ['Actual pull direction',r.singleBearing,'°'],['Signed angle change',r.delta,'°']
  ];
  for(const [label,value,unit,precision] of breakdown){
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=label;
   dd.textContent=value==null?'—':(precision?Number(value.toFixed(precision)):fmt(value))+unit;
   $('freshMetrics').append(dt,dd);
  }
 }
 $('metrics').replaceChildren();
 for(const [label,v,unit] of [...(s.settings.carryDriftMode?[['Drift right (+)',r.driftYards,' yd'],['Carry gain (+)',r.carryYards,' yd']]:[]),['Baseline',r.baseline,''],...((s.settings.carryDriftMode||freshMode)?[]:[['Elevation pull · forward (+)',-r.elevationRings || 0,''],['Wind only · forward (+)',r.longWindPull,'']]),['1. Lat · right (+)',r.latPull,''],['2. Long · forward (+)',r.longPull,''],['Starting width',r.start,' yd'],['Ending width',r.end,' yd'],['Distance factor',r.multiplier,'×'],[freshMode&&['roughirons','sandwedges'].includes(s.key)?'Recovery ring divisor':'Accuracy divisor',r.divisor,'×']]){
 const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=fmt(v)+(v==null?'':unit);$('metrics').append(dt,dd)}
}
for(const id of ['wind','angle','elevation','ball','distance','yards']){
 $(id).oninput=()=>{const el=$(id);if(!el.validity.valid||el.value==='')return;
 if(id==='yards'){slot().yards=Number(el.value);delete slot().ringOffset}
 else if(id==='distance'){s.pct=Number(el.value);clearAimingYards()}
 else s[id]=Number(el.value);update()};
 $(id).onblur=()=>{if(id==='yards')$('yards').value=Number(clubInfo(s.key).selected.toFixed(4));else if(['wind','angle'].includes(id))$(id).value=s[id]};
}
$('ringOffset').oninput=()=>{
 const value=$('ringOffset').value.trim().replace(/^−/,'-');
 if(value==='')delete slot().ringOffset;
 else{
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)||!Number.isFinite(Number(value))){
   $('ringOffsetStatus').textContent='Enter a signed ring count, such as +15 or −15.';
   return;
  }
  slot().ringOffset=Number(value);
  slot().yards=null;
 }
 update();
};
$('ringOffset').onblur=()=>render();
const fields=$('fields');
function field(label,type,value,choices){
 const lab=document.createElement('label'),el=document.createElement(choices?'select':'input');lab.textContent=label;el.setAttribute('aria-label',label);
 if(choices)options(el,choices);else{el.type=type;el.step='any'}
 el.value=value??'';lab.append(el);fields.append(lab);return el;
}
function open(title){$('title').textContent=title;fields.replaceChildren();$('err').textContent='';if(!$('dialog').open)$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close();
let apply;
$('form').onsubmit=e=>{e.preventDefault();try{const candidate=structuredClone(s);apply(candidate);if(!valid(candidate))throw Error('Check the values. Minimum must fit club power, and the accuracy divisor must stay positive.');s=candidate;update();$('dialog').close()}catch(err){$('err').textContent=err.message}};
function editor(draft=structuredClone(slot())){
 open('Edit '+categories[s.key][0]+(s.settings.challengeMode?' · Checkpoint Challenge':' · Bag '+(s.bag+1)));
 const cat=db[s.key],c=cat[draft.club];
 const club=field('Club','',draft.club,cat.map(c=>c.name)),level=field('Level','',draft.level-1,c.power.map((_,i)=>i+1));
 club.onchange=()=>editor({...freshClub(),club:+club.value});
 level.onchange=()=>editor({...draft,level:+level.value+1,overrides:{}});
 const hint=document.createElement('small');hint.textContent=s.settings.challengeMode?'Choose the club and level assigned in game.':'Placeholders include perks. Enter the final in-game stat to override.';fields.append(hint);
 const inputs=stats.map(n=>{const el=field(n==='ballguide'?'Ball guide':n[0].toUpperCase()+n.slice(1),'number',draft.overrides[n]);el.placeholder=effectiveStat(equipment(),s.key,draft,n,false);return el});
 const min=field('Minimum yards · P0','number',draft.min);min.placeholder=categories[s.key][1];
 const rate=field('Carry & Drift · rings per MPH at reference distance','number',draft.calibratedRingsPerMph);
 rate.min=0;
 rate.placeholder='1';
 apply=state=>{
  if(rate.value==='')delete draft.calibratedRingsPerMph;
  else draft.calibratedRingsPerMph=rate.valueAsNumber;
  draft.min=min.value===''?null:+min.value;draft.overrides={};inputs.forEach((el,i)=>{if(el.value!=='')draft.overrides[stats[i]]=+el.value});equipment(state)[state.key]=draft};
}
$('edit').onclick=()=>editor();
$('perks').onclick=()=>{
 const draft=structuredClone(s.bags[s.bag].perks??emptyPerks());
 open('Perks · Bag '+(s.bag+1));
 const pick=field('Perk slot','',0,types);
 const name=field('Perk name','text','');
 const category=field('Affected club','',keys.indexOf(s.key),keys.map(k=>categories[k][0]));
 const hint=document.createElement('small');hint.textContent='Enter signed stat changes from your perk card. Switch clubs to add its other bonuses or penalties.';fields.append(hint);
 const inputs=stats.map(n=>field(n==='ballguide'?'Ball guide':n[0].toUpperCase()+n.slice(1),'number',''));
 let index=0,key=s.key;
 function read(){
  const effect={};
  inputs.forEach((el,i)=>{if(el.valueAsNumber)effect[stats[i]]=el.valueAsNumber});
  if(Object.keys(effect).length)draft[index].effects[key]=effect;
  else delete draft[index].effects[key];
  draft[index].name=name.value.trim();
 }
 function show(){
  name.value=draft[index].name;
  inputs.forEach((el,i)=>{el.value=draft[index].effects[key]?.[stats[i]]??'';el.placeholder='0'});
 }
 pick.onchange=category.onchange=()=>{read();index=+pick.value;key=keys[+category.value];show()};
 btn(fields,'Clear this slot',()=>{draft[index]={name:'',effects:{}};show()});
 show();apply=state=>{read();state.bags[state.bag].perks=draft};
};
function settings(p=structuredClone(s.settings)){
 open('Advanced settings');
 const dyn=field('Dynamic ring sizes','checkbox','');dyn.checked=p.dynamic;
 const linearWind=field('Linear wind split in Carry & Drift','checkbox','');
 linearWind.checked=p.linearWind!==false;
 const ringCalibration=field('Use club ring-width calibration in Carry & Drift','checkbox','');
 ringCalibration.checked=p.ringCalibration!==false;
 const headMultiplier=field('Club-calibrated headwind multiplier · ×','number',p.headMultiplier??defaultLongWindMultiplier);
 const tailMultiplier=field('Club-calibrated tailwind multiplier · ×','number',p.tailMultiplier??defaultLongWindMultiplier);
 for(const input of [headMultiplier,tailMultiplier]){
  input.min=0;
  input.required=true;
 }
 const carryRates=['Headwind carry loss · % per mph','Tailwind carry gain · % per mph','Crosswind drift · % per mph'].map((label,i)=>{
  const input=field(label,'number',(p.carryDriftRates??carryDriftDefaults)[i]);
  input.min=0;
  input.required=true;
  return input;
 });
 const carryCoefficient=field('Fresh geometric carry coefficient · % (Fresh 4 uses its own slider)','number',p.geometricCarryPercent??100);
 carryCoefficient.min=0;
 carryCoefficient.max=100;
 carryCoefficient.step=1;
 carryCoefficient.required=true;
 const labels5={backTail:'Backspin tailwind %',backHead:'Backspin headwind %',
  topTail:'Topspin tailwind %',topHead:'Topspin headwind %',lift:'Tailwind backspin lift',drag:'Tailwind backspin drag',
  headLift:'Headwind backspin lift penalty',headDrag:'Headwind backspin drag'};
 const inputs5=Object.keys(magnusDefaults).map(k=>{
  const input=field('Fresh 5 · '+labels5[k],'number',p.magnus?.[k]??magnusDefaults[k]);
  Object.assign(input,{min:0,max:100,step:'any',required:true});
  return [k,input];
 });
 btn(fields,'Reset Fresh 5 calibration',()=>inputs5.forEach(([k,input])=>input.value=magnusDefaults[k]));
 const curlSettings={...secondaryCurlDefaults,...p.secondaryCurl};
 const curlLabels={
  rolloutPercent:'Fresh total rollout · %',
  bouncePercent:'Fresh first bounce allocation · % of rollout',
  forwardVelocityFactor:'Fresh forward velocity factor',
  topspinConversion:'Fresh topspin · rings per bar',
  backspinConversion:'Fresh backspin · rings per bar',
  sidespinConversion:'Fresh sidespin · rings per bar',
  curlRingsPerUnit:'Fresh curl conversion · 100-accuracy rings per unit'
 };
 const curlFields=Object.entries(secondaryCalibration).map(([key,[,min,max,step]])=>{
  const input=field(curlLabels[key],'number',curlSettings[key]);
  Object.assign(input,{min,max,step,required:true});
  return [key,input];
 });
 btn(fields,'Reset Fresh spin and curl settings',()=>{
  for(const [key,input] of curlFields)input.value=secondaryCurlDefaults[key];
 });
 const lateralElevation=field('Carry & Drift lateral elevation sensitivity · 0–1','number',p.lateralElevationSensitivity??1);
 lateralElevation.min=0;lateralElevation.max=1;lateralElevation.required=true;
 const sensitivity=field('Lateral elevation sensitivity for spin · 0–1','number',p.sensitivity);
 const precision=field('Display decimal places','',p.precision,[0,1,2,3,4]);
 const category=field('Category calibration','',keys.indexOf(s.key),keys.map(k=>categories[k][0]));
 let k=s.key;const modelValue=i=>p.model[k][i]??(i===3?referenceWindPerRing(k):undefined);const params=['Reference maximum · yd','Intercept','Accuracy coefficient','MPH per ring at 100 accuracy and reference distance'].map((n,i)=>field(n,'number',modelValue(i)));
 const readModel=()=>{p.model[k]=params.map(e=>e.valueAsNumber)};
 category.onchange=()=>{readModel();k=keys[+category.value];params.forEach((e,i)=>e.value=modelValue(i))};
 const balls=p.balls.map((v,i)=>field('P'+i+' distance bonus · %','number',v));
 btn(fields,'Restore default settings',()=>settings(defaults()));
 btn(fields,'Export backup',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='fairway-bags.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 const file=field('Import backup · replaces all five bags and preferences','file','');file.accept='.json,application/json';file.onchange=async()=>{try{const data=JSON.parse(await file.files[0].text());if(!valid(data))throw Error();s=applyCalibration(data);update();$('dialog').close()}catch{$('err').textContent='Invalid V1 backup. Your saved bags are intact.'}};
 apply=state=>{
  p.magnus=Object.fromEntries(inputs5.map(([k,input])=>[k,input.valueAsNumber]));
  p.secondaryCurl=Object.fromEntries(curlFields.map(([key,input])=>[key,input.valueAsNumber]));
  p.geometricCarryPercent=carryCoefficient.valueAsNumber;
  p.lateralElevationSensitivity=lateralElevation.valueAsNumber;
  p.headMultiplier=headMultiplier.valueAsNumber;
  p.tailMultiplier=tailMultiplier.valueAsNumber;
  readModel();p.dynamic=dyn.checked;p.linearWind=linearWind.checked;p.ringCalibration=ringCalibration.checked;p.driftPercent=true;p.carryDriftRates=carryRates.map(input=>input.valueAsNumber);p.sensitivity=sensitivity.valueAsNumber;p.precision=+precision.value;p.balls=balls.map(e=>e.valueAsNumber);state.settings=p};
}
function setCarry4(value){
 s.settings.fresh4CarryPercent=value;
 update();
}
$('carry4').oninput=()=>setCarry4($('carry4').valueAsNumber);
$('carry4Off').onclick=()=>setCarry4(0);
$('carry4Default').onclick=()=>setCarry4(10);
function setHead4(value){
 s.settings.fresh4Headwind=Math.max(.5,Math.min(2,Math.round(value*100)/100));
 update();
}
$('head4').oninput=()=>setHead4($('head4').valueAsNumber);
$('head4Down').onclick=()=>setHead4($('head4').valueAsNumber-.05);
$('head4Up').onclick=()=>setHead4($('head4').valueAsNumber+.05);
$('head4Off').onclick=()=>setHead4(1);
$('head4Default').onclick=()=>setHead4(fresh4DefaultHeadwind);
$('freshElevation').oninput=()=>{
 s.freshElevation=$('freshElevation').valueAsNumber;
 update();
};
for(const [id,step] of [['freshElevationDown',-.5],['freshElevationUp',.5],['freshElevationReset',0]]){
 $(id).onclick=()=>{
  s.freshElevation=step?Math.max(-maxFreshElevationPercent,Math.min(maxFreshElevationPercent,(s.freshElevation??0)+step)):0;
  update();
 };
}
$('freshPullStart').onchange=()=>{
 s.settings.freshPullStart=$('freshPullStart').value;
 update();
};
$('baselineMode').onchange=()=>{
 const mode=$('baselineMode').value;
 s.settings.fullBaseline=mode==='full'||mode==='challenge';
 s.settings.carryDriftMode=mode==='carryDrift';
 s.settings.freshMode=mode==='fresh'||mode==='fresh2'||mode==='fresh3'||mode==='fresh4'||mode==='fresh5';
 s.settings.freshLinearWind=mode==='fresh2'||mode==='fresh3'||mode==='fresh4'||mode==='fresh5';
 s.settings.freshProportionalAim=mode==='fresh3';
 s.settings.freshMagnus=mode==='fresh5';
 s.settings.freshRecalculateWind=mode==='fresh4'||s.settings.freshMagnus;
 s.settings.challengeMode=mode==='challenge';
 update();
};
$('accuracy').oninput=()=>{slot().overrides.accuracy=$('accuracy').valueAsNumber;update()};
$('resetAccuracy').onclick=()=>{delete slot().overrides.accuracy;update()};
$('settings').onclick=()=>settings();
render();
if('serviceWorker' in navigator){
 const worker=navigator.serviceWorker;
 const hadController=!!worker.controller;
 worker.addEventListener('controllerchange',()=>{if(hadController)location.reload()});
 worker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  const status=$('status');
  const check=async()=>{
   await reg.update();
   reg.waiting?.postMessage('activate');
  };
  btn($('updates'),'Check for update',async event=>{
   const button=event.currentTarget;
   button.disabled=true;
   status.textContent='Checking for update…';
   try{
    await check();
    if(!reg.installing&&!reg.waiting)status.textContent='Offline ready';
   }catch{status.textContent='Update check failed. Open the app online and try again.'}
   finally{button.disabled=false}
  });
  worker.ready.then(()=>{status.textContent='Offline ready'});
  const checkQuietly=()=>check().catch(()=>{});
  checkQuietly();
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible')checkQuietly();
  });
 }).catch(()=>{$('status').textContent='Offline setup unavailable'});
}
