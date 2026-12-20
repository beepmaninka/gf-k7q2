'use strict';

const maxDropStages=5;
const phaseFields={
  weight:{type:'number',minimum:0,maximum:100},
  reps:{type:'integer',minimum:1,maximum:100},
  toFailure:{type:'boolean'},
  targetRir:{type:'integer',minimum:0,maximum:10},
  tempo:{type:'string',maxLength:60},
  coachTip:{type:'string',maxLength:180},
  equipment:{enum:['adjustable','fixed']}
};
const setPlanSchema={
  type:'array',minItems:1,maxItems:12,
  items:{type:'object',additionalProperties:false,required:['weight','reps'],properties:{
    ...phaseFields,rest:{type:'integer',minimum:0,maximum:300},
    dropStages:{type:'array',minItems:1,maxItems:maxDropStages,items:{
      type:'object',additionalProperties:false,required:['weight','reps'],properties:{
        ...phaseFields,setupSeconds:{type:'integer',minimum:0,maximum:180}
      }
    }}
  }}
};

function cleanSetPlan(plan,rounds,{max,fixed,weighted,timed,style}){
  if(plan===undefined)return;
  if(!Array.isArray(plan)||plan.length!==rounds)throw Error('Broj definiranih serija mora odgovarati broju serija vježbe.');
  const clean=(phase,isDrop)=>{
    if(!phase||typeof phase!=='object')throw Error('Provjeri postavke serije.');
    const {weight,reps,toFailure,targetRir,tempo,coachTip,equipment,setupSeconds}=phase;
    if(!Number.isInteger(reps)||reps<1||reps>100||!Number.isFinite(weight)||
      (weighted?weight<.5||weight>(equipment==='fixed'?fixed:max):weight!==0))throw Error('Provjeri težinu i broj ponavljanja u seriji.');
    if(equipment!==undefined&&(!weighted||!['adjustable','fixed'].includes(equipment)||
      equipment==='fixed'&&(!(fixed>0)||weight!==fixed)))throw Error('Fiksna bučica mora odgovarati težini iz profila.');
    if(toFailure!==undefined&&typeof toFailure!=='boolean'||toFailure&&(timed||style==='21s'))throw Error('Ova serija ne podržava tehnički otkaz.');
    if(targetRir!==undefined&&(!Number.isInteger(targetRir)||targetRir<0||targetRir>10||toFailure&&targetRir!==0))throw Error('Ciljani RIR mora biti od 0 do 10, a pri otkazu 0.');
    if(isDrop&&setupSeconds!==undefined&&(!Number.isInteger(setupSeconds)||setupSeconds<0||setupSeconds>180))throw Error('Promjena opreme može trajati do 180 sekundi.');
    return {weight,reps,toFailure:toFailure||undefined,targetRir,equipment,
      tempo:typeof tempo==='string'?tempo.trim().slice(0,60)||undefined:undefined,
      coachTip:typeof coachTip==='string'?coachTip.trim().slice(0,180)||undefined:undefined,
      ...(isDrop?{setupSeconds}:{})};
  };

  return plan.map(set=>{
    const base=clean(set,false);
    const {dropStages,rest}=set;
    if(rest!==undefined&&(!Number.isInteger(rest)||rest<0||rest>300))throw Error('Odmor može trajati do 300 sekundi.');
    if(dropStages===undefined)return {...base,rest};
    if(!weighted||timed||style==='21s'||base.toFailure||!Array.isArray(dropStages)||
      !dropStages.length||dropStages.length>maxDropStages)throw Error('Provjeri broj i postavke faza drop seta.');
    let lastWeight=base.weight;
    const drops=dropStages.map((stage,index)=>{
      const phase=clean(stage,true);
      if(phase.weight>=lastWeight||phase.toFailure&&index!==dropStages.length-1)
        throw Error('Svaka faza mora biti lakša od prethodne. Tehnički otkaz odaberi za završnu fazu.');
      lastWeight=phase.weight;
      return phase;
    });
    return {...base,rest,dropStages:drops};
  });
}

function setPlanSnapshot(phase){
  const {weight,reps,toFailure,targetRir,tempo,coachTip,equipment,rest,setupSeconds}=phase;
  return {weight,reps,toFailure:toFailure||undefined,targetRir,tempo,coachTip,equipment,rest,setupSeconds};
}

function collapseDropResult(set,phases,complete){
  return {
    id:set.id,round:set.round,style:'drop',kind:'drop-set',reps:phases[0].reps,weight:phases[0].weight,
    rir:phases[0].rir,effort:phases[0].effort,tempo:phases[0].planned.tempo,
    coachTip:phases[0].coachTip,tipDone:phases.some(phase=>phase.tipDone),
    phases,complete,planned:{...setPlanSnapshot(set),dropStages:set.dropStages.map(setPlanSnapshot)}
  };
}

function actualSetPhases(set){
  return set.phases??[set];
}
