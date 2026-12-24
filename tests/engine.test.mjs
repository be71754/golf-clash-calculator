import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceFromRingOffset,secondaryCurl,secondaryWind,carryDriftDefaults,calculate,categories,spinCorrections,estimateRollout} from '../engine.mjs';
const input={accuracy:100,distance:240,wind:10,angle:0,elevation:0,sensitivity:0,dynamic:false,reference:240,intercept:.25,coefficient:.001666666};
const run=(x={})=>calculate({...input,...x});
function near(x,y,tolerance=1e-8){assert.ok(Math.abs(x-y)<tolerance,x+' vs '+y)}
for(const [category,[name,,reference,intercept,coefficient]] of Object.entries(categories))
 test(name+' at reference maximum',()=>near(run({category,distance:reference,reference,intercept,coefficient}).final,({roughirons:5,sandwedges:5})[category]??10));
test('Zero accuracy, half distance and over maximum',()=>{
 near(run({accuracy:0}).final,3.333,0.001);near(run({reference:90,distance:45,intercept:.1397,coefficient:.000875}).final,5);near(run({distance:271}).final,11.292,.001)});
test('Zero wind and zero distance',()=>{for(const p of [{distance:0},{wind:0}]){const r=run({...p,dynamic:true});assert.equal(r.final,0);assert.equal(r.pull,null)}});
test('Cardinal wind and opposite pull',()=>{for(const angle of [0,90,180,270])near(run({angle}).pull,(angle+180)%360)});
test('Headwind and tailwind integrate with correct sign',()=>{assert.ok(run({dynamic:true}).final>10);assert.ok(run({dynamic:true,angle:180}).final<10)});
test('Elevation only contributes a second pull across models and bearings',()=>{
 for(const fullBaseline of [false,true])for(const dynamic of [false,true])for(const angle of [0,45,90,180,270,315]){
  const shot={angle,dynamic,fullBaseline,sensitivity:.5};
  const flat=run(shot);
  for(const elevation of [-.2,.05,1]){
   const r=run({...shot,elevation});
   near(r.final,flat.final);near(r.pull,(angle+180)%360);
   near(r.lateral,flat.lateral);near(r.longitudinal,flat.longitudinal);
   near(r.elevationRings,r.baseline*elevation);
  }
 }
});
test('Analytical integration agrees with 100000-step independent midpoint integration',()=>{
 for(const [angle,wind] of [[0,10],[180,10],[90,60],[357,170],[45,20]]){
 const r=run({angle,wind,dynamic:true}),k=(input.intercept-100*input.coefficient)/10;
 let sum=0;for(let i=0;i<100000;i++){const t=(i+.5)/100000,rad=angle*Math.PI/180;sum+=wind/Math.hypot(k*wind*Math.sin(rad)*t,1-k*wind*Math.cos(rad)*t)/100000}
 near(r.final,sum,1e-6);near(Math.hypot(r.lateral,r.longitudinal),r.final);near(r.extra,r.final-wind)}});
test('Singular and invalid paths have safe output',()=>{assert.ok(run({dynamic:true,wind:200}).error);assert.ok(run({dynamic:true,wind:200,angle:1e-7}).error);assert.ok(run({accuracy:-1}).error);assert.ok(run({wind:Infinity}).error)});
test('Perk accuracy extrapolates until physical width becomes nonpositive',()=>{
 const r=run({accuracy:110}); near(r.final,10*(input.intercept-100*input.coefficient)/(input.intercept-110*input.coefficient));
 assert.ok(run({accuracy:160}).error)
});

test('Recovery club ratio scales linearly and supports calibration',()=>{
 near(run({category:'roughirons',distance:67.5,reference:135}).baseline,2.5);
 near(run({category:'sandwedges',mphPerRing:1}).baseline,10);
 assert.ok(run({mphPerRing:0}).error);
});

test('On-line landing can still require sidespin when arrival heading is angled',()=>{
 const input={distance:120,lateralYards:1.2,longitudinalYards:0,remaining:8};
 const r=spinCorrections(input);
 near(r.landingAngle,Math.atan(0.01)*180/Math.PI);
 near(r.lateralOffset,0.08);
 near(r.side,-0.32/0.792);
 near(r.windSpin,0);
 near(spinCorrections({...input,lateralYards:-1.2}).side,-r.side);
 assert.equal(spinCorrections({...input,remaining:NaN}).side,null);
 assert.equal(spinCorrections({...input,lateralYards:0,remaining:NaN}).side,0);
});

test('Rollout uses 33% of carry with a 40/60 bounce split',()=>{
 const r=estimateRollout(120);
 near(r.total,39.6);
 near(r.firstToSecond,15.84);
 near(r.afterSecond,23.76);
 near(spinCorrections({distance:120,lateralYards:1.2,longitudinalYards:0,remaining:r.firstToSecond}).side,-(0.1584+0.24)/0.792);
});

test('At 245 yards sidespin uses 66% of 2.45 yards per top/backspin bar',()=>{
 const r=spinCorrections({distance:245,lateralYards:34.3,longitudinalYards:0,remaining:10});
 near(r.lateralOffset,1.4);
 near(r.side,-5);
 near(r.windSpin,0);
});

test('Direct headwind and tailwind need zero sidespin while crosswinds mirror',()=>{
 const side=angle=>{
  const {windLateralYards,windLongitudinalYards}=run({angle,dynamic:true});
  return spinCorrections({distance:240,lateralYards:windLateralYards,
   longitudinalYards:windLongitudinalYards,remaining:estimateRollout(240).firstToSecond}).side;
 };
 for(const angle of [0,180,360])assert.equal(side(angle),0);
 assert.ok(side(90)<0);
 near(side(90),-side(270));
});

test('Quartering wind splits a single 20% vector and adds heading drift laterally',()=>{
 const {windLateralYards,windLongitudinalYards}=run({angle:45});
 const spin=spinCorrections({distance:240,lateralYards:windLateralYards,longitudinalYards:windLongitudinalYards});
 near(Math.hypot(spin.windSpin*2.4, -spin.side*1.584/(1+spin.windSpin/9)-spin.lateralOffset),0.2*Math.hypot(windLateralYards,windLongitudinalYards));
 assert.ok(spin.windSpin>0&&spin.side<0);
});

test('Topspin reduces sidespin and backspin increases it, with a five-bar limit',()=>{
 const side=(longitudinalYards,lateralYards=6.6)=>spinCorrections({
  distance:100,lateralYards,longitudinalYards,remaining:0
 }).side;
 near(side(0),-2);
 near(side(-15),-4/3);
 near(side(15),-8/3);
 near(side(15,-6.6),8/3);
 assert.equal(side(-45),0);
 assert.equal(side(45,13.2),-5);
});

test('Five percent grade adds half a longitudinal ring to a ten-ring crosswind',()=>{
 for(const angle of [90,270])for(const sign of [-1,1]){
  const shot={angle,elevation:sign*.05};
  const r=run(shot);
  near(r.elevationRings,sign*.5);
  near(r.longitudinal,0);
  near(r.windLongitudinalYards,0);
  near(r.final,10);
  near(r.delta,0);
  near(run({...shot,dynamic:true}).pull,r.pull);
 }
 near(run({angle:180,elevation:.05}).final,10);
 near(run({wind:0,elevation:.05}).final,0);
});

test('B52 uses 1 MPH per ring across saved long iron calibrations',()=>{
 const shot={category:'longirons',distance:135,reference:135,intercept:.1919,coefficient:.001395};
 for(const mphPerRing of [undefined,.7,.9]){
  near(run({...shot,clubName:'The B52',mphPerRing}).baseline,10);
  near(run({...shot,clubName:'The Goliath',mphPerRing}).baseline,10/(mphPerRing??1));
 }
});

test('Experimental full baseline retains accuracy, elevation and longitudinal resizing',()=>{
 const shot={fullBaseline:true,dynamic:true,distance:180,mphPerRing:.7};
 near(run({...shot,angle:90}).final,10);
 near(run({...shot,angle:90,accuracy:0}).final,3.333333333,.00001);
 for(const angle of [0,45,90,180,225,270]){
  near(run({...shot,angle}).final,run({...shot,angle,distance:240}).final);
 }
 const k=(input.intercept-100*input.coefficient)/10;
 for(const angle of [0,45,135,180]){
  const b=k*10*Math.cos(angle*Math.PI/180);
  near(run({...shot,angle}).final,-10*Math.log1p(-b)/b);
 }
 near(run({...shot,angle:90,elevation:.05}).elevationRings,.5);
 near(run({...shot,distance:0}).final,0);
 near(run({...shot,angle:90}).start,k*180);
});

test('Lateral then longitudinal pulls combine elevation only on the second leg',()=>{
 for(const fullBaseline of [true,false]){
  const shot={angle:45,elevation:.1,dynamic:true,fullBaseline};
  const r=run(shot), rings=10*Math.SQRT1_2, k=r.start/input.distance;
  let lat=0,long=0;
  for(let i=0;i<2000;i++){
   const t=(i+.5)/2000, side=fullBaseline?0:k*rings;
   lat-=rings/2000/Math.hypot(side*t,1);
   long-=rings/2000/Math.hypot(side,1-k*rings*t);
  }
  near(r.latPull,lat);near(r.longPull,long-1);
 }
 for(const elevation of [.4,.5,.6]){
  const r=run({angle:120,elevation,dynamic:false});
  near(r.longPull,5-10*elevation);
  near(r.latPull,-10*Math.sin(2*Math.PI/3));
 }
});

test('Carry and drift convert signed yard offsets into club rings',()=>{
 const shot={distance:150,reference:150,carryDrift:carryDriftDefaults};
 const tail=run(shot),head=run({...shot,angle:180}),cross=run({...shot,angle:90});
 near(tail.carryYards,7.5);
 near(head.carryYards,-15);
 near(cross.driftYards,13.2);
 for(const distance of [10,45,300]){
  const ratio=distance/shot.reference;
  near(run({...shot,distance,angle:90}).driftYards,13.2*ratio**2);
  near(run({...shot,distance,angle:90}).latPull,cross.latPull*ratio);
  near(run({...shot,distance,angle:180}).longPull,head.longPull*ratio);
  near(run({...shot,distance}).longPull,tail.longPull*ratio);
  near(run({...shot,distance,angle:180}).carryYards,-15*ratio**2);
  near(run({...shot,distance}).carryYards,7.5*ratio**2);
 }
 near(cross.carryYards,0);
 near(tail.longPull,-7.5/tail.start);
 near(head.longPull,15/head.start);
 near(cross.latPull,-13.2/cross.start);
 near(run({...shot,angle:270}).latPull,-cross.latPull);
 near(run({...shot,angle:45}).carryYards,7.5*Math.SQRT1_2);
 near(run({...shot,angle:90,elevation:.05}).longPull,0);
 assert.ok(run({...shot,angle:90,accuracy:0}).latPull>cross.latPull);
 assert.ok(run({...shot,dynamic:true}).longPull<tail.longPull);
 const zero=run({...shot,distance:0});
 near(zero.driftYards,0);near(zero.latPull,0);
 near(run({...shot,angle:90,carryDrift:[1,.5,0]}).latPull,0);
});

test('Linear wind allocates shares by angle and keeps the correct signs',()=>{
 const shot={distance:150,reference:150,carryDrift:carryDriftDefaults,linearWind:true};
 for(const [angle,drift,carry] of [[0,0,7.5],[22.5,3.3,5.625],[45,6.6,3.75],[90,13.2,0],
  [135,6.6,-7.5],[180,0,-15],[225,-6.6,-7.5],[270,-13.2,0],[315,-6.6,3.75]]){
  const result=run({...shot,angle});
  near(result.driftYards,drift);
  near(result.carryYards,carry);
 }
 near(run({...shot,angle:45,linearWind:false}).driftYards,13.2*Math.SQRT1_2);
});

test('Ring-width calibration uses each category reference and effective accuracy',()=>{
 for(const [,,reference,intercept,coefficient] of Object.values(categories)){
  const shot={reference,intercept,coefficient,distance:reference,carryDrift:carryDriftDefaults,ringCalibration:true,linearWind:true};
  const width=reference*(intercept-100*coefficient)/10;
  const cross=run({...shot,angle:90});
  near(cross.driftYards,10*width);
  near(cross.latPull,-10);
  near(run(shot).longPull,-20);
  near(run({...shot,angle:180}).longPull,20);
  near(run({...shot,angle:45,distance:reference/2}).longPull,-5);
  near(run({...shot,angle:90,distance:reference/2,accuracy:0}).latPull,-5*(intercept-100*coefficient)/intercept);
 }
});

test('Club calibration multipliers independently scale headwind and tailwind',()=>{
 const shot={carryDrift:carryDriftDefaults,ringCalibration:true,headMultiplier:1.5,tailMultiplier:.75};
 near(run({...shot,angle:180}).longPull,15);
 near(run(shot).longPull,-7.5);
 near(run({...shot,tailMultiplier:0}).longPull,0);
 near(run({...shot,angle:90}).latPull,-10);
 near(run({...shot,angle:180,ringCalibration:false}).carryYards,-24);
});

test('Carry & Drift elevation scales the lateral pull independently',()=>{
 const shot={carryDrift:carryDriftDefaults,ringCalibration:true,angle:90};
 near(run(shot).latPull,-10);
 near(run({...shot,elevation:.1}).latPull,-11);
 near(run({...shot,elevation:-.1}).latPull,-9);
 near(run({...shot,elevation:.1,lateralElevationSensitivity:.5}).latPull,-10.5);
 near(run({...shot,elevation:.1,lateralElevationSensitivity:0}).latPull,-10);
 near(run({...shot,elevation:.1}).longPull,0);
 near(run({...shot,elevation:.1,angle:180}).latPull,0);
 near(run({...shot,elevation:.1,carryDrift:undefined}).latPull,-10);
});

test('Carry & Drift scales both wind components around 10 MPH',()=>{
 const shot={distance:45,reference:45,intercept:.137,coefficient:.001033,
  carryDrift:carryDriftDefaults,ringCalibration:true,linearWind:true,headMultiplier:1.2,tailMultiplier:.8};
 for(const [wind,factor] of [[0,0],[5,.8882716049382716],[10,1],[18.1,1.181]]){
  const rings=wind*factor;
  near(run({...shot,wind,angle:90}).latPull,-rings);
  near(run({...shot,wind,angle:90,distance:22.5}).latPull,-rings/2);
  near(run({...shot,wind,angle:135}).latPull,-rings/2);
  near(run({...shot,wind,angle:135}).longPull,rings/2*1.2);
  near(run({...shot,wind,angle:0}).longPull,-rings*.8);
 }
});

test('Single pull reaches the same endpoint as the two-leg pull with elevation',()=>{
 for(const fullBaseline of [false,true])for(const angle of [0,45,90,135,180,225,270,315]){
  for(const elevation of [-.15,0,.2]){
   const shot={angle,elevation,fullBaseline};
   const flat=run(shot);
   near(flat.singleRings,Math.hypot(flat.latPull,flat.longPull));
   const r=run({...shot,dynamic:true});
   const k=r.start/input.distance;
   const bearing=r.singleBearing*Math.PI/180;
   const side=-Math.sin(bearing);
   const back=-Math.cos(bearing);
   if(Math.abs(flat.latPull)>1e-10)assert.ok(Math.sign(side)===Math.sign(-flat.latPull));
   const length=Math.abs(side)>1e-10 ? -flat.latPull*k/side :
    (back>0? -Math.expm1(-k*r.singleRings) : -Math.expm1(k*r.singleRings))/back;
   const radialSide=fullBaseline?0:side*length;
   const radialBack=back*length;
   let single=0,long=0;
   const steps=4000;
   for(let i=0;i<steps;i++){
    const t=(i+.5)/steps;
    single+=length/k/steps/Math.hypot(radialSide*t,1-radialBack*t);
    long-=radialBack/k/steps/Math.hypot(radialSide,1-radialBack*t);
   }
   near(single,r.singleRings,1e-7);
   near(long,r.longPull,1e-7);
  }
 }
 const zero=run({wind:0,dynamic:true});
 assert.equal(zero.singleRings,0);
 assert.equal(zero.singleBearing,null);
});

test('Downhill strengthens longitudinal Carry & Drift before ring resizing',()=>{
 for(const ringCalibration of [false,true])for(const dynamic of [false,true]){
  for(const angle of [0,45,135,180]){
   const shot={carryDrift:carryDriftDefaults,ringCalibration,dynamic,angle};
   const level=run(shot),downhill=run({...shot,elevation:.1}),uphill=run({...shot,elevation:-.1});
   near(downhill.carryYards,level.carryYards*1.1);
   near(uphill.carryYards,level.carryYards*.9);
   near(downhill.windLongitudinalYards,downhill.carryYards);
   assert.ok(Math.abs(downhill.longPull)>Math.abs(level.longPull));
   assert.ok(Math.abs(uphill.longPull)<Math.abs(level.longPull));
   if(angle===0||angle===180)near(downhill.singleRings,Math.abs(downhill.longPull));
  }
 }
});

test('Equipped club rate scales calibrated Carry & Drift',()=>{
 const shot={carryDrift:carryDriftDefaults,ringCalibration:true,calibratedRingsPerMph:1.2};
 near(run({...shot,angle:90}).latPull,-12);
 near(run({...shot,angle:180,headMultiplier:1.5}).longPull,18);
 near(run({...shot,carryDrift:undefined,angle:90}).latPull,-10);
});

test('Fresh anchors non-recovery categories at 1:1 and scales by distance and ring width',()=>{
 for(const [category,[,,reference,intercept,coefficient]] of Object.entries(categories)){
  if(category==='roughirons'||category==='sandwedges')continue;
  const shot={category,distance:reference,reference,intercept,coefficient,fresh:true,
   angle:45,elevation:.2,dynamic:false,mphPerRing:2,carryDrift:carryDriftDefaults};
  near(run(shot).singleRings,10);
  near(run({...shot,distance:reference*1.13}).singleRings,11.3);
  near(run({...shot,distance:reference/2}).singleRings,5);
  for(const accuracy of [0,66]){
   near(run({...shot,accuracy}).singleRings,10*(intercept-100*coefficient)/(intercept-accuracy*coefficient));
  }
 }
});

test('Fresh counts changing ring widths on each path at actual aiming distance',()=>{
 for(const distance of [120,240,271.2]){
  const shot={fresh:true,dynamic:true,distance};
  const baseline=10*distance/240;
  const k=(input.intercept-100*input.coefficient)/10;
  const tail=run(shot),head=run({...shot,angle:180});
  near(tail.singleRings,-Math.log1p(-k*baseline)/k);
  near(head.singleRings,Math.log1p(k*baseline)/k);
  near(tail.singleRings,-tail.longPull);
  near(head.singleRings,head.longPull);
  near(tail.start,k*distance);
 }
});

test('Fresh recovery reduces wind rings by 25% and retains wider physical rings',()=>{
 for(const [category,distance,accuracy] of [['roughirons',135,100],['roughirons',109.836,85],['sandwedges',120,100]]){
  const [,,reference,intercept,coefficient]=categories[category];
  const shot={category,distance,accuracy,reference,intercept,coefficient,angle:90,fresh:true};
  const r=run(shot);
  const expectedYards=10*(distance/reference)*(intercept-100*coefficient)*distance/10*0.75*1.25;
  near(-r.latPull*r.start,expectedYards);
  near(r.start,(intercept-coefficient*accuracy)*distance/10*1.25);
  if(accuracy===100)near(r.baseline,7.5);
  const fresh4=run({...shot,fresh4Carry:0,freshRecalculateWind:true,freshElevation:.03});
  near(fresh4.adjustedWindRings, r.baseline*1.3);
  near(fresh4.appliedCarryYards,0);near(fresh4.theoreticalCarryYards,.03*distance);
  const offset={rings:-5,min:0,full:distance,accuracy,category,intercept,coefficient};
  near(distanceFromRingOffset({...offset,fresh:true}),distance*Math.exp(-5*r.start/distance));
  near(run({...shot,dynamic:true}).singleRings,Math.asinh(expectedYards/distance)*distance/r.start);
 }
});

test('Workbook average, outer and yellow widths match all twenty revised anchors',()=>{
 const anchors=[
  ['drivers',153.18,204.24,408.48,544.64],
  ['woods',82.8,110.4,165.6,220.8],
  ['longirons',41.4,62.1,110.4,165.6],
  ['shortirons',20.7,41.4,55.2,110.4],
  ['wedges',0,13.8,0,55.2]
 ];
 for(const [category,min100,max100,min0,max0] of anchors){
  const [,min,reference,intercept,coefficient]=categories[category];
  const shot={category,reference,intercept,coefficient,fresh:true,freshRecalculateWind:true,freshPullStart:'bullseye',wind:0};
  for(const [distance,accuracy,numerator] of [
   [min,100,min100],[reference,100,max100],[min,0,min0],[reference,0,max0],
   [(min+reference)/2,50,(min100+max100+min0+max0)/4]
  ]){
   const result=run({...shot,distance,accuracy});
   near(result.start,numerator/90);
   near(result.startingOuterRingWidth,numerator/92);
   near(result.startingYellowRadius,numerator*10/(9*92));
  }
 }
});

test('Driver resizes rings along the workbook distance slope',()=>{
 const category='drivers';
 const [,,reference,intercept,coefficient]=categories[category];
 const shot={category,reference,intercept,coefficient,distance:210,fresh:true,dynamic:true};
 const r=run(shot);
 const start=178.71/90, slope=(204.24-153.18)/(90*60);
 const displacement=r.baseline*start;
 near(r.end,start-displacement*slope);
 near(r.singleRings,-Math.log1p(-displacement*slope/start)/slope,1e-7);
 near(r.singleRings,-r.longPull);
});

const [, , woodReference, woodIntercept, woodCoefficient]=categories.woods;
const freshWood={fresh:true,category:'woods',reference:woodReference,intercept:woodIntercept,coefficient:woodCoefficient,distance:180};

test('Fresh reproduces the two measured wood hang-time cases',()=>{
 for(const [distance,flat,downhill,width,carry,rings] of [
  [135,3.60,3.74,.92,5.25,5.706521739],
  [179,4.37,4.53,1.219851852,6.553775744,5.372599741]
 ]){
  const elevation=(downhill-flat)/flat;
  const r=run({...freshWood,distance,wind:0,freshElevation:elevation});
  near(r.start,width,1e-7);
  near(r.hangTimeMultiplier,downhill/flat);
  near(r.theoreticalCarryYards,carry,1e-7);
  near(r.appliedCarryYards,carry,1e-7);
  near(r.geometricCarryRings,rings,1e-5);
  near(r.singleBearing,180);
 }
});

test('Fresh combines the example crosswind vector and applies coefficient only to carry',()=>{
 const atFlat=run({...freshWood,angle:90});
 const coefficient=5.5*atFlat.start/(180*.04);
 const r=run({...freshWood,angle:90,freshElevation:.04,geometricCarryCoefficient:coefficient});
 near(r.adjustedWindRings,10.4);
 near(r.extraWindRings,.4);
 near(r.combinedLateral,10.4);
 near(r.combinedLongitudinal,5.5);
 near(r.combinedRings,Math.hypot(10.4,5.5));
 const displacement=Math.atan2(10.4,5.5)*180/Math.PI;
 near(r.displacementAngle,displacement);
 near(r.singleBearing,180+displacement);
 near(r.delta,displacement-90);
 for(const geometricCarryCoefficient of [0,.5,1]){
  const c=run({...freshWood,angle:90,freshElevation:.04,geometricCarryCoefficient});
  near(c.adjustedWindRings,10.4);
  near(c.appliedCarryYards,7.2*geometricCarryCoefficient);
 }
});

test('Fresh directional effects, still air, reversal and exact cancellation',()=>{
 for(const e of [-.04,0,.04]){
  const still=run({...freshWood,freshElevation:e,wind:0,dynamic:true});
  near(still.adjustedWindRings,0);
  if(e===0){assert.equal(still.singleRings,0);assert.equal(still.singleBearing,null)}
  else near(still.singleBearing,e>0?180:0);
  for(let angle=0;angle<=360;angle+=11.25){
   const r=run({...freshWood,angle,freshElevation:e});
   const theta=angle*Math.PI/180;
   near(r.combinedLateral,10*(1+e)*Math.sin(theta));
   near(r.combinedLongitudinal,10*(1+e)*Math.cos(theta)+e*180/r.start+r.headwindElevationCorrection);
   near(r.singleRings,Math.hypot(r.combinedLateral,r.combinedLongitudinal));
   if(angle===90||angle===270){
    if(e>0)assert.ok(r.singleBearing>90&&r.singleBearing<270);
    if(e<0)assert.ok(r.singleBearing<90||r.singleBearing>270);
   }
  }
 }
 const downhill={...freshWood,angle:180,freshElevation:.04,dynamic:true};
 const uphill={...freshWood,angle:0,freshElevation:-.04,dynamic:true};
 near(run({...downhill,wind:1}).singleBearing,0);
 near(run({...uphill,wind:1}).singleBearing,0);
 const cancellationWind=-run(uphill).geometricCarryRings/.96;
 const cancelled=run({...uphill,wind:cancellationWind});
 assert.equal(cancelled.singleRings,0);
 assert.equal(cancelled.singleBearing,null);
 assert.equal(cancelled.delta,null);
});

test('Fresh dynamically counts rings on the combined direction at actual aim and accuracy',()=>{
 for(const category of Object.keys(categories)){
  const [,min,reference,intercept,coefficient]=categories[category];
  for(const distance of [min||2,(min+reference)/2,reference*1.13]){
   const shot={category,reference,intercept,coefficient,fresh:true,accuracy:66,
    distance,angle:101.25,freshElevation:.04,wind:8};
   const flat=run(shot);
   const adjusted=run({...shot,dynamic:true});
   near(adjusted.singleBearing,flat.singleBearing);
   let expected=0;
   const steps=2048;
   for(let i=0;i<steps;i++){
    const t=(i+.5)/steps;
    const yards=Math.hypot(t*flat.combinedLateral*flat.start,distance-t*flat.combinedLongitudinal*flat.start);
    const width=run({...shot,distance:yards,freshElevation:0,wind:0}).start;
    expected+=flat.combinedRings*flat.start/width/steps;
   }
   near(adjusted.singleRings,expected,1e-6);
  }
 }
 const wedge={category:'wedges',reference:45,intercept:categories.wedges[3],coefficient:categories.wedges[4],
  fresh:true,freshElevation:.04,dynamic:true};
 const zero=run({...wedge,distance:0});
 assert.equal(zero.singleRings,0);
 assert.equal(zero.geometricCarryRings,0);
 assert.ok(run({...wedge,distance:1,accuracy:10000}).error);
 assert.ok(run({...wedge,distance:1,freshElevation:.505}).error);
});

test('Fresh headwind correction increases downhill dynamic pull and reduces uphill pull',()=>{
 for(const [category,[,min,reference,intercept,coefficient]] of Object.entries(categories))
 for(const distance of [Math.max(20,min),(min+reference)/2,reference*1.13])
 for(const accuracy of [0,66,100])
 for(const wind of [3,10,18.1])
 for(const angle of [112.5,135,157.5,180,202.5,225,247.5]){
  const shot={category,reference,intercept,coefficient,distance,accuracy,wind,angle,fresh:true,dynamic:true};
  const flat=run(shot);
  for(const e of [.005,.02,.05]){
   const down=run({...shot,freshElevation:e}),up=run({...shot,freshElevation:-e});
   near(down.flatDynamicRings,flat.singleRings);
   near(up.flatDynamicRings,flat.singleRings);
   assert.ok(down.incrementalRings>0,JSON.stringify({category,distance,accuracy,wind,angle,e}));
   assert.ok(up.incrementalRings<0,JSON.stringify({category,distance,accuracy,wind,angle,e}));
   const mirror=run({...shot,angle:360-angle,freshElevation:e});
   near(down.singleRings,mirror.singleRings);
   near(down.combinedLateral,-mirror.combinedLateral);
   near(down.combinedLongitudinal,mirror.combinedLongitudinal);
  }
 }
});

test('Fresh preserves crosswind endpoints and blends continuously on both sides',()=>{
 for(const elevation of [-.05,-.02,-.005,0,.005,.02,.05]){
  const shot={...freshWood,dynamic:true,freshElevation:elevation};
  for(const angle of [0,22.5,45,67.5,89,90,270,271,292.5,315,337.5]){
   const r=run({...shot,angle});
   assert.equal(r.headwindElevationCorrection,0);
   near(r.combinedLongitudinal,10*(1+elevation)*Math.cos(angle*Math.PI/180)+r.geometricCarryRings);
  }
  for(const boundary of [90,270]){
   const at=run({...shot,angle:boundary});
   for(const offset of [-1e-5,1e-5]){
    const nearBoundary=run({...shot,angle:boundary+offset});
    near(nearBoundary.singleRings,at.singleRings,1e-5);
    near(nearBoundary.singleBearing,at.singleBearing,1e-4);
   }
  }
  const left=run({...shot,angle:91}),right=run({...shot,angle:269});
  near(left.singleRings,right.singleRings);
  near(left.combinedLateral,-right.combinedLateral);
 }
});

test('Reference wood at 135° brackets the dynamically integrated flat pull',()=>{
 const shot={...freshWood,angle:135,dynamic:true};
 const flat=run(shot);
 const down=run({...shot,freshElevation:.02});
 const up=run({...shot,freshElevation:-.02});
 near(down.start,110.4/90);
 near(down.baseline,10);
 near(down.geometricCarryRings,3.6/down.start);
 assert.ok(down.singleRings>flat.singleRings);
 assert.ok(up.singleRings<flat.singleRings);
 assert.ok(down.singleBearing>flat.singleBearing);
 assert.ok(up.singleBearing<flat.singleBearing);
});

test('Fresh secondary curl matches the nine-ring wood example and mirrors wind',()=>{
 const shot={distance:180,windRings:9,ringWidth:112/90};
 const cross=secondaryCurl({...shot,angle:90});
 near(cross.lateral,11.2);
 near(cross.rollout,54);
 near(cross.firstBounce,32.4);
 near(cross.remainingRollout,21.6);
 near(cross.airborneDeviation,2.016);
 assert.equal(Math.abs(cross.requiredCurl).toFixed(2),'4.31');
 for(let angle=0;angle<=360;angle+=22.5){
  const r=secondaryCurl({...shot,angle});
  const mirror=secondaryCurl({...shot,angle:360-angle});
  near(r.requiredCurl,-mirror.requiredCurl);
  if(angle%180===0)assert.equal(r.requiredCurl,0);
  else{
   assert.ok(Math.abs(r.requiredCurl)<=Math.abs(cross.requiredCurl));
   assert.ok(Math.abs(r.requiredCurl)<Math.abs(r.lateral*.48/shot.ringWidth));
   assert.ok(Math.sign(r.requiredCurl)===-Math.sign(r.lateral));
  }
 }
 assert.equal(secondaryCurl({...shot,angle:90,windRings:0}).requiredCurl,0);
 assert.ok(secondaryCurl({...shot,angle:90,windRings:15}).requiredCurl<cross.requiredCurl);
});

test('Fresh secondary curl uses actual distance, physical rings and calibration',()=>{
 for(const [category,[,min,reference,intercept,coefficient]] of Object.entries(categories))
 for(const distance of [min,(min+reference)/2,reference,reference*1.13])
 for(const accuracy of [0,85,100]){
  const r=run({category,reference,intercept,coefficient,distance,accuracy,fresh:true,angle:90});
  const curl=secondaryCurl({distance,angle:90,windRings:r.adjustedWindRings,ringWidth:r.start});
  near(curl.rollout,distance*.30);
  near(curl.firstBounce,distance*.18);
  near(curl.remainingRollout,distance*.12);
  near(curl.lateral,r.adjustedWindRings*r.start);
 }
 const shot={distance:180,angle:90,windRings:9,ringWidth:112/90};
 const calibrated=secondaryCurl({...shot,settings:{rolloutPercent:50,bouncePercent:25,curlRingsPerUnit:2}});
 near(calibrated.firstBounce,22.5);
 near(calibrated.requiredCurl,-(90*11.2/Math.hypot(11.2,180)+1.4)/(2*shot.ringWidth));
 assert.equal(secondaryCurl({...shot,ringWidth:0}),null);
 assert.equal(secondaryCurl({...shot,ringWidth:NaN}),null);
 assert.equal(secondaryCurl({...shot,settings:null}),null);
 assert.equal(secondaryCurl({...shot,distance:0,ringWidth:0}).requiredCurl,0);
});

test('Signed ring offsets invert the changing width from either club boundary',()=>{
 const [,min,full,intercept,coefficient]=categories.woods;
 const k=(intercept-100*coefficient)/10;
 const shot={min,full,intercept,coefficient,accuracy:100,category:'woods'};
 near(distanceFromRingOffset({...shot,rings:15}),min*Math.exp(15*k));
 near(distanceFromRingOffset({...shot,rings:-15}),full*Math.exp(-15*k));
 near(distanceFromRingOffset({...shot,rings:1000}),full);
 assert.equal(distanceFromRingOffset({...shot,min:0,rings:15}),null);
 near(distanceFromRingOffset({...shot,min:0,rings:-15}),full*Math.exp(-15*k));
 const driver={category:'drivers',min:160,full:240,accuracy:100,intercept:categories.drivers[3],coefficient:categories.drivers[4]};
 const to180=Math.log(180/160)/(153.18/90/180);
 near(distanceFromRingOffset({...driver,rings:to180}),180);
 assert.ok(distanceFromRingOffset({...driver,rings:to180+5})>180);
});

const secondaryWood={distance:180,windRings:9,ringWidth:112/90};

test('Fresh secondary spin reproduces the wood rollout and wind angle examples',()=>{
 for(const [angle,spin,curl] of [
  [0,-4.32,0],[22.5,-3.99,1.65],[45,-3.05,3.05],[67.5,-1.65,3.99],[90,0,4.32],
  [112.5,1.65,3.99],[135,3.05,3.05],[157.5,3.99,1.65],[180,4.32,0]
 ]){
  const r=secondaryWind({...secondaryWood,angle});
  assert.ok(Math.abs(r.requiredSpin-spin)<.01);
  assert.ok(Math.abs(r.requiredCurl+curl)<.01);
  near(r.correctedTotalDistance,234);
  near(r.remainingLongitudinalError,0);
  near(r.remainingLateralError,0);
  const mirror=secondaryWind({...secondaryWood,angle:360-angle});
  near(mirror.requiredSpin,r.requiredSpin);
  near(mirror.requiredCurl,-r.requiredCurl);
 }
 const tail=secondaryWind({...secondaryWood,angle:0});
 near(tail.longitudinalAirborne,2.016);
 near(tail.forwardVelocity,3.36);
 near(tail.uncorrectedTotalDistance,239.376);
 near(secondaryWind({...secondaryWood,angle:180}).uncorrectedTotalDistance,228.624);
 const cross=secondaryWind({...secondaryWood,angle:90,method:'sidespin'});
 assert.equal(Math.abs(cross.requiredSidespin).toFixed(2),'2.16');
 near(cross.remainingLateralError,0);
 assert.equal(secondaryWind({...secondaryWood,angle:45,windRings:0}).requiredSpin,0);
});

test('Fresh coordinates sidespin and curl with applied corrections and spin limits',()=>{
 const shot={...secondaryWood,angle:90};
 const curl=secondaryWind({...shot,appliedSidespin:-3});
 assert.equal(curl.actualSidespin,0);
 const sidespin=secondaryWind({...shot,method:'sidespin',appliedSidespin:-1});
 assert.equal(sidespin.requiredCurl,0);
 near(sidespin.remainingLateralError,curl.totalDeviation-2*shot.ringWidth);
 const combined=secondaryWind({...shot,method:'combined',appliedSidespin:-1});
 near(combined.requiredCurl,-sidespin.remainingLateralError/shot.ringWidth);
 near(combined.remainingLateralError,0);
 const excess=secondaryWind({...shot,method:'combined',appliedSidespin:-3});
 assert.ok(excess.requiredCurl>0);
 near(excess.remainingLateralError,0);
 const limit=secondaryWind({...shot,angle:45,windRings:50,method:'sidespin'});
 assert.ok(limit.requiredSpin<-9);
 assert.ok(limit.requiredSidespin<-5);
 assert.equal(limit.actualSpin,-9);
 assert.equal(limit.actualSidespin,-5);
 assert.ok(limit.remainingLongitudinalError>0);
 assert.ok(limit.remainingLateralError>0);
});

test('Fresh secondary calibration separates forward velocity and spin conversions',()=>{
 const shot={...secondaryWood,settings:{
  rolloutPercent:40,bouncePercent:50,forwardVelocityFactor:.5,topspinConversion:2,
  backspinConversion:.5,sidespinConversion:4,curlRingsPerUnit:2
 }};
 const tail=secondaryWind({...shot,angle:0,appliedSpin:1});
 near(tail.rollout,72);
 near(tail.firstBounce,36);
 near(tail.longitudinalDeviation,4.48);
 near(tail.requiredSpin,-7.2);
 near(tail.remainingLongitudinalError,4.48+2*shot.ringWidth);
 near(secondaryWind({...shot,angle:180}).requiredSpin,1.8);
 const cross=secondaryWind({...shot,angle:90});
 near(cross.requiredCurl,-cross.totalDeviation/(2*shot.ringWidth));
 near(cross.requiredSidespin,-cross.totalDeviation/(4*shot.ringWidth));
 near(secondaryWind({...shot,angle:0,settings:{forwardVelocityFactor:0}}).requiredSpin,-1.62);
 assert.equal(secondaryWind({...shot,angle:90,distance:NaN}),null);
 assert.equal(secondaryWind({...shot,angle:90,ringWidth:-1}),null);
 assert.equal(secondaryWind({...shot,angle:90,settings:{topspinConversion:0}}),null);
});

test('Fresh 2 allocates wind linearly for the primary pull and secondary corrections',()=>{
 for(const [angle,cross,along] of [
  [0,0,1],[22.5,.25,.75],[45,.5,.5],[90,1,0],[135,.5,-.5],[180,0,-1],
  [225,-.5,-.5],[270,-1,0],[315,-.5,.5],[337.5,-.25,.75],[360,0,1]
 ]){
  const primary=run({...freshWood,angle,freshLinearWind:true});
  near(primary.combinedLateral,10*cross);
  near(primary.combinedLongitudinal,10*along);
  near(primary.flatDynamicRings,10*Math.hypot(cross,along));
  near(primary.singleRings,primary.flatDynamicRings);
  near(primary.delta,0);
  const secondary=secondaryWind({...secondaryWood,angle,linearWind:true});
  near(secondary.lateral,11.2*cross);
  near(secondary.longitudinal,11.2*along);
 }
 near(run({...freshWood,angle:45}).combinedLateral,Math.sqrt(50));
 near(run({...freshWood,angle:45,freshLinearWind:true}).singleRings,Math.sqrt(50));
});

test('Fresh 2 uses its flat linear vector for the elevation and dynamic pull comparison',()=>{
 for(const dynamic of [false,true]){
  const shot={...freshWood,angle:22.5,freshLinearWind:true,dynamic};
  const flat=run(shot),downhill=run({...shot,freshElevation:.02});
  near(flat.flatPullBearing,198.434948822922);
  near(downhill.flatPullBearing,flat.flatPullBearing);
  near(downhill.flatDynamicRings,flat.singleRings);
  near(downhill.incrementalRings,downhill.singleRings-flat.singleRings);
  assert.ok(downhill.delta<0);
 }
 for(const angle of [0,90,180,270]){
  const shot={...freshWood,angle,dynamic:true,freshElevation:.02};
  near(run({...shot,freshLinearWind:true}).singleRings,run(shot).singleRings);
 }
});

test('Fresh 3 solves for first-bounce aim and counts the resulting rings',()=>{
 for(const angle of [0,45,90,135,180,225,270,315])
 for(const freshElevation of [-.03,0,.03])
 for(const dynamic of [false,true]){
  const shot={...freshWood,angle,freshElevation,dynamic,freshLinearWind:true};
  const fresh2=run(shot),fresh3=run({...shot,freshProportionalAim:true});
  const factor=1+fresh2.combinedLongitudinal*fresh2.start/shot.distance;
  near(fresh3.adjustedAim*factor,shot.distance);
  near(fresh3.combinedLateral*fresh3.start+fresh2.combinedLateral*fresh2.start/factor*-1,0);
  near(shot.distance-fresh3.combinedLongitudinal*fresh3.start,fresh3.adjustedAim);
  near(fresh3.flatDynamicRings,run({...shot,freshElevation:0,freshProportionalAim:true}).singleRings);
  if(angle===180)assert.ok(fresh3.singleRings>fresh2.singleRings);
  if(angle===0)assert.ok(fresh3.singleRings<fresh2.singleRings);
 }
 assert.match(run({...freshWood,wind:1000,angle:180,freshProportionalAim:true}).error,/No proportional aim/);
});

test('Fresh 4 re-evaluates wind without geometric carry',()=>{
 const [,,reference,intercept,coefficient]=categories.drivers;
 for(const angle of [0,45,90,135,180,225,270,315])
 for(const freshElevation of [-.03,0,.03]){
  const shot={category:'drivers',reference,intercept,coefficient,distance:235,
   wind:16.6,accuracy:100,fresh:true,freshLinearWind:true,angle,freshElevation};
  const result=run({...shot,fresh4Carry:0,fresh4Headwind:1,freshRecalculateWind:true,dynamic:true});
  const trig=run({geometricCarryCoefficient:0,...shot,wind:result.effectiveWind/(1+freshElevation),freshLinearWind:false,freshUnblendedElevation:true,dynamic:true});
  if(angle<=90||angle>=270){
   near(result.singleRings,trig.singleRings);
   near(result.singleBearing,trig.singleBearing);
   continue;
  }
  const atAim=run({...shot,wind:result.effectiveWind,freshElevation:0,freshLinearWind:false,geometricCarryCoefficient:0,distance:result.solvedDistance});
  const windOnlyAim=result.adjustedAim+result.appliedCarryYards;
  near(windOnlyAim+atAim.combinedLongitudinal*atAim.start,235,.00001);
  const targetSide=-result.combinedLateral*result.start;
  near(targetSide+atAim.combinedLateral*atAim.start,0,.00001);
  near(Math.hypot(targetSide,windOnlyAim),result.solvedDistance,.00001);
  assert.ok(result.singleRings>trig.singleRings);
 }
 assert.match(run({...freshWood,wind:1000,angle:180,freshRecalculateWind:true}).error,/No converging aim/);
});

test('Fresh elevation accepts both 50% endpoints and half-point values',()=>{
 for(const freshElevation of [-.5,-.495,.495,.5]){
  const r=run({...freshWood,freshRecalculateWind:true,freshElevation,wind:0,dynamic:true});
  near(r.effectiveWind,0);
  near(r.theoreticalCarryYards,180*freshElevation);
 }
 for(const freshElevation of [-.505,.505])
  assert.equal(run({...freshWood,freshElevation}).error,'Check Fresh elevation settings');
});

test('Fresh 4 at 0% carry excludes geometric carry across a crosswind',()=>{
 const shot={...freshWood,fresh4Carry:0,distance:170,wind:19,freshElevation:.06,freshRecalculateWind:true,dynamic:true};
 const head=run({...shot,angle:258.75});
 const tail=run({...shot,angle:281.25});
 near(head.appliedCarryYards,0);
 near(tail.appliedCarryYards,0);
 near(head.headwindElevationCorrection,0);
 near(tail.headwindElevationCorrection,0);
 near(head.combinedLongitudinal*head.start+head.headwindLossYards,0);
 assert.ok(head.longPull>0&&tail.longPull<0);
 assert.ok(head.solvedDistance>shot.distance);
 assert.equal(tail.solvedDistance,undefined);
 assert.notEqual(run({...shot,angle:258.75,freshRecalculateWind:false}).headwindElevationCorrection,0);
});

test('Fresh 4 adds elevation points to nonzero wind before trig and solving',()=>{
 const shot={...freshWood,fresh4Carry:0,fresh4Headwind:1,distance:170,wind:19,freshElevation:.03,freshRecalculateWind:true,dynamic:true};
 const head=run({...shot,angle:258.75});
 const tail=run({...shot,angle:281.25});
 near(head.effectiveWind,22);
 near(tail.effectiveWind,22);
 near(head.appliedCarryYards,0);
 near(head.headwindLossYards,5.08770476);
 near(head.singleRings,run({...shot,angle:258.75,wind:22,freshElevation:0}).singleRings);
 near(tail.singleRings,run({...shot,angle:tail.originalWindAngle,wind:22,freshElevation:0}).singleRings);
 const uphill=run({...shot,angle:180,wind:1,freshElevation:-.03});
 near(uphill.effectiveWind,0);
 near(uphill.adjustedWindRings,0);
 assert.equal(uphill.solvedDistance,undefined);
 near(run({...shot,wind:0,angle:180}).effectiveWind,0);
});

test('Fresh 4 counts measured yellow and outer bands for each selected start',()=>{
 const shot={...freshWood,freshRecalculateWind:true,accuracy:100,angle:90,dynamic:false};
 const pull=(wind,freshPullStart)=>run({...shot,wind,freshPullStart});
 const yellow=100/92,outer=90/92;
 near(pull(yellow,'bullseye').singleRings,1);
 near(pull(2*yellow,'yellow-edge').singleRings,2);
 near(pull(yellow+4*outer,'bullseye').singleRings,5);
 near(pull(2*yellow+4*outer,'yellow-edge').singleRings,6);
 near(pull(yellow+4*outer+yellow/2,'bullseye').singleRings,5.5);
 near(pull(2*yellow+4*outer+yellow/2,'yellow-edge').singleRings,6.5);
 const zero=pull(0,'bullseye');
 assert.equal(zero.singleRings,0);
 assert.equal(zero.singleBearing,null);
});

test('Fresh 4 changes ring counts without shifting the physical target',()=>{
 const shot={...freshWood,freshRecalculateWind:true,distance:155,accuracy:75,wind:19,
  angle:135,freshElevation:.02,dynamic:true};
 const legacy=run(shot);
 const revised=run({...shot,freshPullStart:'yellow-edge'});
 near(revised.combinedLateral,legacy.combinedLateral);
 near(revised.combinedLongitudinal,legacy.combinedLongitudinal);
 near(revised.singleBearing,legacy.singleBearing);
 near(revised.startingYellowRadius,revised.start*100/92);
 near(revised.startingOuterRingWidth,revised.start*90/92);
 assert.notEqual(revised.singleRings,legacy.singleRings);
 near(revised.incrementalRings,revised.singleRings-run({...shot,freshPullStart:'yellow-edge',freshElevation:0}).singleRings);
 for(const category of ['roughirons','sandwedges']){
  const [, ,reference,intercept,coefficient]=categories[category];
  const recovery={...shot,category,distance:90,reference,intercept,coefficient};
  assert.deepEqual(run({...recovery,freshPullStart:'yellow-edge'}),run(recovery));
 }
});

test('Fresh 4 shrinks rings above 100 without changing physical wind displacement',()=>{
 for(const [category,[,,reference,intercept,coefficient]] of Object.entries(categories)){
  for(const angle of [0,90,135,180]){
   const shot={category,reference,intercept,coefficient,distance:reference,angle,wind:10,
    fresh:true,freshRecalculateWind:true,freshPullStart:'yellow-edge',freshElevation:.02,dynamic:true};
   const base=run(shot);
   let previous=base;
   for(const accuracy of [101,110,120,160,200,300]){
    const r=run({...shot,accuracy});
    assert.equal(r.error,undefined);
    assert.ok(r.start>0&&r.start<previous.start);
    assert.ok(r.singleRings>previous.singleRings);
    near(r.combinedLateral*r.start,base.combinedLateral*base.start);
    near(r.combinedLongitudinal*r.start,base.combinedLongitudinal*base.start);
    if(r.startingYellowRadius!==undefined){
     assert.ok(r.startingYellowRadius<previous.startingYellowRadius);
     assert.ok(r.startingOuterRingWidth<previous.startingOuterRingWidth);
    }
    previous=r;
   }
  }
 }
});

test('Fresh 4 uses its above-100 ring widths when setting aim by ring offset',()=>{
 for(const category of ['drivers','woods','roughirons']){
  const [,min,full,intercept,coefficient]=categories[category];
  const input={category,min,full,intercept,coefficient,fresh:true,freshRecalculateWind:true,rings:-5};
  let previous=distanceFromRingOffset({...input,accuracy:100});
  for(const accuracy of [110,120,160,200,300]){
   const aim=distanceFromRingOffset({...input,accuracy});
   assert.ok(aim>previous&&aim<full);
   previous=aim;
  }
 }
});

test('Fresh curl uses the category width at 100 accuracy at the same aim',()=>{
 for(const [category,[,,reference,intercept,coefficient]] of Object.entries(categories)){
  for(const mode of [{},{freshLinearWind:true},{freshLinearWind:true,freshProportionalAim:true},{freshRecalculateWind:true}]){
   const shot={category,reference,intercept,coefficient,distance:reference*.82,fresh:true,angle:45,...mode};
   const corrections=pull=>secondaryWind({
    distance:shot.distance,angle:shot.angle,windRings:pull.adjustedWindRings,ringWidth:pull.start,
    curlReferenceWidth:pull.curlReferenceWidth,linearWind:mode.freshLinearWind
   });
   const at100=run(shot), expected=corrections(at100);
   for(const accuracy of mode.freshRecalculateWind?[0,75,100,120,200]:[0,75,100,120]){
    const pull=run({...shot,accuracy});
    near(pull.curlReferenceWidth,at100.start);
    const spin=corrections(pull);
    near(spin.requiredCurl,expected.requiredCurl);
    near(spin.landingCurl,expected.landingCurl);
    near(spin.bounceCurl,expected.bounceCurl);
    near(spin.requiredSidespin*pull.start,expected.requiredSidespin*at100.start);
   }
  }
 }
});

test('Combined mode converts the drift remaining after sidespin using the fixed curl width',()=>{
 const shot={distance:180,windRings:12,ringWidth:1,curlReferenceWidth:2,angle:90};
 const spin=secondaryWind({...shot,method:'combined',appliedSidespin:-1,settings:{curlRingsPerUnit:1.5}});
 near(spin.appliedSidespinDisplacement,-2);
 near(spin.requiredCurl,-(spin.totalDeviation-2)/3);
 near(spin.landingCurl+spin.bounceCurl,-spin.totalDeviation/3);
 near(spin.remainingLateralError,0);
 assert.equal(secondaryWind({...shot,curlReferenceWidth:0}),null);
});

test('Fresh 4 applies signed spin carry in 100-accuracy rings before dynamic sizing',()=>{
 const shot={...freshWood,freshRecalculateWind:true,appliedSpin:-4};
 near(run(shot).singleRings,12);
 near(run(shot).spinReferenceRings,2);
 near(run({...shot,angle:315}).spinReferenceRings,Math.SQRT2);
 near(run({...shot,appliedSpin:4}).singleRings,12);
 for(const angle of [90,270])near(run({...shot,angle}).singleRings,10);
 near(run({...shot,wind:0}).singleRings,0);
 const quarter=run({...shot,angle:45});
 near(quarter.singleRings,Math.sqrt(122));
 near(quarter.singleBearing,219.80557109);
 near(run({...shot,angle:45,accuracy:60}).spinCarryYards,quarter.spinCarryYards);
 near(run({...shot,angle:45,wind:20}).spinCarryYards,quarter.spinCarryYards);
 near(run({...shot,angle:45,appliedSpin:null}).carrySpin,-4.8/Math.SQRT2);
 near(run({...shot,angle:45,appliedSpin:0}).singleBearing,225);
 near(run({...shot,freshRecalculateWind:false}).singleRings,10);
});

test('Fresh 4 solves headwind with spin once and updates both curl components',()=>{
 for(const angle of [135,180,225]){
  const shot={...freshWood,freshRecalculateWind:true,angle,dynamic:true,freshElevation:.02};
  const back=run({...shot,appliedSpin:-4}),flat=run(shot),top=run({...shot,appliedSpin:4});
  assert.ok(back.singleRings>flat.singleRings&&flat.singleRings>top.singleRings);
  near(back.spinReferenceRings,4*Math.cos(angle*Math.PI/180));
  near(back.flightForwardYards,180+back.headwindLossYards-back.appliedCarryYards-back.spinCarryYards);
  near(back.flatDynamicRings,run({...shot,appliedSpin:-4,freshElevation:0}).singleRings);
  if(angle===180)continue;
  const curl=pull=>secondaryWind({...pull,angle,ringWidth:pull.start,windRings:pull.adjustedWindRings});
  assert.notEqual(curl(back).landingCurl,curl(flat).landingCurl);
  assert.notEqual(curl(back).bounceCurl,curl(flat).bounceCurl);
  near(curl(back).requiredSpin,curl(flat).requiredSpin);
 }
});

test('Fresh 4 tailwind topspin adds to the no-spin pull at each bar',()=>{
 for(const [category,[,,reference,intercept,coefficient]] of Object.entries(categories)){
  for(const freshPullStart of ['bullseye','yellow-edge']){
   for(const angle of [0,45,315]){
    const shot={category,reference,intercept,coefficient,angle,distance:reference,accuracy:85,
     fresh:true,freshRecalculateWind:true,freshPullStart,dynamic:true};
    let previous=run({...shot,appliedSpin:0});
    for(let appliedSpin=1;appliedSpin<=9;appliedSpin++){
     const result=run({...shot,appliedSpin});
     assert.ok(result.singleRings>previous.singleRings);
     near(result.spinReferenceRings,0.5*appliedSpin*Math.cos(angle*Math.PI/180));
     previous=result;
    }
   }
  }
 }
});

const five={...freshWood,freshRecalculateWind:true,freshMagnus:true,dynamic:true,freshPullStart:'bullseye'};
test('Fresh 5 zero spin and zero geometric carry matches Fresh 4 across all categories and elevations',()=>{
 for(const [category,[,,reference,intercept,coefficient]] of Object.entries(categories))
 for(const angle of [0,45,90,135,180,225,270,315])
 for(const freshElevation of [-.03,0,.03]){
  const shot={...five,geometricCarryCoefficient:0,category,reference,intercept,coefficient,angle,freshElevation,distance:reference*.9,accuracy:85};
  const a=run(shot),b=run({...shot,fresh4Carry:0,freshMagnus:false,fresh4Headwind:1});
  assert.ok(Number.isFinite(a.singleRings));
  near(a.singleRings,b.singleRings);near(a.singleBearing,b.singleBearing);
 }
});
test('Fresh 5 tailwind crossover and elevation use effective wind once',()=>{
 for(const [appliedSpin,yards] of [[-3,1.8],[-6,0],[-9,-5.4],[9,5.4]]){
  for(const freshElevation of [-.03,0,.03]){
   const shot={...five,appliedSpin,angle:45,freshElevation},r=run(shot);
   near(r.spinCarryYards,yards*(1+freshElevation*10)/Math.SQRT2);
   near(r.appliedCarryYards,180*freshElevation);
   near(r.flatDynamicRings,run({...shot,freshElevation:0}).singleRings);
  }
 }
});
test('Fresh 5 solver, calm, crosswind and independent rates',()=>{
 const magnus={backTail:4,backHead:2,topTail:1,topHead:3,lift:2,drag:3};
 const shot={...five,magnus,angle:180,appliedSpin:-9};
 const back=run(shot),top=run({...shot,appliedSpin:9});
 near(back.spinCarryYards,-7.2);near(top.spinCarryYards,5.4);
 assert.ok(back.singleRings>top.singleRings);
 near(run({...shot,angle:0}).spinCarryYards,-7.2);
 near(run({...shot,angle:0,appliedSpin:9}).spinCarryYards,1.8);
 near(run({...shot,wind:0,freshElevation:.03}).spinCarryYards,0);
 near(run({...shot,angle:90}).spinCarryYards,0);
});

test('Fresh 5 backspin increases integrated headwind pulls from the first bar',()=>{
 for(const angle of [135,180,225]){
  for(const freshElevation of [-.03,0,.03]){
   let previous=0;
   for(let bars=0;bars<=9;bars++){
    const r=run({...five,angle,freshElevation,appliedSpin:-bars}),s=bars/9;
    near(r.spinCarryYards,5.4*(s+s*s)*Math.cos(angle*Math.PI/180)*(1+10*freshElevation));
    assert.ok(r.singleRings>previous);
    previous=r.singleRings;
   }
  }
 }
});
test('Fresh 5 shared curves retain custom tailwind settings and separate headwind weights',()=>{
 const magnus={backTail:3,backHead:3,topTail:3,topHead:3,lift:1.8,drag:2.4,headLift:1,headDrag:0};
 for(let bars=1;bars<=9;bars++){
  const shot={...five,appliedSpin:-bars,magnus},s=bars/9;
  near(run(shot).spinCarryYards,5.4*(1.8*s-2.4*s*s));
  near(run({...shot,angle:180}).spinCarryYards,-5.4*(s-.5*s*s));
  near(run({...shot,angle:180,magnus:{...magnus,headLift:0,headDrag:1}}).spinCarryYards,-5.4*s*s);
 }
});

test('Fresh 4 ignores saved geometric calibration while Fresh 5 retains it',()=>{
 const [,,reference,intercept,coefficient]=categories.longirons;
 for(const geometricCarryCoefficient of [0,.5,1]){
  const shot={...five,fresh4Carry:0,freshMagnus:false,fresh4Headwind:1,category:'longirons',reference,intercept,coefficient,
   distance:135,geometricCarryCoefficient,freshElevation:.005};
  for(const [angle,flat,down] of [[180,10.79807104,11.38428153],[0,10.24344252,10.72887401]]){
   const r=run({...shot,angle});
   near(r.singleRings,down);near(r.geometricCarryCoefficient,0);near(r.effectiveWind,10.5);
   near(run({...shot,angle,freshElevation:0}).singleRings,flat);
   near(run({...shot,angle,freshMagnus:true}).appliedCarryYards,.675*geometricCarryCoefficient);
  }
  near(run({...shot,wind:0}).singleRings,0);
 }
});

test('Fresh 4 scales only longitudinal headwind once per candidate',()=>{
 const [,,reference,intercept,coefficient]=categories.longirons;
 const shot={...five,fresh4Carry:0,freshMagnus:false,category:'longirons',reference,intercept,coefficient,distance:135,angle:180};
 for(const freshElevation of [0,.005]){
  const r=run({...shot,freshElevation});
  near(r.singleRings,freshElevation?15.32281455:14.51789763);
  near(r.flatDynamicRings,14.51789763);
  near(r.singleRings,run({...shot,fresh4Headwind:1,wind:(10+100*freshElevation)*1.3}).singleRings);
 }
 for(const angle of [135,225])for(const fresh4Headwind of [.75,1,1.3,1.45]){
  const r=run({...shot,angle,fresh4Headwind,appliedSpin:-2});
  const yards=6.9*(r.solvedDistance/135)**2/Math.SQRT2;
  near(Math.abs(r.flightLateralYards),yards);
  near(r.headwindLossYards,yards*fresh4Headwind);
  near(r.spinCarryYards,-2*.69/Math.SQRT2);
 }
 for(const angle of [0,45,90,270,315]){
  assert.deepEqual(run({...shot,angle}),run({...shot,angle,fresh4Headwind:1}));
 }
 assert.deepEqual(run({...five,angle:135}),run({...five,angle:135,fresh4Headwind:1.75}));
});

test('Fresh 4 independent carry shifts crosswind pulls and works in calm air',()=>{
 for(const sign of [-1,1])for(const angle of [90,270,135,0,180])for(const wind of [0,10]){
  const shot={...five,freshMagnus:false,angle,wind,freshElevation:sign*.05};
  const r=run(shot),off=run({...shot,fresh4Carry:0});
  near(r.appliedCarryYards,sign*.9);
  near(r.effectiveWind,off.effectiveWind);
  near(r.combinedLateral,off.combinedLateral);
  near((r.combinedLongitudinal-off.combinedLongitudinal)*r.start,sign*.9);
  near(r.flatDynamicRings,off.flatDynamicRings);
  if(!wind)near(r.singleBearing,sign>0?180:0);
  if(wind&&[90,270].includes(angle))assert.ok(sign*r.longPull<0);
  near(run({...shot,fresh4Carry:1}).appliedCarryYards,sign*9);
 }
});
