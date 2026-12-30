import { Run, record } from './session.js';
import { touch } from './field.js';
import { groundType } from './lines.js';
import { spawn, dt, clamp, info, wetness, personal } from './physics.js';
const { abs, sin, cos, sqrt, sign, min, max, atan } = Math;
const surnames =
  'Frey Rojas Ali Park Berg Boyd Mori Rossi Petit Evans Costa Müller Hall Young Silva Marin Finn Diaz Scott Idris Wells Song Cruz Keller Klein Vega Cohen Wood Sato Martin Moreau Gray Mora Fox Wright Costa Yang Hill Anders Torres Ng Hall Baker Vega Vincent Rush Li Serrano Zhou Bell'.split(
    ' ',
  );
export const gridSizes = [0, 12, 24, 36, 50];
export function gridSize(opt, view) {
  return (
    gridSizes[opt.pack] ||
    (view.mobile ? (view.quality <= 1 ? 12 : 24) : view.quality <= 1 ? 24 : view.quality === 2 ? 36 : 50)
  );
}
function pilot(a, t, wet) {
  const b = a.run.b,
    u = a.command,
    p = t.at(b.s),
    s = b.s,
    v = b.v,
    ability = a.ability;
  const aim = 2.7 + v * 0.26,
    k = (t.dir(s + aim) - t.dir(s)) / aim;
  const width = Math.min(t.width(s), t.width(s + v * 0.9));
  const traction = info[groundType(p, s, b.x)][0] * (1 - 0.28 * wet) * (1 + 0.4 * abs(p.bank || 0));
  let top = a.pace * (1 - 0.085 * wet),
    target = 0;
  // Scan the next braking zones, including unfavourable cambers and lower-grip exits.
  for (let i = p.id; i < t.list.length; i++) {
    const f = t.list[i],
      d = f.start - s;
    if (d > 114) break;
    const grip = info[f.type][0] * (1 - 0.29 * wet) * (1 + 0.5 * abs(f.bank || 0));
    const apex = sqrt(((4.55 + 3.27 * ability) * grip) / max(0.0001, abs(f.k)));
    const comfort =
      (f.type === 'roots'
        ? 13.2
        : f.type === 'loose'
          ? 16.6
          : f.type === 'ice'
            ? 17.9
            : f.type === 'rock'
              ? 15.8
              : 26) +
      ability * 4.9;
    const safe = min(apex, comfort);
    top = min(top, sqrt(safe * safe + max(0, d - v * 0.39) * (5.3 + 3.4 * ability) * traction));
    if (f.obstacle) {
      const D = f.start + f.obstacle[0] - s;
      if (D >= -6 && D < 36)
        target -= sign(f.obstacle[1]) * clamp((36 - D) / 17) * clamp((D + 6) / 10) * 1.63;
    }
  }
  const line = clamp((s - 38) / 119);
  const wave = sin(a.phase + s * 0.012) * 0.32 + cos(s * 0.033 + a.phase * 3) * 0.12;
  const turn = clamp(k * 36, -1, 1);
  const lane = clamp(a.side * 0.54 + wave + 0.19 * turn, -0.9, 0.9);
  target += (1 - line) * a.x * min(1, (width - 1) / t.list[0].w) + line * lane * min(6, width - 0.68);
  // Confident riders play for speed on the fast line. Others aim for
  // the softer snow at the margins, particularly before a change of direction.
  if (p.type === 'ice' && width > 5 && ability < 0.63) {
    const edge = a.side > 0 ? 1 : -1;
    target += (edge * width * 0.74 - target) * clamp(0.81 - ability) * 1.19;
  }
  let draft = 0,
    pass = 0;
  const neighbours = a.neighbours;
  for (let j = 0; j < neighbours.length; j++) {
    const n = neighbours[j].b,
      ds = n.s - s,
      dx = n.x - b.x;
    if (ds > 15 || ds < -4 || abs(dx) > 3.6) continue;
    if (ds > 1.6 && abs(dx) < 1.4) draft = max(draft, clamp((13 - ds) / 8) * (1 - abs(dx) / 1.4));
    let side = abs(dx) > 0.27 ? -sign(dx) : abs(b.x) > 0.6 ? -sign(b.x) : a.side >= 0 ? 1 : -1;
    if (ds > 0 && ds < 12 && abs(dx) < 1.28) {
      if (abs(b.x + side * 1.53) > width - 0.56) side = -side;
      const opportunity = v - n.v > 0.26 || n.brake > 0.28;
      pass += side * clamp((11 - ds) / 8) * (opportunity ? 1.82 : 1.04);
      if (ds < 4 && abs(dx) < 0.85) top = min(top, n.v + clamp((ds - 2.1) * 0.81, -1.8, 1.4));
    } else if (abs(ds) < 2.65 && abs(dx) < 1.32) {
      pass -= sign(dx || a.side) * (1.33 - abs(dx)) * 1.35;
    } else if (ds < -1.8 && n.v > v + 0.46 && abs(dx) > 0.96) {
      pass += sign(dx) * 0.27 * ability;
    }
  }
  // Riders occasionally miss a braking point. The normal contact model decides the outcome.
  const lapse = Math.pow(max(0, sin(s * 0.021 + a.phase)), 16) * (1 - ability) * clamp((s - 100) / 100);
  target += lapse * sin(s * 0.16) * 1.48;
  const rail = max(0.28, width - 0.78);
  target = clamp(target + clamp(pass, -1.65, 1.65), -rail, rail);
  a.target += (target - a.target) * (0.19 + ability * 0.19);
  top += lapse * 2.42;
  b.draft = draft;
  const brake = clamp(0.065 + (v - top) * 0.72);
  let force =
    k * v * v + (a.target - b.x) * 3.96 + (t.dir(s) - b.angle) * v * 3.86 - b.yaw * 1.04 + k * v * 1.04;
  const cap = traction * (7.4 + ability * 0.86) * (1 - 0.55 * brake) + lapse;
  force = clamp(force, -cap, cap);
  const delta = atan((1.28 * force) / max(0.5, v * v)) / min(0.62, atan(13.312 / (v * v + 0.35)));
  u.steer = clamp(
    (sign(delta) * (sqrt(0.1024 + 2.72 * abs(delta)) - 0.32)) / 1.36 -
      0.108 * b.wear[3] * b.bend -
      0.093 * b.wear[0] * sin(b.spin),
    -1,
    1,
  );
  u.brake = brake;
  u.pedal = clamp((top - v) * 1.15) * a.drive;
  u.pump = p.swell && v > 9 && s - p.start > p.len * 0.5;
  u.jump = false;
  if (p.roots && v > 8 && a.hop && s - p.start > 6 && s - p.start < 8 && abs(k) < 0.005 && !b.airborne)
    u.jump = true;
}
export class MassStart {
  constructor(r, opt, count) {
    r.b.draft = r.before.draft = 0;
    this.r = r;
    this.clock = 0;
    this.passes = 0;
    this.lastBattle = -10;
    let seed = (Math.random() * 2147483647) | 0;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const cols = count > 36 ? 11 : count > 12 ? 9 : 7,
      rows = Math.ceil((count + 1) / cols),
      mid = Math.floor(cols / 2),
      center = Math.floor(rows / 2) * cols + mid;
    const t = r.track;
    this.visual = [];
    this.order = [];
    this.density = 0;
    const shared = { ...r.opt, sense: 1, braking: 1, assist: 0, bike: 0 },
      setup = personal();
    this.bots = Array.from({ length: count }, (_, id) => {
      let i = id >= center ? id + 1 : id;
      const x = ((i % cols) - mid) * min(3.08, (t.list[0].w - 2) / mid) + (random() - 0.5) * 0.86;
      const s = (Math.floor(rows / 2) - Math.floor(i / cols)) * 3.54 + (random() - 0.5) * 0.85;
      const run = new Run(t.city, 5, 0, shared, setup);
      const b = (run.b = spawn(t, s));
      b.draft = 0;
      b.x = x;
      b.y = t.road(s, undefined, x);
      run.before = { ...b };
      run.rivalTape = run.massBot = true;
      run.tape = [record(b, 0)];
      const ability = clamp(0.08 + 0.18 * opt.skill + random() * 0.29 - 0.11, 0.04, 1);
      return {
        id,
        started: true,
        run,
        x,
        target: x,
        ability,
        command: { steer: 0, brake: 0, pedal: 0 },
        name: String.fromCharCode(65 + ((id * 9) % 26)) + '. ' + surnames[id],
        side: (random() - 0.5) * 1.9,
        pace: 13.5 + ability * 11.25 + random() * 2.36,
        drive: 0.65 + 0.25 * ability + 0.1 * random(),
        hop: random() < ability,
        phase: random() * 6.28,
        reaction: Math.floor(4 + random() * 32 * (1.1 - ability * 0.62)),
        neighbours: [],
        frame: { id, b: null },
      };
    });
    this.rank = 1 + this.bots.filter((a) => a.run.b.s > 0).length;
    this.player = { run: r, id: -1, neighbours: [] };
    this.order = [...this.bots, this.player];
  }
  step(tail = false) {
    const me = this.r,
      track = me.track,
      order = this.order,
      now = ++this.clock,
      wet = wetness(me.opt.weather, now * dt);
    // A longitudinal sweep replaces quadratic all-pairs contact testing.
    if (now % 6 === 1) {
      order.sort((a, b) => a.run.b.s - b.run.b.s);
      let density = 0,
        slip = 0;
      for (let i = 0; i < order.length; i++) {
        const a = order[i],
          b = a.run.b;
        a.neighbours.length = 0;
        if (a.run.done || a.run.strike || a.dnf) continue;
        for (let j = i + 1; j < order.length; j++) {
          const c = order[j],
            d = c.run.b,
            ds = d.s - b.s;
          if (ds > 18) break;
          if (c.run.done || c.dnf || c.run.strike || abs(b.x - d.x) > 5.6) continue;
          a.neighbours.push(c.run);
          c.neighbours.push(a.run);
          if (a.id < 0 || c.id < 0) density += clamp(1 - (ds + abs(b.x - d.x)) * 0.074);
          if (a.id < 0 && ds > 1.6) slip = max(slip, clamp((13 - ds) / 8) * clamp(1 - abs(b.x - d.x) / 1.4));
        }
      }
      me.b.draft = slip;
      this.density = density;
    }
    let rank = 1;
    for (const a of this.bots) {
      const q = a.run;
      if (a.dnf) continue;
      if (!q.done) {
        const close = abs(q.b.s - me.b.s) < 89;
        q.onFilm = close && !tail;
        if (!q.strike && now >= a.reaction && ((now + a.id) % (close ? 8 : 12) === 0 || now === a.reaction))
          pilot(a, track, wet);
        q.tick(a.command);
        a.command.jump = false;
        if (!Number.isFinite(q.b.x + q.b.y + q.b.s + q.b.v))
          throw Error('Mass start rider ' + a.id + ' at ' + now);
        if (q.crashes > 70 || q.time > track.end / 2 + 180) a.dnf = true;
      }
      if (!a.dnf && (q.done || q.b.s > me.b.s)) rank++;
    }
    for (let i = 0; i < order.length; i++) {
      const a = order[i];
      if (a.dnf || a.run.done || a.run.strike) continue;
      for (let j = i + 1; j < order.length; j++) {
        const c = order[j];
        if (c.run.b.s - a.run.b.s > 5) break;
        if (!c.dnf && abs(c.run.b.x - a.run.b.x) < 0.95) touch(a.run, c.run);
      }
    }
    if (rank < this.rank && me.b.s > 18 && !me.strike && !tail) {
      this.passes += this.rank - rank;
      if (me.time - this.lastBattle > 5) {
        me.event('Inside pass', 9.5, 4, 0.72);
        this.lastBattle = me.time;
      }
    }
    this.rank = rank;
  }
  states(alpha) {
    this.visual.length = 0;
    for (const a of this.bots)
      if (!a.dnf && !a.run.done && abs(a.run.b.s - this.r.b.s) < 83) {
        a.frame.b = a.run.sample(alpha);
        this.visual.push(a.frame);
      }
    return this.visual;
  }
  finish() {
    const r = this.r;
    // A trailing rider can still beat a penalised time. Simulate only riders in contention.
    while (
      this.clock * dt < r.time &&
      this.bots.some(
        (a) => !a.dnf && !a.run.done && a.run.time < r.time && r.end - a.run.b.s < (r.time - a.run.time) * 60,
      )
    )
      this.step(true);
    let rows = [
      { name: 'You', time: r.time, crashes: r.crashes, left: 0 },
      ...this.bots.map((a) => ({
        name: a.name,
        time: a.run.time,
        dnf: a.dnf,
        crashes: a.run.crashes,
        left: a.run.done ? 0 : max(1, Math.round(r.end - a.run.b.s)),
      })),
    ];
    rows.sort((a, b) => Number(!!a.dnf) - Number(!!b.dnf) || a.left - b.left || a.time - b.time);
    r.won = rows[0].name === 'You';
    if (rows.some((v) => v.name !== 'You' && !v.left && abs(v.time - r.time) < 1.4)) {
      r.close = true;
      r.event('Photo finish', 12, 5, 0.61);
    }
    return rows;
  }
  reel() {
    return this.bots
      .filter((a) => a.run.tape.length > 1)
      .map((a) => ({ id: a.id, delay: 0, tape: a.run.tape }));
  }
}
