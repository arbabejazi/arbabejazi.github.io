// Picks the city from the address (#abu-dhabi) and hands its data to the rest of the game.
// To add a city: write js/cities/<id>.js in the same shape and list it here.
export const CITIES=[{id:'ranchi',hash:'ranchi',name:'Ranchi'},{id:'abudhabi',hash:'abu-dhabi',name:'Abu Dhabi',landmarks:true}];
const want=location.hash.slice(1).toLowerCase(),me=CITIES.find(c=>c.hash==want)||CITIES[0];
const c=await import(`./cities/${me.id}.js`);
export const LANDMARKS=me.landmarks?await import(`./cities/${me.id}-landmarks.js`):null;
export const {WORLD,RAIL_Z,NODES,ROADS,HILLS,LAKES,FLATS,URBAN,FALLS,PLACES,PEOPLE,LOOKS,OUTFITS,MISSIONS,FLOWERS,CLEAR,AREAS,CITY}=c;
export const LAND=c.LAND||null,BRIDGES=c.BRIDGES||[];
export const HASH=me.hash;
export const money=n=>CITY.cur=='₹'?'₹'+n.toLocaleString('en-IN'):CITY.cur+' '+n.toLocaleString('en');
