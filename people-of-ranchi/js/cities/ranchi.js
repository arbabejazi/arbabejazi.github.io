// Ranchi: places, roads, people and jobs.
// To put real people in, edit PEOPLE. Distances are metres in the game world, which is
// squeezed to roughly a fifth of the real city so that everything is a short ride away.

export const WORLD = 1600;            // playable half-size
export const RAIL_Z = 190;            // the railway line runs east-west here

export const NODES = {
  A:[200,-330], K:[190,-470], L:[430,-470], KT:[600,-250], AE:[400,-310],
  SJ:[215,-60], S0:[212,-140], OB1:[220,60], OB2:[225,325], DO:[215,440], HN:[190,585], AP:[170,690],
  BC:[-60,580], DH:[-450,650], JG:[-590,680], J2:[-600,860], ST:[-740,950], S2:[-745,1230],
  N1:[70,-330], KG:[-45,-330], K2:[-38,-450], RR:[-50,-565], RW:[-420,-570], RW2:[-680,-500], R16:[-900,-420],
  LS:[60,-128], H0:[-110,-130], HA:[-150,60], H2:[-215,200], AG:[-260,330], H3:[-350,500],
  W1:[-400,-160], W2:[-760,-150], R15:[-1100,-60],
  D2:[0,405], D3:[480,420], R6:[850,400],
  KK1:[-90,-750], KK2:[-70,-930], R1:[-60,-1300],
  M1:[410,-585], M2:[330,-690], M3:[345,-820], M4:[320,-1010], R2:[380,-1240],
  B1:[590,-560], B2:[650,-740], B3:[690,-950], R3:[760,-1090],
  P1:[800,-340], R45:[960,-450], P3:[1050,-600], P4:[1118,-706],
  T1:[690,0], T3:[960,690], T4:[1000,745],
  SR1:[330,62], SR2:[420,66], SR3:[560,10],
  R4:[900,-760], R5:[1010,-50], R7:[900,1060], R8:[500,1190], R9:[0,1210], R10:[-420,1230],
  R11:[-1080,1240], R12:[-1360,1060], R13:[-1440,700], R14:[-1250,340], AW:[-640,300],
  R17:[-740,-900], R18:[-600,-1310]
};
export const ROADS = [
  {name:'Main Road', w:15, ids:['K','A','S0','SJ','OB1','OB2','DO','HN','AP']},
  {name:'Circular Road', w:12, ids:['K','L']},
  {name:'Lalpur–Kantatoli Road', w:12, ids:['L','KT']},
  {name:'Old Hazaribagh Road', w:11, ids:['A','AE','KT']},
  {name:'Lake Road', w:10, ids:['A','N1','KG']},
  {name:'Kishoreganj Road', w:11, ids:['RR','K2','KG','H0']},
  {name:'Harmu Road', w:13, ids:['H0','HA','H2','AG','H3','DH']},
  {name:'Upper Bazar Road', w:10, ids:['S0','LS','H0']},
  {name:'Ratu Road', w:13, ids:['K','RR','RW','RW2','R16']},
  {name:'Pandra Road', w:10, ids:['H0','W1','W2','R15']},
  {name:'ITI Road', w:9, ids:['W1','RW']},
  {name:'Kanke Road', w:13, ids:['RR','KK1','KK2','R1']},
  {name:'Morabadi Road', w:11, ids:['L','M1','M2','M3','M4','R2']},
  {name:'Bariatu Road', w:12, ids:['L','B1','B2','B3','R3']},
  {name:'Purulia Road', w:12, ids:['KT','P1','R45','P3','P4']},
  {name:'Tata Road', w:13, ids:['KT','T1','R6','T3','T4']},
  {name:'Station Road', w:11, ids:['OB1','SR1','SR2','SR3','KT']},
  {name:'Argora Road', w:10, ids:['AG','D2','DO']},
  {name:'Namkum Road', w:10, ids:['DO','D3','R6']},
  {name:'Birsa Chowk Road', w:13, ids:['HN','BC','DH','JG']},
  {name:'Stadium Road', w:12, ids:['JG','J2','ST','S2','R10']},
  {name:'HEC Road', w:10, ids:['AG','AW','R14']},
  {name:'Ring Road', w:15, loop:true, ids:['R1','R2','R3','R4','R45','R5','R6','R7','R8','R9','R10','R11','R12','R13','R14','R15','R16','R17','R18']},
];

// h: hill height, r: hill radius, r0: flat top. keep: radius kept clear of generated buildings.
export const HILLS = [
  {id:'pahari', x:-210,z:-425, r:128, r0:26, h:62},
  {id:'tagore', x:480,z:-915, r:100, r0:20, h:40},
  {id:'rock',   x:-190,z:-985, r:80, r0:26, h:20},
  {id:'jagan',  x:-735,z:775, r:105, r0:30, h:30},
];
export const LAKES = [
  {id:'ranchi', name:'Ranchi Lake', x:62,z:-230, rx:84,rz:62, y:1.2, p:4},
  {id:'kanke',  name:'Kanke Dam', x:-370,z:-1110, rx:190,rz:125, y:0.4, p:2.2},
  {id:'dhurwa', name:'Dhurwa Dam', x:-1210,z:690, rx:165,rz:225, y:0, p:2.2},
  {id:'sun',    name:'Sun Temple pond', x:1085,z:835, rx:38,rz:30, y:2, p:4},
];
export const FLATS = [   // levelled ground
  {x:230,z:850, rx:560,rz:135, y:2, f:60},
  {x:-900,z:1020, rx:135,rz:135, y:1, f:50},
  {x:430,z:-690, rx:75,rz:60, y:3, f:30},
  {x:1015,z:825, rx:75,rz:70, y:3, f:40},
  {x:-560,z:460, rx:100,rz:85, y:2, f:40},
];
export const URBAN = [ // x,z,r,density
  [170,-250,430,1],[-190,60,330,.8],[250,430,300,.85],[-430,-400,330,.75],[590,-650,300,.8],
  [650,-160,300,.75],[-330,600,250,.5],[-80,-700,220,.6],[180,610,150,.7],[820,330,190,.4],[-900,-300,190,.35],[330,-760,200,.6]
];
export const FALLS = {x:1235,z:-832, dx:.707,dz:-.707, h:50};

export const PLACES = [
  {id:'pahari', name:'Pahari Mandir', hi:'पहाड़ी मंदिर', x:-98,z:-425, at:[-210,-425], keep:0, note:'A Shiva temple on Ranchi Hill, about 350 feet above the city and 468 steps up. The flagpole beside it is 293 feet tall.'},
  {id:'lake', name:'Ranchi Lake', hi:'बड़ा तालाब', x:62,z:-306, at:[62,-230], note:'The old lake at the foot of the hill, dug in 1842, with a statue of Swami Vivekananda on the island.'},
  {id:'chowk', name:'Albert Ekka Chowk', hi:'अल्बर्ट एक्का चौक', x:182,z:-318, at:[200,-330], note:'The centre of town, still called Firayalal by everyone who grew up here.'},
  {id:'church', name:'GEL Church', hi:'जीईएल चर्च', x:252,z:-205, at:[290,-205], keep:42, note:'A Gothic church on Main Road, built in 1855.'},
  {id:'station', name:'Ranchi Junction', hi:'राँची जंक्शन', x:420,z:84, at:[420,128], keep:75, note:'The main railway station. Stand on the platform and a train will come.'},
  {id:'mall', name:'Nucleus Mall', hi:'न्यूक्लियस मॉल', x:480,z:-452, at:[492,-425], keep:38, note:'Glass, escalators and half of Lalpur on a Saturday evening.'},
  {id:'park', name:'Birsa Munda Memorial Park', hi:'बिरसा मुंडा स्मृति पार्क', x:300,z:-500, at:[300,-545], keep:46, note:'A park and memorial on the site of the old jail where Birsa Munda was held.'},
  {id:'moraba', name:'Morabadi Ground', hi:'मोराबादी मैदान', x:356,z:-690, at:[430,-690], keep:70, note:'Melas, morning walkers, football and a haat with drums.'},
  {id:'tagore', name:'Tagore Hill', hi:'टैगोर हिल', x:368,z:-870, at:[480,-915], note:'About 300 feet high. Jyotirindranath Tagore kept an ashram here.'},
  {id:'rock', name:'Rock Garden', hi:'रॉक गार्डन', x:-90,z:-985, at:[-190,-985], note:'Paths and sculptures cut from the rock of Gonda Hill, looking over Kanke Dam.'},
  {id:'kanke', name:'Kanke Dam', hi:'कांके डैम', x:-210,z:-1072, at:[-370,-1110], note:'Water for the city, boats for everyone else.'},
  {id:'airport', name:'Birsa Munda Airport', hi:'बिरसा मुंडा हवाई अड्डा', x:170,z:712, at:[170,755], keep:0, note:'A helicopter is parked on the apron. Nobody has asked for it back.'},
  {id:'hec', name:'HEC Works', hi:'एचईसी', x:-440,z:480, at:[-560,460], keep:105, note:'The heavy engineering plant that built a township around itself.'},
  {id:'jagan', name:'Jagannath Temple', hi:'जगन्नाथ मंदिर', x:-628,z:760, at:[-735,775], note:'Completed in 1691 on a hillock at Jagannathpur, and home to the Rath Yatra each year.'},
  {id:'stadium', name:'JSCA Stadium', hi:'जेएससीए स्टेडियम', x:-778,z:975, at:[-900,1020], keep:140, note:'International cricket came here in January 2013. Someone will bowl to you if you ask.'},
  {id:'dhurwa', name:'Dhurwa Dam', hi:'धुर्वा डैम', x:-1180,z:452, at:[-1210,690], note:'The place to watch the sun go down.'},
  {id:'sun', name:'Sun Temple', hi:'सूर्य मंदिर', x:1010,z:770, at:[1010,835], keep:62, note:'A stone chariot with 18 wheels and seven horses. The real one is about 40 km out, near Bundu.'},
  {id:'falls', name:'Hundru Falls', hi:'हुंडरू जलप्रपात', x:1126,z:-722, at:[1235,-832], keep:0, note:'The Subarnarekha drops 98 metres. The real one is about 45 km from town.'},
];

// Invented residents. Swap in real ones here (with their permission).
export const PEOPLE = [
  {n:'Vikram Mahto', job:'Auto driver, map nerd', x:214,z:-308, look:'khaki', m:'auto', say:['Johar! This auto knows every shortcut from Firayalal to Doranda.','My back is gone today. Drive my shift for me?']},
  {n:'Zoya Ansari', job:'Founder, sal-leaf plates', x:418,z:-452, look:'kurtaRed', m:'tiffin', say:['We press plates out of sal leaves. No plastic, no guilt.','Four tiffins are late and my rider has vanished. Help?']},
  {n:'Arjun Toppo', job:'Motorcycle mechanic', x:236,z:424, look:'mechanic', m:'race', say:['I tuned that bike by ear. Hear it? Neither does the police.','Doranda to the ring road and back. Beat my time.']},
  {n:'Neha Munda', job:'Hydrologist', x:-205,z:-1078, look:'blue', m:'boat', say:['I count the litres so the taps in Kanke keep running.','My sensor buoys need a visit. Take the boat, touch each one.']},
  {n:'Farah Naaz', job:'Pilot and aerial surveyor', x:62,z:772, look:'pilot', m:'heli', say:['From up there the whole plateau looks like a wrinkled green shawl.','Fly my survey line to Hundru. Go through every ring.']},
  {n:'Manish Horo', job:'Pitch curator', x:-812,z:978, look:'white', m:'bat', say:['Red soil, slow bounce. This pitch has moods.','Six balls. Show me what you have.']},
  {n:'Deepak Lakra', job:'Trail runner', x:-84,z:-418, look:'runner', m:'climb', say:['468 steps in real life. I do them before chai.','Bottom to top, against my clock. Ring the bell when you get there.']},
  {n:'Pooja Oraon', job:'Mandar player, sound engineer', x:404,z:-672, look:'saree', m:'drum', say:['The mandar has two voices. One for the feet, one for the chest.','Keep the beat for the dancers. Listen first.']},
  {n:'Anjali Kerketta', job:'Sohrai mural artist', x:-150,z:-968, look:'saree2', say:['Red from laterite, white from kaolin, black from manganese. The hill gives me my paint box.','Look for painted walls on the village roads. Some are mine.']},
  {n:'Rohit Sinha', job:'App developer', x:470,z:-448, look:'hoodie', say:['I left for Bengaluru, then came back for the weather. Best commit I ever made.','Open the map with M. I may have put it in my own app.']},
  {n:'Ismail Khan', job:'Tea stall owner', x:160,z:-300, look:'kurta', say:['One cutting chai, and I will tell you who is getting married.','Palash flowers are hidden around the city. Twenty of them. Bring me the count.']},
  {n:'Sushma Tirkey', job:'Hockey coach', x:470,z:-655, look:'track', say:['Bare feet, red dust, a stick cut from a tree. That is how we all started.','My girls run Tagore Hill twice before breakfast.']},
];

export const LOOKS = {
  palash:{top:'#e2541b',bot:'#26303f',shoe:'#eee'}, sal:{top:'#2f6b45',bot:'#c9b58f',shoe:'#5a3a22'}, midnight:{top:'#20263c',bot:'#14161d',shoe:'#d8d8d8'},
  kurta:{top:'#f1ead9',bot:'#f7f3e8',shoe:'#6b4526',kind:'kurta'}, kurtaRed:{top:'#a3202c',bot:'#f0e2c8',shoe:'#6b4526',kind:'kurta',f:1},
  saree:{top:'#f6f1e6',bot:'#f6f1e6',edge:'#c3161f',blouse:'#c3161f',kind:'saree',f:1}, saree2:{top:'#d9902f',bot:'#d9902f',edge:'#6b1230',blouse:'#6b1230',kind:'saree',f:1},
  saree3:{top:'#1f7f86',bot:'#1f7f86',edge:'#e9c04a',blouse:'#7a2050',kind:'saree',f:1}, saree4:{top:'#b83a76',bot:'#b83a76',edge:'#f0d060',blouse:'#33306b',kind:'saree',f:1},
  khaki:{top:'#b99a62',bot:'#5b4a30',shoe:'#2b1d12'}, mechanic:{top:'#3c5a7a',bot:'#2c3f55',shoe:'#1c1c1c'}, blue:{top:'#3f78b5',bot:'#28324a',shoe:'#eee',f:1},
  pilot:{top:'#f4f4f4',bot:'#1c2438',shoe:'#111',f:1,cap:'#1c2438'}, white:{top:'#f7f7f2',bot:'#f7f7f2',shoe:'#fff',cap:'#1f4f8f'}, runner:{top:'#f0c02c',bot:'#1a1a1a',shoe:'#ff4a2a',short:1},
  hoodie:{top:'#596069',bot:'#2b3a55',shoe:'#f2f2f2'}, track:{top:'#1d6b52',bot:'#1d2b2b',shoe:'#fff',f:1}, tee:{top:'#7b4b94',bot:'#39465c',shoe:'#ddd'}, check:{top:'#8fa6b5',bot:'#4a4338',shoe:'#3a2a1c'},
  school:{top:'#dfe8f2',bot:'#2a3c66',shoe:'#111'}, dancer:{top:'#fffaf0',bot:'#fffaf0',edge:'#d0131c',blouse:'#d0131c',kind:'saree',f:1}, drummer:{top:'#fff',bot:'#fff',shoe:'#7a4a2a',kind:'kurta',turban:'#d0131c'},
  police:{top:'#c2a878',bot:'#8a734a',shoe:'#111',cap:'#8a1f1f'}
};
export const OUTFITS = ['palash','sal','midnight','kurta','kurtaRed','runner','hoodie','blue','saree','saree3'];

export const MISSIONS = {
  auto:{t:'Vikram’s auto shift', d:'Pick up three passengers and drop them before the timer runs out.', pay:450, ride:'auto', at:[222,-300], yaw:Math.PI, color:'#f0b81c',
    fares:[['station','lake','I have a train to miss. No wait, I just got off it. Bada Talab!',0,-14],['church','moraba','Morabadi, bhaiya. The haat closes at sunset.',4,3],['mall','pahari','Pahari Mandir gate. Slowly over the bumps, please.',4,3]], bye:'Keep the change, bhaiya.', win:'Three fares, no complaints.'},
  tiffin:{t:'Four hot tiffins', d:'Four stops across town while the litti is still hot.', pay:380, ride:'scooter', at:[424,-456], yaw:Math.PI/2+1.2, color:'#c3161f', time:210, thanks:['Hot! You are a saint.','Chutney too? Marry me.','Just in time.'], win:'Every tiffin still steaming.',
    stops:[[182,-318,'Firayalal'],[62,-306,'Ranchi Lake'],[215,-40,'Sujata Chowk'],[420,80,'Ranchi Junction']]},
  race:{t:'Doranda sprint', d:'Hit every gate. Gold is under 100 seconds.', pay:600, ride:'bike', at:[222,446], yaw:1.4, color:'#7a1418', medal:[100,130,170],
    gates:['D3','R6','R5','R45','P1','KT','SR3','SR2','OB1','OB2','DO']},
  boat:{t:'Kanke buoys', d:'Touch all eight buoys by boat.', pay:350, ride:'boat', at:[-215,-1088], yaw:-1.7, color:'#e2571c', time:150, win:'All eight buoys checked.',
    pts:[[-260,-1120],[-310,-1060],[-370,-1040],[-440,-1070],[-500,-1120],[-430,-1180],[-350,-1190],[-270,-1160]]},
  heli:{t:'Survey line to Hundru', d:'Fly through every ring, ending at the falls.', pay:900, ride:'heli', at:[70,790], yaw:2.8, color:'#e9e4da', time:260, win:'Survey line flown, falls and all.',
    pts:[[170,560,45],[215,190,50],[200,-330,60],[-210,-425,135],[120,-700,95],[480,-915,80],[800,-900,75],[1050,-760,70],[1170,-767,45]]},
  bat:{t:'Six balls at JSCA', d:'Press Space as the ball reaches you. Twenty runs wins.', pay:500},
  climb:{t:'Race to the bell', d:'Run from the gate to the top of Pahari.', pay:300, time:40, at:[-84,-425], yaw:-Math.PI/2, obj:'Up the steps to the bell', win:'You rang the bell with'},
  drum:{t:'Keep the beat', d:'Press Space when the ring closes on the drum.', pay:300, win:'The dancers approve.', lose:'Pooja says: count with your feet.'},
};
export const FLOWERS = [[-205,-405],[40,-306],[150,-128],[290,-160],[470,140],[330,-560],[500,-900],[-215,-975],[-60,-1180],[-560,-1180],[-900,-400],[-430,-190],[-190,110],[0,420],[-700,790],[-868,1052],[-1090,430],[960,860],[1115,-690],[640,-40]];
export const CLEAR=[[210,-296],[218,-300],[226,436],[222,-292],[466,-463],[360,-672],[90,704],[-612,742],[-770,985],[1000,764],[330,50],[-88,-436],[-140,70],[600,-236],[560,-262],[158,-304],[232,-318],[228,-160],[232,410],[-68,566],[-130,-120],[414,-436],[-240,316]];
export const AREAS = [
  [200,-330,130,'Firayalal'],[60,-230,130,'Bada Talab'],[-210,-425,150,'Pahari Toli'],[440,-450,140,'Lalpur'],[215,-90,150,'Main Road'],[430,100,170,'Station Road'],[215,430,170,'Doranda'],[190,600,130,'Hinoo'],
  [-150,60,170,'Harmu'],[-260,330,170,'Argora'],[600,-250,180,'Kantatoli'],[640,-740,220,'Bariatu'],[430,-690,150,'Morabadi'],[480,-915,170,'Tagore Hill'],[-420,-520,220,'Ratu Road'],[-90,-760,170,'Gandhi Nagar'],[-300,-1080,300,'Kanke'],
  [-420,640,190,'Dhurwa'],[-560,460,150,'HEC Township'],[-735,775,160,'Jagannathpur'],[-900,1020,200,'JSCA'],[-1200,690,320,'Dhurwa Dam'],[230,850,460,'Airport'],[1010,820,230,'Sun Temple'],[1200,-800,280,'Hundru'],[820,350,250,'Namkum'],[-900,-300,300,'Pandra']];

export const CITY={id:'ranchi',name:'Ranchi',local:'राँची',cur:'₹',greet:'Johar!',
  blurb:'Walk it, ride it, sail it, fly over it. Meet the people who live between the hill and the falls.',
  replies:['Johar!','Johar! Kaise hain?','Namaste!','Ka haal ba?','Johar, bhai!'],shouts:['Arre bhai!','Dekh ke!','Aram se!','Horn to maro!','Hey, slow down!'],
  collect:{one:'Palash flower',many:'palash flowers'},goal:'Ring the bell',fine:'Traffic challan',
  start:{x:210,z:-296,yaw:-2.62},firstHint:'Vikram is by the chowk with his auto. Go and say johar.',
  title:{x:-210,z:-425,r:132,h:22,look:33,a:.55,s:-36,focus:[-190,60,-425]},
  about:['A playable, hand-built sketch of Ranchi. The city is squeezed to about a fifth of its real size, so the hill, the lake, the stadium and the falls are all a short ride apart. Street lines are approximate and side streets are invented.','The twelve residents are made up. Shop names are made up too. Landmark names are real, and none of those places is connected with this page.','Hundru Falls and the Sun Temple are really about 40 to 45 km out of town. Here they are a couple of minutes by scooter.'],
  sources:'Government of Jharkhand tourism pages, the Ranchi district site and Wikipedia.',
  stations:['Jhumar FM','Lo-fi Lalpur','Ring Road Radio','Off'],noJunction:['A','OB1'],
  traffic:['car','car','car','suv','suv','auto','auto','auto','scooter','bike','bus','truck','taxi','scooter','auto'],
  pedLooks:['tee','check','saree3','kurta','saree4','hoodie','kurtaRed','school','saree','blue','white','saree2'],fareLooks:['hoodie','saree3','kurta'],
  labels:{palash:'Palash',sal:'Sal green',midnight:'Midnight',kurta:'Kurta',kurtaRed:'Red kurta',runner:'Runner',hoodie:'Hoodie',blue:'Office blue',saree:'White and red saree',saree3:'Teal saree'},
  jet:{x:-215,z:930},planes:[[300,2.1,820,Math.PI,'#e8ecf2'],[-10,2.1,822,Math.PI,'#f2e9dc']],
  spawn:[['scooter',218,-300,.2,'#1f5fa8'],['bike',226,436,1.2,'#7a1418'],['auto',222,-292,3,'#f0b81c'],['car',466,-463,1.9,'#c3161f'],['suv',360,-672,0,'#2b3a30'],['boat',-222,-1092,-1.9,'#e2571c'],['boat',-30,-176,1.6,'#1f6d8a'],['heli',70,795,3.1,'#e9e4da'],['bike',-90,-1000,3.1,'#20262e'],['car',90,704,1.5,'#1d2f52'],['scooter',-612,742,2,'#2f7a45'],['suv',-770,985,2.2,'#f4f4f0'],['bike',1108,-712,-.8,'#b3541e'],['scooter',1000,764,3,'#d8b13a'],['car',330,50,1.57,'#e9b21f'],['bike',-88,-436,0,'#7a1418'],['auto',-140,70,2.8,'#2f8f4a'],['boat',-1190,480,0,'#c3161f'],['scooter',600,-236,.5,'#8a1a4f'],['bus',560,-262,1.0,'#b3202e']],
  beasts:[[80,-122],[-20,-122],[-120,-90],[190,430],[-240,250],[-430,-545],[620,-600],[640,-300],[-300,640],[-600,880],[880,-380],[790,260],[1080,-640],[-700,300],[-85,-880],[300,-600]].map(([x,z],i)=>[x,z,i%4==3?'dog':i%5==4?'goat':'cow']),
  loading:null};
