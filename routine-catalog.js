'use strict';
const workoutRoutines={
  warmup:{title:'Zagrijavanje',moves:[
    ['Marširanje na mjestu','60 s','Postupno ubrzaj korak i opušteno zamahuj rukama.'],
    ['Kruženje ramenima','30 s','Kreni malim krugovima pa povećaj raspon. Na polovici promijeni smjer.'],
    ['Pregib u kukovima bez utega','45 s','Blago savij koljena, guraj kukove unatrag pa se uspravi.'],
    ['Čučanj bez utega','45 s','Spuštaj se polako dok stopala ostaju cijelom površinom na podu.'],
    ['Skokovi s raznoženjem (Jumping Jacks)','30 s','Iz stava sa spojenim stopalima odskoči u raskorak i podigni ruke. Doskoči meko pa se vrati. Ako koljeno reagira, odaberi bočne korake bez skoka.'],
    ['Bočni koraci s podizanjem ruku (Step Jacks)','30 s','Zakorači bočno i podigni ruke u oblik slova V. Vrati stopalo i spusti ruke pa izmijeni strane.'],
    ['Mobilizacija gležnja uza zid','20 s po strani','Čvrsto osloni cijelo prednje stopalo o pod. Pomakni koljeno prema zidu u smjeru prstiju pa ga vrati, uz petu na podu.'],
    ['Rotacija prsnog koša na sve četiri','20 s po strani','Stavi jednu ruku iza glave. Spusti lakat prema podu pa ga otvori prema stropu uz mirnu zdjelicu.'],
    ['Sklek lopaticama','30 s','U uporu na dlanovima zadrži ispružene laktove. Približi lopatice pa odgurni pod i raširi ih.'],
    ['Klizanje podlakticama uza zid','30 s','Lagano osloni podlaktice o zid. Klizi njima prema gore do ugodnog raspona pa ih vrati uz mirna rebra.'],
    ['Podizanje trake iznad glave','30 s','Uzmi laganu traku širokim hvatom. Ispruženim rukama podigni je iznad glave samo do ugodnog raspona pa se vrati.','Duga elastična traka'],
    ['Glutealni most bez utega','30 s','Lezi sa savijenim koljenima. Osloni oba stopala, podigni kukove stiskom gluteusa i kontrolirano ih spusti.'],
    ['Razvlačenje trake ispred prsa','30 s','Drži laganu traku ispred prsa. Razmakni šake, bez podizanja ramena, pa ih kontrolirano približi.','Duga elastična traka'],
    ['Bočni hod s kratkom trakom','30 s','Postavi kratku traku iznad koljena. Napravi nekoliko malih bočnih koraka u svakom smjeru uz blag pregib koljena.','Kratka elastična traka'],
    ['Vanjska rotacija ramena s trakom','20 s po strani','Namjesti sigurno bočno sidrište u visini lakta. S laktom uz bok okreni podlakticu od trbuha pa se polako vrati.','Lagana traka i sidrište'],
    ['Dead Bug','30 s','Lezi na leđa i polako udalji suprotnu ruku i nogu. Zadrži trup mirnim te naizmjenično mijenjaj strane.','',['7-guide-start','7-guide-end']],
    ['Sjedeće veslanje s trakom','30 s','Sjedni uspravno i postavi traku oko sredine stopala. Provjeri da ne kliže. Povuci laktove prema rebrima pa polako ispruži ruke.','Duga elastična traka',['band-161-start','band-161-end']],
    ['Povlačenje trake prema licu','30 s','Učvrsti laganu traku na sigurno sidrište u visini očiju. Povuci šake prema stranama lica pa se polako vrati.','Lagana traka i sidrište',['167-guide-start','167-guide-end']],
    ['Ležeći pregib vrata (Supine Neck Curl)','20 s','Lezi na leđa, savij koljena i opusti ramena. Polako odigni glavu i usmjeri bradu prema prsima do ugodnog raspona. Lopatice ostaju na podu. Spusti glavu pod kontrolom. Za zagrijavanje napravi 6–8 mirnih ponavljanja i stani prije zamora. Prekini ako se javi bol ili vrtoglavica.','Bez opreme',null,{reps:8,usage:'Opcionalno jednom tjedno, nakon općeg zagrijavanja na dan gornjeg dijela tijela ili trupa. Jedna lagana serija od 6–8 ponavljanja, s rezervom. Ako je cilj izdržljivost vrata, odradi radnu seriju nakon glavnog dijela.'}]
  ]},
  stretch:{title:'Istezanje',moves:[
    ['Prsa uz zid','30 s po strani','Osloni podlakticu o zid i lagano okreni trup od ruke.'],
    ['Prednja strana bedra','30 s po strani','Pridrži se zida, uhvati gležanj i približi petu stražnjici.'],
    ['Stražnja strana bedra','30 s po strani','Postavi petu ispred sebe i blago se nagni iz kukova prema toj nozi.'],
    ['Položaj djeteta','30 s','Iz kleka spusti kukove prema petama, ispruži ruke naprijed i mirno diši.'],
    ['Biceps uz zid','30 s po strani','Stani bokom uz zid. Dlan osloni malo iza sebe, s rukom u visini ramena ili niže. Zadrži lakat mekan i polako okreni prsa od zida dok ne osjetiš blago istezanje prednje strane nadlaktice.'],
    ['Triceps iza glave','30 s po strani','Podigni ruku i savij lakat tako da dlan ide prema gornjem dijelu leđa. Drugom rukom lagano usmjeri lakat prema sredini. Rebra drži mirno.'],
    ['Stražnje rame preko prsa','30 s po strani','Prebaci ruku preko prsa. Drugom rukom podupri nadlakticu i lagano je približi tijelu. Rame ostaje spušteno.'],
    ['Gluteus u položaju četvorke','30 s po strani','Lezi na leđa, prekriži gležanj preko suprotnog bedra i primi stražnju stranu tog bedra. Polako ga privuci dok osjetiš istezanje u stražnjici prekrižene noge.'],
    ['List uz zid','30 s po strani','Osloni dlanove o zid i jednom nogom zakorači natrag. Nožni prsti gledaju naprijed. Stražnju petu zadrži na podu i lagano savij prednje koljeno.'],
    ['Podlaktica s dlanom prema gore','30 s po strani','Ispruži ruku ispred sebe s dlanom prema gore. Drugom rukom nježno usmjeri prste prema podu dok osjetiš istezanje podlaktice.'],
    ['Unutarnja strana bedara u sjedu','30 s','Sjedni uspravno i spoji tabane. Pusti da se koljena lagano otvore u stranu pa se malo nagni iz kukova.'],
    ['Prednja strana kuka u polukleku','30 s po strani','Spusti jedno koljeno na pod, a drugo stopalo osloni ispred sebe. Lagano podvuci zdjelicu i pomakni kukove naprijed dok osjetiš prednju stranu kuka stražnje noge.'],
    ['Gornji trapez u sjedu','30 s po strani','Sjedni uspravno i opusti oba ramena. Polako približi uho suprotnom ramenu od strane koju istežeš. Zadrži bez povlačenja rukom.'],
    ['Prednja strana trupa na podlakticama','30 s','Lezi na trbuh i osloni se na podlaktice. Zadrži zdjelicu na podu i blago podigni prsni koš samo do ugodnog raspona.']
  ]}
};
const stretchesByMuscle={
  Prsa:[0],Kvadricepsi:[1],'Stražnja loža':[2],Leđa:[3],Biceps:[4],Triceps:[5],
  Ramena:[6],Gluteusi:[7],Listovi:[8],Podlaktice:[9],Aduktori:[10],
  'Pregibači kuka':[11],Trapez:[12],Core:[13],
  'Cijelo tijelo':[1,7,6],Kardio:[1,8]
};

const warmupMuscles=[
  ['Cijelo tijelo','Kardio'],['Ramena','Trapez'],['Gluteusi','Stražnja loža'],
  ['Kvadricepsi','Gluteusi','Aduktori'],['Cijelo tijelo','Kardio'],['Cijelo tijelo','Kardio'],
  ['Listovi','Kvadricepsi'],['Leđa','Core'],['Prsa','Ramena'],['Ramena','Trapez'],
  ['Ramena','Prsa'],['Gluteusi','Stražnja loža'],['Ramena','Leđa'],
  ['Gluteusi'],['Ramena'],['Core','Pregibači kuka'],['Leđa','Biceps'],['Ramena','Leđa','Trapez'],['Vrat']
];
function routineCatalog(){
  return Object.fromEntries(Object.entries(workoutRoutines).map(([type,routine])=>[type,routine.moves.map(([name,duration,,equipment,,defaults],id)=>({
    id,name,equipment:equipment??null,seconds:parseInt(duration,10),perSide:duration.includes('po strani'),
    muscles:type==='warmup'?warmupMuscles[id]:Object.keys(stretchesByMuscle).filter(name=>stretchesByMuscle[name].includes(id)),
    ...(defaults?{defaultReps:defaults.reps,usage:defaults.usage}:{}),
    units:type==='warmup'?['seconds','reps']:['seconds']
  }))]));
}
function validateRoutinePhase(type,phase){
  if(!phase||typeof phase!=='object'||!Number.isInteger(phase.cycles)||phase.cycles<1||phase.cycles>3||
    !Array.isArray(phase.steps)||phase.steps.length>workoutRoutines[type].moves.length)throw Error('Provjeri korake i broj ciklusa zagrijavanja ili istezanja.');
  const used=new Set();
  const steps=phase.steps.map(step=>{
    const {id,seconds,reps}=step??{};
    if(!Number.isInteger(id)||!workoutRoutines[type].moves[id]||used.has(id))throw Error('Nedostupan ili ponovljen korak rutine.');
    used.add(id);
    if(reps!==undefined){
      if(type!=='warmup'||seconds!==undefined||!Number.isInteger(reps)||reps<1||reps>50)throw Error('Provjeri broj ponavljanja u zagrijavanju.');
      return {id,reps};
    }
    if(!Number.isInteger(seconds)||seconds<5||seconds>180)throw Error('Trajanje koraka mora biti između 5 i 180 sekundi.');
    return {id,seconds};
  });
  return {cycles:phase.cycles,steps};
}
function routineCycles(selection){return selection?.cycles??1;}
