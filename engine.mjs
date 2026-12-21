// Club Anchors numerators from the revised workbook. Calculator!E10:E13
// divides by 9 to get the target diameter, then one average ring is 1/10 of it.
const driverAnchors={min:180,max:240,at100:[153.18,204.24],at0:[408.48,544.64]};
function ringCoefficients(max,at100,at0){
 return [at0*10/(90*max),(at0-at100)/(900*max)];
}

export const categories = {
 drivers:['Driver',180,240,...ringCoefficients(240,204.24,544.64)],
 woods:['Wood',135,180,...ringCoefficients(180,110.4,220.8)],
 longirons:['Long iron',90,135,...ringCoefficients(135,62.1,165.6)],
 shortirons:['Short iron',45,90,...ringCoefficients(90,41.4,110.4)],
 wedges:['Wedge',0,45,...ringCoefficients(45,13.8,55.2)], roughirons:['Rough iron',0,135,.2988,.00159],
 sandwedges:['Sand wedge',0,120,.3339,.00175]
};
const [, , ,driverIntercept,driverCoefficient]=categories.drivers;
const isRecoveryClub=category=>category==='roughirons'||category==='sandwedges';
const lieRingScale=(category,fresh)=>fresh&&isRecoveryClub(category)?1.25:1;
export function referenceWindPerRing(category) {
 return isRecoveryClub(category) ? 2 : 1;
}
export const defaultLongWindMultiplier=2;
export const carryDriftDefaults=Object.freeze([1,0.5,0.88]);
export const normalize = a => ((a % 360) + 360) % 360;
// Signed triangle waves allocate the wind linearly between the compass axes.
function linearWindWeights(heading){
 const along=Math.abs(heading-180)/90-1;
 const cross=(1-Math.abs(along))*(heading>180?-1:1);
 return [cross,along];
}

// Integrate inverse ring width along a straight pull in normalized shot coordinates.
function straightPullScale(side,back){
 const length=Math.hypot(side,back);
 if(length<=1e-10)return 1;
 const t=Math.max(0,Math.min(1,(back/length)/length));
 if(Math.hypot(side*t,1-back*t)<1e-7)return null;
 const end=Math.hypot(side,1-back);
 // Rationalize the gap to avoid cancellation close to the starting line.
 const numerator=back>1 ? side*(side/(end+(back-1))) : end+(1-back);
 const gap=2*numerator/(1+end+length);
 return Math.log1p(2*length/gap)/length;
}

function widthAtAccuracy(at100,lossPerPoint,accuracy,extendAccuracy){
 const loss=(accuracy-100)*lossPerPoint;
 // Continue from the workbook slope at 100 while keeping widths positive.
 return extendAccuracy&&accuracy>100?at100/(1+loss/at100):at100-loss;
}

function driverWidth(yards,accuracy,extendAccuracy=false){
 const {min,max,at100,at0}=driverAnchors;
 const atMin=widthAtAccuracy(at100[0],(at0[0]-at100[0])/100,accuracy,extendAccuracy);
 const atMax=widthAtAccuracy(at100[1],(at0[1]-at100[1])/100,accuracy,extendAccuracy);
 if(yards<min)return atMin*yards/min/90;
 return (atMin+(atMax-atMin)*(yards-min)/(max-min))/90;
}

export function distanceFromRingOffset({rings,min,full,accuracy,category,intercept,coefficient,fresh=false,freshRecalculateWind=false}){
 if(![rings,min,full,accuracy,intercept,coefficient].every(Number.isFinite)||min<0||full<min)return null;
 const anchored=category==='drivers'&&intercept===driverIntercept&&coefficient===driverCoefficient;
 const extendAccuracy=fresh&&freshRecalculateWind;
 const rate=widthAtAccuracy(intercept-100*coefficient,coefficient,accuracy,extendAccuracy)/10*lieRingScale(category,fresh);
 const widthAt=yards=>anchored?driverWidth(yards,accuracy,extendAccuracy):rate*yards;
 let aim=rings<0?full:min;
 if(rings===0||min===full)return aim;
 const bounds=[min,full];
 if(anchored&&min<driverAnchors.min&&driverAnchors.min<full)bounds.splice(1,0,driverAnchors.min);
 const destinations=rings<0?bounds.slice(0,-1).reverse():bounds.slice(1);
 let remaining=Math.abs(rings);
 for(const end of destinations){
  const width=widthAt(aim),endWidth=widthAt(end),length=Math.abs(end-aim);
  if(width<=0||endWidth<0)return null;
  const slope=(endWidth-width)/length;
  const segmentRings=slope===0?length/width:Math.log1p((endWidth-width)/width)/slope;
  if(remaining<=segmentRings){
   const moved=slope===0?width*remaining:width*Math.expm1(slope*remaining)/slope;
   return Math.max(min,Math.min(full,aim+Math.sign(end-aim)*moved));
  }
  remaining-=segmentRings;
  aim=end;
 }
 return aim;
}

function driverPathScale(widthAt,distance,start,side,back,fromSide=0,fromBack=0){
 let sum=0;
 const steps=1024;
 for(let i=0;i<steps;i++){
  const t=(i+0.5)/steps;
  const width=widthAt(distance*Math.hypot(fromSide+side*t,1-fromBack-back*t));
  if(width<=0)return NaN;
  sum+=start/width;
 }
 return sum/steps;
}

export const maxFreshElevationPercent=50;
export const freshPullStarts=Object.freeze(['bullseye','yellow-edge']);

// Workbook Calculator!E17:E18: outer = T*9/92, yellow radius = T*10/92.
// Both widths are fixed fractions of the existing reference width T/10.
const outerRingWidthRatio=90/92;
const yellowRadiusRatio=100/92;
function countVisibleRings(referenceRings,pullStart){
 const yellowSegments=pullStart==='yellow-edge'?2:1;
 const yellowSpan=yellowSegments*yellowRadiusRatio;
 const passSpan=yellowSpan+4*outerRingWidthRatio;
 const travel=Math.abs(referenceRings);
 const passes=Math.floor(travel/passSpan);
 const remainder=travel%passSpan;
 const yellow=Math.min(remainder,yellowSpan)/yellowRadiusRatio;
 const outer=Math.max(0,remainder-yellowSpan)/outerRingWidthRatio;
 return Math.sign(referenceRings)*(passes*(yellowSegments+4)+yellow+outer);
}

export const fresh4DefaultHeadwind=1.30;
export const magnusDefaults=Object.freeze({backTail:3,backHead:3,topTail:3,topHead:3,lift:2,drag:3,headLift:1,headDrag:1.5});
export function validMagnus(p){
 // Older backups omit the two headwind weights.
 const values={...magnusDefaults,...p};
 return p!=null&&Object.keys(magnusDefaults).every(k=>
  (k==='headLift'||k==='headDrag'||Object.hasOwn(p,k))&&
  Number.isFinite(values[k])&&values[k]>=0&&values[k]<=100);
}

// Incremental carry in yards at the original aim. The solver reuses this offset.
function magnusCarry(distance,spin,alongMph,p){
 const s=Math.abs(spin)/9, tail=alongMph>0;
 const rate=spin>0?(tail?p.topTail:p.topHead):(tail?p.backTail:p.backHead);
 // Lift saturates as spin approaches nine bars. Drag keeps growing.
 const drag=s*s, lift=s-0.5*drag;
 // The saved tailwind quadratic coefficient includes lift saturation.
 const liftWeight=tail?p.lift:-(p.headLift??magnusDefaults.headLift);
 const dragWeight=tail?p.drag-0.5*p.lift:(p.headDrag??magnusDefaults.headDrag);
 const response=spin>0?s:liftWeight*lift-dragWeight*drag;
 return distance*(rate/100)*response*Math.abs(alongMph)/10;
}

export function calculate({accuracy, distance, wind, angle, elevation, sensitivity, dynamic, reference, intercept, coefficient, category, clubName, fullBaseline=false, fresh=false, freshLinearWind=false, freshProportionalAim=false, freshRecalculateWind=false, freshMagnus=false, fresh4Headwind=fresh4DefaultHeadwind, magnus=magnusDefaults, appliedSpin=0, spinSettings=secondaryCurlDefaults, freshPullStart=null, freshUnblendedElevation=false, freshElevation=0, geometricCarryCoefficient=1, carryDrift, lateralElevationSensitivity=1, linearWind=false, ringCalibration=false, calibratedRingsPerMph=1, headMultiplier=defaultLongWindMultiplier, tailMultiplier=defaultLongWindMultiplier, mphPerRing=referenceWindPerRing(category)}) {
 if(fresh){
  mphPerRing=1;
  fullBaseline=false;
  carryDrift=undefined;
  elevation=0;
 }else if(category==='longirons' && clubName==='The B52')mphPerRing=1;
 const fail = error => ({error});
 if(fresh&&(!Number.isFinite(freshElevation)||Math.abs(freshElevation)>maxFreshElevationPercent/100||
  !Number.isFinite(geometricCarryCoefficient)||geometricCarryCoefficient<0||geometricCarryCoefficient>1))
  return fail('Check Fresh elevation settings');
 if (![accuracy,distance,wind,angle,elevation,sensitivity,reference,intercept,coefficient,mphPerRing].every(Number.isFinite) ||
 mphPerRing<=0 || accuracy<0 || distance<0 || wind<0 || reference<=0 || coefficient<0 ||
 intercept<=100*coefficient || sensitivity<0 || sensitivity>1 || elevation<-.5 || elevation>1) return fail('Check inputs');
 if(carryDrift && !carryDrift.every(rate=>Number.isFinite(rate)&&rate>=0))return fail('Check carry and drift rates');
 if(carryDrift && (!Number.isFinite(lateralElevationSensitivity)||lateralElevationSensitivity<0||lateralElevationSensitivity>1))
  return fail('Check lateral elevation sensitivity');
 if(carryDrift && ringCalibration && ![headMultiplier,tailMultiplier,calibratedRingsPerMph].every(rate=>Number.isFinite(rate)&&rate>=0))
  return fail('Check Carry & Drift calibration');
 const anchoredDriver=category==='drivers'&&intercept===driverIntercept&&coefficient===driverCoefficient;
 const recalculate=fresh&&freshRecalculateWind;
 // Fresh 4 uses elevation only for wind exposure. Preserve the saved rate for Fresh 5.
 if(recalculate&&!freshMagnus)geometricCarryCoefficient=0;
 const widthAt=yards=>driverWidth(yards,accuracy,recalculate);
 const nominalRingRate=widthAtAccuracy(intercept-100*coefficient,coefficient,accuracy,recalculate)/10;
 const ringRate=nominalRingRate*lieRingScale(category,fresh);
 const start=anchoredDriver?widthAt(distance):ringRate*distance;
 const k=anchoredDriver&&distance>0?start/distance:ringRate;
 if(k<=0)return fail('Accuracy exceeds ring model');
 const referenceWidthRate=anchoredDriver&&distance>0?10*driverWidth(distance,100)/distance:intercept-100*coefficient;
 const accuracyRingRate=anchoredDriver?k:nominalRingRate;
 const divisor=10*accuracyRingRate/referenceWidthRate;
 // The lie reduces the wind ring count independently of physical ring width.
 const windRingScale=fresh&&isRecoveryClub(category)?0.75:1;
 const multiplier=fullBaseline && distance>0 ? 1 : distance/reference;
 const baseline=wind/(fullBaseline ? 1 : mphPerRing)/divisor*multiplier*windRingScale;
 if(recalculate&&freshPullStart!==null&&!freshPullStarts.includes(freshPullStart))return fail('Check ring pull start');
 const countBands=recalculate&&freshPullStart!==null&&Object.hasOwn(categories,category)&&!isRecoveryClub(category);
 const count=referenceRings=>referenceRings===null||!countBands?referenceRings:countVisibleRings(referenceRings,freshPullStart);
 const hangTimeMultiplier=fresh&&!recalculate ? 1+freshElevation : 1;
 const effectiveWind=recalculate&&wind>0 ? Math.max(0,wind+freshElevation*100) : wind;
 const adjustedWindRings=recalculate ? effectiveWind/divisor*multiplier*windRingScale : baseline*hangTimeMultiplier;
 const theoreticalCarryYards=fresh ? distance*freshElevation : 0;
 const appliedCarryYards=theoreticalCarryYards*geometricCarryCoefficient;
 const geometricCarryRings=fresh&&start>0 ? appliedCarryYards/start : 0;
 let headwindElevationCorrection=0;
 const heading=normalize(angle), theta=heading*Math.PI/180;
 const proportional=fresh&&freshProportionalAim&&!recalculate;
 const linearFresh=fresh&&!recalculate&&(freshLinearWind||proportional);
 const [crosswind,alongWind]=linearFresh?linearWindWeights(heading):[
  heading%180===0 ? 0 : Math.sin(theta),heading%180===90 ? 0 : Math.cos(theta)
 ];
 const curlReferenceWidth=referenceWidthRate/10*distance*lieRingScale(category,fresh);
 let carrySpin=0;
 if(recalculate){
  carrySpin=appliedSpin??secondaryWind({distance,windRings:adjustedWindRings,ringWidth:start,
   angle,settings:spinSettings})?.actualSpin;
  if(!Number.isFinite(carrySpin)||Math.abs(carrySpin)>secondarySpinLimits.longitudinal)
   return fail('Check applied spin');
 }
 const backspinRate=alongWind>0?0.5:1;
 const fixedRings=effectiveWind===0||distance===0?0:
  carrySpin>0?carrySpin*0.5*Math.abs(alongWind):-carrySpin*alongWind*backspinRate;
 const useMagnus=recalculate&&freshMagnus;
 if(useMagnus&&!validMagnus(magnus))return fail('Check Fresh 5 calibration');
 const spinCarryYards=useMagnus?magnusCarry(distance,carrySpin,effectiveWind*alongWind,magnus):fixedRings*curlReferenceWidth;
 const spinReferenceRings=useMagnus?(curlReferenceWidth>0?spinCarryYards/curlReferenceWidth:0):fixedRings;
 const spinCarryRings=start>0?spinCarryYards/start:0;
 let lateral=adjustedWindRings*crosswind;
 const boost=recalculate&&!freshMagnus&&alongWind<0?fresh4Headwind:1;
 if(!Number.isFinite(boost)||boost<0.5||boost>2)return fail('Check Fresh 4 headwind multiplier');
 let longitudinalWind=adjustedWindRings*alongWind*boost;
 if(carryDrift && distance>0){
  // Reference ring width divided by reference yards, expressed as a percent.
  const referenceRingPercent=10*(intercept-100*coefficient)*calibratedRingsPerMph;
  const [headRate,tailRate,driftRate]=ringCalibration
   ? [headMultiplier*referenceRingPercent,tailMultiplier*referenceRingPercent,referenceRingPercent]
   : carryDrift;
  const ringWidth=k*distance;
  const headTailWeight=1-Math.abs(heading-180)/90;
  const linearCrossWeight=(1-Math.abs(headTailWeight))*(heading>180?-1:1);
  // At 10 MPH the adjustment is zero. At 18.1 MPH it is +18.1%.
  const windFactor=1+(wind-10)*(.181/8.1);
  const adjustedWind=wind*windFactor;
  const crossMph=adjustedWind*(linearWind?linearCrossWeight:crosswind);
  const alongMph=adjustedWind*(linearWind?-headTailWeight:alongWind);
  const scaledDistance=distance*(distance/reference);
  const driftYards=scaledDistance*crossMph*driftRate/100;
  const carryYards=scaledDistance*alongMph*(alongMph<0?headRate:tailRate)/100;
  lateral=driftYards/ringWidth;
  longitudinalWind=carryYards/ringWidth;
 }
 const windLateralYards=k*lateral*distance*(1+elevation*sensitivity);
 if(carryDrift)lateral*=1+elevation*lateralElevationSensitivity;
 // Grade changes the magnitude of the signed carry change in Carry & Drift.
 let longitudinal=carryDrift ? longitudinalWind*(1+elevation) : longitudinalWind+spinCarryRings;
 if(fresh&&freshElevation!==0){
  let elevationOffset=geometricCarryRings;
  if(!recalculate&&!freshUnblendedElevation&&baseline>0&&alongWind<0){
   // Retain the crosswind endpoint, then blend into a headwind-aligned adjustment.
   const degreesIntoHeadwind=Math.min(heading-90,270-heading);
   const t=Math.min(1,degreesIntoHeadwind/22.5);
   const blend=t*t*(3-2*t);
   const headwindOffset=-geometricCarryRings*Math.abs(alongWind);
   // An uphill headwind can lose its longitudinal pull, but cannot reverse it here.
   const limitedOffset=Math.min(headwindOffset,Math.abs(longitudinalWind));
   elevationOffset=geometricCarryRings*(1-blend)+limitedOffset*blend;
   headwindElevationCorrection=elevationOffset-geometricCarryRings;
  }
  longitudinal+=elevationOffset;
  const tolerance=1e-12*Math.max(1,Math.abs(adjustedWindRings),Math.abs(geometricCarryRings));
  if(Math.abs(longitudinal)<tolerance)longitudinal=0;
  if(Math.hypot(lateral,longitudinal)<tolerance){lateral=0;longitudinal=0}
 }
 // Freeze the net carry percentage at the original aim, then solve for
 // the aim whose proportional displacement lands at that original target.
 const carryRatio=proportional?k*longitudinal:0;
 const carryFactor=1+carryRatio;
 if(carryFactor<=0)return fail('No proportional aim for this carry loss');
 if(proportional){
  lateral/=carryFactor;
  longitudinal/=carryFactor;
 }
 // Hold spin carry fixed in yards while solving for wind at the adjusted aim.
 const freshInputs={accuracy,wind,angle,sensitivity,reference,intercept,coefficient,category,
  fresh:true,geometricCarryCoefficient};
 const solveHeadwind=recalculate&&effectiveWind>0&&alongWind<0&&distance>0;
 let solvedDistance=distance;
 if(solveHeadwind){
  let lower=0,upper=Infinity,converged=false;
  for(let i=0;i<256;i++){
   // Solve in yards. Accuracy only changes the units used to count those yards.
   const candidate=calculate({...freshInputs,accuracy:Math.min(accuracy,100),distance:solvedDistance,wind:effectiveWind,geometricCarryCoefficient:0,elevation:0,dynamic:false});
   if(candidate.error)break;
   const sideYards=candidate.combinedLateral*candidate.start;
   // Each candidate uses unscaled Fresh wind. Scale only its headwind component once.
   const carryYards=candidate.combinedLongitudinal*candidate.start*boost+spinCarryYards;
   const next=Math.hypot(sideYards,distance-carryYards);
   if(!Number.isFinite(next)||next>100*distance)break;
   if(Math.abs(next-solvedDistance)<=1e-8*Math.max(1,distance)){
    lateral=sideYards/start;
    longitudinal=carryYards/start+geometricCarryRings;
    converged=true;
    break;
   }
   if(next>solvedDistance)lower=solvedDistance;
   else upper=solvedDistance;
   solvedDistance=Number.isFinite(upper)?(lower+upper)/2:next;
  }
  if(!converged)return fail('No converging aim for this wind');
 }
 const elevationRings=carryDrift ? 0 : baseline*elevation;
 const q=Math.hypot(lateral,longitudinal), a=k*lateral, b=k*longitudinal;
 const radialLateral=fullBaseline ? 0 : a;
 const end=Math.hypot(radialLateral,1-b);
 const useDriverPath=dynamic&&anchoredDriver&&distance>0;
 const scaleStraight=dynamic?straightPullScale(radialLateral,b):1;
 const straightScale=!dynamic?1:useDriverPath&&scaleStraight!==null
  ?driverPathScale(widthAt,distance,start,radialLateral,b):scaleStraight;
 if(straightScale===null)return fail('Pull reaches tee');
 const final=count(q*straightScale);
 const pull=q ? normalize(Math.atan2(-lateral,-longitudinal)*180/Math.PI) : null;
 // Count rings along the actual sideways leg, then along the shot line.
 const sideScale=dynamic&&radialLateral
  ?(useDriverPath?driverPathScale(widthAt,distance,start,radialLateral,0):Math.asinh(radialLateral)/radialLateral):1;
 let longScale=1;
 if(dynamic){
  const afterSide=Math.hypot(1,radialLateral);
  if(Math.hypot(radialLateral,Math.max(0,1-b))<1e-7)return fail('Pull reaches tee');
  if(useDriverPath)longScale=driverPathScale(widthAt,distance,start,0,b,radialLateral);
  else if(Math.abs(b)<1e-10)longScale=1/afterSide;
  else if(!radialLateral)longScale=-Math.log1p(-b)/b;
  else if(b>0.9)longScale=(Math.asinh(1/Math.abs(radialLateral))-Math.asinh((1-b)/Math.abs(radialLateral)))/b;
  else longScale=Math.log1p(2*b/(afterSide+end-b))/b;
 }
 const latPull=count(-lateral*sideScale);
 const longWindPull=count(-longitudinal*longScale);
 const longPull=longWindPull-elevationRings;
 // Convert the signed elevation rings at the wind endpoint back to distance
 // before counting rings along the shortcut to the same target.
 let backRings=longitudinal+elevationRings;
 if(dynamic && elevationRings){
  const u=k*elevationRings;
  let change=end*Math.sinh(u)-(1-b)*2*Math.sinh(u/2)**2;
  if(useDriverPath){
   // Invert the longitudinal ring count while staying on the same side of the tee.
   const direction=Math.sign(elevationRings);
   const limit=direction>0&&radialLateral===0?Math.max(0,1-b-1e-7):Infinity;
   const ringsAt=offset=>offset/k*driverPathScale(widthAt,distance,start,0,direction*offset,radialLateral,b);
   let lo=0,hi=Math.min(limit,Math.max(1e-8,Math.abs(change)));
   for(let i=0;i<64&&hi<limit&&ringsAt(hi)<Math.abs(elevationRings);i++)hi=Math.min(limit,hi*2);
   if(ringsAt(hi)<Math.abs(elevationRings))change=NaN;
   else{
    for(let i=0;i<36;i++){
     const mid=(lo+hi)/2;
     if(ringsAt(mid)<Math.abs(elevationRings))lo=mid;
     else hi=mid;
    }
    change=direction*(lo+hi)/2;
   }
  }
  backRings=longitudinal+change/k;
 }
 const singleMagnitude=Math.hypot(lateral,backRings);
 const directScale=dynamic?straightPullScale(radialLateral,k*backRings):1;
 const singleScale=!dynamic?1:useDriverPath&&directScale!==null
  ?driverPathScale(widthAt,distance,start,radialLateral,k*backRings):directScale;
 const singleRings=singleScale!==null&&Number.isFinite(singleMagnitude*singleScale) ? count(singleMagnitude*singleScale) : null;
 const singleBearing=singleRings ? normalize(Math.atan2(-lateral,-backRings)*180/Math.PI) : null;
 const flatCarryFactor=proportional?1+k*baseline*alongWind:1;
 let flatMagnitude=flatCarryFactor<=0?null:
  linearFresh?baseline*Math.hypot(crosswind,alongWind)/flatCarryFactor:baseline;
 const flatPullBearing=linearFresh&&baseline>0
  ?normalize(Math.atan2(-crosswind,-alongWind)*180/Math.PI):null;
 let flatDynamicRings=null;
 if(recalculate){
  const flat=freshElevation===0?null:calculate({...freshInputs,distance,dynamic,elevation:0,freshRecalculateWind:true,freshPullStart,freshMagnus,fresh4Headwind,magnus,appliedSpin:carrySpin});
  flatMagnitude=flat?flat.combinedRings??null:q;
  flatDynamicRings=flat?flat.singleRings??null:singleRings;
 }else if(fresh){
  if(!dynamic)flatDynamicRings=flatMagnitude;
  else if(freshElevation===0)flatDynamicRings=singleRings;
  else if(flatCarryFactor>0){
   const flatSide=k*baseline*crosswind/flatCarryFactor;
   const flatBack=k*baseline*alongWind/flatCarryFactor;
   const scale=straightPullScale(flatSide,flatBack);
   if(scale!==null){
    const flatRings=flatMagnitude*(useDriverPath?driverPathScale(widthAt,distance,start,flatSide,flatBack):scale);
    if(Number.isFinite(flatRings))flatDynamicRings=flatRings;
   }
  }
 }
 const freshDetails=fresh ? {
  distance,freshElevation,hangTimeMultiplier,geometricCarryCoefficient,theoreticalCarryYards,
  appliedCarryYards,geometricCarryRings,extraWindRings:recalculate?adjustedWindRings-baseline:baseline*freshElevation,
  adjustedWindRings,headwindElevationCorrection,flatDynamicRings,
  curlReferenceWidth,
  incrementalRings:flatDynamicRings===null||singleRings===null?null:singleRings-flatDynamicRings,combinedLateral:lateral,combinedLongitudinal:longitudinal,combinedRings:q,
  ...(linearFresh?{flatPullBearing,flatMagnitude}:{}),
  ...(proportional?{carryRatio,adjustedAim:distance/carryFactor}:{}),
  ...(recalculate?{headwindFactor:boost,effectiveWind,carrySpin,spinCarryYards,spinCarryRings,spinReferenceRings,
   flightLateralYards:lateral*start,flightForwardYards:distance-longitudinal*start}:{}),
  ...(countBands?{startingYellowRadius:start*yellowRadiusRatio,startingOuterRingWidth:start*outerRingWidthRatio}:{}),
  ...(solveHeadwind?{adjustedAim:distance-longitudinal*start,solvedDistance,
   headwindLossYards:(geometricCarryRings+spinCarryRings-longitudinal)*start}:{}),originalWindAngle:heading,displacementAngle:pull===null?null:normalize(pull+180)
 } : {};
 const result={singleRings,singleBearing,...freshDetails,...(carryDrift?{driftYards:k*lateral*distance,carryYards:k*longitudinal*distance}:{}),latPull,longWindPull,longPull,windLateralYards,windLongitudinalYards:k*longitudinalWind*(1+elevation)*distance,elevationRings,baseline,final,lateral:q ? -lateral*(final/q):0,longitudinal:q ? -longitudinal*(final/q):0,
 extra:final-q,pull,delta:q ? normalize(pull-(flatPullBearing===null?angle:flatPullBearing-180))-180:null,start,end:anchoredDriver?widthAt(distance*end):start*end,multiplier,divisor};
 return Object.values(result).every(v=>v===null||Number.isFinite(v)) ? result : fail('Outside numerical range');
}

// Shared by the engine, saved settings validation and calibration controls.
export const secondaryCalibration=Object.freeze({
 rolloutPercent:[30,0,100,1],bouncePercent:[60,0,100,5],forwardVelocityFactor:[1,0,3,.05],
 topspinConversion:[1,.1,3,.05],backspinConversion:[1,.1,3,.05],
 sidespinConversion:[2,.1,4,.05],curlRingsPerUnit:[1,.1,3,.05]
});
export const secondaryCurlDefaults=Object.freeze(Object.fromEntries(
 Object.entries(secondaryCalibration).map(([key,[value]])=>[key,value])
));
export const secondaryLateralMethods=Object.freeze(['curl','sidespin','combined']);
export const secondarySpinLimits=Object.freeze({longitudinal:9,lateral:5});

export function validSecondaryCurlSettings(settings){
 return !!settings&&typeof settings==='object'&&!Array.isArray(settings)&&
  Object.entries(secondaryCalibration).every(([key,[,min,max]])=>
   !Object.hasOwn(settings,key)||Number.isFinite(settings[key])&&settings[key]>=min&&settings[key]<=max);
}

export function secondaryWind({distance,windRings,ringWidth,curlReferenceWidth=ringWidth,angle,
 flightLateralYards,flightForwardYards=distance,settings=secondaryCurlDefaults,
 method='curl',appliedSpin=null,appliedSidespin=null,linearWind=false}){
 if(![distance,windRings,ringWidth,curlReferenceWidth,angle].every(Number.isFinite)||distance<0||
  windRings<0||ringWidth<0||curlReferenceWidth<0||
  (distance>0&&(ringWidth===0||curlReferenceWidth===0))||!validSecondaryCurlSettings(settings)||
  !secondaryLateralMethods.includes(method)||
  (appliedSpin!==null&&!Number.isFinite(appliedSpin))||
  (appliedSidespin!==null&&!Number.isFinite(appliedSidespin)))return null;
 const p={...secondaryCurlDefaults,...settings};
 const heading=normalize(angle), theta=heading*Math.PI/180;
 const primaryYards=distance===0?0:windRings*ringWidth;
 const [crosswind,alongWind]=linearWind?linearWindWeights(heading):[
  heading%180===0?0:Math.sin(theta),heading%180===90?0:Math.cos(theta)
 ];
 const lateral=flightLateralYards??(primaryYards===0||crosswind===0?0:primaryYards*crosswind);
 if(!Number.isFinite(lateral)||!Number.isFinite(flightForwardYards))return null;
 const longitudinal=primaryYards===0||alongWind===0?0:primaryYards*alongWind;
 const rolloutFraction=p.rolloutPercent/100;
 const airborneFactor=rolloutFraction*p.bouncePercent/100;
 const rollout=distance*rolloutFraction;
 const firstBounce=distance*airborneFactor;
 const remainingRollout=rollout-firstBounce;
 const longitudinalAirborne=longitudinal*airborneFactor;
 const forwardVelocity=longitudinal*rolloutFraction*p.forwardVelocityFactor;
 const longitudinalDeviation=longitudinalAirborne+forwardVelocity;
 const spinWidth=bars=>ringWidth*(bars<0?p.backspinConversion:p.topspinConversion);
 const requiredSpin=longitudinalDeviation===0?0:-longitudinalDeviation/spinWidth(-longitudinalDeviation);
 const limited=(bars,max)=>Math.max(-max,Math.min(max,bars));
 const actualSpin=limited(appliedSpin??requiredSpin,secondarySpinLimits.longitudinal);
 const appliedSpinDisplacement=actualSpin*spinWidth(actualSpin);
 const remainingLongitudinalError=longitudinalDeviation+appliedSpinDisplacement;
 const uncorrectedRollout=rollout+longitudinalDeviation;
 const correctedRollout=uncorrectedRollout+appliedSpinDisplacement;

 const landingAngle=Math.atan2(lateral,flightForwardYards);
 const landingDeviation=rollout*Math.sin(landingAngle);
 const airborneDeviation=lateral*airborneFactor;
 const totalDeviation=landingDeviation+airborneDeviation;
 const sidespinWidth=ringWidth*p.sidespinConversion;
 const requiredSidespin=totalDeviation===0?0:-totalDeviation/sidespinWidth;
 const actualSidespin=method==='curl'?0:limited(
  appliedSidespin??(method==='sidespin'?requiredSidespin:0),secondarySpinLimits.lateral
 );
 const recommendedSidespin=method==='sidespin'?requiredSidespin:actualSidespin;
 const appliedSidespinDisplacement=actualSidespin*sidespinWidth;
 const remainingLateralDisplacement=totalDeviation+appliedSidespinDisplacement;
 const curlWidth=curlReferenceWidth*p.curlRingsPerUnit;
 const landingCurl=landingDeviation===0?0:-landingDeviation/curlWidth;
 const bounceCurl=airborneDeviation===0?0:-airborneDeviation/curlWidth;
 const requiredCurl=method==='sidespin'||remainingLateralDisplacement===0?0:
  -remainingLateralDisplacement/curlWidth;
 const remainingLateralError=remainingLateralDisplacement+requiredCurl*curlWidth;
 const result={lateral,longitudinal,landingAngle:landingAngle*180/Math.PI,rollout,firstBounce,remainingRollout,
  longitudinalAirborne,forwardVelocity,longitudinalDeviation,requiredSpin,actualSpin,appliedSpinDisplacement,
  uncorrectedRollout,correctedRollout,uncorrectedTotalDistance:distance+uncorrectedRollout,
  correctedTotalDistance:distance+correctedRollout,remainingLongitudinalError,
  landingCurl,bounceCurl,landingDeviation,airborneDeviation,totalDeviation,requiredSidespin,recommendedSidespin,actualSidespin,
  appliedSidespinDisplacement,remainingLateralDisplacement,requiredCurl,remainingLateralError};
 return Object.values(result).every(Number.isFinite)?result:null;
}

export const secondaryCurl=secondaryWind;

export function estimateRollout(distance) {
 const total=0.33*distance;
 const firstToSecond=0.4*total;
 return {total,firstToSecond,afterSecond:total-firstToSecond};
}

// With constant horizontal wind acceleration, an upwind aim cancels
// displacement at touchdown but leaves a downwind velocity component.
export function spinCorrections({distance, lateralYards, longitudinalYards, remaining=estimateRollout(distance).firstToSecond}) {
 if (!(distance>0) || !Number.isFinite(distance))
  return {landingAngle:null, lateralOffset:null, side:null, windSpin:null};

 const forward=distance+longitudinalYards;
 const slope=forward>0 ? lateralYards/forward : NaN;
 const lateralOffset=slope===0 ? 0 : slope*remaining;
 const topBackYardsPerBar=0.01*distance;
 const sideYardsPerBar=0.66*topBackYardsPerBar;
 // Scale the wind vector once, then use its existing along-shot and cross-shot components.
 const windSideYards=0.2*lateralYards;
 const windLengthYards=0.2*longitudinalYards;
 const windSpin=Number.isFinite(windLengthYards) ? windLengthYards/topBackYardsPerBar : null;
 const sideScale=windSpin===null ? null : 1+Math.max(-9,Math.min(9,windSpin))/9;
 const hasOffset=Number.isFinite(lateralOffset) && (slope===0 || remaining>=0);
 const normalSide=hasOffset ? -(lateralOffset+windSideYards)/sideYardsPerBar : null;
 const side=normalSide!==null&&sideScale!==null ? Math.max(-5,Math.min(5,normalSide*sideScale)) : null;
 return {
  landingAngle:Number.isFinite(slope) ? Math.atan(slope)*180/Math.PI : null,
  lateralOffset:hasOffset ? lateralOffset : null,
  side:side===0 ? 0 : side,
  windSpin
 };
}
