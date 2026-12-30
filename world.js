import { surveys } from './geodata.js';
import { trackModel, clamp } from './physics.js';
import { setPieces } from './lines.js';
import { basin } from './events.js';

export const expansion = [
  [
    'Aiguille Blanche',
    'France',
    'AB',
    'Glacier Express',
    'Advanced',
    'Glacier · moraines',
    'Pick fresh snow or the fast strip of ice. Two glacial bowls funnel through the pasture above a stone hamlet.',
  ],
  [
    'Cordillera Negra',
    'Chile',
    'CN',
    'Ceniza Alta',
    'Expert',
    'Volcanic scree · canyon',
    'Attack the snow cornice and dark scoria. Save grip for the lenga forest, river crossings and fast paved run home.',
  ],
  [
    'Kita Ridge',
    'Japan',
    'KR',
    'The Rain Line',
    'Expert',
    'Snow fields · wet roots',
    'A rolling snowfield gives way to a succession of grassy ski runs, dripping cedar woods and a steep shrine road.',
  ],
  [
    'Valparaíso',
    'Chile',
    'VC',
    'Cerro Abajo',
    'Expert',
    'Bocaccio · Atahualpa',
    'From the Bocaccio steps past Faro Azul and Plaza Bismarck to the bends above Aníbal Pinto. Connecting roofs and race features are estimated.',
    2024,
    'Urban',
    'val',
  ],
  [
    'Genoa',
    'Italy',
    'GC',
    'Cerro Abajo',
    'Extreme',
    'Righi · Largo della Zecca',
    'San Simone, Chiodo, the Cavallo steps and the final run off Corso Carbonara. Upper connections and temporary ramps are estimated.',
    2024,
    'Urban',
    'gen',
  ],
  [
    'Guanajuato',
    'Mexico',
    'MC',
    'Cerro Abajo',
    'Expert',
    'La Venada · Alhóndiga',
    'Follow Gavilanes and the painted Tajito steps towards the granary. The hillside and house crossings are approximate.',
    2024,
    'Urban',
    'mex',
  ],
  [
    'Dyfi Valley',
    'Wales',
    'DW',
    'Hardline Wales',
    'Extreme',
    'Cannon · Road gap',
    'Ride the planned 2023 line. Mapped trail sections are joined using the event diagram. Approaches and gap dimensions are estimated.',
    2023,
    'Downhill',
    'dyf',
  ],
  [
    'Maydena',
    'Tasmania',
    'MT',
    'Hardline Tasmania',
    'Extreme',
    'Giant’s Steps · Creek gap',
    'Twin road crossings and a final hip through the gums. An approximation traced from the event map with terrain elevations.',
    2024,
    'Downhill',
    'may',
  ],
  [
    'Virgin',
    'Utah',
    'VR',
    'Rampage',
    'Extreme',
    'Sandstone · open face',
    'Pick a line from the high mesa. Two mapped spines and elevation samples guide the terrain. Built features and outer lines are interpretations.',
    2024,
    'Freeride',
    'uta',
  ],
  [
    'Alpe d’Huez',
    'France',
    'AH',
    'Megavalanche',
    'Extreme',
    'Pic Blanc · Allemond',
    'Descend the glacier into singletrack and forest. Mapped race trails with estimated connections, including the lower woods to Allemond.',
    2023,
    'Megavalanche',
    'pic',
  ],
].map(([name, nation, code, title, difficulty, terrain, note, year, discipline, key]) => ({
  name,
  nation,
  code,
  title,
  difficulty,
  terrain,
  note,
  year,
  discipline,
  key,
}));
const guide = {
  // sector names, terrain zones, surface, clear half-width
  val: [
    ['Bocaccio', 'vista', 'steps', 1.82],
    ['Faro Azul', 'roof', 'deck', 2.5],
    ['Carlos Lyon', 'pueblo', 'street', 3.1],
    ['Plaza Bismarck', 'wall', 'street', 3.24],
    ['El Descanso', 'alley', 'stone', 2.48],
    ['Aníbal Pinto', 'market', 'street', 3.81],
  ],
  gen: [
    ['Righi', 'garden', 'steps', 1.98],
    ['Via Chiodo', 'pueblo', 'street', 3.68],
    ['Salita Cavallo', 'alley', 'steps', 1.94],
    ['Castelletto', 'garden', 'stone', 2.18],
    ['Carbonara', 'wall', 'steps', 2.23],
    ['Largo della Zecca', 'finish', 'stone', 2.76],
  ],
  mex: [
    ['La Venada', 'vista', 'steps', 2.14],
    ['Gavilanes', 'pueblo', 'concrete', 3.05],
    ['Camino Minero', 'rail', 'stone', 2.85],
    ['Casa Gary', 'alley', 'steps', 1.84],
    ['Tajito', 'pueblo', 'steps', 1.78],
    ['Alhóndiga', 'market', 'stone', 4.01],
  ],
  dyf: [
    ['The cambers', 'meadow', 'grass', 3.8],
    ['Rock drop', 'quarry', 'rock', 2.81],
    ['The cannon', 'pine', 'wet', 2.56],
    ['Dirty ferns', 'cloud', 'mud', 3.34],
    ['Road gap', 'pine', 'dirt', 3.48],
    ['Fly off', 'arena', 'grass', 4.63],
  ],
  may: [
    ['Start chute', 'ridge', 'dirt', 3.18],
    ['Giant’s Steps', 'quarry', 'rock', 3.85],
    ['Road gap I', 'pine', 'dirt', 4.12],
    ['Log jam', 'cloud', 'roots', 2.92],
    ['Crooked cannon', 'pine', 'dirt', 3.8],
    ['Creek gap', 'arena', 'gravel', 4.87],
  ],
  pic: [
    ['Pic Blanc', 'glacier', 'snow', 14],
    ['Sarenne', 'moraine', 'loose', 5.8],
    ['Cristaux', 'ridge', 'gravel', 3.5],
    ['Alpage', 'meadow', 'grass', 3.7],
    ['Oz', 'pine', 'roots', 2.78],
    ['Allemond', 'cloud', 'wet', 3.04],
  ],
};
// Survey stations where artificial takeoffs replace the ground profile.
// Distance to lip base, lip length, rise, drop to reception, open span, target speed.
const takeoffs = {
  val: [
    [216, 6, 0.84, 2.6, 5, 13],
    [395, 7, 1.05, 2.62, 9, 14.3],
    [796, 6, 0.57, 4.45, 6, 12],
    [1474, 6, 0.91, 2.35, 6, 12],
  ],
  gen: [
    [216, 7, 0.74, 2.5, 6, 13],
    [464, 7, 1.25, 2.7, 8, 13],
    [1272, 7, 0.72, 3.3, 6, 13],
    [1440, 6, 0.63, 2.6, 5, 12],
    [1549, 6, 0.81, 2.06, 5, 12],
  ],
  mex: [
    [192, 6, 0.64, 1.92, 4, 12],
    [381, 7, 1.1, 2.46, 7, 13],
    [979, 6, 0.48, 2.1, 5, 12],
    [1450, 7, 1.2, 2.25, 7, 13],
  ],
  dyf: [
    [37, 8, 1.21, 2.54, 7, 14],
    [834, 9, 1.7, 3.1, 12, 17],
    [974, 8, 1.28, 2.14, 9, 15],
    [1167, 11, 2.03, 3.31, 16, 19.5],
    [1457, 9, 1.93, 2.6, 10, 16],
  ],
  may: [
    [148, 8, 1.44, 3.1, 10, 16],
    [370, 9, 1.88, 3.28, 11, 16],
    [546, 8, 0.87, 4.51, 9, 14],
    [845, 11, 1.87, 3.63, 16, 18],
    [1055, 8, 1.83, 2.71, 10, 16],
    [1240, 9, 1.09, 3.54, 8, 15],
    [1583, 8, 1.23, 3.16, 10, 16],
    [1793, 10, 1.63, 3.18, 16, 19],
    [1921, 9, 1.77, 3.07, 10, 16],
    [2106, 9, 1.59, 2.52, 12, 17],
  ],
};
function circuit(city, k) {
  const d = surveys[k],
    parts = [],
    zones = guide[k],
    wild = city >= 25,
    mega = k === 'pic';
  let s = 0,
    prior = -1,
    last = -200;
  for (const [len, sweep, gradient, z] of d.parts) {
    let [label, style, type, w] = zones[z],
      turn = Math.abs(sweep) < 0.72 ? 0 : sweep,
      g = clamp(gradient * 0.001, 0.036, 0.45),
      section = z === prior ? null : label;
    if (k === 'val') {
      if (s < 32 || (s >= 88 && s < 184)) type = 'concrete';
      if (s >= 427 && s < 537) {
        type = 'street';
        style = 'rail';
      }
      if (s >= 752 && s < 860) style = 'vista';
      if (s >= 1100 && s < 1234) style = 'pueblo';
    }
    if (k === 'gen' && (s < 32 || (s >= 244 && s < 300) || (s >= 1521 && s < 1620) || (s >= 956 && s < 988)))
      type = 'stone';
    if (k === 'gen' && s > 1820 && s < 1935) type = 'steps';
    if (k === 'mex' && (s < 32 || (s >= 815 && s < 1011) || (s > 1140 && s < 1260))) type = 'concrete';
    if (k === 'dyf' && z === 0 && s > 185) type = s < 245 ? 'mud' : 'wet';
    if (k === 'dyf' && z === 2 && s > 667) type = 'rock';
    if (k === 'may' && z === 3 && s > 1540) type = s < 1660 ? 'rock' : 'dirt';
    if (type === 'steps') {
      g = clamp(g * 1.46, 0.134, 0.55);
      w += 0.13 * Math.cos(s * 0.02);
    }
    if (!wild && Math.abs(sweep) > 23) w = Math.max(w, 2.54);
    if (mega) {
      if (!z) {
        w = clamp(21 - s / 145, 6.4, 21);
        type = (s > 480 && s < 719) || (s > 1350 && s < 1510) ? 'ice' : 'snow';
      }
      if (z === 1 && s < 3120) type = 'snow';
      if (z === 1 && s > 4090) {
        style = 'ridge';
        type = 'rock';
      }
      if (z === 2 && s > 6580) type = s < 7350 ? 'grass' : 'dirt';
      if (z === 3 && s > 9710) type = s < 10760 ? 'dirt' : 'loose';
      if (z === 4 && s > 12400) type = s < 13100 ? 'mud' : 'dirt';
      if (s > 16100) {
        type = 'street';
        style = 'village';
        w = 4.6;
      }
      if (z) w += Math.sin(s * 0.018) * 0.39;
      if (type === 'ice') g *= 0.56;
    }
    let p = { section, style, wild, type, len, w, g, turn, zone: z, station: s };
    const jump = takeoffs[k]?.find((a) => a[0] === s);
    if (jump) {
      const [, lip, rise, drop, gap, target] = jump;
      const a = {
        ...p,
        w: Math.max(w, wild ? 3.6 : 2.5),
        turn: 0,
        type: 'ramp',
        len: lip,
        g: -rise / lip,
        drop,
        gap,
        exp: 1.76,
        skin: wild && z !== 4 ? 'dirt' : 'deck',
        target,
      };
      parts.push(a);
      Object.assign(p, {
        w: a.w + 0.58,
        section: null,
        type: wild ? 'dirt' : 'concrete',
        len: len - lip,
        station: s + lip,
        void: gap,
        landing: true,
        g: wild ? (gap >= 14 ? 0.075 : 0.162) : 0.14,
        catchBank: s === 37 ? 0.49 : wild ? 1.83 : 0.74,
      });
      last = s + len;
    } else if (s - last < 21) {
      if (wild) p.g = clamp(p.g, 0.155, 0.238);
      p.landing = true;
      p.w = Math.max(p.w, wild ? 3.66 : 2.65);
      if (p.type === 'steps') p.type = 'concrete';
    }
    if (wild && !p.landing && Math.abs(turn) > 8)
      p.bank = -Math.sign(turn) * Math.min(0.23, 0.044 + Math.abs(turn / len) * 0.087);
    if (p.type === 'steps') {
      p.spacing = 0.377 + (s % 11) * 0.006;
      if (len >= 25) {
        p.shelf = 1.53;
        p.shelfAt = len * 0.55;
      }
    }
    p.roots = p.type === 'roots';
    if (d.buildings.length) p.lots = d.buildings.filter((lot) => lot[0] >= s && lot[0] < s + len);
    parts.push(p);
    s += len;
    prior = z;
  }
  const slope = parts.reduce((v, p) => v + (p.type === 'ramp' ? 0 : p.g * p.len), 0),
    gain = parts.reduce((v, p) => v + (p.type === 'ramp' ? p.drop + p.g * p.len : 0), 0);
  for (let p of parts) if (p.type !== 'ramp') p.g *= (d.drop - gain) / slope;
  return finish(parts, city, wild, mega, k);
}
// Sector score. Each gate defines surface, length, half width, fall and sweep.
// Linked radii and width changes keep speed sections separate from chicanes.
const runs = [
  [
    'La selle|glacier|s290/21/24/4 s240/17/19/-21 i145/14/12/11 s265/12/21/32 s185/10/26/-17 i140/9/14/-19 s280/12/24/39',
    'Le cirque|glacier|s245/11/25/-47 i124/9/11/17 s186/10/23/27 l130/7/17/31 s220/9/22/-60 s162/7/16/36 l175/6/19/24',
    'Les blocs|moraine|l182/6/21/47 r92/4/13/-32 g182/5/12/-55 l243/5/17/64 r97/3/19/45 g216/6/14/-83 d178/6/18/28',
    'Le pré|meadow|a275/7/14/38 d145/4/19/-69 a206/5/21/55 d260/6/16/-61 a176/4/13/-39 g145/5/14/57',
    'Sapinière|pine|d190/4/18/36 t86/2.8/15/-29 w158/3/14/-66 m103/3/21/56 d192/4/13/64 t146/3/11/-84 d128/4/15/52',
    'Les Lauzes|village|g192/5/9/-32 p137/3/11/54 c116/3/7/-59 p210/4/18/31 c180/4/12/-55 p326/6/8/26',
  ],
  [
    'Cumbre|glacier|s235/19/27/-9 i180/16/14/14 s200/13/24/-33 l189/10/14/48 s142/8/18/-53 s212/9/22/42',
    'Escoria|moraine|r117/6/16/-47 l196/7/24/63 l162/5/26/-57 g240/7/19/49 l148/4/21/63 r139/4/15/-50 g185/6/19/-66',
    'Las agujas|quarry|l170/5/23/49 g127/4/13/32 r147/3/14/-87 d160/5/18/71 g219/6/24/43 l179/4/23/-59 d169/3/14/-55',
    'El filo|ridge|d180/5/15/62 a132/5/22/-45 d155/4/16/78 r203/4/19/-55 a220/6/14/-32 g213/4/16/77',
    'Bosque rojo|cloud|d133/3/16/-48 w141/3/21/-52 t103/2.8/19/92 d106/3/11/-62 m122/4/11/36 g152/5/14/-56 t99/3/13/51 d132/4/18/62',
    'Río Claro|meadow|w117/5/10/-56 g155/4/16/34 d190/6/11/-76 a246/5/10/64 p274/6/10/28 p309/7/7/-30',
  ],
  [
    'White ridge|glacier|s212/20/16/0 s211/17/21/39 i144/13/9/-26 s173/9/17/21 s246/10/22/-52',
    'North bowl|ridge|s203/9/17/57 l119/7/14/-45 g164/7/17/43 d222/6/22/-58 g150/5/13/66 d237/7/16/-36',
    'Ski patrol|meadow|a240/6/19/-26 w194/5/21/60 a213/6/23/44 m121/4/16/-48 d147/4/19/-29 a264/5/17/46',
    'Red gate|pine|t141/3/12/-77 d113/4/15/54 w126/3/19/-66 t125/3/14/38 d193/5/20/35 m133/3/19/-64 d145/4/12/57',
    'Cedar chute|cloud|m138/4/17/-26 t132/3/22/54 w136/3/13/-71 d130/4/14/38 t96/2.7/19/-40 m146/3/18/78 w143/3/13/-57',
    'Lanterns|village|d166/4/15/53 g168/5/17/-67 p234/4/11/47 c155/3/10/-69 p180/5/8/29 p240/6/9/5',
  ],
];
const types = {
  s: 'snow',
  i: 'ice',
  l: 'loose',
  r: 'rock',
  g: 'gravel',
  a: 'grass',
  d: 'dirt',
  t: 'roots',
  w: 'wet',
  m: 'mud',
  p: 'street',
  c: 'stone',
};
function mass(city) {
  let parts = [],
    s = 0;
  runs[city - 19].forEach((zone, z) => {
    let [section, style, legs] = zone.split('|');
    for (let token of legs.split(' ')) {
      const type = types[token[0]],
        [length, w, g, sweep] = token.slice(1).split('/').map(Number),
        count = Math.ceil(length / (style === 'glacier' ? 83 : 61));
      for (let j = 0; j < count; j++) {
        let len = Math.round(((j + 1) * length) / count) - Math.round((j * length) / count),
          turn = (sweep * (Math.sin(Math.PI * ((j + 0.5) / count)) ** 2 * 1.18 + 0.41)) / count;
        const p = {
          section,
          station: s,
          zone: z,
          wild: true,
          style,
          len,
          w,
          g: (g / 100) * (1 + 0.115 * Math.sin(s / 113)),
          turn,
          type,
          roots: type === 'roots',
        };
        if (w <= 7 && Math.abs(turn) > 6)
          p.bank = -Math.sign(turn) * Math.min(0.26, 0.072 + 0.0014 * Math.abs(sweep));
        if ((type === 'dirt' || type === 'grass' || type === 'gravel') && j === 1 && w >= 4) {
          p.swell = 0.43;
          p.hit = {
            side: s % 2 ? 1 : -1,
            lip: len * 0.41,
            len: 7,
            rise: 0.86,
            inner: w * 0.42,
            type: 'dirt',
            exp: 1.68,
          };
        }
        if ((type === 'rock' || type === 'loose' || type === 'roots') && w >= 3 && j === 1)
          p.obstacle = [len * 0.57, (s % 2 ? 1 : -1) * w * 0.58, 0.52, 0.74, 'rock'];
        parts.push(p);
        s += len;
        section = null;
      }
    }
  });
  return finish(parts, city, true, true);
}
function finish(parts, city, wild, mega, key) {
  const t = setPieces(trackModel(parts), city);
  Object.assign(t, { wild, mega, geo: key });
  t.marks = [0];
  let prev = 0;
  for (let p of t.list) {
    if (p.start - prev >= 64 && p.type !== 'ramp' && !p.landing && !p.void && Math.abs(p.k) < 0.031) {
      t.marks.push(p.start);
      prev = p.start;
    }
    if (t.mega && p.style === 'glacier' && p.id > 0) p.fans = null;
    p.localBlocks = t.blocks.filter((o) => o.s > p.start - 4 && o.s < p.end + 4);
  }
  t.stands = t.list.filter((p) => p.fans);
  return t;
}
export function newTrack(i) {
  if (i === 27) return basin(5);
  return i < 22 ? mass(i) : circuit(i, expansion[i - 19].key);
}
