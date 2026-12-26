// Everything about Abu Dhabi that is data: places, roads, people, missions.
// Same shapes as ranchi.js. Metres; x is east, z is south. The city is squeezed and hand-placed.
// The island lies on a diagonal: the Corniche runs along its north-west edge and the long
// avenues run from there down to the Grand Mosque and the three bridges.

export const WORLD = 1600;
export const RAIL_Z = null;
export const FALLS = null;
export const HILLS = [];
export const LAKES = [];
export const FLATS = [{x:1270,z:560, rx:310,rz:110, y:2.2, f:40}]; // the airfield

// Outlines of dry land. Overlapping outlines join up.
export const LAND = [
  /* main island */ [[-1180,-150],[-1010,-240],[-715,-455],[-435,-675],[-190,-835],[-110,-865],[-25,-805],[30,-650],[120,-430],[330,-190],[560,110],[760,370],[800,620],[710,800],[480,830],[260,690],[0,530],[-260,340],[-560,190],[-860,140],[-1060,100]],
  /* Ras Al Akhdar */ [[-1430,-70],[-1150,-150],[-1050,-90],[-1060,70],[-1180,210],[-1410,190]],
  /* breakwater */ [[-1130,-570],[-865,-575],[-845,-420],[-890,-225],[-1010,-210],[-1070,-400]],
  /* Al Maryah */ [[95,-885],[315,-890],[325,-645],[185,-540],[90,-640]],
  /* Saadiyat */ [[190,-1265],[700,-1340],[970,-1150],[900,-960],[520,-930],[225,-1010]],
  /* mangrove islet */ [[550,-765],[725,-745],[745,-590],[600,-555]],
  /* Yas */ [[950,-800],[1420,-800],[1435,-200],[1200,-60],[980,-140],[900,-430]],
  /* mainland */ [[945,60],[1600,60],[1600,1600],[-1600,1600],[-1600,760],[-1000,700],[-500,760],[0,870],[420,1010],[760,1000],[885,770],[915,560],[965,400]],
];

export const NODES = {
  // Corniche, west to east
  W1:[-1165,75], C0:[-1120,-122], C1:[-965,-180], K1:[-678,-398], A1:[-454,-554], M1:[-272,-680], S1:[-162,-757],
  // the long avenues, north to south: Khaleej Al Arabi, Airport Road, Muroor, Al Salam
  K3:[-516,-164], K4:[-368,13], K5:[-153,191], K6:[82,345], K7:[560,780],
  A2:[-344,-396], A3:[-286,-324], A4:[-122,-158], A5:[77,32], A6:[278,208], A8:[530,405],
  M2:[-162,-522], M3:[-110,-447], M4:[30,-264], M5:[196,-51], M6:[378,151],
  S2:[-52,-599], S3:[1,-524], S4:[120,-326], S5:[298,-122], S6:[467,95],
  // round the mosque
  JN:[665,425], J:[690,515], A7:[715,705],
  // Al Bateen, breakwater
  B0:[-927,-45], B1:[-865,52], B2:[-620,95], BW1:[-925,-310], BW2:[-900,-500],
  // Al Maryah, Saadiyat, Jubail
  MA:[185,-612], MB:[284,-680], MC:[284,-815],
  SA:[285,-1095], SB:[335,-1225], SC:[480,-1242], SD:[660,-1150], SE:[830,-1060], JB:[615,-712],
  // Yas
  Y1:[1015,-725], Y2:[1003,-500], Y3:[985,-345], Y4:[1010,-180], YD1:[1185,-495], YD2:[1335,-620], YD3:[1190,-748],
  L0:[1045,-320], L1:[1085,-405], L2:[1200,-428], L3:[1300,-440], L4:[1365,-370], L5:[1318,-290], L6:[1345,-210], L7:[1260,-165], L8:[1130,-215],
  // mainland
  Z2:[1006,413.5], E1:[1060,140], E2:[1085,310], E3:[1235,322], E4:[1420,290],
  X1:[938,620], X2:[905,870], V1:[775,1078], X3:[585,1075], X4:[300,1015], X5:[-60,925], X7:[-535,905],
};

export const ROADS = [
  {name:'Corniche Road', w:15, ids:['W1','C0','C1','K1','A1','M1','S1']},
  {name:'Khaleej Al Arabi Street', w:14, ids:['K1','K3','K4','K5','K6','K7']},
  {name:'Sheikh Rashid bin Saeed Street', w:15, ids:['A1','A2','A3','A4','A5','A6','A8','JN']},
  {name:'Sultan bin Zayed the First Street', w:14, ids:['M1','M2','M3','M4','M5','M6']},
  {name:'Sheikh Zayed bin Sultan Street', w:15, ids:['S1','S2','S3','S4','S5','S6','JN','J','A7','K7']},
  {name:'Hamdan bin Mohammed Street', w:12, ids:['A2','M2','S2','MA','MB','MC']},
  {name:'Zayed the First Street', w:13, ids:['B1','K3','A3','M3','S3']},
  {name:'Hazza bin Zayed Street', w:13, ids:['K4','A4','M4','S4']},
  {name:'Shakhbout bin Sultan Street', w:13, ids:['K5','A5','M5','S5']},
  {name:'Dhafeer Street', w:12, ids:['K6','A6','M6','S6']},
  {name:'Al Bateen Street', w:12, ids:['C1','B0','B1','B2','K4']},
  {name:'Breakwater Road', w:11, ids:['C1','BW1','BW2']},
  {name:'Sheikh Zayed Bridge', w:15, ids:['J','Z2']},
  {name:'Al Maqta Bridge', w:14, ids:['A7','X2']},
  {name:'Mussafah Bridge', w:14, ids:['K7','X3']},
  {name:'Sheikh Khalifa Bridge', w:14, ids:['S1','SA']},
  {name:'Sheikh Khalifa bin Zayed Highway', w:14, ids:['SA','SB','SC','SD','SE','Y1','Y2','Y3','Y4','E1','E2']},
  {name:'Jubail Island Road', w:11, ids:['SD','JB']},
  {name:'Yas Drive', w:12, ids:['Y1','YD3','YD2','YD1','Y2']},
  {name:'Yas Leisure Drive', w:12, ids:['Y3','L0']},
  {name:'Yas Marina Circuit', w:14, loop:true, ids:['L0','L1','L2','L3','L4','L5','L6','L7','L8']},
  {name:'Zayed Airport Road', w:14, ids:['Z2','E2','E3','E4']},
  {name:'Mussafah Road', w:14, ids:['Z2','X1','X2','V1','X3']},
  {name:'Desert Road', w:12, ids:['X3','X4','X5','X7']},
];

// a and b sit on dry land on that road, one each side of the water.
export const BRIDGES = [
  {road:'Sheikh Zayed Bridge', a:[752,495], b:[992,418], rise:9},
  {road:'Al Maqta Bridge', a:[722,711], b:[878,847], rise:6},
  {road:'Mussafah Bridge', a:[561,788], b:[582,1040], rise:6},
  {road:'Sheikh Khalifa Bridge', a:[-97,-806], b:[250,-1069], rise:10},
  {road:'Hamdan bin Mohammed Street', a:[12,-607], b:[165,-607], rise:5},
  {road:'Sheikh Khalifa bin Zayed Highway', a:[874,-1008], b:[1006,-759], rise:7},
  {road:'Sheikh Khalifa bin Zayed Highway', a:[1012,-172], b:[1050,98], rise:7},
  {road:'Jubail Island Road', a:[641,-973], b:[617,-728], rise:6},
];

export const URBAN = [ // x,z,r,density,style
  [-490,-389,270,1,'tower'],[-203,-589,240,1,'tower'],[-719,-230,210,.85,'tower'],[200,-740,150,.9,'tower'],
  [5,-405,230,.9,'mid'],[-144,-277,260,.9,'mid'],[62,-68,260,.8,'mid'],[336,46,210,.65,'mid'],
  [-580,-47,240,.7,'villa'],[-268,52,250,.65,'villa'],[-31,253,210,.6,'villa'],[325,346,190,.5,'villa'],
  [700,-1180,190,.5,'villa'],[1020,-560,110,.45,'mid'],[1130,190,170,.5,'mid'],[830,1090,230,.6,'villa'],[480,1190,170,.5,'mid'],
];

export const PLACES = [
  {id:'watan', name:'Qasr Al Watan', hi:'قصر الوطن', x:-1183,z:60, at:[-1290,60], keep:95, note:'The presidential palace. Visitors have been welcome since 2019.'},
  {id:'epalace', name:'Emirates Palace', hi:'قصر الإمارات', x:-1030,z:-133, at:[-1030,-40], keep:85, note:'The grand hotel at the quiet end of the Corniche.'},
  {id:'etihad', name:'Etihad Towers', hi:'أبراج الاتحاد', x:-853,z:14, at:[-850,-60], keep:60, note:'Five towers, finished in 2011. The tallest is about 305 metres.'},
  {id:'heritage', name:'Heritage Village', hi:'القرية التراثية', x:-918,z:-474, at:[-1000,-480], keep:75, note:'Palm houses and a dhow out on the breakwater, under a very tall flag. The dancers start when you do.'},
  {id:'beach', name:'Corniche Beach', hi:'شاطئ الكورنيش', x:-622,z:-475, at:[-633,-490], note:'The Corniche runs for about 8 km, with separate paths for walking and cycling. Here it is a short stroll.'},
  {id:'hosn', name:'Qasr Al Hosn', hi:'قصر الحصن', x:-399,z:-273, at:[-430,-330], keep:55, note:'It began in 1761 as a watchtower beside a freshwater well. It is the oldest stone building in the city.'},
  {id:'wtc', name:'World Trade Center', hi:'مركز التجارة العالمي', x:-264,z:-471, at:[-300,-520], keep:55, note:'Two towers over a souk of carved wood. The taller one is about 381 metres.'},
  {id:'mina', name:'Mina Zayed', hi:'ميناء زايد', x:-88,z:-768, at:[-70,-775], note:'The port end of town. Follow the gulls, then follow the smell of lunch.'},
  {id:'maryah', name:'Al Maryah Island', hi:'جزيرة المارية', x:190,z:-645, at:[180,-740], keep:80, note:'Glass, offices and a waterfront, one short bridge from the main island.'},
  {id:'louvre', name:'Louvre Abu Dhabi', hi:'اللوفر أبوظبي', x:425,z:-1210, at:[420,-1110], keep:95, note:'The dome is 180 metres wide and patterned with 7,850 stars, in eight layers. Sunlight falls through in spots.'},
  {id:'mangrove', name:'Mangrove boardwalk', hi:'ممشى القرم', x:634,z:-700, at:[650,-650], note:'A wooden walk between the trees. Go slowly and look down for crabs.'},
  {id:'bahar', name:'Al Bahar Towers', hi:'أبراج البحر', x:237,z:-100, at:[219,-126], keep:24, note:'Twin towers of 29 floors. About 2,000 folding shades open and close as the sun moves round.'},
  {id:'gate', name:'Capital Gate', hi:'كابيتال جيت', x:142,z:281, at:[120,240], keep:40, note:'It leans 18 degrees, and it is meant to. 160 metres and 35 floors.'},
  {id:'mosque', name:'Sheikh Zayed Grand Mosque', hi:'جامع الشيخ زايد الكبير', x:560,z:430, at:[560,560], keep:125, note:'82 domes and four minarets, one at each corner of the courtyard. It opened in December 2007.'},
  {id:'bridge', name:'Sheikh Zayed Bridge', hi:'جسر الشيخ زايد', x:735,z:478, at:[877,455], note:'Steel waves over the channel, with the road running through them. Best at sunset.'},
  {id:'ferrari', name:'Ferrari World', hi:'عالم فيراري', x:1180,z:-516, at:[1180,-620], keep:95, note:'A theme park under one low red roof. You can circle it, which is nearly as good as a ride.'},
  {id:'yas', name:'Yas Marina Circuit', hi:'حلبة مرسى ياس', x:1019,z:-364, at:[1130,-330], note:'One long racing loop round the hotel. No traffic lights and no excuses.'},
  {id:'airport', name:'Zayed International Airport', hi:'مطار زايد الدولي', x:1230,z:346, at:[1230,400], note:'A helicopter is parked out on the apron. The keys are in it, which seems careless.'},
  {id:'cricket', name:'Zayed Cricket Stadium', hi:'استاد زايد للكريكيت', x:316,z:1050, at:[260,1190], keep:135, note:'Banks of grass, tall lights and a quiet pitch. Someone will bowl to you if you ask.'},
  {id:'dunes', name:'The big dunes', hi:'الكثبان الرملية', x:-528,z:932, at:[-820,1150], note:'Sand in the style of Liwa, moved next door for this game. The real desert is a proper road trip.'},
];

// Invented residents. Swap in real ones here (with their permission).
export const PEOPLE = [
  {n:'Nadeem Zarwali', job:'Taxi driver, amateur poet', x:-408,z:-614, look:'check', m:'auto', say:['Marhaba! Nineteen years on these roads and I still rhyme Corniche with nothing.','My knee needs a rest. Take my cab for three fares?']},
  {n:'Hessa Al Noorani', job:'Gahwa roaster', x:-290,z:-456, look:'abaya', m:'tiffin', say:['Light roast, cardamom, a little saffron. My grandmother still checks my work.','Four flasks to deliver, and my nephew has taken the van. Can you ride?']},
  {n:'Imogen Thackwell', job:'Track day instructor', x:1018,z:-300, look:'track', m:'race', say:['Everyone is brave on the straight. I teach the corners.','Two laps on my bike, every gate. Smooth is quick, I promise.']},
  {n:'Rodel Macapinlac', job:'Marine biologist', x:-508,z:-565, look:'blueShirt', m:'boat', say:['There are dolphins out there some mornings. They are always on time. I am not.','My sensor buoys need a visit. Take the boat and touch each one.']},
  {n:'Wanjiku Ndarathi', job:'Survey pilot', x:1035,z:418, look:'pilot', m:'heli', say:['I learned to fly over tea hills. Here it is glass and water. Both are good.','Fly my survey line across the island. Go through every ring.']},
  {n:'Sreejith Valappadan', job:'Pitch curator', x:328,z:1046, look:'white', m:'bat', say:['Growing grass in this heat is mostly patience. And water. Mostly water.','Six balls. Show me what you have.']},
  {n:'Saif Al Mazyoud', job:'Desert guide', x:-518,z:922, look:'kanduraSand', m:'climb', say:['The sand moves a little every night. I say good morning to a new dune each day.','Foot of the big one to the flag, against my clock. Small steps, do not stop.']},
  {n:'Khalfan Al Sahooli', job:'Drummer, primary school teacher', x:-920,z:-450, look:'kandura', m:'drum', say:['Two lines of men, one drum, one breath. That is Al Ayyala.','Keep the beat for the dancers. Listen first, then play.']},
  {n:'Mona Abdelshakour', job:'Structural engineer', x:159,z:268, look:'blue', say:['I came from Alexandria for one year. That was four towers ago.','People ask if it will fall. I say, I park under it.']},
  {n:'Rami Khawandi', job:'Baker', x:-378,z:-288, look:'tee', say:['Manakish at six in the morning. Zaatar on half, cheese on half, no arguments.','Falcon feathers are scattered round the city. Twenty of them. Bring me the count.']},
  {n:'Arathi Kunnumpurath', job:'Night nurse, sea swimmer', x:-635,z:-471, look:'swim', say:['I finish at seven, swim at half past, sleep by nine. It is a good life.','The water is kindest just after sunrise.']},
  {n:'Tigist Wolderufe', job:'Coffee shop owner', x:206,z:-640, look:'runner', say:['I run the bridge before I open. Five kilometres, then two hundred cappuccinos.','Open the map with M and pick a place you cannot pronounce. Start there.']},
];

const robe = (top,o={}) => ({kind:'robe',top,bot:top,shoe:'#6b4526',head:'ghutra',...o}), gown = (top,o={}) => ({kind:'robe',top,bot:top,shoe:'#222',head:'hijab',f:1,...o});
export const LOOKS = {
  linen:{top:'#e9dfca',bot:'#2c3d52',shoe:'#f2efe8'}, sea:{top:'#1f7f86',bot:'#d9cdb3',shoe:'#5a3a22'}, midnight:{top:'#20263c',bot:'#14161d',shoe:'#d8d8d8'},
  kandura:robe('#fbfbf8'), kanduraSand:robe('#d9c7a3'), kanduraGrey:robe('#9aa0a3'), abaya:gown('#15151a'), abayaPlum:gown('#3a2236'), abayaSand:gown('#a8927a',{cloth:'#efe6d6'}),
  kurta:{top:'#f1ead9',bot:'#f7f3e8',shoe:'#6b4526',kind:'kurta'}, kurtaBlue:{top:'#8fb0c4',bot:'#8fb0c4',shoe:'#6b4526',kind:'kurta'}, saree3:{top:'#1f7f86',bot:'#1f7f86',edge:'#e9c04a',blouse:'#7a2050',kind:'saree',f:1},
  khaki:{top:'#b99a62',bot:'#5b4a30',shoe:'#2b1d12'}, mechanic:{top:'#3c5a7a',bot:'#2c3f55',shoe:'#1c1c1c'}, blue:{top:'#3f78b5',bot:'#28324a',shoe:'#eee',f:1}, blueShirt:{top:'#4a8fb8',bot:'#c9b58f',shoe:'#5a3a22'},
  pilot:{top:'#f4f4f4',bot:'#1c2438',shoe:'#111',f:1,cap:'#1c2438'}, white:{top:'#f7f7f2',bot:'#f7f7f2',shoe:'#fff',cap:'#1d6b52'}, runner:{top:'#f0c02c',bot:'#1a1a1a',shoe:'#ff4a2a',short:1,f:1},
  swim:{top:'#2f8f9d',bot:'#1c2b3a',shoe:'#fff',f:1,long:1}, hoodie:{top:'#596069',bot:'#2b3a55',shoe:'#f2f2f2'}, track:{top:'#b8432f',bot:'#1d2b2b',shoe:'#fff',f:1}, tee:{top:'#7b4b94',bot:'#39465c',shoe:'#ddd'}, check:{top:'#8fa6b5',bot:'#4a4338',shoe:'#3a2a1c'},
  dancer:robe('#fbfbf8'), drummer:robe('#f1ead9'), police:{top:'#c2a878',bot:'#8a734a',shoe:'#111',cap:'#2b3a30'},
};
export const OUTFITS = ['linen','kandura','abaya','midnight','sea','runner','hoodie','blue','kurta','saree3'];

export const MISSIONS = {
  auto:{t:'Nadeem’s taxi shift', d:'Pick up three passengers and drop them before the timer runs out.', pay:180, ride:'taxi', fast:true, at:[-421,-593], yaw:2.18, color:'#c9ccd0',
    fares:[['wtc','etihad','Etihad Towers, please. My meeting began five minutes ago.',2,2],['hosn','gate','Capital Gate. The building that leans. You cannot miss it.',2,2],['mosque','beach','To the beach, please. I promised the children before sunset.',2,-2]], bye:'Shukran! Keep the change.', win:'Three fares, no complaints.'},
  tiffin:{t:'Four flasks of gahwa', d:'Four stops along the Corniche while the coffee is still hot.', pay:150, ride:'scooter', at:[-298,-446], yaw:-.96, color:'#1f7f86', time:210, bonus:64, thanks:['Still hot! Bless you.','I can smell the cardamom from here.','Just in time. The guests are sitting down.'], win:'Every flask delivered hot.',
    stops:[[-399,-273,'Qasr Al Hosn'],[-622,-475,'Corniche Beach'],[-1030,-133,'Emirates Palace'],[-853,14,'Etihad Towers']]},
  race:{t:'Two laps of Yas', d:'Hit every gate, twice round. Gold is under 85 seconds.', pay:240, ride:'bike', at:[1044,-332], yaw:3.1, color:'#b8432f', medal:[85,105,135],
    gates:['L1','L2','L3','L4','L5','L6','L7','L8','L0','L1','L2','L3','L4','L5','L6','L7','L8','L0']},
  boat:{t:'Corniche buoys', d:'Touch all eight buoys by boat.', pay:140, ride:'boat', at:[-549,-615], yaw:-2.3, color:'#e2571c', time:85, bonus:23, win:'All eight buoys checked.',
    pts:[[-614,-621],[-710,-601],[-812,-609],[-787,-712],[-703,-801],[-576,-846],[-473,-820],[-493,-718]]},
  heli:{t:'Survey line over the island', d:'Fly through every ring, ending off the breakwater.', pay:360, ride:'heli', at:[1090,480], yaw:-1.6, color:'#e9e4da', time:190, bonus:68, win:'Survey line flown from the airport to the breakwater.',
    pts:[[877,455,75],[560,560,100],[260,330,110],[-25,-141,110],[-298,-328,145],[-482,-589,95],[-789,-400,90],[-1030,-150,85],[-1160,-330,70],[-860,-660,60]]},
  bat:{t:'Six balls at the Zayed ground', d:'Press Space as the ball reaches you. Twenty runs wins.', pay:200},
  climb:{t:'Race to the flag', d:'Run from the foot of the big dune to the flag on top.', pay:120, time:43, at:[-650,1026], yaw:-.94, obj:'Up the dune to the flag', win:'You reached the flag with'},
  drum:{t:'Keep the beat', d:'Press Space when the ring closes on the drum.', pay:120, win:'The dancers approve.', lose:'Khalfan says: breathe with the line, then hit.'},
};

// Falcon feathers
export const FLOWERS = [[-1190,112],[-1004,-135],[-898,-540],[-780,-14],[-451,-253],[-286,-594],[-753,-384],[-45,-770],[212,-862],[545,-1062],[760,-1190],[690,-690],[1292,-700],[1236,-300],[90,290],[440,620],[1330,350],[425,1120],[-700,1062],[161,-185]];

const SPAWN = [
  ['scooter',-402,-604,2.2,'#1f5fa8'],['taxi',-408,-602,2.18,'#c9ccd0'],['bike',-633,-452,2.2,'#20262e'],['car',-369,-635,-.96,'#7a1418'],['suv',-868,18,1.5,'#f4f4f0'],
  ['bus',-319,-669,2.18,'#1f6d8a'],['scooter',-361,-296,2.18,'#d8b13a'],['car',-905,-560,1.6,'#1d2f52'],['suv',404,-1220,1.6,'#2b3a30'],['bike',648,-694,.6,'#b3541e'],
  ['car',604,434,1.4,'#e9e4da'],['taxi',1205,342,1.5,'#c9ccd0'],['heli',1090,480,-1.6,'#e9e4da'],['bike',1024,-292,2.6,'#b8432f'],['car',1202,-517,1.6,'#c3161f'],
  ['suv',300,1042,1.3,'#8a6a3a'],['suv',-512,934,2.2,'#e6d3b0'],['boat',-527,-636,2.2,'#e2571c'],['boat',58,-760,0,'#1f6d8a'],['boat',-20,-835,1.2,'#e8a51f'],['boat',-6,-822,1.4,'#f4f4f0'],['boat',868,640,.3,'#c3161f'],
];
const STALLS = [[-399,-637],[-605,-494],[-740,-400],[-225,-744],[-66,-748],[-886,-440],[-354,-303],[582,431],[176,-645],[455,-1214],[348,1050],[1152,-517]];
// The sea side of the Corniche stays open: a net of small clear spots, too tight for a building, loose enough for palms.
const SEAFRONT = Array.from({length:70},(_,i)=>[-560+i*12,-737-(i%2)*4]).flatMap(([u,v])=>[[u,v],[u+6,v-15],[u,v-27]]).map(([u,v])=>[Math.round(.82*u+.57*v),Math.round(-.57*u+.82*v)]);
export const CLEAR = [...SEAFRONT,...SPAWN.filter(s=>s[0]!='boat').map(s=>[s[1],s[2]]),...STALLS,[-425,-604]];

export const AREAS = [
  [-1290,60,190,'Ras Al Akhdar'],[-1000,-440,210,'The breakwater'],[-1000,-90,150,'West Corniche'],[-705,-349,170,'Al Khalidiyah'],[-430,-583,190,'Corniche'],[-370,-375,190,'Al Markaziyah'],[-93,-519,190,'Al Zahiyah'],[-90,-790,130,'Mina Zayed'],
  [-650,0,260,'Al Bateen'],[-271,-128,220,'Al Karamah'],[-12,-210,210,'Al Nahyan'],[239,-93,190,'Al Muroor'],[82,223,230,'Al Rawdah'],[560,560,230,'Grand Mosque district'],[860,460,120,'Sheikh Zayed Bridge'],
  [190,-730,180,'Al Maryah Island'],[560,-1140,400,'Saadiyat Island'],[650,-650,150,'Jubail mangroves'],[1180,-620,200,'Yas Island'],[1200,-310,240,'Yas Marina'],[1230,430,330,'Zayed International Airport'],
  [1120,170,170,'Al Raha'],[260,1190,210,'Zayed Cricket Stadium'],[830,1080,260,'Khalifa City'],[560,1080,150,'Mussafah'],[-780,1120,520,'The dunes']];

export const CITY = {id:'abudhabi', name:'Abu Dhabi', local:'أبوظبي', cur:'AED', greet:'Marhaba!',
  tagline:'An island, a long blue seafront and a very big dune.',
  blurb:'Walk it, drive it, sail it, fly over it. Meet the people who live between the Corniche and the dunes.',
  replies:['Marhaba!','Ahlan!','Hello, hello!','Salaam! Kaif al haal?','Hi! How is it going?'], shouts:['Yalla, slow down!','Careful!','Shway shway!','Hey, easy!','Watch the road!'],
  collect:{one:'Falcon feather',many:'falcon feathers'}, goal:'Touch the flagpole', fine:'Traffic fine', dance:'ayyala',
  start:{x:-399,z:-607,yaw:-1.36}, firstHint:'Nadeem is by the Corniche with his taxi. Go and say marhaba.', firstPerson:'Nadeem Zarwali',
  title:{x:560,z:560,r:190,h:46,look:26,a:2.4,s:-40,focus:[560,20,560]},
  about:['A playable, hand-built sketch of Abu Dhabi. The city is squeezed so that the Corniche, the islands, the airport and the dunes are all a short ride apart. The layout follows the real island, but streets are approximate and side streets are invented.','The twelve residents are made up. Shop names are made up too. Landmark names are real, and none of those places is connected with this page.','The big dunes are really far out in the desert. Here they are a few minutes past the cricket ground.'],
  sources:'Louvre Abu Dhabi, The National, Property Finder and Wikipedia.',
  shops:[['Karak Corner','#7a2e1a','#ffe9c9'],['مخبز النخلة','#f3e2bd','#5a3210'],['Blue Dhow Laundry','#1f5f7a','#fff'],['بقالة الموج الأزرق','#0f6b6b','#fff'],['Saffron Lane Kitchen','#e8a51f','#3a1a06'],['Two Palms Pharmacy','#fff','#137a4a'],['خياط الواحة','#3a2236','#f0dcc0'],['Pearl Street Tailors','#efe6d6','#3a2236'],
    ['Falcon & Fig Cafe','#23303a','#f0c98a'],['عصائر البرتقالة','#f08a24','#fff'],['Night Heron Books','#20263c','#e9dfca'],['مطعم الشراع','#b3202e','#fff'],['Gulf Breeze Optics','#d9eef2','#134a5a'],['حلاق الجزيرة','#1a1a1a','#e9c04a'],['Seven Dates Sweets','#6b3a1a','#ffe2b0'],['Lucky Lantern Noodles','#c3161f','#ffe14a'],
    ['قهوة المجلس','#4a2c17','#f3d9a4'],['Sandpiper Mobiles','#1f7f86','#fff'],['ورد وعود','#8a1a4f','#ffe6ef'],['Kerala Moon Meals','#17613c','#fbe9b8'],['Manila Sunrise Bakery','#ffd23a','#7a1f10'],['دراجات الكثبان','#c98a3c','#1a1208'],['Harbour Fish Grill','#0f3a5a','#ffffff'],['Little Nile Grocery','#f7f3e8','#1f5f3a']],
  stations:['Karak FM','Lo-fi Corniche','Dune Drive Radio','Off'], noJunction:[], screens:0, prom:'Corniche Road', right:true, crates:[[-98,-776,12],[-84,-781,14],[-72,-766,8]], boat:'Mind the swimmers.', noride:[461,490,659,630,'Please leave it outside and walk in.'], grid:.964, // side streets run with the avenues
  traffic:['car','suv','taxi','car','suv','taxi','car','bus','suv','car','taxi','truck','scooter','car','bike'], taxi:'#c9ccd0',
  pedLooks:['tee','kandura','check','abaya','kurta','hoodie','blue','kanduraSand','saree3','blueShirt','abayaSand','runner'], fareLooks:['midnight','abayaSand','check'],
  labels:{linen:'Linen shirt',kandura:'Kandura',abaya:'Abaya',midnight:'Midnight',sea:'Sea green',runner:'Runner',hoodie:'Hoodie',blue:'Office blue',kurta:'Kurta',saree3:'Teal saree'},
  jet:{x:990,z:620}, planes:[[1190,2.3,492,0,'#e8ecf2'],[1270,2.3,492,0,'#f2e9dc']],
  spawn:SPAWN, stalls:STALLS,
  beasts:[[-592,922,'camel'],[-604,986,'camel'],[-520,1002,'camel'],[-640,956,'camel'],[-572,1012,'camel'],[-412,-261,'cat'],[-70,-756,'cat'],[-914,-486,'cat'],[-283,-460,'cat'],[-746,-391,'cat'],[216,-644,'cat'],[127,288,'cat']],
  patches:[[535,424,588,434],[300,1036,336,1058],[396,-1222,456,-1206],[1205,336,1255,360],[1155,-523,1205,-506],[-104,-784,-60,-744],[-928,-482,-913,-440],[-1194,45,-1177,75],[-1060,-142,-1000,-128],[1010,-376,1030,-358],[176,-656,216,-636],[-868,8,-836,24]],
  keepRects:[[970,585,1575,655],[1150,360,1310,545],[1060,440,1160,545]],
  loading:['Drawing the coastline','Laying out the avenues','Mixing the plaster','Painting the shop signs','Raising the towers','Polishing the marble','Fitting the windows','Rolling the asphalt','Switching on the street lights','Planting date palms','Filling the Gulf','Pouring the gahwa']};
