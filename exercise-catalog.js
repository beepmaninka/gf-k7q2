'use strict';
const extraExercises=[
  {move:['Potisak na kosoj klupi','Bučice + klupa','Namjesti klupu na približno 30°. Stopala ostaju na podu, a lopatice mirne. Spusti bučice prema gornjem dijelu prsa pa ih potisni gore bez sudaranja.','incline dumbbell press form',10],muscle:'Prsa'},
  {move:['Sklek','Bez opreme','Dlanovi su malo šire od ramena. Zadrži ravnu liniju trupa, spusti prsa prema podu i odgurni se. Za lakšu verziju po potrebi spusti koljena.','push up proper form',0],muscle:'Prsa'},
  {move:['Razvlačenje na ravnoj klupi','Bučice + klupa','Kreni s bučicama iznad prsa i blago savijenim laktovima. Otvaraj ruke dok osjetiš istezanje prsa uz kontrolu. Vrati ih lukom iznad prsa.','dumbbell chest fly proper form',4],muscle:'Prsa'},
  {move:['Čekić pregib','Bučice','Drži dlanove okrenute jedan prema drugom. Uz laktove blizu trupa podigni bučice i polako ih spusti, bez zamaha.','dumbbell hammer curl proper form',7],muscle:'Biceps'},
  {move:['Koncentracijski pregib','Bučice + klupa','Sjedni, osloni lakat o unutarnju stranu bedra i podigni bučicu prema ramenu. Ne pomiči nadlakticu dok spuštaš uteg. Ponovi s drugom rukom.','dumbbell concentration curl proper form',6],muscle:'Biceps',side:true,load:'one'},
  {move:['Ležeća triceps ekstenzija','Bučice + klupa','Na klupi drži bučice iznad ramena neutralnim hvatom. Savij laktove da bučice dođu uz glavu. Ispruži podlaktice uz što manje pomicanja nadlaktica.','lying dumbbell triceps extension form',5],muscle:'Triceps'},
  {move:['Jednoručni triceps kickback','Bučice + klupa','Slobodnom rukom osloni se o klupu. Lakat radne ruke približi trupu i ispruži podlakticu unatrag. Kontrolirano savij lakat bez zamaha ramenom.','one arm dumbbell triceps kickback form',4],muscle:'Triceps',side:true,load:'one'},
  {move:['Iskorak unatrag','Bučice','Napravi korak natrag i savij oba koljena. Prednje stopalo ostaje cijelo na podu. Osloni se na prednju nogu da se vratiš, pa promijeni stranu.','dumbbell reverse lunge form',6],muscle:'Kvadricepsi',side:true},
  {move:['Glute bridge s bučicom','Bučice','Lezi na leđa sa savijenim koljenima. Pridrži jednu bučicu preko kukova, podigni kukove stiskom gluteusa pa ih polako spusti.','dumbbell glute bridge form',10],muscle:'Gluteusi',load:'total'},
  {move:['Podizanje na prste','Bučice','Stoj uspravno s bučicama uz tijelo. Podigni pete što više možeš uz ravnotežu, kratko zadrži vrh pa se kontrolirano spusti.','standing dumbbell calf raise proper form',8],muscle:'Listovi'},
  {move:['Obrnuto razvlačenje bučicama','Bučice + klupa','Sjedni na rub klupe i nagni trup naprijed uz neutralna leđa. Podigni ruke u stranu blago savijenih laktova. Spuštaj utege bez zamaha.','seated bent over dumbbell reverse fly form',4],muscle:'Ramena'},
  {move:['Veslanje s prsima na klupi','Bučice + klupa','Prsa osloni na kosu klupu. Povuci laktove prema rebrima uz miran trup. Vrati bučice pod kontrolom dok se ruke ne ispruže.','chest supported dumbbell row form',10],muscle:'Leđa'},
  {move:['Prednje podizanje bučica','Bučice','Iz stojećeg položaja podigni bučice ispred sebe do visine ramena. Laktovi ostaju meko savijeni. Spusti utege bez naginjanja unatrag.','dumbbell front raise form',4],muscle:'Ramena'},
  {move:['Bočni plank s podizanjem kuka','Bez opreme','Postavi lakat ispod ramena i osloni se na podlakticu i stopala. Kontrolirano spusti pa podigni kuk do ravne linije tijela. Ponovi na drugoj strani.','side plank hip dips form',0],muscle:'Core',side:true},
  {move:['Bird dog','Bez opreme','Kreni na sve četiri. Ispruži suprotnu ruku i nogu, bez rotiranja zdjelice. Vrati ih polako pa promijeni stranu.','bird dog exercise proper form',0],muscle:'Core',side:true},
  {move:['Statični iskorak','Bez opreme','Stani u stabilan raskorak. Savij oba koljena i spusti se okomito, bez pomicanja stopala. Vrati se u početni položaj i odradi drugu stranu.','bodyweight split squat proper form',0],muscle:'Kvadricepsi',side:true},
  {move:['Razvlačenje elastične trake','Elastična traka','Traku drži ispred prsa s lagano savijenim laktovima. Razmakni šake u stranu uz niska ramena pa ih polako vrati. Kreni s lakšom trakom.','resistance band pull apart proper form',0],muscle:'Leđa',band:true},
  {move:['Slijeganje ramenima','Bučice','Drži bučice uz bokove s ispruženim rukama. Podigni ramena ravno prema ušima, zadrži kratko pa spusti.','dumbbell shrug proper form',9],muscle:'Trapez'}
];
const equipmentOptions={
  loop:'Duga loop traka',
  mini:'Mini loop traka',
  handle:'Traka s ručkama',
  bar:'Resistance bar s trakama',
  step:'Stabilna povišena platforma',
  anchor:'Sigurno sidrište za traku',
  pullup:'Šipka za zgibove',
  decline:'Klupa s negativnim nagibom',
  preacher:'Scottova klupa',
  support:'Stabilan bočni oslonac',
  vest:'Prsluk s opterećenjem',
  seal:'Visoka ravna klupa za ležeće veslanje',
  wall:'Slobodan zid za vježbanje'
};
const homeExercises=[
  {move:['Biceps pregib 21s','Bučice','Napravi 7 ponavljanja od donjeg položaja do polovice, 7 od polovice do vrha i 7 kroz puni opseg. Sve zajedno broji kao jednu seriju od 21 ponavljanja. Drži laktove mirno i kreni s lakšim bučicama.','dumbbell biceps curl 21s',5],muscle:'Biceps',group:'db',reps:21},
  {move:['Biceps pregib s resistance barom','Resistance bar s trakama','Učvrsti trake na šipku prema uputama proizvođača. Stani simetrično na sredinu traka, drži laktove uz tijelo i savij ruke. Spuštaj šipku polako.','resistance band bar bicep curl',0],muscle:'Biceps',group:'bar'},
  {move:['Veslanje s resistance barom','Resistance bar s trakama','Stani na sredinu traka i pregni se u kukovima uz stabilna leđa. Povuci šipku prema donjim rebrima. Vrati je polako i zadrži isti položaj trupa.','resistance band bar bent over row',0],muscle:'Leđa',group:'bar'},
  {move:['Rumunjsko mrtvo dizanje s resistance barom','Resistance bar s trakama','Stani na sredinu traka. Uz blago savijena koljena guraj kukove unatrag, a šipku drži blizu nogu. Vrati se stiskom gluteusa.','resistance band bar romanian deadlift',0],muscle:'Stražnja loža',group:'bar'},
  {move:['Sklek s rukama na klupi','Stabilna klupa','Osloni dlanove na stabilnu klupu, podigni pete i učvrsti trup. Spusti prsa prema klupi i odgurni se uz ravnu liniju tijela.','incline push up bench',0],muscle:'Prsa',group:'body',requires:['bench']},
  {move:['Most za gluteuse bez opreme','Bez opreme','Lezi na leđa, savij koljena i osloni stopala na pod. Podigni kukove stiskom gluteusa, bez izvijanja donjih leđa. Spusti kukove uz kontrolu.','bodyweight glute bridge',0],muscle:'Gluteusi',group:'body'},
  {move:['Klizanje podlakticama po zidu','Slobodan zid','Stani okrenut prema zidu i osloni podlaktice o njega. Klizi rukama prema gore uz mirna rebra. Polako se vrati bez podizanja ramena prema ušima.','forearm wall slides exercise form',0],muscle:'Ramena',group:'body',requires:['wall']},
  {move:['Stojeći potisak za prsa s ručkama','Traka s ručkama + sidrište','Postavi sidrište u visinu prsa iza sebe i stani u blagi raskorak s ručkama uz prsa. Potisni obje ručke naprijed u visini prsa pa ih polako vrati bez naginjanja trupa.','standing resistance band chest press door anchor handles',0],muscle:'Prsa',group:'handle',requires:['anchor'],motion:true,reps:12},
  {move:['Stojeći Pallof potisak s ručkama','Traka s ručkama + sidrište','Postavi sidrište u visinu prsa sa svoje bočne strane i drži ručke skupa uz prsnu kost. Potisni ih ravno ispred sebe, zadrži zdjelicu i ramena mirnima te kontrolirano vrati ručke. Ponovi s druge strane.','standing resistance band Pallof press door anchor handles',0],muscle:'Core',group:'handle',requires:['anchor'],motion:true,side:true,reps:10},
  {move:['Povlačenje prema licu s ručkama','Traka s ručkama + sidrište','Okreni se prema sidrištu postavljenom oko visine očiju i počni s gotovo ispruženim rukama. Povuci ručke prema stranama lica uz laktove blago otvorene u stranu, zatim polako ispruži ruke.','resistance band face pull door anchor handles',0],muscle:'Ramena',group:'handle',requires:['anchor'],motion:true,reps:15}
];
extraExercises.push(...importedExercises,...homeExercises);
for(const entry of catalogAdditions){
  if(entry.existingId===undefined){
    extraExercises.push(entry);
    continue;
  }
  const index=entry.existingId-9;
  const previous=extraExercises[index];
  const aliases=[previous.move[0],previous.original,...(previous.aliases??[])].filter(Boolean);
  extraExercises[index]={...previous,referenceOnly:undefined,...entry,aliases:[...new Set(aliases)]};
}
function timedExercise(id){return Boolean(extraExercises[id-9]?.timed);}
function setUnit(id){return timedExercise(id)?'s':'pon.';}
function setQuantityLabel(id){
  const perSide=exerciseUsesSides(id);
  if(timedExercise(id))return perSide?'Sekunde po strani':'Sekunde';
  return perSide?'Pon. po strani':'Ponavljanja';
}

const decathlonBandKit='CORENGTH set 8647670 · traka od 15 kg, dvije ručke i sidrište za vrata';
function describeTrainingEquipment(profile){
  return profile.decathlonBandKit?[profile.bands,decathlonBandKit].filter(Boolean).join(' · '):profile.bands;
}

function exerciseEquipment(id){
  const entry=extraExercises[id-9];
  const alias=originalExerciseAliases[id];
  const group=entry?.group??alias?.[1]??(entry?.band?'band':moves[id][4]?'db':'body');
  return ['core','cardio'].includes(group)?'body':group;
}
function exerciseUnavailable(id){
  const move=moves[id];
  if(!move)return 'Vježba nije u katalogu.';
  const entry=extraExercises[id-9],profile=data.profile;
  const group=exerciseEquipment(id);
  if(entry?.referenceOnly)return entry.referenceOnly;
  if(group==='db'&&!profile.dumbbells)return 'Potrebne su bučice.';
  if((entry?.requires?.includes('bench')||id<27&&move[1].includes('klupa'))&&!profile.bench)return 'Potrebna je klupa.';
  if(group==='band'&&!/trak/i.test(profile.bands))return 'Potrebna je elastična traka.';
  const flags=[group,...(entry?.requires??[])].filter(key=>equipmentOptions[key]);
  const missing=[...new Set(flags)].filter(key=>{
    if(profile.decathlonBandKit&&(key==='handle'||key==='anchor'))return false;
    if(profile.catalogEquipment)return !profile.catalogEquipment.includes(key);
    return key!=='bar'||!/resistance bar/i.test(profile.bands);
  });
  return missing.length?'Potrebna oprema: '+missing.map(key=>equipmentOptions[key]).join(', ')+'.':'';
}
function exerciseAliases(id){
  const entry=extraExercises[id-9];
  return [entry?.original??originalExerciseAliases[id]?.[0],...(entry?.aliases??[])].filter(Boolean);
}
function exerciseRank(id){return extraExercises[id-9]?.rank??originalExerciseAliases[id]?.[2];}
function exerciseHasPhoto(id){return Boolean(extraExercises[id-9]?.mediaSlug)||id<27||extraExercises[id-9]?.motion||generatedExercisePhotos.has(id)||Boolean(openExerciseMedia[id]);}
function exerciseImage(id,attributes='',thumbnail=false){
  const slug=extraExercises[id-9]?.mediaSlug;
  if(slug)return `<img src="photos/${slug}-start.webp" ${attributes}>`;
  if(exerciseHasPhoto(id)){
    const photoSuffix=extraExercises[id-9]?.motion?'-guide-start':'';
    const source=exerciseCoverIds.has(id)?`cover-${id}`:`${id}${photoSuffix}`;
    const display=thumbnail&&[16,17,18].includes(id)?'thumb-'+id:source;
    return `<img src="photos/${display}.webp" ${attributes}>`;
  }
  const label={db:'Bučice',body:'Tijelo',loop:'Loop',mini:'Mini',handle:'Ručke',bar:'Bar'}[exerciseEquipment(id)]??'Traka';
  return `<span class="exercise-equipment-mark" aria-hidden="true">${label}</span>`;
}
const exerciseUsesSides=id=>id===2||id===7||Boolean(extraExercises[id-9]?.side);
const exerciseLoad=id=>[3,6].includes(id)?'total':id===2?'one':extraExercises[id-9]?.load??'pair';
function exerciseMaxKg(id){
  return exerciseLoad(id)==='pair'?data.profile.max:data.profile.singleMax??18;
}
const weightText=id=>exerciseLoad(id)==='total'?'kg ukupno':'kg po bučici';
const exerciseVideo=id=>videoIds[id]?`https://www.youtube.com/watch?v=${videoIds[id]}`:`https://www.youtube.com/results?search_query=${encodeURIComponent(moves[id][3])}`;
