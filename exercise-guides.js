'use strict';

// Each guide describes the setup, the repetition, and a common form check.
const movementGuides={
  curl:['Kreni s ispruženim rukama i laktovima uz trup. Učvrsti stopala ili sjedni prema varijanti vježbe.','Savij laktove i približi utege ili ručke ramenima. Kratko zastani pa ispruži ruke kroz isti put.','Drži zapešća ravno i vrat opušteno. Ako se trup ljulja ili se laktovi podižu, smanji otpor.'],
  wrist:['Osloni podlaktice na bedra ili klupu, s dlanovima preko ruba. Drži lagane bučice.','Pomiči samo zapešća. Podigni šake koliko možeš bez napetosti u laktu pa se polako vrati.','Podlaktice ostaju na osloncu. Izbjegni trzaj i nemoj gurati zglob izvan ugodnog opsega.'],
  triceps:['Namjesti položaj prema nazivu: stojeći ili sjedeći stabiliziraj trup, a u ležećoj izvedbi smjesti ramena na klupu. Postavi nadlaktice u smjeru potiska.','Savij laktove pa ih ispruži uz što mirnije nadlaktice. Zadrži kontrolu kad se otpor vraća.','Ne širi laktove na silu i ne izvijaj križa. U povratku zadrži opružanje pod kontrolom.'],
  kickback:['Pregni se u kukovima i stabiliziraj trup. Nadlakticu radne ruke postavi uz bok, s laktom savijenim.','Ispruži podlakticu unatrag, kratko zastani pa je vrati do savijenog lakta.','Lakat ostaje uz trup. Uteg nemoj zamahivati ramenom niti naglo pustiti u povratku.'],
  press:['Osloni stopala na pod. Ako vježba koristi klupu ili pod, smjesti leđa na oslonac i kreni s utegom ili ručkama u visini prsa.','Potisni u smjeru koji određuje varijanta vježbe. Zadrži zapešća iznad podlaktica pa se kontrolirano vrati.','Laktovi ostaju u ugodnom kutu prema trupu. Ne odbijaj uteg o prsa ili pod i ne izvijaj leđa radi većeg opsega.'],
  fly:['Namjesti tijelo za navedeni kut, uz stabilna stopala i meko savijene laktove.','Vodi ruke u luku prema sredini prsa i vraćaj ih u široki početni položaj. Kut u laktu ostaje gotovo isti.','Ograniči širinu na raspon u kojem ramena ostaju stabilna. Pokret uspori prije krajnjeg položaja.'],
  pullover:['Lezi uzduž klupe i stabiliziraj stopala. Drži bučicu sigurno objema rukama iznad prsa, s blago savijenim laktovima.','Spuštaj uteg u luku iznad i iza glave. Stani dok još možeš držati rebra i zdjelicu mirno pa ga vrati iznad prsa.','Ne spuštaj uteg u bolno istezanje i ne pokušavaj dobiti dodatni opseg izvijanjem križa.'],
  row:['Učvrsti trup u položaju iz naziva vježbe. Kod pretklona pomakni kukove unatrag, a kod sjedeće izvedbe sjedni uspravno.','Povuci laktove prema trupu dok se uteg ili traka približavaju rebrima. Zadrži kratko i polako ispruži ruke.','Ramena zadrži dalje od ušiju. Izbjegni trzaj u donjem dijelu leđa i rotiranje trupa pri jednoručnoj izvedbi.'],
  rear:['Postavi trup u stabilan pretklon ili ga osloni prema uputi za varijantu. Laktove lagano savij.','Raširi ruke u stranu, tako da pokret dolazi iz ramena. Kontrolirano se vrati do početnog položaja.','Ne zabacuj trup da podigneš utege. Koristi opseg u kojem se ramena ne podižu prema ušima.'],
  overhead:['Namjesti stopala i stabiliziraj trup. Bučice ili ručke postavi približno u visinu ramena.','Potisni prema gore dok se ruke približno ne ispruže. Spusti otpor mirno natrag do ramena.','Rebra drži iznad zdjelice. Izbjegni naginjanje unatrag i udaranje bučicama na vrhu.'],
  raise:['Stani ili sjedni stabilno, s laktovima meko savijenim. Zapešća neka prate liniju podlaktica.','Podigni ruke u smjeru iz naziva vježbe. Kreni s opsegom približno do visine ramena pa ih polako spusti.','Ramena ne povlači prema ušima. Ako moraš zamahnuti ili naglo zaustaviti uteg, smanji otpor.'],
  rotation:['Podlakticu postavi prema varijanti, uz lakat oko 90°. Učvrsti položaj nadlaktice i lopatice.','Okreći podlakticu prema unutra ili prema van, kako je navedeno u nazivu. Vrati podlakticu polako kroz isti luk.','Pokret dolazi iz ramena. Lakat, trup i zapešće ostaju mirni, uz mali otpor i bez bola.'],
  bandApart:['Uhvati traku objema rukama u širini ramena. Podigni ili postavi ruke u smjeru iz naziva vježbe.','Razmakni šake, držeći laktove meko savijenima. Zadrži napetost i kontrolirano približi šake.','Ne izvijaj križa i ne podiži ramena prema ušima. Za početak odaberi traku koja dopušta gladak pokret.'],
  highpull:['Stabiliziraj trup s hvatištem ispred tijela. Ako vježba uključuje i pregib kukova, započni iz opisanog donjeg položaja.','Vodi laktove prema gore uz otpor blizu tijela, do visine u kojoj ramena ostaju ugodna. Zatim polako spusti.','Ne forsiraj visinu lakta. Prekini ako osjetiš štipanje u ramenu ili otpor otpuštaš bez kontrole.'],
  shrug:['Stani uspravno s rukama ispruženima uz bokove. Postavi stopala tako da držiš ravnotežu.','Podigni ramena ravno prema ušima, kratko ih zadrži pa vrati prema dolje.','Nemoj kružiti ramenima niti savijati laktove kako bi podigao veći teret.'],
  pullup:['Postavi traku na stabilnu šipku i provjeri da je sigurno pričvršćena. Uhvati šipku prema varijanti i kontrolirano uđi u traku.','Iz visa povuci laktove prema dolje i podigni prsa prema šipci. Spusti se polako. Kod negativne izvedbe kreni s vrha uz stabilnu pomoć i izvodi samo spuštanje.','Ne zamahuj nogama. Prije silaska sigurno oslobodi napetost trake, bez iskakanja iz položaja.'],
  pulldown:['Traku učvrsti za sigurno visoko sidrište. Stani, sjedni ili klekni dovoljno daleko da bude blago napeta pri ispruženim rukama.','Povuci ručke prema gornjem dijelu prsa. Kod izvedbe s ravnim rukama laktove ostavi meko savijene i vodi ruke do bedara. Vrati kontrolirano.','Prsa ostaju mirna, a rebra spuštena. Nemoj se naginjati unatrag da nadoknadiš prevelik otpor.'],
  face:['Traku učvrsti u visini nosa ili čela. Lagano se odmakni i kreni s ispruženim rukama.','Povuci šake prema stranama lica, šireći laktove. Zastani pa polako ispruži ruke.','Drži vrat opušten i rebra iznad zdjelice. Glava ne ide naprijed prema traci.'],
  squat:['Stani s cijelim stopalima na podu i lagano otvori prste. Uteg drži uz tijelo ili namjesti traku prema varijanti vježbe.','Savij kukove i koljena. Spusti se koliko možeš sa stabilnim stopalima, pa se uspravi pritiskom kroz pod.','Koljena prate smjer prstiju. Završi uspravno bez naglog guranja kukova ispred tijela.'],
  lunge:['Postavi stopala u širinu kukova. Iskorak napravi u smjeru iz naziva, a kod statične izvedbe unaprijed namjesti raskorak.','Savij oba koljena i spusti se uz stabilno prednje stopalo. Odgurni se preko stopala i kontrolirano završi ponavljanje.','Prednje koljeno prati prste. Ako gubiš ravnotežu, smanji opseg ili koristi statičnu izvedbu uz oslonac.'],
  step:['Postavi stabilnu platformu na ravnu podlogu. Cijelo radno stopalo namjesti na platformu.','Pritisni radnu nogu u platformu i podigni tijelo. Spusti se kontrolirano prije ponavljanja ili promjene noge.','Nemoj se odgurivati s poda kako bi preskočio najteži dio. Visinu odaberi tako da zdjelica ostaje stabilna.'],
  hinge:['Učvrsti stopala i malo savij koljena. Kreni s utegom ili napetom trakom blizu tijela.','Guraj kukove unatrag uz neutralna leđa. Zadrži otpor blizu nogu pa se vrati stiskom gluteusa.','Dubinu određuje kontrola trupa. Ne pretvaraj pregib kukova u čučanj niti se na vrhu naginji unatrag.'],
  deadlift:['Namjesti stopala i učvrsti hvat nad otporom. Savij kukove i koljena uz stabilna leđa.','Odgurni se od poda i ispruži kukove i koljena zajedno. Otpor drži blizu tijela dok se vraćaš prema dolje.','Izbjegni podizanje kukova prije prsnog koša. Završi neutralno, bez zabacivanja trupa.'],
  bridge:['Kod mosta lezi na pod, a kod hip thrusta osloni gornji dio leđa na čvrstu klupu. Savij koljena i postavi cijela stopala na pod.','Podigni zdjelicu stiskom gluteusa i kratko zadrži vrh. Vraćaj se polako dok stopala ostaju na mjestu.','Ne guraj rebra uvis da bi dobio veću visinu. Pri jednonožnoj izvedbi zdjelicu drži ravno.'],
  gluteKick:['Učvrsti zdjelicu u stojećem položaju uz oslonac ili na sve četiri, prema varijanti.','Gurni radnu nogu unatrag iz kuka. Vrati je kontrolirano, uz kratku pauzu u krajnjem položaju.','Ako se leđa izvijaju ili se zdjelica otvara prema van, smanji visinu pokreta.'],
  hipSide:['Namjesti traku i učvrsti zdjelicu. U stojećoj izvedbi osloni se po potrebi, a u bočnoj učvrsti donju stranu trupa.','Vodi radnu nogu prema van pri abdukciji ili prema sredini pri adukciji. Vrati ju polako uz napetu traku.','Ne naginji trup niti okreći kuk da bi dobio veći raspon. Pokret neka vodi natkoljenica.'],
  sideStep:['Namjesti traku oko nogu prema varijanti. Blago savij kukove i koljena te drži stopala usmjerena naprijed.','Napravi korak u stranu ili dijagonalno, prema nazivu. Drugo stopalo približi kontrolirano i zadrži napetost.','Koljena drži u liniji sa stopalima i nemoj se ljuljati lijevo-desno svakim korakom.'],
  sideHip:['Postavi kukove jedan iznad drugog kad ležiš na boku. Na sve četiri poravnaj dlanove s ramenima, a koljena s kukovima.','Otvori gornje koljeno ili odmakni nogu od tijela, prema varijanti. Vrati se polako dok donji dio tijela ostaje miran.','Nemoj okrenuti zdjelicu prema natrag. Smanji opseg čim se donja leđa počnu micati.'],
  hipFlex:['Namjesti traku prema varijanti i stabiliziraj trup. U stojećoj izvedbi koristi oslonac ako ti treba ravnoteža.','Podigni natkoljenicu iz kuka i kontrolirano je vrati, bez gubitka napetosti trake.','Drži leđa mirno i ne podiži kuk na radnoj strani kako bi koljeno otišlo više.'],
  legCurl:['Namjesti traku ili položaj stopala tako da otpor vuče prema ispruženom koljenu. Učvrsti natkoljenicu u položaju iz naziva.','Savij koljeno i privuci petu prema gluteusu. Kontrolirano ispruži nogu dok zdjelica ostaje mirna.','Ne podiži zdjelicu i nemoj dopustiti da traka trzajem ispruži koljeno.'],
  legPress:['Lezi ili sjedni prema varijanti, s leđima stabilnima. Učvrsti traku prema demonstraciji prije nego što je napneš.','Za nožni potisak ispruži kuk i koljeno zajedno. Za ekstenziju ispruži samo koljeno uz mirnu natkoljenicu. Vrati pod kontrolom.','Provjeri da traka ne klizi sa stopala. Nemoj naglo zaključati koljeno u krajnjem položaju.'],
  calf:['Stani čvrsto ili sjedni stabilno, prema varijanti. Postavi prednji dio stopala na pod ili siguran oslonac.','Podigni petu stiskom lista. Kratko zastani i spusti se polako, bez odbijanja.','Težinu rasporedi preko prednjeg dijela stopala. Gležanj ne smije bježati prema unutra ili van.'],
  pushup:['Postavi dlanove ispod ili malo šire od ramena. Učvrsti trbuh i gluteuse te namjesti oslonac prema varijanti.','Spusti prsa između dlanova uz kontrolu. Odgurni se od podloge i vrati se kao jedna cjelina.','Ne dopusti da donja leđa propadnu. Laktovima daj ugodan kut prema trupu, bez širenja ravno u stranu.'],
  pike:['Postavi dlanove na pod, stopala stabilno i podigni kukove u obrnuto slovo V.','Savij laktove i kontrolirano približi vrh glave podu između ili malo ispred dlanova. Odgurni se natrag uz kukove visoko.','Ne oslanjaj težinu na glavu. Skrati opseg ako se vrat ili ramena ne mogu zadržati stabilnima.'],
  handstand:['Odaberi stabilan zid i dovoljno čistog prostora za siguran silazak. Uđi u stoj samo tehnikom koju već kontroliraš.','U osloncu ravnomjerno pritisni dlanove, podigni ramena i drži trup napet. Normalno diši pa se kontrolirano vrati na pod.','Nemoj se zadržavati kad gubiš kontrolu. Kraći oslonac s kukovima iznad ramena lakša je varijanta.'],
  superman:['Lezi potrbuške i izduži trup. Vrat neka prati kralježnicu, a ruke postavi prema varijanti.','Lagano podigni prsa ili ruke i noge, prema nazivu. Kratko zadrži ili nastavi u navedeni položaj ruku pa se vrati.','Podizanje ne mora biti visoko. Izbjegni trzaj u križima i zabacivanje glave.'],
  prone:['Lezi potrbuške, s vratom u neutralnom položaju. Postavi ruke u oblik slova iz naziva.','Pokreni lopatice i odigni ruke nekoliko centimetara od poda. Kratko zastani pa ih polako spusti.','Ramena drži dalje od ušiju. Rebra i zdjelica ostaju oslonjeni o pod.'],
  crunch:['Lezi na leđa i postavi noge prema varijanti. Podupri glavu samo koliko treba, bez povlačenja vrata.','Izdahni i približi rebra zdjelici. Kod kosog trbušnjaka zakreni prsni koš prema radnoj strani, bez trzanja.','Spuštaj lopatice polako. Ako se vrat zamara prije trbuha, smanji opseg i promijeni položaj ruku.'],
  situp:['Lezi na leđa u položaju nogu iz naziva vježbe. Učvrsti stopala ako varijanta to predviđa.','Kontrolirano podigni trup. Kod sklopke istodobno približi noge i ruke, pa ih vrati bez pada na pod.','Pokret nemoj pokretati zamahom ruku ili vrata. Skrati opseg ako gubiš kontrolu pri spuštanju.'],
  legraise:['Lezi ili sjedni prema varijanti i učvrsti trup. Kreni s nogama u rasponu u kojem su donja leđa stabilna.','Podigni ili približi noge, savijajući koljena ako je tako zadano. Vraćaj ih postupno i izdahni tijekom težeg dijela.','Stani prije nego se križa odvoje od podloge ili se zdjelica nekontrolirano pomakne.'],
  kicks:['Lezi na leđa. Podigni noge na visinu na kojoj još možeš održati donja leđa mirnima.','Izmjenjuj rad nogu prema varijanti. Kod škarica noge prolaze jedna uz drugu, a kod križnih škarica preklapaju se bočno.','Pokreti mogu biti mali. Povećaj visinu nogu ili savij koljena ako se križa odvajaju od poda.'],
  plank:['Postavi laktove ili šake ispod ramena. U bočnom planku podmetni lakat pod donje rame i stabiliziraj stopala.','Podigni kukove i učvrsti trup. Diši normalno i zadrži položaj. Ako varijanta uključuje pokret ruke ili noge, izvodi ga bez pomicanja zdjelice.','Prekini držanje prije nego propadnu kukovi ili se ramena počnu urušavati. Kraća, čista serija je dovoljna.'],
  pallof:['Namjesti traku u visini prsa prema varijanti. Postavi tijelo bočno prema točki povlačenja, tako da osjetiš otpor i prije pokreta.','Potisni šake od prsa pa ih mirno vrati. Kod varijante s hodom ili rotacijom dodaj upravo taj pokret, bez gubitka kontrole.','Zdjelica i rebra ostaju stabilni. Za obični Pallof odupri se rotaciji koju stvara traka.'],
  twist:['Stabiliziraj zdjelicu u sjedećem ili stojećem položaju prema nazivu. Učvrsti trup prije rotacije.','Okreni prsni koš kontrolirano prema jednoj strani pa drugoj. Otpor drži blizu tijela dok ne možeš ponavljati bez zamaha.','Ne guraj rotaciju u donja leđa. Kraći opseg ima prednost ako se zdjelica nekontrolirano okreće.'],
  sidebend:['Stani uspravno sa stopalima u širini kukova. Drži uteg uz jednu stranu tijela.','Kontrolirano nagni trup u stranu pa se vrati uspravno. Odradi planirana ponavljanja na obje strane.','Ne okreći prsa niti se naginji naprijed. Uteg neka prati bok.'],
  jump:['Kreni iz stabilnog položaja, uz slobodnu i ravnu podlogu. Pripremi odraz blagim savijanjem kukova i koljena.','Odgurni se od podloge u smjeru iz naziva pa doskoči meko na prednji i srednji dio stopala. Savij kukove i koljena pri doskoku.','Pričekaj da povratiš ravnotežu prije novog skoka. Smanji visinu ako doskoci postanu glasni ili se koljena skupljaju.'],
  climber:['Postavi dlanove ispod ramena i učvrsti visoki plank. Namjesti mini loop samo ako ga varijanta zahtijeva.','Naizmjence privlači koljeno prema prsima i vraćaj stopalo u plank. Ubrzaj tek kad možeš zadržati isti položaj trupa.','Ramena ostaju iznad šaka, a kukovi ne poskakuju. Za mirniju izvedbu naizmjence zakorači.'],
  burpee:['Stani na slobodnu podlogu. Spusti se i postavi dlanove ispred stopala.','Zakorači ili skoči natrag u plank, potom vrati stopala prema rukama. Ustani i, ako radiš skakačku izvedbu, doskoči meko.','Drži trbuh napet pri prijelazu na pod. Kad tempo pokvari položaj leđa, koristi korake umjesto skoka.'],
  carry:['Uhvati uteg i potpuno se uspravi prije polaska. Odaberi čist, ravan put.','Hodaj mirnim, jednakim koracima. Kod jednostranog nošenja zadrži oba ramena u istoj visini i promijeni ruku.','Ne naginji se pod težinom i ne zadržavaj dah. Kontrolirano spusti uteg prije nego oslabi hvat.'],
  power:['Za početak radi s laganim opterećenjem. Namjesti stabilan stav i uvježbaj krajnji položaj pokreta koji izvodiš.','Pokret pokreni koordiniranim opružanjem kukova i koljena. Primi uteg u položaju navedenom za varijantu pa ga kontrolirano vrati.','Prije ubrzavanja provjeri točan redoslijed na demonstraciji. Ako hvat ili položaj utega nisu pod kontrolom, vježbu radi kao sporu tehničku probu.'],
  stretch:['Namjesti položaj i drži traku niskog otpora. Kreni iz raspona u kojem možeš zadržati miran trup.','Polako odmakni ruke u smjeru istezanja. Zadrži blag osjećaj istezanja uz normalno disanje i vrati se kontrolirano.','Nemoj trzajem povlačiti traku ili pokušavati postići opseg kroz bolan položaj.']
};

const rankedMovementGroups={
  db:{
    triceps:'9 27 33 73 76', lunge:'11 44 78 82 85 95 128 131', rear:'12 30 62 109', row:'13 66 70 74',
    raise:'16 48 57 84 99', curl:'17 24 28 38 47 50 53 59 61 63 67 71 81 87 93 104 110 112',
    squat:'18 29 56', overhead:'21 39 72 75 90 91 105 114 115 124', highpull:'26', hinge:'25 41 80',
    fly:'31 60 69', press:'34 35 49 52 55 68 92 96', step:'37 132', sidebend:'40',
    power:'42 77 97 101 116 119 129 130', bridge:'43', wrist:'54 58', superman:'64',
    calf:'83 107 123', carry:'103', pullover:'102', rotation:'100', twist:'118',
    gluteKick:'125', plank:'111', legraise:'98', shrug:'121', deadlift:'122 127',
    compound:'22 32 86 88 89 94 108 113 117 120 126'
  },
  handle:{curl:'1 13',triceps:'2',fly:'3',row:'4 6',pulldown:'5 11',rear:'7',squat:'8',raise:'9 10',highpull:'12',overhead:'14',crunch:'15',compound:'16'},
  loop:{
    bandApart:'1 39 47',triceps:'2 6',curl:'3 7',row:'4 8 44 48 49 63 64',hinge:'5 26 55',pullup:'9 22 31 36 41',
    sideStep:'10',pulldown:'11 45',pushup:'12 38',gluteKick:'13',face:'14',press:'15 21 23 24 67',
    rotation:'16 25 32 34',hipSide:'17 19',twist:'18 68',stretch:'20',highpull:'27',deadlift:'28 37',
    overhead:'29',squat:'30 35',fly:'33',superman:'40',compound:'42',raise:'43',lunge:'46 62',
    pallof:'50 51 56 57 61',hipFlex:'52',legPress:'53 58',legCurl:'54 59',bridge:'60',legraise:'65',jump:'69',partnerSprint:'66'
  },
  mini:{
    row:'1',bridge:'2 5 31',sideHip:'3 13 18 32',compound:'4 23',gluteKick:'6',triceps:'7',
    raise:'9 14 16',sideStep:'10',curl:'11',squat:'12',legraise:'15 21',lunge:'17 33',
    rear:'19',crunch:'20',jump:'22',plank:'24 27',climber:'25',bandApart:'26',hipFlex:'28 30',kicks:'29'
  }
};
const namedMovementGroups={
  'Air Squats':'squat','Tricep Push Up':'pushup','Push Up on Knees':'pushup','Pike Push Up':'pike','Downward Dog Push Up':'pike',
  'Handstand Hold':'handstand','Lunge':'lunge','Walking Lunge':'lunge','Hip Thrust':'bridge','Single Leg Glute Bridge':'bridge',
  'Single Leg Kickback':'gluteKick','Superman':'superman','Superman Hold':'superman','Superman with Scaption':'superman',
  "Prone Y's":'prone',"Prone T's":'prone',"Prone I's":'prone',
  'Bicycle Crunch':'crunch','Crunches':'crunch','Leg Pull-In':'legraise','Leg Raise':'legraise','Plank':'plank',
  'Russian Twist':'twist','Scissor Crossover Kick':'kicks','Scissor Kick':'kicks','Sit Up':'situp','Flutter Kicks':'kicks',
  'Oblique Crunch':'crunch','Reverse Crunch':'legraise','Side Bridge':'plank','Jackknife Sit-Up':'situp',
  'Burpee':'burpee','Jump Squat':'jump','Mountain Climber':'climber','Tuck Jump':'jump'
};

const compoundGuides={
  db:{
    22:['Savij kukove i koljena u čučanj s bučicama u visini ramena.','Ustani pritiskom kroz stopala i potisni bučice iznad glave. Spusti ih do ramena prije sljedećeg čučnja.','Ne započinji potisak dok ti stopala i trup nisu stabilni.'],
    32:['Stani uspravno držeći bučice uz bokove.','Napravi biceps pregib, namjesti bučice u visini ramena i potisni ih iznad glave. Vrati se obrnutim redom.','Odvoji pregib od potiska. Rebra drži mirno i ne pomaži si zamahom.'],
    86:['Stani uspravno s bučicama uz bokove i dlanovima okrenutima prema sebi.','Napravi čekić pregib pa nastavi u potisak prema gore iz položaja ispred ramena. Vrati bučice do ramena pa uz bokove.','Održi neutralan hvat i ne zabacuj trup tijekom prijelaza.'],
    88:['Drži bučice ispred bedara, s blago savijenim koljenima.','Gurni kukove unatrag u RDL. U stabilnom pretklonu povuci bučice prema rebrima, spusti ruke pa se uspravi.','Ne uspravljaj trup dok veslaš. Ako ne možeš mirno zastati u pretklonu, smanji težinu.'],
    89:['Stani s bučicama ispred bedara i omekšaj koljena.','Napravi rumunjsko mrtvo dizanje. Kad se potpuno uspraviš, podigni i spusti ramena pa ponovi pokret kukova.','Razdvoji pregib kukova i podizanje ramena. Laktovi ostaju ravni.'],
    94:['Stani s bučicama uz tijelo i stabilnim stopalima.','Napravi rumunjsko mrtvo dizanje. Na vrhu podigni pete stiskom listova i spusti ih prije sljedećeg spuštanja utega.','Ne radi podizanje na prste u pretklonu. Zadrži ravnotežu prije svake faze.'],
    108:['Stani s bučicama ispred bedara, uz mekana koljena.','Prvo izvedi rumunjsko mrtvo dizanje. Pri uspravljanju prijeđi u povlačenje laktova naviše, s bučicama blizu tijela.','Ne povlači laktove više nego što ramena ugodno dopuštaju. Prijelaz prvo uvježbaj bez opterećenja.'],
    113:['Sjedni uspravno i drži bučice uz bokove neutralnim hvatom.','Savij laktove u čekić pregib, nastavi u potisak iz položaja ispred ramena i spuštaj se obrnutim redom.','Stopala ostaju na podu, a rebra mirna. Ne koristi naslon kao polugu za izvijanje leđa.'],
    117:['Stani u stabilan stav s vrlo laganim bučicama, šakama približno u visini prsa.','Naizmjence potiskuj šake ravno naprijed. Vrati svaku ruku pod kontrolom prije sljedećeg pokreta.','Nemoj snažno zaključavati lakat ili izvoditi brze udarce s teškim bučicama.'],
    120:['Drži jednu bučicu objema rukama ispred prsa. Učvrsti stopala i ramena.','Provedi bučicu u krug oko glave i vrati je ispred prsa. Zatim izvedi kontrolirani bočni pregib prema varijanti.','Koristi mali krug i malu težinu. Rebra zadrži mirno dok uteg prolazi iza glave.'],
    126:['Stani stabilno držeći bučice ispred tijela.','Podigni pete uz ravnomjeran pritisak stopala i koordiniraj povlačenje laktova prema gore prema demonstraciji. Kontrolirano spusti utege i pete.','Visinu povlačenja prilagodi ramenima. Prije spajanja vježbi provjeri ravnotežu pri samom podizanju na prste.']
  },
  handle:{16:['Stani na sredinu trake, s ručkama u visini ramena i napetom trakom.','Napravi čučanj, ustani i tek tada potisni ručke iznad glave. Vrati ručke do ramena prije novog čučnja.','Provjeri da traka čvrsto leži pod stopalima i da ne izvijaš križa na vrhu.']},
  loop:{42:['Stani na sredinu duge trake i namjesti drugi kraj u visini ramena.','Spusti se u čučanj, uspravi se pa potisni ruke prema gore. Vrati ih do ramena prije novog čučnja.','Ne provlači traku tako da može skliznuti prema licu. Učvrsti stopala prije potiska.']},
  mini:{
    4:['Namjesti mini traku prema demonstraciji. Stani na radnu nogu i učvrsti zdjelicu.','Pregni se u kuku na jednoj nozi. U stabilnom pretklonu povuci ruke prema rebrima, vrati ih pa se uspravi.','Prvo uvježbaj ravnotežu bez veslanja i bez trake. Ne rotiraj zdjelicu pri povlačenju.'],
    23:['Stani s trakom namještenom prema demonstraciji i učvrsti stopala.','Napravi iskorak i vrati se u ravnotežu na radnoj nozi. Iz kuka potisni drugu nogu unatrag pa je kontrolirano vrati.','Odvoji iskorak od potiska noge. Dopusti samo onoliko visine koliko možeš bez izvijanja križa.']
  }
};

const existingMovementGroups=[
  'curl','press','row','squat','hinge','overhead','triceps','legraise','raise',
  'press','pushup','fly','curl','curl','triceps','kickback','lunge','bridge','calf',
  'rear','row','raise','plank','plank','lunge','bandApart','shrug'
];
const homeMovementGroups=['curl','curl','row','hinge','pushup','bridge','raise','press','pallof','face'];
const specificCues={
  'Goblet čučanj':'Cijelo stopalo zadrži na podu. Izdahni dok se uspravljaš iz donjeg položaja, s bučicom i dalje blizu prsa.',
  'Sjedeći potisak iznad glave':'U početnom položaju podlaktice drži približno okomito. Bučice spuštaj do visine ramena u kojoj još možeš zadržati mirne lopatice.',
  'Slijeganje ramenima':'Na vrhu zastani trenutak pa osjeti kako se lopatice spuštaju. Drži glavu mirno i pogled usmjeri ravno naprijed.',
  'Seated Tricep Press':'Sjedni uspravno i drži jednu bučicu objema rukama iznad glave. Spuštaj je iza glave savijanjem laktova.',
  'Dumbbell Shoulder Raise':'Za standardnu izvedbu iz ove skupine podigni bučice blago prema naprijed, u ravnini lopatica. Za točan kut varijante pogledaj demonstraciju.',
  'Dumbbell Back Fly':'U pretklonu drži bučice ispod ramena. Širi nadlaktice strano i blago unatrag s gotovo istim kutom u laktu.',
  'Dumbbell Squeeze Press':'Drži bučice jednu uz drugu iznad sredine prsa. Pritisak između njih zadrži i dok spuštaš i dok potiskuješ.',
  'Waiter Curls':'Pridrži jednu bučicu okomito objema rukama ispod gornje glave utega. Spusti težinu ako ju ne možeš držati stabilno.',
  'Iron Cross':'Iz položaja s rukama raširenima u visini ramena spuštaj se u plići čučanj dok se ruke približavaju ispred tijela. Ustani i opet raširi ruke.',
  'Around the Worlds':'Na ravnoj klupi vodi bučice širokim lukom od razine kukova prema području iznad glave, uz lagano savijene laktove. Kreni s vrlo laganim utezima.',
  'Dumbbell No Money Curls':'Laktove zadrži uz bokove, a podlaktice i dlanove usmjeri blago prema van. Savij laktove bez gubitka toga kuta.',
  'Renegade Row':'Postavi dlanove na stabilne bučice u visokom planku i raširi stopala. Povuci jednu bučicu prema boku dok druga strana nosi oslonac.',
  'Bird Dog Rows':'U osloncu na klupi stabiliziraj koljeno i suprotnu šaku. Ispruži slobodnu nogu i slobodnom rukom veslaj bez zakretanja zdjelice.',
  'Tate Press':'Lezi na klupu. S laktovima koji gledaju prema van savij ih i približi glave bučica sredini prsa, zatim ispruži ruke.',
  'Dumbbell Good Morning':'Laganu bučicu drži uz gornji dio prsa ili u položaju koji prikazuje demonstracija. Pokret počinje pomicanjem kukova unatrag.',
  'Dumbbell Curtsy Lunge':'Zakorači dijagonalno iza prednje noge, ali ne prelazi toliko široko da se prednje koljeno uvije prema unutra.',
  'Dumbbell Larson Press':'Na ravnoj klupi drži noge podignute bez oslonca stopala. Uz iste linije potiska kao na klupi kreni nešto lakše jer nemaš oslonac nogu.',
  'Incline Svend Press':'Postavi klupu pod nagibom. Drži opterećenje stisnuto između dlanova iznad prsa i odmiči ga od prsa bez gubitka stiska.',
  'Leg Raise With Dumbbell Pull Over':'Dok noge spuštaš, kontrolirano vodi uteg unatrag u pullover. Uskladi povratak nogu i utega samo u rasponu u kojem križa ostaju mirna.',
  'Dumbbell Hanging Lateral Raise':'Slobodnom rukom uhvati stabilan bočni oslonac i blago se odmakni u stranu. Drugom rukom podigni bučicu u stranu bez njihanja.',
  'Dumbbell Cuban Shoulder Rotations':'Na početku postavi nadlaktice strano, a laktove savij oko 90°. Okreni podlaktice naviše i vrati ih uz isti položaj nadlaktica.',
  'Plank With Dumbbell Pull Through':'Raširi stopala u visokom planku. Suprotnom rukom povuci bučicu ispod trupa na drugu stranu uz što manje rotacije zdjelice.',
  'Dumbbell V-Sit Cross Jab':'Sjedni u stabilan V-položaj i potiskuj laganu bučicu prema suprotnoj strani. Možeš osloniti pete ako se leđa zaobljuju.',
  'Dumbbell Calf Raise to Shrug':'Stani s bučicama uz bokove. Podigni pete i ramena, zatim kontrolirano spusti ramena i pete prije novog ponavljanja.',
  'Dumbbell Kneel to Stand':'Klekni na mekanu podlogu. Prebaci jednu nogu naprijed, ustani preko tog stopala i vrati se obrnutim redom. Izmjenjuj vodeću nogu.',
  'Dumbbell Overhead Kneel to Stand':'Drži lagano opterećenje iznad glave. Iz kleka postavi jedno stopalo naprijed, ustani, pa se vrati obrnutim redom. Uteg drži iznad trupa.',
  'Dumbbell Fire Hydrant Circle':'Na sve četiri vodi savijenu radnu nogu kroz mali krug iz kuka. Način sigurnog držanja opterećenja provjeri u demonstraciji prije korištenja bučice.',
  'Step Up to Deficit Reverse Lunge':'Popni se radnom nogom na platformu, potom drugom nogom zakorači unatrag niže od platforme. Prednje stopalo ostaje stabilno prije povratka.',
  'Loop Band Single Arm Archer Pull':'Jednu ruku ispruži u smjeru povlačenja. Drugom povuci traku kao tetivu luka prema boku lica, uz stabilan trup.',
  'Loop Band Superman Press':'Lezi potrbuške i drži traku lagano napetom. Iz položaja s rukama uz ramena ispruži ruke naprijed, bez podizanja rebara.',
  'Loop Band Plank Row':'Iz visokog planka povuci traku prema rebrima jednom rukom. Stopala raširi toliko da možeš održati stabilnu zdjelicu.',
  'Loop Band Side Plank Row':'Bočnim plankom okreni se prema točki povlačenja. Gornjom rukom vuci traku prema rebrima uz miran donji kuk.',
  'Partner Banded Reverse Leg Raise':'Partner kontrolira otpor trake. U obrnutom podizanju nogu drži zdjelicu stabilnom i dogovorite signal za prestanak prije početka.',
  'Partner Standing Chest Press':'Partner drži traku iza tebe. Potisni šake naprijed u visini prsa dok partner održava jednaku napetost.',
  'Partner Pallof Twist':'Stani bočno od partnera koji drži kraj trake. Odmakni ruke od prsa i zakreni gornji dio trupa uz ravnu zdjelicu.',
  'Partner Band Jump':'Partner daje predvidljiv otpor i pušta ga samo prema dogovoru. Vježbaj lagan odraz i stabilan doskok prije dodavanja otpora.',
  'Reverse Lunge With 1/2 Kneeling Pallof Press':'Spusti se u iskorak unatrag do poluklečećeg položaja. U tom položaju potisni traku od prsa, vrati ruke pa ustani.',
  'Mini Loop Band Side-Lying Clam':'Lezi na bok sa savijenim koljenima i trakom iznad njih. Držeći stopala zajedno otvori gornje koljeno bez kotrljanja zdjelice.',
  'Mini Loop Band Around the World Plank':'U visokom planku okruži oslonac malim koracima prema demonstraciji. Održavaj ravnu zdjelicu dok prebacuješ težinu.',
  'Mini Loop Band Overhead Fly':'Namjesti kratku traku prema demonstraciji i izvedi širenje ruku iznad glave. Rebra ne podiži radi većeg opsega.',
  'Mini Loop Band Scapular Retraction':'Ispruži ruke ispred sebe uz laganu napetost trake. Približi lopatice jednu drugoj, a laktove zadrži gotovo u istom položaju.',
  'Banded Glute Bridge with Alternating Leg Raise':'Na vrhu mosta prenesi težinu na jedno stopalo i odigni drugo. Vrati ga pa promijeni stranu bez spuštanja zdjelice.',
  'Downward Dog Push Up':'Iz podignutih kukova savij laktove i provedi prsa nisko između dlanova, pa se kontrolirano vrati u početni položaj prema demonstraciji.',
  'Reverse Crunch':'Kreni s koljenima savijenima iznad kukova. Privuci koljena prema prsima i tek na kraju malo zarolaj zdjelicu od poda.',
  'Bicycle Crunch':'Približi jedno koljeno i zakreni mu suprotno rame. Istodobno ispruži drugu nogu samo dok su križa mirna.',
  'Tuck Jump':'Iz skoka privuci koljena tek nakon što se odraziš od poda. Ispruži noge na vrijeme za mekan doskok.',
  'Biceps pregib 21s':'U jednoj seriji odradi 7 ponavljanja od dna do polovice, 7 od polovice do vrha i 7 punih ponavljanja. Prijelaze izvedi bez odmora ako tehnika ostaje uredna.'
};

const variantCues=[
  [/\bnegative\b/i,'Kod negativne izvedbe fokus je na kontroliranom spuštanju; do početnog položaja dođi sigurnim osloncem.'],
  [/\bdecline\b/i,'Namjesti negativni nagib i siguran oslonac nogu. Podesi klupu prije nego što uzmeš utege.'],
  [/\bincline\b/i,'Kut potiska ili podizanja prati nagib klupe. Ako je riječ o stojećoj izvedbi, ruke vodi ukoso gore.'],
  [/\bpreacher\b/i,'Nadlaktice osloni na kosu podlogu za pregib. Na dnu ostavi blago savijene laktove, bez odskoka.'],
  [/\bhammer\b/i,'U čekić hvatu dlanovi gledaju jedan prema drugom, s palcima prema gore.'],
  [/\bpalms.up\b|\bunderhand\b|\bchin up\b/i,'Koristi pothvat: dlanovi su okrenuti prema gore ili prema sebi, ovisno o položaju tijela.'],
  [/\bpalms.down\b|\breverse (?:dumbbell )?curl\b/i,'Koristi nathvat: dlanovi su okrenuti prema podu pri vodoravnim podlakticama.'],
  [/\bseated\b/i,'Sjedni stabilno i pritisni oba stopala u pod ako položaj vježbe to dopušta.'],
  [/\bsingle arm\b|\bone.arm\b/i,'Odradi radnom rukom pa promijeni stranu. Slobodna ruka pomaže samo u ravnoteži.'],
  [/\bsingle leg\b|\bone.leg\b/i,'Zadrži stabilnu zdjelicu na radnoj nozi. Ponovi jednak broj ponavljanja na drugoj nozi.'],
  [/\balternating\b/i,'Izmjenjuj strane. Dovrši kontrolirani povratak prve strane prije rada drugom.'],
  [/\bpause\b|\bpulse\b/i,'Zadrži kratku pauzu ili izvedi mali puls na mjestu prikazanom u demonstraciji, bez opuštanja otpora.'],
  [/\bwalking lunge\b/i,'Nakon svakog iskoraka nastavi korakom naprijed, naizmjence lijevom i desnom nogom.'],
  [/\bdeficit\b/i,'Koristi čvrstu, nisku platformu. Spuštaj stražnje stopalo na nižu podlogu samo unutar stabilnog raspona.'],
  [/\bbulgarian\b/i,'Stražnje stopalo podigni na stabilan oslonac. Prednja noga nosi većinu opterećenja.'],
  [/\boverhead.*lunge\b/i,'Drži opterećenje iznad ramena dok izvodiš iskorak. Ako trup odlazi u stranu, prvo napravi iskorak bez potiska.'],
  [/\bsumo\b/i,'Postavi stopala šire od ramena i prste blago prema van. Koljena prate njihov smjer.'],
  [/\bon knees\b|\bkneeling\b/i,'Namjesti koljena na stabilnu, po potrebi mekanu podlogu. Provjeri položaj trake prije nego je opteretiš.'],
  [/\bhold\b/i,'Zadrži položaj uz redovito disanje. Mjeri vrijeme dok možeš zadržati isti položaj tijela.'],
  [/\bhang (?:power )?(?:clean|snatch)\b/i,'Kreni s utezima u visu, blizu bedara, bez spuštanja na pod prije svakog ponavljanja.'],
  [/\bsnatch\b/i,'Uteg vodi blizu tijela do stabilnog položaja iznad glave. Prvo provjeri prijelaz i kontrolirano spuštanje na demonstraciji.'],
  [/\bclean\b/i,'Uteg prihvati u području ramena. Kod varijante s jerkom slijedi dodatni potisak iz ramena iznad glave.']
];

function rankedFamily(entry){
  return Object.entries(rankedMovementGroups[entry.group]??{}).find(([,ranks])=>ranks.split(' ').includes(String(entry.rank)))?.[0];
}
function exerciseMovementFamily(id){
  const row=extraExercises[id-9];
  const homeIndex=id-27-importedExercises.length;
  return existingMovementGroups[id]??homeMovementGroups[homeIndex]??rankedFamily(row??{})??namedMovementGroups[row?.original??moves[id][0]];
}
function detailedExerciseGuide(id){
  const [name,,description]=moves[id];
  const row=extraExercises[id-9];
  if(row?.guide)return ['Početni položaj','Kako izvesti','Na što pripaziti'].map((label,i)=>[label,row.guide[i]]);
  const original=row?.original??name;
  const family=exerciseMovementFamily(id);
  const special=compoundGuides[row?.group]?.[row?.rank];
  const partner=family==='partnerSprint'?['Dogovori smjer, signal za kraj i lagan početni otpor s partnerom. Započni na ravnoj stazi bez prepreka.','Ubrzavaj postupno dok partner održava predvidljivo povlačenje. Uspori zajedno s partnerom prije zaustavljanja.','Partner ne smije iznenada otpustiti traku. Nakon zaustavljanja prvo opusti napetost i tek tada iziđi iz trake.']:null;
  const template=special??partner??movementGuides[family];
  if(!template)throw Error('Nedostaje opis vježbe: '+original);
  const [setup,steps,check]=template;
  const brief=description.trim();
  const supplied=brief.match(/[^.!?]+[.!?]?/g)?.map(sentence=>sentence.trim())??[];
  const authored=supplied.length>=2&&!/^(Biceps pregib 21s|Sklek s rukama)/.test(name);
  const technique=specificCues[original]??variantCues.find(([pattern])=>pattern.test(original))?.[1];
  const anchor=row?.requires?.includes('anchor')?' Za ovu varijantu koristi sigurno sidrište i prije serije provjeri traku laganim probnim povlačenjem.':'';
  return [
    ['Početni položaj',(authored?supplied[0]:setup)+anchor],
    ['Kako izvesti',authored?supplied.slice(1).join(' '):brief||steps],
    ['Na što pripaziti',check],
    ...(technique&&!brief.includes(technique)?[['Posebnost varijante',technique]]:[])
  ];
}
