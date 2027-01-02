(() => {
"use strict";
// ---------- World (portrait) ----------
const W = 620, H = 1000;
const VS = [100, 310, 520];            // vertical streets (x)
const HS_ALL = [90, 340, 590, 840];    // horizontal streets (y)
const LOCK_Y = 715;                    // below this line is the old quarter (new plot)
const ST = 34;
const SWK = 10, LAMP_LAT = ST / 2 + 4, PED_LAT = ST / 2 + 3 + SWK / 2 + 1;   // invented quarter: a 10-unit sidewalk past the kerb; lamps stand at the kerb, people walk in the middle
const DEPOT = {x:520, y:150};
const PARK = [327, 357, 176, 216];     // x, y, w, h
// BQ0 (the real Borča quarters from OpenStreetMap) is in borca-map.js
// a town the player downloaded (see CITY below) is added after Borča as one more part, "my"
const CITYD = (() => { try { const d = JSON.parse(localStorage.getItem("lightThemUp.city") || "null"); return d && d.q && d.q.length ? d : null; } catch (e) { return null; } })();
// A town is one grid of 3×3-quarter blocks ("parts"): "my" is the block in the middle, "my:1,-1" the one to the right and above.
// CITYD.parts = [{k, bi, bj, name, ok, n}] (ok: downloaded, n: playable quarters), CITYD.fill = places without enough streets (river, park), only drawn on the map of quarters.
const isMy = q => !!q && typeof q.part === "string" && q.part.startsWith("my");
const cityName = () => CITYD ? CITYD.name.split(",")[0] : "";
const BQ = CITYD ? {k:BQ0.k, parts:[...BQ0.parts, ["my", CITYD.name]], q:[...BQ0.q, ...CITYD.q]} : BQ0;
const MAPSEL = (() => { try { const v = localStorage.getItem("lightThemUp.map") || ""; return v.startsWith("borca:") ? +v.slice(6) : v.startsWith("iz:") ? "iz" + v.slice(3) : -1; } catch (e) { return -1; } })();
// invented quarters 2 and 3 (inv-maps.js) are played like real quarters; they are not in Borča's grid
const IZ = typeof IQ !== "undefined" ? IQ : [];
const MAP = typeof MAPSEL === "string" ? IZ[+MAPSEL.slice(2)] || null : MAPSEL >= 0 && BQ.q[MAPSEL] && !BQ.q[MAPSEL].lite ? BQ.q[MAPSEL] : null;
const IZM = !!MAP && MAP.part === "iz";   // in invented quarter 2 or 3
const IZ_PAY = {ind:.8, tow:1.25, sea:1.4}, IZ_GANG = {ind:1.35, tow:1, sea:1.6}, IZ_THIEF = {ind:1, tow:.6, sea:.85};   // industry: stronger gang, less pay; towers: more residents, more thieves; the sea town (new world): pays the most, the strongest gang
const SEA = !!MAP && MAP.style === "sea";   // the new world after prestige: its own businesses

const FIXTURES = {
  ul: {id:"ul", key:"1", short:Tx("Ulična LED"), name:Tx("Ulična LED"), kind:"ulica", style:"moderna", tone:"hladno", r:120, cost:25, repair:15, armor:1.8, col:[200,225,255], css:"var(--pro)"},
  kl: {id:"kl", key:"2", short:Tx("Klasični"), name:Tx("Klasični stub"), kind:"ulica", style:"klasična", tone:"toplo", r:105, cost:25, repair:15, armor:1.3, col:[255,186,100], css:"var(--sodium)"},
  re: {id:"re", key:"4", short:Tx("Retro"), name:Tx("Retro ulična"), kind:"ulica", style:"retro", tone:"toplo", r:112, cost:30, repair:16, armor:1.5, col:[255,214,150], css:"#e8b86a"},
  fe: {id:"fe", key:"3", short:Tx("Fenjer"), name:Tx("Fenjer"), kind:"park", style:"klasična", tone:"toplo", r:95, cost:20, repair:12, armor:1.0, col:[255,205,135], css:"var(--fen)"},
};

// A town the player downloaded (not Borča, not the invented quarters): fewer lamps that shine further and cost a bit more, so a big real map stays clear on a phone
const TOWN = isMy(MAP), TOWN_GAP = 160;
if (TOWN) for (const F of Object.values(FIXTURES)) { F.r = Math.round(F.r * 1.3); F.cost = Math.round(F.cost * 1.3); F.repair = Math.round(F.repair * 1.3); }

const SFX = (() => {
  let ctx = null;
  let muted = false; try { muted = localStorage.getItem("lightThemUp.sound") === "off"; } catch (e) {}
  const play = (freq, type, dur, vol = 0.08, slide = 0) => {
    if (muted) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  };
  return {
    click: () => play(520, "sine", 0.06, 0.05),
    buy: () => { play(580, "triangle", 0.09, 0.08); setTimeout(() => play(880, "triangle", 0.14, 0.08), 70); },
    coin: () => { play(980, "sine", 0.08, 0.06); setTimeout(() => play(1310, "sine", 0.12, 0.06), 60); },
    catch: () => { play(440, "square", 0.12, 0.06, 880); setTimeout(() => play(660, "square", 0.15, 0.06, 1100), 110); },
    smash: () => play(160, "sawtooth", 0.22, 0.1, 45),
    err: () => play(180, "sawtooth", 0.15, 0.07, 130),
    done: () => { play(660, "sine", 0.1, 0.06); setTimeout(() => play(990, "sine", 0.18, 0.06), 90); },
    fizz: () => play(1400, "sine", 0.18, 0.04, 300),
    alarm: () => { for (let i = 0; i < 4; i++) setTimeout(() => play(i % 2 ? 620 : 880, "square", 0.12, 0.05), i * 130); },
    outage: () => play(140, "sawtooth", 0.7, 0.09, 35),
    night: () => { play(330, "sine", 0.35, 0.05, 250); setTimeout(() => play(247, "sine", 0.5, 0.05, 196), 260); },
    dawn: () => [523, 659, 784].forEach((f, i) => setTimeout(() => play(f, "triangle", 0.22, 0.06), i * 110)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => play(f, "square", 0.16, 0.05), i * 100)),
    fail: () => [392, 330, 262].forEach((f, i) => setTimeout(() => play(f, "sawtooth", 0.22, 0.06), i * 150)),
    honk: () => { play(392, "square", 0.12, 0.05); setTimeout(() => play(392, "square", 0.18, 0.05), 160); },
    hum: () => { play(110, "sawtooth", 0.25, 0.025, 98); },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem("lightThemUp.sound", muted ? "off" : "on"); } catch (e) {} if (!muted) this.click(); return muted; }
  };
})();
const BULBS = {
  // Like a real shop, cheapest first: Obična, Jaka (more light, more power), Štedljiva (half the power, lasts longer), LED čip (the best: full light, half the power, lasts longest)
  ob: {id:"ob", name:Tx("Obična"), rf:1, power:2, life:300, cost:12},
  ja: {id:"ja", name:Tx("Jaka"), rf:1.2, power:3, life:220, cost:16},
  st: {id:"st", name:Tx("Štedljiva"), rf:.9, power:1, life:450, cost:22},
  led: {id:"led", name:Tx("LED čip"), rf:1.05, power:1, life:650, cost:32},
};
const COMBOS = {};
function combo(f, b) {
  const id = f + "+" + b; if (COMBOS[id]) return COMBOS[id];
  const F = FIXTURES[f], B = BULBS[b];
  return COMBOS[id] = {id, f:F, b:B, name:`${F.name} · ${B.name}`, kind:F.kind, style:F.style, tone:F.tone, col:F.col, css:F.css,
    r:Math.round(F.r * B.rf), power:B.power, life:B.life, armor:F.armor, get cost() { return F.cost + B.cost; }, repair:F.repair, get bulbCost() { return B.cost; }};
}
// A new lamp needs a cable from the nearest power source (the generator or a power cabinet you placed):
// the first CABLE_FREE units are free, then every unit costs CABLE_K $. Far lamps are pricier; cabinets make them cheaper.
const CABLE_FREE = 60, CABLE_K = .13, PBOX_COST = [400, 1200, 3600], PBOX_CAP = 8;
const powerSrc = () => [{x:GOFF.x + 30, y:GOFF.y + 150, gen:true}, ...(S.pbox || [])];
function cableTo(s) { let d = 1e9, src = null; for (const q of powerSrc()) { const v = Math.hypot(q.x - s.x, q.y - s.y); if (v < d) { d = v; src = q; } } return {d, src, cost:Math.round(Math.max(0, d - CABLE_FREE) * CABLE_K * (S.ug.lv >= 2 ? .7 : 1))}; }
const instCost = (m, s) => m.cost + (s ? cableTo(s).cost : 0);
const OLD_IDS = {na:["kl", "ob"], led:["ul", "ob"], pro:["ul", "ja"], fen:["fe", "ob"]};
function modelFrom(id) {
  if (typeof id !== "string") return null;
  if (id.includes("+")) { const [f, b] = id.split("+"); return FIXTURES[f] && BULBS[b] ? combo(f, b) : null; }
  const o = OLD_IDS[id]; return o ? combo(o[0], o[1]) : null;
}
const toolModel = () => FIXTURES[S.tool] ? combo(S.tool, S.bulb) : null;
const BASE = {x:-14, y:340};
const ENTRIES = [90, 340, 590];   // the gang's quarter lies past the left edge, with three street exits
const ROUTES = [
  {id:"sever", pts:[[-14,90],[310,90],[310,340],[640,340]]},
  {id:"istok", pts:[[-14,90],[520,90],[520,-20]]},
  {id:"sredina", pts:[[-14,340],[640,340]]},
  {id:"park", pts:[[-14,340],[310,340],[310,590],[640,590]]},
  {id:"zapad", pts:[[-14,340],[100,340],[100,-20]]},
  {id:"jug", pts:[[-14,590],[520,590],[520,340],[640,340]]},
  {id:"stari", plot:true, pts:[[-14,590],[100,590],[100,840],[640,840]]},
];
const TURF_X = 60;   // the gang's own doorstep at the left edge: never closed
const REF = {cost:10, r:60, max:5, col:[214,240,255]};
const PATROL = {cost:40, r:85, speed:170, calm:30};
// Local police (bought once, then a wage every dawn): one car that goes round the quarter day and night. It sees only what is near it,
// so the paid patrol (the whole quarter, then a quiet spell) is still worth calling.
const COP = {cost:220, wage:25, speed:64, chase:125, see:190, scare:55, rest:15};
const GEN_CAP = [20, 32, 50, 80], GEN_COST = [100, 200, 360];
const PLOT_GEN = 16, TRAFO_CAP = 24, TRAFO_COST = [300, 450, 650];
const DISPATCH_COST = 250, LOAN_AMOUNT = 200, LOAN_BACK = 245, LOAN_RATE = 35, MAX_CARS = 4;
const SOLAR_CAP = 20, SOLAR_COST = 350, UPS_COST = 220, UPS_SEC = 15, OVER_MAX = 1.1;
const genCap = () => Math.round((GEN_CAP[S.genLv] + (S.pbox || []).length * PBOX_CAP + (S.trafo || 0) * TRAFO_CAP + (S.unlocked && !MAP ? PLOT_GEN : 0) + (S.solar ? SOLAR_CAP : 0)) * (S.ug.lv >= 3 ? 1.1 : 1));
const VAN_COST = [100, 200, 350];
const SPEED_MULT = [1, 1.35, 1.75, 2.2], SPEED_COST = [80, 160, 300];
const PLOT_COST = 800;
const WORK_TIME = 2.4;
const INCOME_PER_HOUSE = 0.18;
const FUEL_PER_POWER = 0.012;   // $ per second per power unit at night
const LIGHT_K = 0.9;
const LAMP_HP = 5;
const NIGHT_LEN = 75, DAY_LEN = 35;
// seasons follow the real calendar (south of the equator they are turned around): winter has long nights, summer short ones, and each season has its own weather
const SEASONS = {
  winter:{id:"winter", name:Tx("Zima"), ico:"❄", night:95, day:30, wx:{snow:.3, fog:.2}},
  spring:{id:"spring", name:Tx("Proleće"), ico:"🌱", night:75, day:35, wx:{rain:.3, fog:.1, storm:.08}},
  summer:{id:"summer", name:Tx("Leto"), ico:"☀", night:60, day:42, wx:{storm:.15, rain:.1}},
  autumn:{id:"autumn", name:Tx("Jesen"), ico:"🍂", night:85, day:32, wx:{rain:.3, fog:.25, storm:.05}},
};
const SEASON = () => { const lat = isMy(MAP) && CITYD ? +CITYD.lat : 44.9; let m = new Date().getMonth(); if (lat < -5) m = (m + 6) % 12; return SEASONS[m === 11 || m < 2 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn"]; };
const WX_K = {fog:.75, rain:.88, snow:.85};   // how far the light reaches in that weather
const wxK = () => S.phase === "night" && WX_K[S.weather] || 1;
const WX_WEAR = {rain:1.4, storm:1.4, fog:1.25, snow:1.3};   // wet and damp nights wear bulbs out faster
const wxWear = () => (S.phase === "night" && WX_WEAR[S.weather] || 1) * (S.ug.lv >= 4 ? .8 : 1);
const WX_LABEL = () => ({fog:Tx("Magla: domet −25%"), storm:Tx("Oluja: pazi na stare lampe"), rain:Tx("Kiša: domet −12%"), snow:Tx("Sneg: domet −15%, kombiji sporiji")})[S.weather] || "";
const SAT_UP = 1 / 60, SAT_DOWN = 1 / 12;   // satisfaction per second lit / dark at night
const SAVE_KEY = MAP ? "lightThemUp.borca.q" + MAP.id : "lightThemUp.save.v2";
const SENSOR_COST = 30, GLASS_COST = 25, SENSOR_DIM = .35, FOG_K = .75;
// special spots: lit at night they earn a fixed bonus, but thieves and hooligans love them
const SPOTS = [{id:"kiosk", name:Tx("Trafika"), x:334, y:114}, {id:"bus", name:Tx("Stajalište"), x:462, y:316}];
const spotRate = () => .25 + .02 * S.night;   // $ per second while lit at night
const subsidy = () => stars() >= 4;
const CRANE_COST = 280, ARMOR_COST = 260;
// new zones: bought in the shop, then they have their own taste in light and pay more
const ZONES2 = {
  ind:{key:"zInd", name:Tx("Industrijska zona"), r:[537, 357, 83, 216], cost:400, mult:1.6},
  cen:{key:"zCen", name:Tx("Centar · Šetalište"), r:[117, 357, 176, 216], cost:450, mult:1.4},
};
const hOn = h => !h.gone && (!h.plot || S.unlocked) && (!h.fac || S.zInd);
const inRect = (x, y, r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
const zoneAt = (x, y) => { for (const k in ZONES2) { const z = ZONES2[k]; if (S[z.key] && inRect(x, y, z.r)) return k; } return null; };
// reputation as 1-5 stars, each level gives a perk
const STAR_AT = [25, 50, 75, 90];
const stars = () => 1 + STAR_AT.filter(v => S.rep >= v).length;
const starStr = n => "★".repeat(n) + "☆".repeat(5 - n);
const STAR_PERK = [Tx("Osnovni nivo"), Tx("Stanari plaćaju 5% više"), Tx("Tenderi plaćaju 15% više"), Tx("LED čip 15% jeftiniji i stanari javljaju lopove"), Tx("Grad daje +60 $ svake zore i popravke su 20% jeftinije")];
const TARIFF = 1.4;   // expensive power night: +40%
const wageOf = () => (S.cop ? COP.wage : 0) + (S.plow && S.snow.lv > .04 ? PLOW.wage : 0) + (vans.length - 1) * 20 + S.speedLv * 10 + mgrLvSum() * MGR_WAGE;   // paid every dawn

const DEFAULTS = () => ({nst:{lit:0, t:0, scared:0, caught:0, smashed:0}, req:null, reqAt:-1, mgr:{}, pbox:[], inv:{}, firm:{}, deal:null, deals:{}, dealOffer:null, dealCd:0, dealTh:0, cc:{}, firmUp:{}, firmHouse:{}, rival:null, rivals:{}, rivalHouse:{}, rushT:null, ads:[], nar:{offers:[], work:[], t:4, id:1, fresh:0, vans:0, fix:0}, gala:null, galaCd:0, ug:{q:[], done:0, lv:1, sw:0, last:""}, spic:null, spicCd:0, snow:{left:0, lv:0, n:0, cd:0, c:""}, plow:false, earn:0, proj:0, ev:null, nextEv:"", money:140, t:0, genLv:0, speedLv:0, unlocked:!!MAP, paused:true, started:false, tool:null,
  order:0, scared:0, broken:0, flashCd:0, spawnT:10, used:0, inc:0, cover:0, coverT:0, goal:0, banner:null,
  night:1, phase:"night", phaseT:SEASON().night, nLen:SEASON().night, nightVal:0, nightN:0, dayRate:0, led:{pay:0, fuel:0, buy:0, bounty:0, theft:0, mis:0, obj:0, wage:0, ten:0, inv:0, firm:0, adv:0}, report:"", weather:"", stormT:0, addon:null, dawn:null, dispOff:false, tariff:1, crane:false, armor:false, zInd:false, zCen:false, heat:false, lastStars:2, out:0, outAt:-1, thiefT:20, patrol:null, calm:0, tips:{}, genHp:1, dispatch:false, loan:0, tender:null, tenderCd:2, rep:30, carT:3, dispT:1, honkT:0, nightTheft:0, trafficCount:0, trafficPay:0, trafo:0, solar:false, xmas:0, deco:{}, ups:false, upsCharge:0, trip:0, tripCd:0, upsOn:false, humT:0, big:false, bigBroke:0, mission:null, guard:false, cop:false, bossAt:-1, sabAt:-1, bulb:"ob", gang:{presence:60, rage:0, gone:false, lv:1, back:0}, dark:.78, sel:null, hover:null, pending:null, msgT:0, moodHappy:0, moodSad:0, sat:0});
const S = DEFAULTS();
let thieves = [], traffic = [], peds = [];
let copCar = null;   // the local police car while S.cop
let plow = null, SNC = null, SNG = [], SNB = null, snowV = 0;   // the snow plough and the street cells under snow (see "Snow")
function snowReset() { plow = null; snowV++; SNC = null; }
const cops = () => [S.patrol, copCar].filter(Boolean);
const sirenOn = o => !!o && o.siren > performance.now();   // blue and red lights turning; else the bar only glows
const CARS = [{x:119, y:228, v:1, col:"#8a2f2f"}, {x:291, y:625, v:1, col:"#2f5a8a"}, {x:539, y:262, v:1, col:"#c9c9c9"}, {x:200, y:109, v:0, col:"#3d7a4a"}, {x:405, y:321, v:0, col:"#b88a2f"}, {x:240, y:609, v:0, col:"#5a3d7a"}];   // parked at the kerb, half on the sidewalk, clear of the traffic lanes
const THIEF = {work:7, steal:15, reward:20};
// Harder nights (from night 6): a gang boss, a saboteur who sneaks to the generator, blackouts in the invented quarter too
const HARD_FROM = 6;
const hardLv = () => S.night >= HARD_FROM ? Math.min(5, 1 + Math.floor((S.night - HARD_FROM) / 3)) : 0;   // 1..5, one step every 3 nights
const BOSS = {hp:3, reward:40}, SAB = {work:6, reward:40, trip:18, hurt:.12}, GUARD_COST = 160;
const genSpot = () => ({x:GOFF.x + 56, y:GOFF.y + 150});   // just beside the generator house, where the saboteur works
const GANG_NAMES = [Tx("Banda"), Tx("Crni vukovi"), Tx("Noćne senke"), Tx("Gvozdene pesnice")];
let slots = [], houses = [], vans = [], hoods = [], jobs = [], parts = [], rocks = [], floats = [], flashes = [], refls = [], zones = [];

const hs = () => S.unlocked ? HS_ALL : HS_ALL.slice(0, 3);
const boundY = () => S.unlocked ? H : LOCK_Y;
const VH = () => S.unlocked ? H : LOCK_Y + 78;   // visible map height: only a strip of the old quarter while it is locked
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rnd = (a, b) => a + Math.random() * (b - a);
const inPark = (x, y) => MAP ? inParkMap(x, y) : x > PARK[0] && x < PARK[0] + PARK[2] && y > PARK[1] && y < PARK[1] + PARK[3];
let seed = 7;
const srand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- Real map: a quarter of Borča from OpenStreetMap, the same game on real streets ----------
const DIST0 = MAP && MAP.dist ? MAP.dist : MAP ? (() => { let a = 0, b = 0; for (const [k] of MAP.bldg) { if (k === 1) a++; if (k === 2) b++; } return b / Math.max(1, a + b) > .2 ? "novi" : "stari"; })() : "novi";
const qStyle = q => { if (q.lite) return q.st; let a = 0, b = 0; for (const [k] of q.bldg) { if (k === 1) a++; if (k === 2) b++; } return b / Math.max(1, a + b) > .2 ? "novi" : "stari"; };
const LMK = [];
const STW = [16, 34, 38, 44];   // drawn street width per road class (service, residential, tertiary, secondary)
const MN = [], MSEG = [], MADJ = [], MADJV = [], MOK = [], PARKS = [], COVER_PTS = [], XS = [], BLD = [];
const GENP = {x:6, y:100}, DEPR = {x:548, y:104}, GOFF = {x:0, y:0}, GANG_Y = [70, 610, 215];
let HOUSE_K = 1;
const mute = c => { const n = parseInt(c.slice(1), 16), k = .55; return "#" + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * k + 40 * (1 - k)).toString(16).padStart(2, "0")).join(""); };   // a real OSM colour, darkened for the night
const VIS_M = 14;   // how far past the edge of the quarter a van may drive (it stays visible)
const AUTO_COST = 250, META_KEY = "lightThemUp.borca.meta";
const cl2 = (v, a, b) => Math.max(a, Math.min(b, v));
const ptIn = (x, y, f) => { let c = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { const xi = f[i], yi = f[i + 1], xj = f[j], yj = f[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
function segD(x, y, g) { const t = cl2((x - g.ax) * g.ux + (y - g.ay) * g.uy, 0, g.len), px = g.ax + g.ux * t, py = g.ay + g.uy * t; return {d:Math.hypot(x - px, y - py), t, x:px, y:py, side:Math.sign((x - g.ax) * -g.uy + (y - g.ay) * g.ux) || 1}; }
const segPt = (g, t, off) => ({x:g.ax + g.ux * t - g.uy * off, y:g.ay + g.uy * t + g.ux * off});
function curbCar(c) {   // a parked car goes to the kerb of its street, half on the sidewalk, so the traffic (lane 6 from the middle) passes it
  // the kerb on the side where buildings rise away from the street (else a tall wall would be drawn over the car)
  if (!MAP) { if (c.v) { const x0 = VS.reduce((b, x) => Math.abs(c.x - x) < Math.abs(c.x - b) ? x : b); c.x = x0 + 19 * (Math.sign(UPV.x) || Math.sign(c.x - x0)); } else { const y0 = HS_ALL.reduce((b, y) => Math.abs(c.y - y) < Math.abs(c.y - b) ? y : b); c.y = y0 + 19 * (Math.sign(UPV.y) || Math.sign(c.y - y0)); } return c; }
  let best = null, bd = 1e9; for (const g of MSEG) { const o = segD(c.x, c.y, g); if (o.d < bd) { bd = o.d; best = [g, o]; } }
  if (!best || bd > 60) return c; const [g, o] = best, t = cl2(o.t, Math.min(14, g.len / 2), Math.max(g.len - 14, g.len / 2)), off = Math.max(g.w / 2 + 2, 20), up = Math.sign(-g.uy * UPV.x + g.ux * UPV.y) || o.side;
  for (const sd of [up, -up]) for (const lat of [off, off - 3, off + 4]) { const q = segPt(g, t, lat * sd); if (!inBld(q.x, q.y, 0)) { const a = Math.atan2(g.uy, g.ux); return Object.assign(c, {x:q.x, y:q.y, ang:Math.cos(a - (c.ang || 0)) >= 0 ? a : a + Math.PI}); } }
  return c;
}
function onRoad(x, y, pad) { for (const g of MSEG) { if (Math.abs(x - (g.ax + g.bx) / 2) > g.len / 2 + 40 || Math.abs(y - (g.ay + g.by) / 2) > g.len / 2 + 40) continue; if (segD(x, y, g).d < g.w / 2 + pad) return true; } return false; }
function inBld(x, y, pad = 0) { for (const b of BLD) if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad && (pad > 0 || ptIn(x, y, b.f))) return true; return false; }
const inParkMap = (x, y) => PARKS.some(p => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1 && ptIn(x, y, p.f));
function mproj(p) {   // nearest drivable street point: only streets the depot can reach (a lane next to it is better than a long drive)
  let b = null, bs = Infinity; for (let i = 0; i < MSEG.length; i++) { const g = MSEG[i]; if (!g.ok) continue; const o = segD(p.x, p.y, g), sc = o.d + (g.cl < 1 ? 12 : 0); if (sc < bs) { bs = sc; b = Object.assign(o, {g, i}); } } return b; }
function mdij(src, adj = MADJ) {   // src: [[node, cost]], returns {dist, prev}; adj MADJV = only what the vans may drive
  const n = MN.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  for (const [v, c] of src) if (c < dist[v]) dist[v] = c;
  for (;;) { let u = -1, bd = Infinity; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; } if (u < 0) break; done[u] = 1;
    for (const [v, l] of adj[u]) if (bd + l < dist[v]) { dist[v] = bd + l; prev[v] = u; } }
  return {dist, prev};
}
const mchain = (prev, v) => { const out = []; for (let u = v; u >= 0; u = prev[u]) out.push(u); return out.reverse(); };
function mpath(a, b) { const {dist, prev} = mdij([[a, 0]]); return isFinite(dist[b]) ? mchain(prev, b) : null; }
function mroute(P, Q) {   // shortest way along real streets, as a list of points ending at Q
  const a = mproj(P), b = mproj(Q); if (!a || !b) return [{x:Q.x, y:Q.y}];
  const end = Math.hypot(b.x - Q.x, b.y - Q.y) < 40 ? [{x:Q.x, y:Q.y}] : [];   // a far target (a lamp from an old save on a cut-off street): stop on the nearest street, never drive over grass
  if (a.i === b.i) return [{x:a.x, y:a.y}, {x:b.x, y:b.y}, ...end];
  const {dist, prev} = mdij([[a.g.a, a.t], [a.g.b, a.g.len - a.t]], MADJV);
  const ea = dist[b.g.a] + b.t, eb = dist[b.g.b] + b.g.len - b.t; if (!isFinite(Math.min(ea, eb))) return [{x:a.x, y:a.y}, ...end];
  const nodes = mchain(prev, ea <= eb ? b.g.a : b.g.b);
  return [{x:a.x, y:a.y}, ...nodes.map(i => ({x:MN[i].x, y:MN[i].y})), {x:b.x, y:b.y}, ...end];
}
function movePath(o, st) {   // cars and pedestrians: follow points, keep to their lane or sidewalk
  while (st > 0 && o.i < o.path.length) { const q = o.path[o.i], dx = q.x - o.bx, dy = q.y - o.by, d = Math.hypot(dx, dy); if (d > .01) o.ang = Math.atan2(dy, dx); if (d <= st) { o.bx = q.x; o.by = q.y; o.i++; st -= d; } else { o.bx += dx / d * st; o.by += dy / d * st; st = 0; } }
  if (o.i >= o.path.length) o.done = true;
  o.x = o.bx - Math.sin(o.ang) * o.lane; o.y = o.by + Math.cos(o.ang) * o.lane;
}
const meta = () => { try { return Object.assign({auto:{}, bank:0, started:[], cov:{}}, JSON.parse(localStorage.getItem(META_KEY) || "{}")); } catch (e) { return {auto:{}, bank:0, started:[], cov:{}}; } };
// ---------- How much of the whole town is lit ----------
// quarters of parts not downloaded yet count too (9 each), so the number is about the whole city on the map
const cityTotal = () => !CITYD ? 0 : (CITYD.parts || [{k:"my", ok:1}]).reduce((a, p) => a + (p.ok ? BQ.q.filter(q => q.part === p.k).length : 9), 0);
let cityPctT0 = 0, cityPctV = 0;
function cityPct() {   // 0..100, worked out at most once a second
  if (!CITYD) return 0; const t = performance.now(); if (cityPctT0 && t - cityPctT0 < 1000) return cityPctV; cityPctT0 = t;
  const m = meta(); let v = 0;
  for (const q of BQ.q) if (isMy(q)) v += m.auto[q.id] ? 1 : Math.max(m.cov[q.id] || 0, MAP && MAP.id === q.id && S.started ? S.cover : 0);
  return cityPctV = 100 * v / Math.max(1, cityTotal());
}
const cityPctT = () => { const v = cityPct(); return v > 0 && v < 10 ? String(Math.floor(v * 10) / 10).replace(".", LANG === "en" ? "." : ",") : String(Math.floor(v)); };
const metaSave = m => { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} };
// Borča gets harder with every automated quarter (BL): the gang knows you, the city charges more, blackouts hit
const BL = (() => { if (!MAP) return 0; const m = meta(); return Object.keys(m.auto).filter(k => +k !== MAP.id).length; })();
const GANG_N = BL ? 1 : 2;
const autoCost = () => AUTO_COST + 150 * BL;
// automated quarters pay at most AUTO_MAX each (old saves with huge rates are clamped here too), and all of them together
// at most about what this quarter's own residents paid last night (min AUTO_FLOOR), so a new quarter is not won on night 1
const AUTO_MAX = 250, AUTO_FLOOR = 400, AUTO_K = 1.5;
const autoRaw = () => { if (!MAP) return 0; const m = meta(); let v = 0; for (const k in m.auto) if (+k !== MAP.id) v += Math.min(AUTO_MAX, m.auto[k]); return v; };
const autoIncome = () => { const v = autoRaw(); return Math.round(Math.min(v, Math.max(AUTO_FLOOR, AUTO_K * ((typeof S !== "undefined" && S.lastPay) || 0)))); };
function qAvail(id, m) {   // every part has its own first quarter; after that, quarters open next to automated ones
  const q = BQ.q[id]; if (m.auto[id] || m.started.includes(id)) return true;
  const same = BQ.q.filter(x => x.part === q.part).map(x => x.id), ids = Object.keys(m.auto).map(Number);
  const dd = (a, b) => Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy), au = ids.map(k => BQ.q[k]).filter(Boolean);
  if (au.some(a => dd(a, q) === 1)) return true;
  const mine = au.filter(a => a.part === q.part);
  if (mine.length) {   // gaps in the grid (own town): open the nearest free quarters, so the part never gets stuck
    const near = x => Math.min(...mine.map(a => dd(a, x))), free = same.map(k => BQ.q[k]).filter(x => !m.auto[x.id]);
    if (!free.some(x => near(x) === 1) && near(q) === Math.min(...free.map(near))) return true;
  }
  return !same.some(k => m.started.includes(k) || m.auto[k]);
}
// ---------- A free lot for the service depot or the generator in a downloaded town ----------
// true if rectangle r (grown by pad) touches the real outline of polygon f, not just its bounding box
function rectHitsPoly(r, f, pad = 0) {
  const x0 = r[0] - pad, y0 = r[1] - pad, x1 = r[0] + r[2] + pad, y1 = r[1] + r[3] + pad; let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9;
  for (let i = 0; i < f.length; i += 2) { const x = f[i], y = f[i + 1]; if (x > x0 && x < x1 && y > y0 && y < y1) return true; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
  if (a1 < x0 || a0 > x1 || b1 < y0 || b0 > y1) return false;
  if (ptIn(x0, y0, f) || ptIn((x0 + x1) / 2, (y0 + y1) / 2, f)) return true;
  for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {   // an edge that runs through the rectangle (clipped to it)
    const dx = f[i] - f[j], dy = f[i + 1] - f[j + 1]; let t0 = 0, t1 = 1, ok = true;
    for (const [p, q] of [[-dx, f[j] - x0], [dx, x1 - f[j]], [-dy, f[j + 1] - y0], [dy, y1 - f[j + 1]]]) { if (!p) { if (q < 0) ok = false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p); }
    if (ok && t0 < t1) return true;
  }
  return false;
}
// how much of rectangle r lies in a park, grass, pitch or garden (type 2 = a paved square, which counts apart)
function greenShare(r, green) {
  let g = 0, sq = 0; const gs = green.filter(([, f]) => rectHitsPoly(r, f));
  if (gs.length) for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const x = r[0] + r[2] * (i + .5) / 5, y = r[1] + r[3] * (j + .5) / 7; if (gs.some(([t, f]) => t !== 2 && ptIn(x, y, f))) g++; else if (gs.some(([t, f]) => t === 2 && ptIn(x, y, f))) sq++; }
  return [g / 35, sq / 35];
}
// q: {nodes, roads, bldg, green}. Never in a park while any other lot by a street exists; best next to the streets the vans can really drive, taking down as few houses as possible.
function findLot(q, w, h, prefer, avoid) {
  const N = q.nodes, P = i => [N[2 * i], N[2 * i + 1]], up = N.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, vis = p => p[0] > -VIS_M && p[0] < W + VIS_M && p[1] > -VIS_M && p[1] < H + VIS_M;
  const segs = [], len = {}; for (const [cl, , ids] of q.roads) for (let n = 1; n < ids.length; n++) { const a = P(ids[n - 1]), b = P(ids[n]), on = vis(a) && vis(b); if (on) up[root(ids[n - 1])] = root(ids[n]); segs.push({a, b, cl, on, n:ids[n], hw:STW[cl] / 2}); }
  for (const s of segs) if (s.on && s.cl >= 1) { const k = root(s.n); len[k] = (len[k] || 0) + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); }
  const best0 = Object.keys(len).sort((a, b) => len[b] - len[a])[0];
  for (const s of segs) s.net = s.on && String(root(s.n)) === best0;
  const area = f => { let a = 0; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) a += f[j] * f[i + 1] - f[i] * f[j + 1]; return Math.abs(a) / 2; };
  const gap = (x, y, s) => { const n = Math.max(1, Math.floor(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 5)); let d = 1e9; for (let k = 0; k <= n; k++) { const px = s.a[0] + (s.b[0] - s.a[0]) * k / n, py = s.a[1] + (s.b[1] - s.a[1]) * k / n; d = Math.min(d, Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h))); } return d - s.hw; };
  let best = null;
  for (let x = 12; x < W - w - 12; x += 8) for (let y = 70; y < H - h - 60; y += 8) {
    if (avoid.some(o => !(x + w < o[0] - 8 || x > o[0] + o[2] + 8 || y + h < o[1] - 8 || y > o[1] + o[3] + 8))) continue;
    let road = 1e9, net = 1e9, bad = false;
    for (const s of segs) { if (Math.max(s.a[0], s.b[0]) < x - 50 || Math.min(s.a[0], s.b[0]) > x + w + 50 || Math.max(s.a[1], s.b[1]) < y - 50 || Math.min(s.a[1], s.b[1]) > y + h + 50) continue;
      const d = gap(x, y, s); if (d < 4) { bad = true; break; } if (s.cl >= 1) { road = Math.min(road, d); if (s.net) net = Math.min(net, d); } }
    if (bad || road > 26) continue;
    const r = [x, y, w, h], near = Math.hypot(x + w / 2 - prefer[0], y + h / 2 - prefer[1]) / 60, base = near + road / 4 + (net > 26 ? 300 : 0);
    if (best && base >= best[0]) continue;
    const [g, sq] = greenShare(r, q.green); let sc = base + (g ? 2000 + g * 1000 : 0) + sq * 30;
    if (best && sc >= best[0]) continue;
    for (const b of q.bldg) if (rectHitsPoly(r, b[1], 5)) sc += 2 + area(b[1]) / 400;
    if (!best || sc < best[0]) best = [sc, r];
  }
  return best && best[1];
}
function gateOf(dep, q) {   // the point on the nearest street where the vans leave the lot
  const x = dep[0] + dep[2] / 2, y = dep[1] + dep[3] / 2; let b = null;
  for (const [cl, , ids] of q.roads) if (cl >= 1) for (let n = 1; n < ids.length; n++) { const ax = q.nodes[2 * ids[n - 1]], ay = q.nodes[2 * ids[n - 1] + 1], dx = q.nodes[2 * ids[n]] - ax, dy = q.nodes[2 * ids[n] + 1] - ay, t = cl2(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (!b || d < b[0]) b = [d, [ax + dx * t, ay + dy * t]]; }
  return b && b[1];
}
const lmRects = lm => (lm || []).map(l => { const f = l[4].length ? l[4] : [l[2] - 15, l[3] - 15, l[2] + 15, l[3] + 15]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < f.length; i += 2) { a = Math.min(a, f[i]); c = Math.max(c, f[i]); b = Math.min(b, f[i + 1]); d = Math.max(d, f[i + 1]); } return [a, b, c - a, d - b]; });
// A town downloaded before this rule can have its depot or generator in a park. They move when the quarter opens (always to the same lot), so the player keeps the town and all progress.
function leavePark() {
  const inPark = r => greenShare(r, MAP.green)[0] > 0, spots = MAP.spots.filter(Boolean).map(s => [s[0] - 18, s[1] - 16, 36, 30]), lm = lmRects(MAP.lm), moved = [];
  for (const [k, w, h, prefer] of [["depot", 66, 112, [W - 60, 160]], ["gen", 50, 112, [60, 160]]]) {
    if (!inPark(MAP[k])) continue;
    const r = findLot(MAP, w, h, prefer, [MAP[k === "gen" ? "depot" : "gen"], ...spots, ...lm]); if (!r || inPark(r)) continue;
    MAP[k] = r; moved.push(r); if (k === "depot") MAP.depotPt = gateOf(r, MAP) || MAP.depotPt;
  }
  return moved;
}
function buildMap() {
  const lots = TOWN ? leavePark() : [];
  const N = MAP.nodes;
  for (let i = 0; i < N.length; i += 2) { MN.push({x:N[i], y:N[i + 1]}); MADJ.push([]); MADJV.push([]); }
  for (const [cl, name, ids] of MAP.roads) for (let k = 1; k < ids.length; k++) {
    const a = ids[k - 1], b = ids[k], A = MN[a], B = MN[b], len = Math.hypot(B.x - A.x, B.y - A.y); if (len < .5) continue;
    MSEG.push({a, b, ax:A.x, ay:A.y, bx:B.x, by:B.y, len, ux:(B.x - A.x) / len, uy:(B.y - A.y) / len, cl, name, w:STW[cl]});
    const c = cl >= 1 ? len : len * 3; MADJ[a].push([b, c]); MADJ[b].push([a, c]);   // service lanes link streets too (a real town is often cut up without them), but cost more, so cars keep to the streets
    const vis = P => P.x > -VIS_M && P.x < W + VIS_M && P.y > -VIS_M && P.y < H + VIS_M;
    if (vis(A) && vis(B)) { MADJV[a].push([b, c]); MADJV[b].push([a, c]); }   // vans and the patrol stay on the screen: they never take a way round outside the quarter
  }
  // In a real town the downloaded piece can fall apart: a street cut by the map edge, a lane missing in OpenStreetMap.
  // Vans may only use the biggest connected network on the screen (the one with the most street inside the quarter), else route() has no way and they drive straight over grass and houses.
  for (let pass = 0; pass < 2; pass++) { const comp = new Int32Array(MN.length).fill(-1), score = []; let nc = 0;
    for (let s0 = 0; s0 < MN.length; s0++) { if (comp[s0] >= 0 || !MADJV[s0].length) continue; const st = [s0]; comp[s0] = nc; while (st.length) { const u = st.pop(); for (const [v] of MADJV[u]) if (comp[v] < 0) { comp[v] = nc; st.push(v); } } score.push(0); nc++; }
    for (const g of MSEG) { const mx = (g.ax + g.bx) / 2, my = (g.ay + g.by) / 2; if (g.cl >= 1 && mx > 0 && mx < W && my > 0 && my < H) score[comp[g.a]] += g.len; }
    const main = score.indexOf(Math.max(...score)), total = score.reduce((a, b) => a + b, 0);
    let dm = 1e9; for (const g of MSEG) if (comp[g.a] === main && MADJV[g.a].some(([v]) => v === g.b)) dm = Math.min(dm, segD(MAP.depot[0] + MAP.depot[2] / 2, MAP.depot[1] + MAP.depot[3] / 2, g).d);
    if (!pass && (dm > 110 || score[main] < total * .75)) { for (let i = 0; i < MN.length; i++) MADJV[i] = MADJ[i].slice(); continue; }   // the depot is far from that network, or a big part of the quarter's streets join it only outside the screen: then the vans may drive round outside too (better than over grass, and every street still counts for the 90% goal)
    for (let i = 0; i < MN.length; i++) MOK[i] = comp[i] === main && main >= 0;
    for (const g of MSEG) g.ok = MOK[g.a] && MADJV[g.a].some(([v]) => v === g.b); break; }
  const box = f => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, A = 0, cx = 0, cy = 0; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) { x0 = Math.min(x0, f[i]); y0 = Math.min(y0, f[i + 1]); x1 = Math.max(x1, f[i]); y1 = Math.max(y1, f[i + 1]); A += f[j] * f[i + 1] - f[i] * f[j + 1]; cx += f[i]; cy += f[i + 1]; } return {x0, y0, x1, y1, A:Math.abs(A) / 2, cx:cx / (f.length / 2), cy:cy / (f.length / 2)}; };
  for (const [t, f] of MAP.green) { const b = box(f); if (!t && b.A > 5000) PARKS.push({f, ...b}); }
  for (const [k, f, lv, col] of MAP.bldg) BLD.push({k, f, lv:lv || 0, col:col || "", gone:lots.some(r => rectHitsPoly(r, f, 5)), ...box(f)});   // lv, col: real levels and colour from OpenStreetMap (downloaded towns, when mapped)
  GENP.x = MAP.gen[0]; GENP.y = MAP.gen[1]; GOFF.x = GENP.x - 6; GOFF.y = GENP.y - 100; DEPR.x = MAP.depot[0]; DEPR.y = MAP.depot[1];
  DEPOT.x = MAP.depotPt[0]; DEPOT.y = MAP.depotPt[1];
  { const c = {x:DEPR.x + MAP.depot[2] / 2, y:DEPR.y + MAP.depot[3] / 2}, g = mproj(DEPOT), n = mproj(c);   // the gate must be on the vans' network and on the screen, else they leave the quarter or cross grass to reach it
    if (n && n.d < 110 && (!g || g.d > 2 || DEPOT.x < 0 || DEPOT.x > W || DEPOT.y < 0 || DEPOT.y > H)) { DEPOT.x = n.x; DEPOT.y = n.y; } }
  MAP.spots.forEach((p, i) => { if (p && SPOTS[i]) { SPOTS[i].x = p[0]; SPOTS[i].y = p[1]; } });
  CARS.length = 0; for (const [x, y, ang, col] of MAP.cars) if (!lots.some(r => x > r[0] - 12 && x < r[0] + r[2] + 12 && y > r[1] - 12 && y < r[1] + r[3] + 12)) CARS.push({x, y, v:0, ang, col}); CARS.curbed = false;
  // houses: real buildings inside the quarter, apartment blocks count more
  const roofs = ["#5a3b33", "#4b4f5c", "#5d4a36", "#3f4a45", "#6a4a3f", "#4a3e52"], flats = ["#6c6487", "#5f6b80", "#6e5f78"];
  let wsum = 0;
  for (const b of BLD) {
    if (b.k < 1 || b.A < 150) continue;
    if (b.cx < 8 || b.cx > W - 8 || b.cy < 8 || b.cy > H - 8) { const r = Math.abs(Math.round(b.cx * 7 + b.cy * 13)); b.roof = b.col ? mute(b.col) : b.k === 2 ? flats[r % flats.length] : roofs[r % roofs.length]; continue; }   // just outside the quarter: real colour and height, but not a game house
    const wt = cl2(b.A / 1400, .5, 3); if (!b.gone) wsum += wt;
    b.house = houses.length;
    houses.push({id:houses.length, gone:b.gone, k:b.k, lv:b.lv, x:b.x0, y:b.y0, w:b.x1 - b.x0, h:b.y1 - b.y0, cx:b.cx, cy:b.cy, poly:b.f, wt, plot:false, roof:(() => { const r = b.k === 2 ? flats[srand() * flats.length | 0] : roofs[srand() * roofs.length | 0]; return b.col ? mute(b.col) : r; })(), lit:0, glow:0, sat:0,
      win:[srand() > .3, srand() > .3, srand() > .5, srand() > .4]});
  }
  HOUSE_K = (wsum ? 60 / wsum : 1) * (IZ_PAY[MAP.style] || 1);
  // suggested lamp spots along the streets, on alternating sides
  const base = [];
  MSEG.forEach((g, i) => {
    if (g.cl < 1 || g.len < 50) return;
    for (let t = 45, sd = i % 2 ? 1 : -1; t < g.len - 25; t += 125, sd = -sd) {
      const off = g.w / 2 + 9, p = segPt(g, t, off * sd);
      if (p.x < 16 || p.x > W - 16 || p.y < 16 || p.y > H - 16 || onRoad(p.x, p.y, 4) || inBld(p.x, p.y, 3) || base.some(o => Math.hypot(o.x - p.x, o.y - p.y) < 85)) continue;
      const r = segPt(g, t, 0); base.push(p);
      slots.push({id:slots.length, x:p.x, y:p.y, rx:r.x, ry:r.y, bx:p.x, by:p.y, axis:"s", sg:i, side:sd, plot:false, zone:"ulica", district:DIST0, lamp:null, job:null, off:!g.ok});   // off: the van can't reach it (hidden; the slot keeps its number for old saves)
    }
  });
  for (let i = BLD.length - 1; i >= 0; i--) if (BLD[i].gone) BLD.splice(i, 1);   // houses that made room for a moved depot: gone only now, because saves know lamp spots and houses by number
  if (TOWN) for (const s of slots) if (lots.some(r => s.x > r[0] - 4 && s.x < r[0] + r[2] + 4 && s.y > r[1] - 4 && s.y < r[1] + r[3] + 4)) s.off = true;
  if (TOWN) {   // a downloaded town: fewer, stronger lamps. Keep the spots at crossings and on bigger streets, at least TOWN_GAP apart; the rest are hidden
    const deg = MN.map((p, i) => MADJV[i].length), keep = [];
    const prio = s => { const g = MSEG[s.sg]; let c = 99; for (const k of [g.a, g.b]) if (deg[k] >= 3) c = Math.min(c, Math.hypot(MN[k].x - s.x, MN[k].y - s.y)); return c - g.cl * 25; };
    for (const s of slots.filter(s => s.axis === "s" && !s.off).sort((a, b) => prio(a) - prio(b))) { if (keep.some(o => Math.hypot(o.x - s.x, o.y - s.y) < TOWN_GAP)) s.off = true; else keep.push(s); }
  }
  for (const p of PARKS) { let x = (p.x0 + p.x1) / 2, y = (p.y0 + p.y1) / 2; if (!ptIn(x, y, p.f)) { x = p.cx; y = p.cy; } if (!ptIn(x, y, p.f) || x < 16 || x > W - 16 || y < 16 || y > H - 16) continue;
    const r = mproj({x, y}); slots.push({id:slots.length, x, y, rx:r.x, ry:r.y, bx:x, by:y, axis:"xy", plot:false, zone:"park", district:DIST0, lamp:null, job:null}); }
  // coverage samples: the streets and the parks of this quarter
  for (const g of MSEG) if (g.cl >= 1 && g.ok) for (let t = 0; t <= g.len; t += 20) { const x = g.ax + g.ux * t, y = g.ay + g.uy * t; if (x > 4 && x < W - 4 && y > 4 && y < H - 4) COVER_PTS.push([x, y]); }
  for (const p of PARKS) for (let x = p.x0 + 10; x < p.x1; x += 24) for (let y = p.y0 + 10; y < p.y1; y += 24) if (x > 4 && x < W - 4 && y > 4 && y < H - 4 && ptIn(x, y, p.f)) COVER_PTS.push([x, y]);
  // streets crossing the edge of the screen: traffic comes and goes here, the gang enters from the left
  const ins = p => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
  for (const g of MSEG) { if (g.cl < 1) continue; const A = MN[g.a], B = MN[g.b], ia = ins(A), ib = ins(B); if (ia === ib) continue;
    const inN = ia ? g.a : g.b, I = MN[inN], O = ia ? B : A, L = Math.hypot(O.x - I.x, O.y - I.y);
    const tx = O.x < 0 ? (0 - I.x) / (O.x - I.x) : O.x > W ? (W - I.x) / (O.x - I.x) : 1, ty = O.y < 0 ? (0 - I.y) / (O.y - I.y) : O.y > H ? (H - I.y) / (O.y - I.y) : 1; const t = Math.min(tx, ty);
    const ex = I.x + (O.x - I.x) * t, ey = I.y + (O.y - I.y) * t, edge = ex <= .5 ? "L" : ex >= W - .5 ? "R" : ey <= .5 ? "T" : "B";
    XS.push({inN, x:ex, y:ey, edge, out:{x:ex + (O.x - I.x) / L * 30, y:ey + (O.y - I.y) / L * 30}}); }
  // gang routes: from every left entry across the quarter to the other edges
  const left = XS.filter(x => x.edge === "L").sort((a, b) => a.y - b.y), exits = XS.filter(x => x.edge !== "L");
  if (!left.length) { const n = MN.map((p, i) => [p, i]).filter(([p, i]) => MADJ[i].length && ins(p)).sort((a, b) => a[0].x - b[0].x)[0]; if (n) left.push({inN:n[1], x:0, y:n[0].y, edge:"L"}); }
  ROUTES.length = 0; ENTRIES.length = 0;
  const names = ["sever", "sredina", "jug", "istok", "zapad", "park", "ugao", "most"];
  for (const e of left) {
    const {dist, prev} = mdij([[e.inN, 0]]), ex = exits.filter(x => isFinite(dist[x.inN])).sort((a, b) => dist[b.inN] - dist[a.inN]);
    const pick = []; for (const x of ex) if (pick.length < 2 && !pick.some(p => Math.hypot(p.x - x.x, p.y - x.y) < 250)) pick.push(x);
    for (const x of pick) ROUTES.push({id:names[ROUTES.length % names.length] + ROUTES.length, pts:[[-14, e.y], ...mchain(prev, x.inN).map(i => [MN[i].x, MN[i].y]), [x.out.x, x.out.y]]});
    if (!ENTRIES.includes(Math.round(e.y))) ENTRIES.push(Math.round(e.y));
  }
  if (ENTRIES.length) { BASE.y = ENTRIES.reduce((a, b) => a + b, 0) / ENTRIES.length; GANG_Y[0] = Math.max(10, Math.min(...ENTRIES) - 40); GANG_Y[1] = Math.min(H - 10, Math.max(...ENTRIES) + 40); GANG_Y[2] = (GANG_Y[0] + GANG_Y[1]) / 2; }
  for (const [type, name, x, y, poly] of MAP.lm || []) if (LM_REQ[type]) LMK.push({type, name, x, y, poly, st:0, acc:0});
  ZONES2.ind.r = [W - 230, H - 330, 220, 300]; ZONES2.cen.r = [20, 300, 240, 260];
  if (MAP.zones) { ZONES2.ind.r = MAP.zones.ind; ZONES2.cen.r = MAP.zones.cen; }
}

// real places from OpenStreetMap: lit the way they like, they pay a bonus every night
const LM_REQ = {
  skola:{t:Tx("Škola"), need:Tx("LED čip ili Jaka sijalica"), ok:m => m.b.id === "led" || m.b.id === "ja"},
  crkva:{t:Tx("Crkva"), need:Tx("klasično toplo svetlo"), ok:m => m.style === "klasična" || m.style === "retro"},
  pijaca:{t:Tx("Pijaca"), need:Tx("Ulična LED"), ok:m => m.f.id === "ul"},
  biblioteka:{t:Tx("Biblioteka"), need:Tx("toplo svetlo"), ok:m => m.tone === "toplo"},
  vrtic:{t:Tx("Vrtić"), need:Tx("toplo svetlo"), ok:m => m.tone === "toplo"},
  "dom zdravlja":{t:Tx("Dom zdravlja"), need:Tx("hladno LED svetlo"), ok:m => m.tone === "hladno"},
  policija:{t:Tx("Policija"), need:Tx("bilo koje svetlo"), ok:() => true},
};
const LM_RATE = .35;   // $ per second while a place is lit the way it likes
function updateLandmarks(dt) {
  const night = S.phase === "night";
  for (const l of LMK) {
    let st = 0;   // 0 dark, 1 lit but wrong light, 2 happy
    if (night) for (const s of slots) if (isLit(s) && Math.hypot(s.x - l.x, s.y - l.y) < lr(s) * LIGHT_K + 18) { st = Math.max(st, LM_REQ[l.type].ok(s.lamp.m) ? 2 : 1); if (st === 2) break; }
    if (st === 2 && l.st !== 2) { float(l.x, l.y - 24, Tx`${l.name}: hvala!`, "#7ed39a"); }
    l.st = st;
    if (st === 2) { const v = LM_RATE * dt; S.money += v; S.led.obj += v; l.acc = (l.acc || 0) + v; if (l.acc >= 5) { l.acc -= 5; float(l.x, l.y - 14, "+5 $", "#7ed39a"); } }
  }
}
function drawLandmarks() {
  ctx.save(); ctx.textAlign = "center";
  for (const l of LMK) {
    const R = LM_REQ[l.type], col = l.st === 2 ? "#7ed39a" : l.st === 1 ? "#ff9d8f" : "#f1c453";
    if (l.poly && l.poly.length > 4) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash(l.st === 2 ? [] : [5, 4]); polyPath(ctx, l.poly); ctx.stroke(); ctx.setLineDash([]); }
    const t1 = l.name.length > 26 ? R.t : l.name, t2 = l.st === 2 ? Tx("zadovoljni ✓") : l.st === 1 ? Tx`traži: ${R.need}` : Tx`noću traži: ${R.need}`;
    ctx.font = "700 11px Barlow, sans-serif"; const w = Math.max(ctx.measureText(t1).width, (ctx.font = "500 10px Barlow, sans-serif", ctx.measureText(t2).width)) + 12, y = l.y - 4;
    uprightAt(ctx, l.x, l.y, () => { ctx.fillStyle = "rgba(8,10,20,.82)"; ctx.fillRect(l.x - w / 2, y - 13, w, 27); ctx.fillStyle = col; ctx.fillRect(l.x - w / 2, y - 13, 3, 27);
    ctx.font = "700 11px Barlow, sans-serif"; ctx.fillStyle = "#ece6d6"; ctx.fillText(t1, l.x, y - 1); ctx.font = "500 10px Barlow, sans-serif"; ctx.fillStyle = col; ctx.fillText(t2, l.x, y + 10); });
  }
  ctx.restore();
}
const LAMP_CURB = 9;   // a street lamp on a real map stands at least this far from the asphalt, like the lamps the map starts with
function curbFix(s) {   // a lamp saved by an older version: on a real map too close to the road moves back onto the sidewalk; in the invented quarter it moves to the kerb
  if (!MAP) { if (s.axis === "y" && s.rx != null) setSlotPos(s, s.rx + Math.sign(s.x - s.rx || 1) * LAMP_LAT, s.y); else if (s.axis === "x" && s.ry != null) setSlotPos(s, s.x, s.ry + Math.sign(s.y - s.ry || 1) * LAMP_LAT); return; }
  if (s.axis !== "s" || !MSEG[s.sg]) return; const g = MSEG[s.sg], o = segD(s.x, s.y, g);
  if (o.d < g.w / 2 + LAMP_CURB) { const q = segPt(g, o.t, (g.w / 2 + LAMP_CURB) * (s.side || o.side)); if (!inBld(q.x, q.y, 0)) setSlotPos(s, q.x, q.y); }
}
function mapPosOk(self, x, y, c) {
  const ax = c ? c.axis : self && self.axis;
  if (x < 10 || x > W - 10 || y < 10 || y > H - 10) return false;
  if (ax === "xy") { if (!inParkMap(x, y)) return false; } else if (ax === "yd") { if (!yardOk(x, y)) return false; } else if (onRoad(x, y, LAMP_CURB - 3) || inBld(x, y, 0)) return false;   // the pole stands on the sidewalk, clear of the drawn kerb (asphalt + 3 on each side)
  for (const o of slots) if (o !== self && o !== tmp && (o.lamp || o.job) && avail(o) && Math.hypot(o.x - x, o.y - y) < (TOWN && ax !== "xy" && ax !== "yd" ? TOWN_GAP * .55 : 34)) return false;   // a town: street lamps stand further apart
  return true;
}
function freeSpotMap(p) {
  const cands = [];
  MSEG.forEach((g, i) => { if (g.cl < 1 || !g.ok) return; const o = segD(p.x, p.y, g); if (o.d > 60 || o.t < 6 || o.t > g.len - 6) return; const lat = cl2(o.d, g.w / 2 + LAMP_CURB, g.w / 2 + 19), q = segPt(g, o.t, lat * o.side);
    cands.push({x:q.x, y:q.y, rx:o.x, ry:o.y, axis:"s", sg:i, side:o.side}); });
  if (inParkMap(p.x, p.y)) { const r = mproj(p); if (r) cands.push({x:p.x, y:p.y, rx:r.x, ry:r.y, axis:"xy"}); }
  cands.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  return cands.find(c => mapPosOk(null, c.x, c.y, c)) || null;
}
function moveSlotMap(s, px, py) {
  let x, y;
  if (s.axis === "xy" || s.axis === "yd") { x = px; y = py; }
  else { const g = MSEG[s.sg], b = segD(s.bx, s.by, g), o = segD(px, py, g), t = cl2(o.t, Math.max(4, b.t - 45), Math.min(g.len - 4, b.t + 45)), lat = cl2(o.d * (o.side === s.side ? 1 : 0), g.w / 2 + LAMP_CURB, g.w / 2 + 23), q = segPt(g, t, lat * s.side); x = q.x; y = q.y; }
  if (mapPosOk(s, x, y)) { const moved = Math.abs(x - s.x) > .01 || Math.abs(y - s.y) > .01; setSlotPos(s, x, y); return moved; }
  return false;
}
function mapCands(s, cands) { const g = MSEG[s.sg], b = segD(s.bx, s.by, g); for (let d = -40; d <= 40; d += 10) { const t = b.t + d; if (t < 4 || t > g.len - 4) continue; const q = segPt(g, t, b.d * s.side); cands.push([q.x, q.y]); } }
function startLampsMap() {
  const st = slots.filter(s => s.zone === "ulica" && !s.off).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H * .45) - Math.hypot(b.x - W / 2, b.y - H * .45)).slice(0, TOWN ? 5 : 9);
  st.forEach((s, i) => { s.lamp = newLamp(combo("kl", "ob"), [1, .9, .8, .7][i] ?? 0); if (i >= (TOWN ? 2 : 4)) s.lamp.state = i === 6 || TOWN && i === 3 ? "burnt" : "broken"; });   // a town: 2 of its 5 lamps work at the start
  const pk = slots.find(s => s.zone === "park"); if (pk && !pk.lamp) pk.lamp = newLamp(combo("kl", "ob"), .7);
}
function patrolPathMap() {
  const ins = MN.map((p, i) => i).filter(i => MOK[i] && MN[i].x > 20 && MN[i].x < W - 20 && MN[i].y > 20 && MN[i].y < H - 20), pick = [];
  let cur = {x:DEPOT.x, y:DEPOT.y};
  for (let k = 0; k < 6 && ins.length; k++) { let b = -1, bd = -1; for (const i of ins) { const d = Math.min(...[cur, ...pick.map(j => MN[j])].map(p => Math.hypot(p.x - MN[i].x, p.y - MN[i].y))); if (d > bd) { bd = d; b = i; } } pick.push(b); }
  const order = []; let at = {x:DEPOT.x, y:DEPOT.y}; const left = pick.slice();
  while (left.length) { left.sort((a, b) => Math.hypot(MN[a].x - at.x, MN[a].y - at.y) - Math.hypot(MN[b].x - at.x, MN[b].y - at.y)); const n = left.shift(); order.push(n); at = MN[n]; }
  const path = []; at = {x:DEPOT.x, y:DEPOT.y};
  for (const n of order) { path.push(...mroute(at, MN[n])); at = MN[n]; }
  path.push(...mroute(at, {x:DEPOT.x, y:DEPOT.y})); return path;
}
function spawnCarMap() {
  if (traffic.length >= MAX_CARS || XS.length < 2) return;
  const A = XS[Math.random() * XS.length | 0], far = XS.filter(x => x !== A && Math.hypot(x.x - A.x, x.y - A.y) > 220), pool = far.length ? far : XS.filter(x => x !== A), B = pool[Math.random() * pool.length | 0];
  if (!B) return; const p = mpath(A.inN, B.inN); if (!p) return;
  const type = pickCarType();
  const c = {type, col:carCol(type), sp:rnd(62, 80) * (CAR_SP[type] || 1), honked:new Set(), lit:0, n:0, siren:carCall(type),
    path:[{x:A.x, y:A.y}, ...p.map(i => MN[i]), {x:B.x, y:B.y}, B.out], i:0, bx:A.out.x, by:A.out.y, ang:0, lane:LANE_()};
  movePath(c, 0); traffic.push(c);
}
function spawnPedMap() {
  const nodes = MN.map((p, i) => i).filter(i => MADJ[i].length && MN[i].x > 0 && MN[i].x < W && MN[i].y > 0 && MN[i].y < H); if (nodes.length < 2) return;
  const fromEdge = XS.length && Math.random() < .5, A = fromEdge ? XS[Math.random() * XS.length | 0] : null, a = A ? A.inN : nodes[Math.random() * nodes.length | 0];
  const far = nodes.filter(i => Math.hypot(MN[i].x - MN[a].x, MN[i].y - MN[a].y) > 200), b = (far.length ? far : nodes)[Math.random() * (far.length || nodes.length) | 0], p = mpath(a, b); if (!p || p.length < 2) return;
  const st = A ? {x:A.x, y:A.y} : MN[a], dog = Math.random() < .25;
  const ped = {path:[...p.map(i => MN[i])], i:0, bx:st.x, by:st.y, ang:0, lane:Math.random() < .5 ? -24 : 24, col:PED_COLS[Math.random() * PED_COLS.length | 0], sp:rnd(16, 22), bob:Math.random() * 6, mood:0, moodT:0, happy:false, worried:false, dog};
  movePath(ped, 0); peds.push(ped);
}
function polyPath(c, f) { c.beginPath(); c.moveTo(f[0], f[1]); for (let i = 2; i < f.length; i += 2) c.lineTo(f[i], f[i + 1]); c.closePath(); }
// Park trees stand up: a shadow on the grass, a trunk and a round crown in two greens (drawn once into the map picture, so they cost nothing per frame)
function drawTrees(c, trees) {
  TREES = trees;   // the snow lies on them too
  trees.sort((a, b) => proj(a[0], a[1]).y - proj(b[0], b[1]).y);   // back to front
  for (const [x, y, tr] of trees) { const r = tr * .95, th = r * .7, h = th + r * .9;
    c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(x + SHV.x * h * .7, y + SHV.y * h * .7, r * 1.05, r * .8, Math.atan2(SHV.y, SHV.x), 0, 6.28); c.fill();
    uprightAt(c, x, y, () => {
      c.fillStyle = "#5a4030"; c.fillRect(x - r * .13, y - th - r * .3, r * .26, th + r * .3);
      c.fillStyle = "#24502f"; c.beginPath(); c.arc(x, y - h, r, 0, 6.28); c.fill();
      c.fillStyle = "#33713f"; c.beginPath(); c.arc(x - r * .22, y - h - r * .2, r * .72, 0, 6.28); c.fill();
      c.fillStyle = "rgba(180,230,150,.28)"; c.beginPath(); c.arc(x - r * .4, y - h - r * .45, r * .32, 0, 6.28); c.fill(); });
  }
}
function mapNames(c, col) {
  // street names along the longest straight piece of each street
  c.font = "600 12px Barlow, sans-serif"; c.textAlign = "center"; const done = new Set();
  for (const g of MSEG.slice().sort((a, b) => b.len - a.len)) {
    if (!g.name || g.cl < 1 || done.has(g.name)) continue; const need = c.measureText(g.name).width + 30; if (g.len < need) continue;
    let mx = 0, my = 0, ok = false;
    for (const t of [.5, .38, .62, .26, .74]) { mx = g.ax + (g.bx - g.ax) * t; my = g.ay + (g.by - g.ay) * t; if (mx < 40 || mx > W - 40 || my < 40 || my > H - 40) continue;
      if (lblFree(mx, my, (need - 30) / 2 * Math.max(Math.abs(proj(g.ux, g.uy).x), .4))) { ok = true; break; } }   // keep street names off the lamp badges
    if (!ok) continue;
    done.add(g.name); let a = Math.atan2(g.uy, g.ux); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
    c.save(); c.translate(mx, my); c.rotate(a); c.fillStyle = col; c.fillText(g.name, 0, 4); c.restore();
  }
}
function drawBgMap(c) {
  let s2 = 3; const r2 = () => { s2 = (s2 * 9301 + 49297) % 233280; return s2 / 233280; };
  for (let i = 0; i < 900; i++) { c.fillStyle = r2() > .5 ? "rgba(60,90,60,.25)" : "rgba(0,0,0,.25)"; c.fillRect(r2() * W, r2() * H, 2, 2); }
  for (const [t, f] of MAP.green) { c.fillStyle = t === 2 ? "#3a3d46" : t ? "#24503a" : "#1f3b24"; polyPath(c, f); c.fill(); }
  { const trees = []; for (const p of PARKS) { let s3 = 11; const r3 = () => { s3 = (s3 * 9301 + 49297) % 233280; return s3 / 233280; };
    for (let i = 0; i < 40; i++) { const tx = p.x0 + r3() * (p.x1 - p.x0), ty = p.y0 + r3() * (p.y1 - p.y0), tr = 8 + r3() * 7; if (!ptIn(tx, ty, p.f) || onRoad(tx, ty, tr) || [MAP.depot, MAP.gen].some(r => r && inRect(tx, ty, [r[0] - tr, r[1] - tr, r[2] + 2 * tr, r[3] + 2 * tr]))) continue; trees.push([tx, ty, tr]); } }
    drawTrees(c, trees); }
  if (MAP.river) {   // invented quarter 2: a wide river with a lighter bank and a few ripples
    c.fillStyle = "#142a40"; polyPath(c, MAP.river); c.fill(); c.strokeStyle = "#3a5a74"; c.lineWidth = 3; polyPath(c, MAP.river); c.stroke();
    c.strokeStyle = "rgba(150,190,230,.12)"; c.lineWidth = 1.2; for (let y = -60; y < H + 60; y += 34) { const x = 590 + 14 * Math.sin(y / 150) + (y % 68 ? 12 : -8); c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.stroke(); }
  }
  for (const f of MAP.water) { c.strokeStyle = "#2f4f6e"; c.lineWidth = 10; c.beginPath(); c.moveTo(f[0], f[1]); for (let i = 2; i < f.length; i += 2) c.lineTo(f[i], f[i + 1]); if (TOWN && f.length > 6 && f[0] === f[f.length - 2] && f[1] === f[f.length - 1]) { c.fillStyle = "#1d3a56"; c.fill(); } c.stroke(); }
  c.lineCap = "round"; c.lineJoin = "round";
  const line = (ids) => { c.beginPath(); ids.forEach((i, k) => k ? c.lineTo(MN[i].x, MN[i].y) : c.moveTo(MN[i].x, MN[i].y)); c.stroke(); };
  for (const [cl, , ids] of MAP.roads) { c.strokeStyle = "#3b404b"; c.lineWidth = STW[cl] + 6; line(ids); }
  for (const [cl, , ids] of MAP.roads) { c.strokeStyle = "#262a33"; c.lineWidth = STW[cl]; line(ids); }
  c.strokeStyle = "#6b6448"; c.lineWidth = 1.5; c.setLineDash([10, 12]); for (const [cl, , ids] of MAP.roads) if (cl >= 2) line(ids);
  c.setLineDash([3, 4]); c.strokeStyle = "rgba(210,200,170,.3)"; c.lineWidth = 2; for (const f of MAP.foot) { c.beginPath(); c.moveTo(f[0], f[1]); for (let i = 2; i < f.length; i += 2) c.lineTo(f[i], f[i + 1]); c.stroke(); }
  c.setLineDash([12, 8]); c.strokeStyle = "rgba(241,196,83,.35)"; c.lineWidth = 2.5; (MAP.border && MAP.border.length > 4 ? polyPath(c, MAP.border) : c.beginPath()); c.stroke(); c.setLineDash([]);
  const bz = bldZ;
  c.fillStyle = "rgba(0,0,0,.35)"; for (const b of BLD) { const z = bz(b); for (let k = 0; k <= 1; k += .5) { c.save(); c.translate(SHV.x * z * k, SHV.y * z * k); polyPath(c, b.f); c.fill(); c.restore(); } }   // ground shadows
  for (const b of ISO ? BLD.slice().sort((a, b2) => proj(a.x1, a.y1).y - proj(b2.x1, b2.y1).y) : BLD) {
    const h = b.house != null ? houses[b.house] : null, fac = h && (S.zInd && inRect(h.cx, h.cy, ZONES2.ind.r) || MAP.style === "ind" && h.k === 1 && h.w * h.h > 3000);   // warehouses get the ribbed factory roof
    const z = bz(b), rc = fac ? "#5b6068" : h ? h.roof : b.roof || "#3c4049";
    for (let k = 0, ks = Math.max(.4, 1.5 / VZ); k < z; k += ks) { c.fillStyle = shade(rc, k < z * .5 ? .5 : .62); c.save(); c.translate(UPV.x * k, UPV.y * k); polyPath(c, b.f); c.fill(); c.restore(); }   // walls: the outline stacked up
    if (!fac) drawPanes(c, b, z);
    c.save(); c.translate(UPV.x * z, UPV.y * z); c.fillStyle = rc; polyPath(c, b.f); c.fill();
    polyPath(c, b.f); c.clip(); c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(b.x0, b.y0, (b.x1 - b.x0) / 2, b.y1 - b.y0);
    if (fac) { c.fillStyle = "#6e747d"; for (let x = b.x0 + 3; x < b.x1 - 4; x += 8) c.fillRect(x, b.y0 + 3, 5, b.y1 - b.y0 - 6); }
    else if (h) { c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1; c.beginPath(); if (b.x1 - b.x0 > b.y1 - b.y0) { c.moveTo(b.x0, (b.y0 + b.y1) / 2); c.lineTo(b.x1, (b.y0 + b.y1) / 2); } else { c.moveTo((b.x0 + b.x1) / 2, b.y0); c.lineTo((b.x0 + b.x1) / 2, b.y1); } c.stroke(); }
    c.restore(); c.save(); c.translate(UPV.x * z, UPV.y * z); c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = .8; polyPath(c, b.f); c.stroke(); c.restore();
  }
  mapNames(c, "rgba(236,230,214,.62)");
  // generator and service depot (same look as the invented quarter, moved to a free lot)
  c.save(); c.translate(GOFF.x, GOFF.y);
  if (!ISO) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(10, 118, 48, 84); c.fillStyle = "#262b35"; c.fillRect(6, 194, 46, 5); }
  c.fillStyle = "#39414f"; c.fillRect(6, 112, 46, 82);
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#222" : "#d8b23a"; c.fillRect(6 + i * 7.67, 186, 7.67, 8); }
  { const zg = 12 * (ISO ? 1.5 : 1); box3(c, 13, 122, 4, 4, zg + 9, "#2b2f36"); const o = box3(c, 11, 128, 36, 32, zg, "#56606f");   // the generator house with an exhaust stack
    c.fillStyle = "#333a46"; c.fillRect(16 + o.x, 132 + o.y, 10, 8); c.fillRect(30 + o.x, 132 + o.y, 10, 8); c.fillStyle = "rgba(0,0,0,.35)"; for (let y = 133; y < 140; y += 2) { c.fillRect(17 + o.x, y + o.y, 8, .8); c.fillRect(31 + o.x, y + o.y, 8, .8); }   // roof vents
    c.fillStyle = "#f1c453"; c.fillRect(13 + o.x * .3, 160 + o.y * .3, 8, 2); }
  c.fillStyle = "#cfd5df"; c.font = "700 11px Barlow Condensed, sans-serif"; c.textAlign = "center"; c.fillText("GEN", 29, lblFree(GOFF.x + 29, GOFF.y + 177, 12) ? 177 : 132); c.restore();
  c.save(); c.translate(DEPR.x - 548, DEPR.y - 104);
  if (!ISO) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(552, 110, 66, 114); c.fillStyle = "#272b31"; c.fillRect(548, 216, 66, 6); }
  c.fillStyle = "#3a3f47"; c.fillRect(548, 104, 66, 112);
  c.strokeStyle = "#d8d2b8"; c.lineWidth = 1;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(552, 128 + i * 22); c.lineTo(610, 128 + i * 22); c.stroke(); }   // four bays, one for each van
  drawHQ(c, false);
  c.restore();
}
let gridPts = null, gridBy = -1;
function coverPts() { if (MAP) return COVER_PTS; const by = boundY(); if (by !== gridBy) { gridBy = by; gridPts = []; for (let x = 10; x < W; x += 20) for (let y = 10; y < by; y += 20) gridPts.push([x, y]); } return gridPts; }

// ---------- Build map ----------
(function build() {
  if (MAP) { buildMap(); return; }
  const HY = [45, 173, 257, 423, 507, 673, 757, 920];
  const add = (x, y, rx, ry, axis) => slots.push({id:slots.length, x, y, rx, ry, bx:x, by:y, axis, plot:y > LOCK_Y, zone:axis === "xy" ? "park" : "ulica", district:y > LOCK_Y ? "stari" : "novi", lamp:null, job:null});
  VS.forEach((x, j) => HY.forEach((y, i) => { const side = (j === 0 ? -1 : j === 2 ? 1 : (i % 2 ? 1 : -1)) * LAMP_LAT; add(x + side, y, x, y, "y"); }));
  for (const y of HS_ALL) for (const x of [205, 415]) add(x, y + LAMP_LAT, x, y, "x");
  add(395, 470, 310, 470, "xy"); add(470, 420, 520, 420, "xy"); add(440, 545, 440, 590, "xy");   // inside the park

  const streets = [...VS.map(x => [x - ST/2, 0, ST, H]), ...HS_ALL.map(y => [0, y - ST/2, W, ST])];
  const blocked = [[4, 106, 52, 92], [544, 100, 74, 120], [0, LOCK_Y - 4, W, 8], [PARK[0] - 10, PARK[1] - 10, PARK[2] + 20, PARK[3] + 20]];
  const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  const roofs = ["#5a3b33", "#4b4f5c", "#5d4a36", "#3f4a45", "#6a4a3f", "#4a3e52"], tiles = ["#7a3a2a", "#6e3324", "#844634", "#73402c"];
  for (let gy = 8; gy < H - 30; gy += 58) for (let gx = 8; gx < W - 30; gx += 52) {
    const w = 34 + (srand() * 10 | 0), h = 38 + (srand() * 10 | 0), x = gx + srand() * 5, y = gy + srand() * 5;
    if (x + w > W - 4 || y + h > H - 4) continue;
    if (streets.some(s => hit([x - 13, y - 13, w + 26, h + 26], s))) continue;
    if (blocked.some(b => hit([x, y, w, h], b))) continue;
    const old = y + h/2 > LOCK_Y;
    houses.push({id:houses.length, x, y, w, h, cx:x + w/2, cy:y + h/2, plot:old, roof:old ? tiles[srand() * tiles.length | 0] : roofs[srand() * roofs.length | 0], lit:0, glow:0, sat:0,
      win:[srand() > .3, srand() > .3, srand() > .5, srand() > .4]});
  }
  for (const [x, y, w, h] of [[558, 372, 50, 78], [558, 468, 50, 88]]) houses.push({id:houses.length, x, y, w, h, cx:x + w / 2, cy:y + h / 2, plot:false, fac:true, roof:"#5b6068", lit:0, glow:0, sat:0, win:[true, true, true, true]});
})();
function newLamp(m, life = 1) { return {m, life, hp:LAMP_HP, state:"ok", order:S.order++, powered:false}; }
// Vans park in the bays of the SERVIS lot (between its painted lines), facing the way out; they drive in and out through the gate on the street.
const vanGate = v => MAP ? {x:DEPOT.x, y:DEPOT.y} : {x:DEPOT.x, y:v.home.y};
const streetRoute = (p, q) => { const s = onStreet(p); return [s, ...route(s, q)]; };   // from the nearest street point: in a curve or after a U-turn the van is off the middle line, and route() would then drive straight through parks and houses
const vanRoute = (v, q) => smoothRoute(v, v.state === "home" ? [vanGate(v), ...route(vanGate(v), q)] : streetRoute(v, q));
const vanBack = v => smoothRoute(v, streetRoute(v, vanGate(v)), {x:v.home.x, y:v.home.y});
// Turns like a real car: a corner becomes a curve (the van steers through it, slowing a little), a U-turn becomes a loop
// across the street, and at the depot it drives past the gate and backs into its bay (sl = speed factor, rev = reversing).
function smoothRoute(v, pts, bay) {
  const out = [], R = 20, unit = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return {x:dx / l, y:dy / l, l}; };
  const add = (x, y, sl = 1, rev) => { const q = {x, y}; if (sl < 1) q.sl = sl; if (rev) q.rev = true; out.push(q); };
  const bez = (A, C, B, sl, rev, skip0) => { const n = Math.max(4, Math.ceil((Math.hypot(C.x - A.x, C.y - A.y) + Math.hypot(B.x - C.x, B.y - C.y)) / 2));
    for (let i = skip0 ? 1 : 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; add(a * A.x + b * C.x + c * B.x, a * A.y + b * C.y + c * B.y, sl, rev); } };
  const loop = (B, f) => { const n = {x:f.y, y:-f.x}, D = 16, r = 5;   // U-turn: out ahead and across to the other side of the street, nose back the way it came
    for (let i = 1; i <= 14; i++) { const a = Math.PI * i / 14; add(B.x + f.x * D * Math.sin(a) + n.x * r * (1 - Math.cos(a)), B.y + f.y * D * Math.sin(a) + n.y * r * (1 - Math.cos(a)), .5); } };
  const L = [{x:v.x, y:v.y}];
  for (const q of pts) { const b = L[L.length - 1]; if (Math.hypot(q.x - b.x, q.y - b.y) > .5) L.push({x:q.x, y:q.y}); }
  const h = isFinite(v.va) ? v.va : v.ang || 0; let fin = {x:Math.cos(h), y:Math.sin(h)};
  for (let i = 0; i < L.length; i++) {
    const B = L[i], last = i === L.length - 1;
    const u1 = i ? unit(L[i - 1], B) : {x:fin.x, y:fin.y, l:0};
    if (last) { if (i) add(B.x, B.y); fin = u1; break; }
    const u2 = unit(B, L[i + 1]), th = Math.acos(clamp(u1.x * u2.x + u1.y * u2.y, -1, 1));
    if (th > 2.3) { if (i) add(B.x, B.y); loop(B, u1); const m = Math.min(30, u2.l * .6); if (m > 4) add(B.x - u1.x * m, B.y - u1.y * m, .8); continue; }   // then ease back to the middle of the street
    if (th < .05) { if (i) add(B.x, B.y); continue; }
    if (!i) { const k = Math.min(10, u2.l * .5); bez(B, {x:B.x + u1.x * k, y:B.y + u1.y * k}, {x:B.x + u2.x * k, y:B.y + u2.y * k}, .7, false, true); continue; }   // starts off at an angle: steer onto the street
    const t = Math.min(R * Math.tan(th / 2), u1.l * .5, u2.l * .5);
    bez({x:B.x - u1.x * t, y:B.y - u1.y * t}, B, {x:B.x + u2.x * t, y:B.y + u2.y * t}, th > .8 ? .7 : 1);
  }
  if (bay) {
    const G = L[L.length - 1], w = unit(G, bay);
    if (w.l > 4 && Math.abs(fin.x * w.x + fin.y * w.y) < .75) {   // came along the street: pull past the gate, then back in
      const P1 = {x:G.x + fin.x * 18, y:G.y + fin.y * 18}, k = Math.min(14, w.l * .5);
      add(P1.x, P1.y, .6); bez(P1, G, {x:G.x + w.x * k, y:G.y + w.y * k}, .4, true, true); add(bay.x, bay.y, .4, true);
    } else add(bay.x, bay.y, .6);
  }
  return out;
}
const svcN = () => vans.filter(v => !v.nar).length;   // service vans only; vans bought for orders have nar
function addVan() { const i = svcN(), hm = {x:DEPR.x + 31, y:DEPR.y + 35 + (i % 4) * 22}, v = {i, x:hm.x, y:hm.y, home:hm, path:[], state:"home", job:null, t:0, sharp:true}; const g = vanGate(v); v.ang = v.homeAng = g.x < hm.x ? Math.PI : 0; vans.push(v); }   // straight in its bay, nose toward the street
function startLamps() {
  if (MAP) return startLampsMap();
  const at = (rx, ry) => slots.find(s => s.rx === rx && s.ry === ry);
  const put = (s, m, life, state) => { s.lamp = newLamp(combo("kl", "ob"), life); if (state) s.lamp.state = state; };
  put(at(310, 257), "na", 1); put(at(205, 340), "na", .9); put(at(310, 507), "na", .8);
  put(at(310, 423), "na", 0, "broken");
  put(at(310, 470), "na", .7);   // a street lamp inside the park: residents are unhappy until it becomes a fenjer
  put(at(100, 173), "na", 0, "broken"); put(at(520, 507), "na", 0, "broken"); put(at(415, 90), "na", 0, "burnt"); put(at(100, 507), "na", 0, "broken");
}
let BASE_N = slots.length, tmp = null;   // fixed spots; tmp = a free spot being tried right now
function makeSlot(c) { return {id:slots.length, x:c.x, y:c.y, rx:c.rx, ry:c.ry, bx:c.x, by:c.y, axis:c.axis, sg:c.sg, side:c.side, plot:!MAP && c.y > LOCK_Y, zone:c.axis === "xy" ? "park" : c.axis === "yd" ? "dvoriste" : "ulica", district:MAP ? DIST0 : c.y > LOCK_Y ? "stari" : "novi", lamp:null, job:null, dyn:true}; }
function useTmp(c) {
  if (!tmp) { tmp = makeSlot(c); slots.push(tmp); }
  Object.assign(tmp, {x:c.x, y:c.y, rx:c.rx, ry:c.ry, bx:c.x, by:c.y, axis:c.axis, sg:c.sg, side:c.side, plot:!MAP && c.y > LOCK_Y, zone:c.axis === "xy" ? "park" : c.axis === "yd" ? "dvoriste" : "ulica", district:MAP ? DIST0 : c.y > LOCK_Y ? "stari" : "novi"});
  return tmp;
}
function dropTmp() { if (tmp && !tmp.lamp && !tmp.job && slots[slots.length - 1] === tmp) { slots.pop(); if (S.pending === tmp) S.pending = null; if (S.sel === tmp) S.sel = null; } tmp = null; }
function spotOk(c) {
  if (MAP) return mapPosOk(null, c.x, c.y, c);
  if (c.axis === "yd" && !yardOk(c.x, c.y)) return false;
  if (c.axis === "y" && HS_ALL.some(h => Math.abs(c.y - h) < 30)) return false;
  if (c.axis === "x" && VS.some(v => Math.abs(c.x - v) < 30)) return false;
  if (Math.abs(c.y - LOCK_Y) < 10 || c.y > boundY() - 8) return false;
  if (c.x < 10 || c.x > W - 10 || c.y < 10) return false;
  for (const o of slots) if (o !== tmp && (o.lamp || o.job) && avail(o) && Math.hypot(o.x - c.x, o.y - c.y) < 34) return false;
  return true;
}
// Yards: a lantern (only a lantern) can stand between the buildings inside a block, away from the street.
function yardOk(x, y) {
  if (MAP) { if (onRoad(x, y, 16) || inParkMap(x, y) || [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([dx, dy]) => inBld(x + dx, y + dy, 0))) return false; return inBld(x, y, 45); }
  if (x < 12 || x > W - 12 || y < 12 || y > boundY() - 10 || Math.abs(y - LOCK_Y) < 12) return false;
  if (VS.some(v => Math.abs(x - v) < 38) || hs().some(h => Math.abs(y - h) < 38)) return false;
  if (x > PARK[0] - 6 && x < PARK[0] + PARK[2] + 6 && y > PARK[1] - 6 && y < PARK[1] + PARK[3] + 6) return false;
  const on = houses.filter(hOn); if (on.some(h => x > h.x - 4 && x < h.x + h.w + 4 && y > h.y - 4 && y < h.y + h.h + 4)) return false;
  return on.some(h => x > h.x - 45 && x < h.x + h.w + 45 && y > h.y - 45 && y < h.y + h.h + 45);
}
function yardCand(p) {
  if (!yardOk(p.x, p.y)) return null;
  if (MAP) { const r = mproj(p); return r ? {x:p.x, y:p.y, rx:r.x, ry:r.y, axis:"yd"} : null; }
  const v = VS.reduce((b, x) => Math.abs(p.x - x) < Math.abs(p.x - b) ? x : b), h = hs().reduce((b, y) => Math.abs(p.y - y) < Math.abs(p.y - b) ? y : b);
  return Math.abs(p.x - v) < Math.abs(p.y - h) ? {x:p.x, y:p.y, rx:v, ry:p.y, axis:"yd"} : {x:p.x, y:p.y, rx:p.x, ry:h, axis:"yd"};
}
const lanternTool = () => { const f = pal ? pal.f : S.tool; return !!FIXTURES[f] && FIXTURES[f].kind === "park"; };   // the fixture being placed (dragged or picked)
function freeSpot(p) {   // any sidewalk spot next to a street, or inside the park (a lantern also in a yard between buildings)
  if (lanternTool()) { const y = yardCand(p); if (y && spotOk(y)) return y; }
  if (MAP) return freeSpotMap(p);
  const cands = [], side = d => (d < 0 ? -1 : 1) * LAMP_LAT;   // always at the kerb, so the sidewalk stays free for people
  for (const v of VS) { const d = p.x - v; if (Math.abs(d) < 60) cands.push({x:v + side(d), y:p.y, rx:v, ry:p.y, axis:"y"}); }
  for (const h of hs()) { const d = p.y - h; if (Math.abs(d) < 60) cands.push({x:p.x, y:h + side(d), rx:p.x, ry:h, axis:"x"}); }
  if (p.x > PARK[0] + 12 && p.x < PARK[0] + PARK[2] - 12 && p.y > PARK[1] + 12 && p.y < PARK[1] + PARK[3] - 12) cands.push({x:p.x, y:p.y, rx:p.x < PARK[0] + PARK[2] / 2 ? 310 : 520, ry:p.y, axis:"xy"});
  cands.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  return cands.find(spotOk) || null;
}
function setSlotPos(s, x, y) { s.x = x; s.y = y; if (s.axis === "y") s.ry = y; if (s.axis === "x") s.rx = x; if (s.axis === "s" && MSEG[s.sg]) { const o = segD(x, y, MSEG[s.sg]); s.rx = o.x; s.ry = o.y; } }
function resetGame() {
  Object.assign(S, DEFAULTS()); copCar = null; snowReset(); slots.length = BASE_N; tmp = null; for (const s of slots) { s.lamp = null; s.job = null; setSlotPos(s, s.bx, s.by); }
  for (const h of houses) { h.sat = .5; h.glow = 0; h.gr = 0; }
  vans = []; hoods = []; jobs = []; traffic = []; peds = []; parts = []; rocks = []; floats = []; flashes = []; refls = []; zones = []; thieves = []; for (const c of CARS) c.gone = false;
  addVan(); startLamps();
}
resetGame();

// ---------- Save / load (this device only) ----------
let NOSAVE = false;   // set when this town was just parked, so a reload cannot write it into the next town
function save() {
  if (!S.started || NOSAVE) return;
  try {
    const keys = ["ads","money","t","genLv","speedLv","unlocked","scared","broken","goal","night","phase","phaseT","order","nightVal","nightN","dayRate","led","report","tips","bulb","gang","genHp","trafo","solar","xmas","deco","ups","upsCharge","dispatch","loan","tender","rep","tenderCd","big","bigBroke","mission","lastPay","weather","dispOff","tariff","crane","armor","zInd","zCen","heat","lastStars","auto","autoRate","mgr","ev","nextEv","nLen","req","reqAt","nst","guard","cop","bossAt","sabAt","pbox","inv","earn","proj","firm","deal","deals","dealOffer","dealCd","dealTh","cc","firmUp","firmHouse","rival","rivals","rivalHouse","rushT","nar","gala","galaCd","ug","spic","spicCd","snow","plow"]; S.snow.c = snowSave();
    const d = {v:3, at:Date.now(), zones, dyn:slots.slice(BASE_N).filter(s => s !== tmp).map(s => ({x:s.bx, y:s.by, rx:s.rx, ry:s.ry, axis:s.axis, sg:s.sg, side:s.side})), S:Object.fromEntries(keys.map(k => [k, S[k]])), vans:svcN(),
      lamps:slots.filter(s => s.lamp).map(s => ({id:s.id, x:s.x, y:s.y, m:s.lamp.m.id, life:s.lamp.life, hp:s.lamp.hp, state:s.lamp.state, order:s.lamp.order, sensor:!!s.lamp.sensor, glass:!!s.lamp.glass})),
      jobs:jobs.map(j => ({id:j.slot.id, type:j.type, m:j.m.id, wb:!!j.wb})), sat:houses.map(h => Math.round(h.sat * 100)), gr:houses.map(h => h.gr || 0)};
    const js = JSON.stringify(d);
    localStorage.setItem(SAVE_KEY, js);
    if (isMy(MAP)) { const m = meta(), c = Math.round(S.cover * 100) / 100; if (c > (m.cov[MAP.id] || 0)) { m.cov[MAP.id] = c; metaSave(m); cityPctT0 = 0; } }   // best light in every quarter of the town, for "you lit x% of the city"
    if (Date.now() - bakAt > 60000) { bakAt = Date.now(); localStorage.setItem(SAVE_KEY + ".bak", js); }   // a second copy, at most a minute old: if the main save is ever broken, the game starts from this one
    saveFail = 0;
  } catch (e) { if (!saveFail++) msg(Tx("Igra ne može da se sačuva: na uređaju nema mesta. Oslobodi malo prostora."), true); }
}
let bakAt = 0, saveFail = 0;
const saveOk = d => d && (d.v === 2 || d.v === 3) && d.S && typeof d.S === "object";
function readSave() {   // a broken or partial save must never stop the game from starting: then the backup copy is used
  for (const k of [SAVE_KEY, SAVE_KEY + ".bak"]) {
    try { const d = JSON.parse(localStorage.getItem(k) || "null"); if (saveOk(d)) { if (k !== SAVE_KEY) setTimeout(() => msg(Tx("Glavni snimak je bio oštećen, pa je igra vraćena iz rezervne kopije.")), 1500); return d; } } catch (e) {}
  }
  return null;
}
// a copy of the whole game in a file: for a new phone, or before clearing the browser
const BK_SKIP = /\.(zoom|sideOff|view|map)$|^lightThemUp\.(zoomQ4|zoom4)$/;
function backupFile() {
  if (S.started) save();
  const data = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("lightThemUp.") && !k.endsWith(".bak") && !BK_SKIP.test(k)) data[k] = localStorage.getItem(k); }
  const blob = new Blob([JSON.stringify({game:"light-them-up", v:1, at:Date.now(), data})], {type:"application/json"}), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "light-them-up-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  msg(Tx("Kopija igre je sačuvana kao fajl. Na novom telefonu je vrati dugmetom Vrati igru iz kopije.")); bkSay("btnBackup", Tx("Kopija je sačuvana ✓"));
}
function bkSay(id, t) { const b = $(id), t0 = b.dataset.t0 || b.textContent; b.dataset.t0 = t0; b.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = t0; }, 3500); }
function backupLoad(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result); if (!j || j.game !== "light-them-up" || !j.data || typeof j.data !== "object") throw 0;
      const keys = Object.keys(j.data).filter(k => k.startsWith("lightThemUp.") && typeof j.data[k] === "string"); if (!keys.length) throw 0;
      if (!confirm(Tx("Vratiti igru iz kopije? Sadašnja igra na ovom uređaju biće zamenjena."))) return;
      NOSAVE = true; for (const k of keys) localStorage.setItem(k, j.data[k]); location.reload();
    } catch (e) { msg(Tx("Ovaj fajl nije kopija igre Light Them Up."), true); bkSay("btnRestore", Tx("Ovaj fajl nije kopija igre Light Them Up.")); }
  };
  r.readAsText(file);
}
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // asks the browser not to clear the game's data when the phone runs low on space
function load(d) {
  try {
    resetGame(); Object.assign(S, d.S);
    for (const s of slots) { s.lamp = null; s.job = null; }
    for (const c of d.dyn || []) slots.push(makeSlot(c));
    for (const l of d.lamps || []) { const s = slots[l.id]; if (s && l.x != null) { setSlotPos(s, l.x, l.y); curbFix(s); } const m = modelFrom(l.m); if (s && m) s.lamp = {m, life:l.life, hp:l.hp, state:l.state, order:l.order, powered:false, sensor:!!l.sensor, glass:!!l.glass}; }
    vans = []; for (let i = 0; i < Math.max(1, Math.min(4, d.vans || 1)); i++) addVan();
    for (const j of d.jobs || []) { const s = slots[j.id], m = modelFrom(j.m); if (s && m && (j.type === "install" || s.lamp)) { const jj = {slot:s, type:j.type, m, wb:j.wb || (d.v === 2 && j.type === "repair"), assigned:false}; s.job = jj; jobs.push(jj); } }
    S.gang = Object.assign({presence:60, rage:0, gone:false, lv:1, back:0}, S.gang); S.led = Object.assign({pay:0, fuel:0, buy:0, bounty:0, theft:0, mis:0, obj:0, wage:0, ten:0, inv:0}, S.led); if (!BULBS[S.bulb]) S.bulb = "ob";
    zones = (d.zones || []).filter(z => z && isFinite(z.x)).map(z => ({...z}));
    (d.sat || []).forEach((v, i) => { if (houses[i]) houses[i].sat = (v || 0) / 100; }); (d.gr || []).forEach((v, i) => { if (houses[i]) houses[i].gr = Math.max(0, Math.min(GR_TOP, v | 0)); });
    S.ads = Array.isArray(S.ads) ? S.ads.filter(a => a && adOf(a.k) && houses[a.h]) : []; if (!S.inv || typeof S.inv !== "object") S.inv = {}; if (!S.firm || typeof S.firm !== "object") S.firm = {}; if (!S.deals || typeof S.deals !== "object") S.deals = {}; if (!S.cc || typeof S.cc !== "object") S.cc = {}; if (!S.firmUp || typeof S.firmUp !== "object") S.firmUp = {}; for (const k of ["firmHouse", "rivals", "rivalHouse"]) if (!S[k] || typeof S[k] !== "object") S[k] = {}; if (S.rival && !RIVALS.some(R => R.id === S.rival.id)) S.rival = null; for (const a in S.mgr || {}) S.mgr[a] = Math.max(1, Math.min(MGR_MAX, +S.mgr[a] || 1));
    S.nar = narLoad(d.S.nar); narVans(); S.gala = galaLoad(d.S.gala); S.ug = ugLoad(d.S.ug); S.spic = spicLoad(d.S.spic); S.snow = snowLoad(d.S.snow);
    S.deco = d.S.deco && typeof d.S.deco === "object" ? {...d.S.deco} : decoOld();
    S.dark = S.phase === "night" ? .78 : .12;
    drawBg(); coverKey = "";   // the map picture was drawn before the save was read: bought zones (Industrija, Šetalište) and the old quarter must show
    return true;
  } catch (e) { resetGame(); return false; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + ".bak"); } catch (e) {} }

// ---------- Canvas ----------
const cv = document.getElementById("cv"), ctx0 = cv.getContext("2d");
let ctx = ctx0;
// Two views: the angled top-down view (default) and the isometric view (?iso=1 or the ISO button): the map turned 45° into a diamond.
// Both are one linear projection B (map units -> screen units), so taps map back exactly with unproj().
const KY = .72;
const ISO = (() => { try { const q = new URLSearchParams(location.search).get("iso"); if (q != null) localStorage.setItem("lightThemUp.view", q === "0" ? "flat" : "iso"); return localStorage.getItem("lightThemUp.view") !== "flat"; } catch (e) { return true; } })();   // isometric is the main view; the ISO button switches to the flat one and back
const B = ISO ? [.7071, .3536, -.7071, .3536] : [1, 0, 0, KY];   // X = B0 x + B2 y, Y = B1 x + B3 y
const BDET = B[0] * B[3] - B[1] * B[2];
const proj = (x, y) => ({x:B[0] * x + B[2] * y, y:B[1] * x + B[3] * y});
const unproj = (X, Y) => ({x:(B[3] * X - B[2] * Y) / BDET, y:(-B[1] * X + B[0] * Y) / BDET});
const UPV = unproj(0, -1), up = z => ({x:UPV.x * z, y:UPV.y * z});   // straight up on the screen, in map units
const SHV = unproj(.85, .45);   // shadows fall down-right on the screen
function pbox() { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of [[0, 0], [W, 0], [0, VH()], [W, VH()]]) { const q = proj(x, y); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); } return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; }
function uprightAt(c, ax, ay, fn) {   // draw fn() standing up at map point (ax, ay): screen-aligned, same size as the map around it
  const m = c.getTransform(), px = m.a * ax + m.c * ay + m.e, py = m.b * ax + m.d * ay + m.f, k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c) / Math.abs(BDET));
  c.save(); c.setTransform(k, 0, 0, k, px, py); c.translate(-ax, -ay); fn(); c.restore();
}
function upright(c) {   // all text on the map stands up and stays straight
  for (const f of ["fillText", "strokeText"]) { const o = c[f].bind(c);
    c[f] = (t, x, y, mw) => { const m = c.getTransform(); if ((!ISO && (m.b || m.c)) || (Math.abs(m.b) < 1e-9 && Math.abs(m.c) < 1e-9 && Math.abs(m.d - m.a) < m.a * .001)) return mw === undefined ? o(t, x, y) : o(t, x, y, mw);
      uprightAt(c, x, y, () => { if (mw === undefined) o(t, x, y); else o(t, x, y, mw); }); }; }
}
upright(ctx0);   // render() points this at the flat overlay (octx) for the badges, then back
// ---------- Camera angle: the ground is drawn a bit flattened (KY), like a camera looking down at an angle, and buildings, posts and
// text stand straight up on it. No perspective, so text stays straight and taps map back exactly.
// Badges and banners are drawn on a second, flat canvas on top (cvo).
const ocv = document.getElementById("cvo"), octx = ocv.getContext("2d");
let osW = 1, osH = 1;   // stage size, css px
function layoutTilt() {
  const st = cv.parentElement; osW = Math.max(1, st.clientWidth); osH = Math.max(1, st.clientHeight);
  cv.style.width = osW + "px"; cv.style.height = osH + "px";
  const dpr = Math.min(2, window.devicePixelRatio || 1), ow = Math.round(osW * dpr), oh = Math.round(osH * dpr); if (ocv.width !== ow) ocv.width = ow; if (ocv.height !== oh) ocv.height = oh;   // setting a canvas size, even the same one, wipes and reallocates it
}
const stRect = () => { const st = cv.parentElement, r = st.getBoundingClientRect(); return {left:r.left + st.clientLeft, top:r.top + st.clientTop, right:r.left + st.clientLeft + osW, bottom:r.top + st.clientTop + osH}; };   // inside the border
function scr2cv(cx, cy) { const r = stRect(); return {u:cx - r.left, v:cy - r.top, r}; }   // screen -> css px on the map canvas
function cv2scr(u, v) { const r = stRect(); return {x:r.left + u, y:r.top + v, r}; }
const inStage = (q, pad = 0) => q.x > q.r.left + pad && q.x < q.r.right - pad && q.y > q.r.top + pad && q.y < q.r.bottom - pad;
const scrCenterU = () => { const r = stRect(), c = scr2cv(r.left + osW / 2, r.top + osH / 2); return {x:c.u / cssW * pbox().w, y:c.v / cssW * pbox().w}; };   // screen centre in projected units
const dark = document.createElement("canvas"), dctx = dark.getContext("2d"), DKS = .5;
const bg = document.createElement("canvas"), bctx = bg.getContext("2d"); upright(bctx);
let sc = 1, cssW = 1, cssH = 1;
// Map camera: VZ = zoom, VX/VY = projected point (proj()) at the top-left of the screen. At VZ = 1 the map fills the width of the screen.
// VSH() = how many map units the screen shows from top to bottom at VZ = 1 (the screen can be shorter than the map, then you scroll).
let VZ = 1, VX = 0, VY = 0, bgV = {z:1, x:0, y:0};
const VT = c => { const k = sc * VZ; c.setTransform(k * B[0], k * B[1], k * B[2], k * B[3], -VX * k, -VY * k); };
function resize() {
  cssW = Math.max(1, cv.offsetWidth); cssH = Math.max(1, cv.offsetHeight);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(cssW * dpr));
  cv.height = Math.max(1, Math.round(cssH * dpr));
  dark.width = Math.max(1, Math.round(cv.width * DKS)); dark.height = Math.max(1, Math.round(cv.height * DKS));   // the night shade is soft, so half resolution looks the same and draws 4x faster
  bg.width = Math.round(cv.width * (1 + 2 * BGM)); bg.height = Math.round(cv.height * (1 + 2 * BGM));   // the map picture has a margin, so moving the map needs no redraw
  sc = cv.width / pbox().w; fixView(); drawBg();
}
let rsP = false; new ResizeObserver(() => { if (rsP) return; rsP = true; requestAnimationFrame(() => { rsP = false; if (cv.offsetWidth !== cssW || cv.offsetHeight !== cssH) resize(); }); }).observe(cv);   // at most once a frame, only for a real size change
// A phone short on graphics memory can throw away a canvas (it turns black). Chrome then gives it back empty: draw the map picture again.
for (const c of [cv, bg, dark, ocv]) c.addEventListener("contextrestored", () => drawBg());
document.addEventListener("visibilitychange", () => { if (!document.hidden) drawBg(); });   // back from another app: Android may have dropped the canvases
const VSH = () => pbox().w * cssH / cssW;   // projected units visible top to bottom at VZ = 1
// A little 3D: buildings stand up. Each house keeps its spot on the ground; its roof is drawn BZ units higher and a front wall fills the gap.
const BZ = h => (!h ? 8 : h.fac ? 16 : h.plot ? 11 : h.poly && h.lv ? cl2(5 + h.lv * 3.4, 8, 60) : h.poly ? (h.k === 2 && MAP.style === "tow" ? 22 + (h.id % 3) * 3 : h.w * h.h > 1400 ? 16 : 11) : facade(h).kind === "flat" ? 19 : 14) * (ISO ? 1.5 : 1);
// ---------- Building faces (invented quarter): a few shops with a shop window and an awning, some taller flats, the rest plain houses ----------
// Picked from the house number, so a house always looks the same; the footprints and the street layout do not change.
const AWN = ["#b8453a", "#2f6fa8", "#3f8a52", "#c0842a", "#7a4f9a"];
function hrand(h, k) { let x = Math.imul((h.id + 1) | 0, 374761393) + Math.imul(k | 0, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
function facade(h) {
  if (h.fz) return h.fz;
  const r = hrand(h, 1), Y1 = h.y + h.h, street = HS_ALL.some(y => y > Y1 && y - Y1 < 62);
  const kind = h.fac || h.poly ? "none" : h.plot ? "house" : street && r < .5 ? "shop" : r > .72 ? "flat" : "house";
  const win = [], row = (s, len, t, dt, step, w) => { for (let u = 4; u + w < len - 3; u += step) win.push({s, u, du:w, t, dt}); };
  if (kind === "shop") {
    const n = h.w > 40 ? 3 : 2, door = 5, pane = (h.w - 6 - door) / n;   // the shop window in panes, a glass door in between
    for (let i = 0, u = 3; i < n; i++) { if (i === 1) { win.push({s:0, u, du:door - 1, t:.04, dt:.5, shop:true, door:true}); u += door; } win.push({s:0, u, du:pane - 1, t:.08, dt:.42, shop:true}); u += pane; }
    row(0, h.w, .7, .2, 8, 4); row(1, h.h, .2, .3, 10, 4); row(1, h.h, .64, .22, 10, 4);
  } else if (kind === "flat") { for (const t of [.12, .44, .74]) { row(0, h.w, t, .17, 8, 4); row(1, h.h, t, .17, 9, 4); } }
  else if (kind === "house") { row(0, h.w, .32, .38, 10, 4); row(1, h.h, .32, .38, 11, 4); if (win.length) { const d = win.find(w => !w.s && w.u > h.w * .35) || win[0]; Object.assign(d, {t:0, dt:.56, door:true}); } }
  return (h.fz = {kind, win, awn:AWN[hrand(h, 2) * AWN.length | 0]});
}
function bldZ(b) { const h = b.house != null ? houses[b.house] : null; if (h) return BZ(h); if (b.k < 1 || b.A < 150) return 5 * (ISO ? 1.5 : 1); return BZ({id:Math.round(b.cx + b.cy), k:b.k, lv:b.lv, poly:b.f, w:b.x1 - b.x0, h:b.y1 - b.y0}); }   // sheds stay low; real buildings just outside the quarter keep their real height
// Windows of a real building (any outline): on every wall that faces the viewer, one row per floor, the same grid on every wall.
// Laid out once per house as fractions (u along the wall, t up the wall), so they follow the wall at any height.
// A wall seen at a sharp angle gets wider windows further apart (they would shrink to slanted lines), an almost edge-on wall gets none.
function wallWins(h, z) {
  if (h.ww) return h.ww;
  return (h.ww = wallGrid(h.poly, h, z));
}
function wallGrid(P, h, z) {
  const n = P.length / 2; let A2 = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A2 += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; }
  const sg = A2 > 0 ? 1 : -1, fl = cl2(h.lv || Math.round(z / (3.4 * (ISO ? 1.5 : 1))) || 1, 1, 6), out = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[2 * i], ay = P[2 * i + 1], dx = P[2 * j] - ax, dy = P[2 * j + 1] - ay, L = Math.hypot(dx, dy); if (L < 9) continue;
    const nx = dy / L * sg, ny = -dx / L * sg, vis = Math.abs(proj(dx / L, dy / L).x);   // outward normal; how wide one unit of this wall looks on the screen
    if (proj(nx, ny).y < .05 || vis < .3) continue;   // turned away from the viewer or almost edge-on
    const du = cl2(3.2 / vis, 4, 7), st = Math.max(du * 2.4, L / 14), m = Math.floor((L - 3) / st), pad = (L - m * st + st - du) / 2;   // at most 14 across a long wall
    for (let f = 0; f < fl; f++) for (let c = 0; c < m; c++) out.push({ax, ay, ux:dx / L, uy:dy / L, u:pad + c * st, du, t:(f + .24) / fl, dt:.5 / fl, r:hrand(h, 40 + out.length)});
  }
  return out;
}
function winPath(c, w, o) { const x0 = w.ax + w.ux * w.u, y0 = w.ay + w.uy * w.u, x1 = x0 + w.ux * w.du, y1 = y0 + w.uy * w.du, a = w.t, b = w.t + w.dt;
  c.moveTo(x0 + o.x * a, y0 + o.y * a); c.lineTo(x1 + o.x * a, y1 + o.y * a); c.lineTo(x1 + o.x * b, y1 + o.y * b); c.lineTo(x0 + o.x * b, y0 + o.y * b); c.closePath(); }
// The dark panes are part of the map picture: drawn with their building, so the next building covers them, and they cost nothing per frame.
function drawPanes(c, b, z) {
  if (b.k < 1 || b.A < 150) return;   // sheds have no windows
  const h = b.house != null ? houses[b.house] : null, ws = h ? wallWins(h, z) : b.ww || (b.ww = wallGrid(b.f, {id:Math.round(b.cx + b.cy), lv:b.lv}, z)); if (!ws.length) return;
  const o = up(z); c.fillStyle = "rgba(16,21,34,.5)"; c.beginPath(); for (const w of ws) winPath(c, w, o); c.fill();
}
// The lit windows are drawn after all the buildings, so each one is checked against everything that stands in front of its wall:
// every building painted later in the map picture, the generator house and the service building. A window that is covered even
// partly stays dark (its dark pane is in the map picture, cut off properly there). Checked again only when something is built.
let OCC = null, occKey = "";
function occl() {
  const key = S.zInd + "|" + hqStage(); if (OCC && key === occKey) return OCC;
  const k = ISO ? 1.5 : 1, rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h], T = HQ_ST[hqStage()], g = up(T.h * k);
  OCC = MAP ? BLD.map(b => ({f:b.f, z:bldZ(b), k:proj(b.x1, b.y1).y, h:b.house != null ? houses[b.house] : null}))
    : houses.filter(h => !(h.fac && !S.zInd)).map(h => ({f:rect(h.x, h.y, h.w, h.h), z:BZ(h), k:proj(h.x + h.w, h.y + h.h).y, h}));
  OCC.sort((a, b) => a.k - b.k);   // the same order, back to front, as in the map picture
  OCC.push({f:rect(GOFF.x + 11, GOFF.y + 128, 36, 32), z:12 * k}, {f:rect(DEPR.x, DEPR.y, 66, 20), z:T.h * k});
  if (T.up) OCC.push({f:rect(DEPR.x + 5 + g.x, DEPR.y + 1 + g.y, 56, 17), z:T.up * HQ_FL * k});
  for (const o of OCC) { o.x0 = o.y0 = 1e9; o.x1 = o.y1 = -1e9; for (let i = 0; i < o.f.length; i += 2) { const q = proj(o.f[i], o.f[i + 1]); o.x0 = Math.min(o.x0, q.x); o.x1 = Math.max(o.x1, q.x); o.y0 = Math.min(o.y0, q.y - o.z); o.y1 = Math.max(o.y1, q.y); } }   // its box on the screen
  occKey = key; return OCC;
}
function covers(o, x, y, roof) {   // does building o hide the map point (x, y)? Its whole body, or only its roof
  if (roof) return ptIn(x - UPV.x * o.z, y - UPV.y * o.z, o.f);
  const q = proj(x, y); if (q.x < o.x0 || q.x > o.x1 || q.y < o.y0 || q.y > o.y1) return false;
  const f = o.f, ex = x - UPV.x * o.z, ey = y - UPV.y * o.z; if (ptIn(x, y, f) || ptIn(ex, ey, f)) return true;
  const sd = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);   // else: the line down the height of the building crosses one of its walls
  for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (sd(x, y, ex, ey, f[i], f[i + 1]) > 0 !== sd(x, y, ex, ey, f[j], f[j + 1]) > 0 && sd(f[i], f[i + 1], f[j], f[j + 1], x, y) > 0 !== sd(f[i], f[i + 1], f[j], f[j + 1], ex, ey) > 0) return true;
  return false;
}
function winHide(h, ws, pts) {   // pts(w) = points of the window on the map; marks the hidden ones
  const all = occl(), i = all.findIndex(o => o.h === h), me = all[i], near = all.filter((o, j) => j > i && me && o.x0 < me.x1 && o.x1 > me.x0 && o.y0 < me.y1 && o.y1 > me.y0);
  for (const w of ws) w.hid = pts(w).some(([x, y]) => near.some(o => covers(o, x, y)) || !!h.poly && covers(me, x, y, true));   // its own roof: another wing around a courtyard
}
const IN5 = [[.5, .5], [.06, .06], [.94, .06], [.06, .94], [.94, .94]];   // the middle and just inside the corners
function facadeHide(h, F, z) {
  if (F.occ === occl()) return; F.occ = OCC;
  winHide(h, F.win, w => IN5.map(([a, b]) => { const u = w.u + w.du * a, t = z * (w.t + w.dt * b); return [(w.s ? h.x + h.w : h.x + u) + UPV.x * t, (w.s ? h.y + u : h.y + h.h) + UPV.y * t]; }));
}
function wallHide(h, ws, z) {
  if (h.wocc === occl()) return; h.wocc = OCC;
  winHide(h, ws, w => IN5.map(([a, b]) => { const u = w.u + w.du * a, t = z * (w.t + w.dt * b); return [w.ax + w.ux * u + UPV.x * t, w.ay + w.uy * u + UPV.y * t]; }));
}
// New Year lights along the roof edge: one place every 7 units, without those behind another building
function roofBulbs(h, z) {
  if (h.bulbs && h.bocc === occl()) return h.bulbs; h.bocc = occl();
  const pts = h.poly || [h.x, h.y, h.x + h.w, h.y, h.x + h.w, h.y + h.h, h.x, h.y + h.h], n = pts.length / 2, o = up(z), out = [];
  for (let i = 0; i < n; i++) { const ax = pts[2 * i], ay = pts[2 * i + 1], bx = pts[(2 * i + 2) % pts.length], by = pts[(2 * i + 3) % pts.length], m = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 7));
    for (let j = 0; j < m; j++) out.push({x:ax + (bx - ax) * j / m + o.x, y:ay + (by - ay) * j / m + o.y}); }
  const poly = h.poly; h.poly = null; winHide(h, out, p => [[p.x, p.y]]); h.poly = poly;   // on its own roof edge: only other buildings count
  return (h.bulbs = out);
}
// At night: only the windows with a light on, in two warm tones. The happier the house, the more of them.
const WIN_COL = ["255,205,110", "255,226,165"];
function drawWallWins(c, h, z, o) {
  const ws = wallWins(h, z); wallHide(h, ws, z); const lim = .1 + .4 * h.sat;
  for (let k = 0; k < 2; k++) { c.fillStyle = `rgba(${WIN_COL[k]},${.3 + .6 * h.glow})`; c.beginPath();
    for (const w of ws) if (w.r < lim && !w.hid && (w.r * 997 | 0) % 3 < 2 === !k) winPath(c, w, o); c.fill(); }
}
// Every lit window in the quarter. Drawn twice a frame: into the picture before people and vehicles (so they pass in front of the
// windows), and as holes in the darkness, so the windows shine through it.
function drawLitWindows(c) {
  for (const h of houses) { if (h.glow <= .05 || !hOn(h)) continue; const z = BZ(h);
    if (h.poly) drawWallWins(c, h, z, up(z)); else if (!h.fac && !(S.zInd && inRect(h.cx, h.cy, ZONES2.ind.r))) { facadeHide(h, facade(h), z); drawFacade(c, h, up(z), true); } }
}
// lit = false: the walls in the map picture (day colours); lit = true: only the windows that shine at night
function drawFacade(c, h, o, lit) {
  const F = facade(h), X0 = h.x, X1 = h.x + h.w, Y0 = h.y, Y1 = h.y + h.h; if (F.kind === "none") return;
  const q = (s, u, du, t, dt) => { const a = t, b = t + dt; c.beginPath();
    if (!s) { c.moveTo(X0 + u + o.x * a, Y1 + o.y * a); c.lineTo(X0 + u + du + o.x * a, Y1 + o.y * a); c.lineTo(X0 + u + du + o.x * b, Y1 + o.y * b); c.lineTo(X0 + u + o.x * b, Y1 + o.y * b); }
    else { c.moveTo(X1 + o.x * a, Y0 + u + o.y * a); c.lineTo(X1 + o.x * a, Y0 + u + du + o.y * a); c.lineTo(X1 + o.x * b, Y0 + u + du + o.y * b); c.lineTo(X1 + o.x * b, Y0 + u + o.y * b); }
    c.closePath(); c.fill(); };
  if (!lit && F.kind === "shop") {   // the awning over the shop window, striped
    c.fillStyle = F.awn; q(0, 1.5, h.w - 3, .52, .12); c.fillStyle = "rgba(255,255,255,.35)"; for (let u = 3; u < h.w - 4; u += 6) q(0, u, 3, .52, .12); }
  F.win.forEach((w, k) => {
    if (w.s && !ISO) return;
    if (lit) { if (w.hid || w.door && !w.shop) return; if (!w.shop && !(hrand(h, 20 + k) < .2 + .65 * h.sat)) return;
      c.fillStyle = w.shop ? `rgba(255,236,190,${.4 + .55 * h.glow})` : `rgba(255,205,110,${.25 + .7 * h.glow})`; }
    else c.fillStyle = w.shop ? (w.door ? "rgba(70,96,118,.95)" : "rgba(96,128,152,.92)") : w.door ? "rgba(58,40,30,.92)" : "rgba(20,24,34,.75)";
    q(w.s, w.u, w.du, w.t, w.dt); });
}   // building height, screen units: walls stand up toward the viewer
// Map labels stay clear of the lamp badges (checked on the screen, so it works in both views).
function lblFree(x, y, hw) { const p = proj(x, y); return slots.every(sl => { const q = proj(sl.x, sl.y), d = q.y - p.y; return Math.abs(q.x - p.x) > hw + 46 || d <= -16 || d >= 30; }); }
function lblSpot(x, y, hw, tries = [[0, 0], [0, 22], [0, -34], [-50, 0], [50, 0], [0, 40], [0, -52], [-50, 22], [50, 22]]) { const p = proj(x, y);   // moves are on the screen
  for (const [dx, dy] of tries) { const q = unproj(p.x + dx, p.y + dy); if (lblFree(q.x, q.y, hw)) return [q.x, q.y]; } return [x, y]; }
// A small building in the map picture: front (lit) and side wall, roof lifted by z, like the houses. Returns the roof offset.
function box3(c, X0, Y0, w, h, z, rc) { const o = up(z), X1 = X0 + w, Y1 = Y0 + h, q = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  c.fillStyle = "rgba(0,0,0,.35)"; for (let k = 0; k <= 1; k += .5) c.fillRect(X0 + SHV.x * z * k, Y0 + SHV.y * z * k, w, h);
  q([[X0, Y1], [X1, Y1], [X1 + o.x, Y1 + o.y], [X0 + o.x, Y1 + o.y]], shade(rc, .62)); q([[X1, Y0], [X1, Y1], [X1 + o.x, Y1 + o.y], [X1 + o.x, Y0 + o.y]], shade(rc, .44));
  c.fillStyle = rc; c.fillRect(X0 + o.x, Y0 + o.y, w, h); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(X0 + o.x, Y0 + o.y, w, 1.2); c.fillRect(X0 + o.x, Y0 + o.y, 1.2, h); return o; }
const shade = (col, k) => { const n = parseInt(col.slice(1), 16), f = v => Math.round(Math.max(0, Math.min(255, v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const badgeK = () => clamp(668 / osW, .3, MAP ? 1.7 : 1.3);   // map badges: about 14 px text on any screen
let CBX = null;   // projected bounds of the playable part (houses and lamp spots)
function contentBox() { if (CBX) return CBX; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (x, y) => { const q = proj(x, y); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); };
  if (!MAP) for (const h of houses) { add(h.x, h.y); add(h.x + h.w, h.y); add(h.x, h.y + h.h); add(h.x + h.w, h.y + h.h); }
  for (const sl of slots) add(sl.x, sl.y); if (MAP) { add(GENP.x, GENP.y); add(DEPOT.x, DEPOT.y); x0 -= 60; x1 += 60; y0 -= 50; y1 += 40; }   // real maps: the lamp spots, generator and depot are the quarter
  if (x1 < x0) return pbox(); return (CBX = {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}); }
// zoomed all the way out: the whole map fits on the screen; in the isometric view the playable part fills the width (no big empty corners)
const ZMAX = ISO ? 5 : 3.5, zMin = () => { const base = Math.min(1, VSH() / pbox().h); if (!ISO) return base; const C = contentBox(); return clamp(Math.max(pbox().w / (C.w * 1.04), VSH() / (C.h * 1.04)), base, 2.4); };   // fill the screen with the quarter (a tall phone pans sideways a little)
const fitV = (v, size, view) => view >= size ? (size - view) / 2 : clamp(v, 0, size - view);   // a map smaller than the screen sits in the middle
function fixView() { const P = pbox(); VZ = clamp(VZ, zMin(), ZMAX); VX = P.x0 + fitV(VX - P.x0, P.w, P.w / VZ); VY = P.y0 + fitV(VY - P.y0, P.h, VSH() / VZ); }
const canPan = () => { const P = pbox(); return P.w / VZ < P.w - .5 || VSH() / VZ < P.h - .5; };

const BGM = .3;   // extra map picture around the screen, on each side (part of the screen size)
function drawBg() {
  const c = bctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0c120e"; c.fillRect(0, 0, bg.width, bg.height); VT(c); bgV = {z:VZ, x:VX, y:VY};
  { const m = c.getTransform(); m.e += cv.width * BGM; m.f += cv.height * BGM; c.setTransform(m); }
  if (pbox().w / VZ > pbox().w + 1 || VSH() / VZ > pbox().h + 1) {   // zoomed out past the map: dark fields and a few far-off roads around the town
    c.fillStyle = "#16201a"; for (let i = -6; i < 12; i++) for (let j = -4; j < 9; j++) if ((i * 7 + j * 13) % 5) c.fillRect(i * 140 + 8, j * 150 + 8, 124, 134);
    c.fillStyle = "#1a1f26"; for (const y of [120, 545]) { c.fillRect(-2000, y - 9, 2000, 18); c.fillRect(W, y - 9, 2000, 18); }
    c.save(); c.shadowColor = "rgba(0,0,0,.8)"; c.shadowBlur = 30 * sc * VZ; c.fillStyle = "#17211b"; c.fillRect(0, 0, W, VH()); c.restore(); }
  c.fillStyle = "#17211b"; c.fillRect(0, 0, W, H);
  if (MAP) { drawBgMap(c); return; }
  let s2 = 3; const r2 = () => { s2 = (s2 * 9301 + 49297) % 233280; return s2 / 233280; };
  for (let i = 0; i < 900; i++) { c.fillStyle = r2() > .5 ? "rgba(60,90,60,.25)" : "rgba(0,0,0,.25)"; c.fillRect(r2() * W, r2() * H, 2, 2); }
  for (const h of houses) { if (h.fac && !S.zInd) continue; c.fillStyle = "rgba(40,60,42,.55)"; c.fillRect(h.x - 5, h.y - 5, h.w + 10, h.h + 10); }
  // park
  const [px, py, pw, ph] = PARK;
  c.fillStyle = "#1f3b24"; c.fillRect(px, py, pw, ph);
  c.strokeStyle = "#4a4636"; c.lineWidth = 7; c.lineCap = "round";
  c.beginPath(); c.moveTo(px + 6, py + 6); c.quadraticCurveTo(px + pw * .5, py + ph * .45, px + pw - 6, py + ph - 6); c.stroke();
  c.beginPath(); c.moveTo(px + pw - 6, py + 10); c.quadraticCurveTo(px + pw * .45, py + ph * .55, px + 8, py + ph - 8); c.stroke();
  c.fillStyle = "#2f4f5e"; c.beginPath(); c.ellipse(px + pw * .5, py + ph * .5, 22, 14, 0, 0, 6.28); c.fill();
  let s3 = 11; const r3 = () => { s3 = (s3 * 9301 + 49297) % 233280; return s3 / 233280; }, trees = [];
  for (let i = 0; i < 16; i++) {
    const tx = px + 12 + r3() * (pw - 24), ty = py + 12 + r3() * (ph - 24), tr = 8 + r3() * 7;
    if (Math.hypot(tx - (px + pw / 2), ty - (py + ph / 2)) < 34) continue;
    trees.push([tx, ty, tr]);
  }
  drawTrees(c, trees);
  c.fillStyle = "#cfd5df"; c.font = "700 13px Barlow Condensed, sans-serif"; c.textAlign = "center"; { const [lx, ly] = lblSpot(px + pw / 2, py + ph / 2 + 4, 16); c.fillText("PARK", lx, ly); }
  // sidewalks: paving on both sides of every street, with faint slabs
  c.fillStyle = "#3a3e48"; const SW2 = ST / 2 + 3 + SWK;
  for (const x of VS) c.fillRect(x - SW2, 0, SW2 * 2, H);
  for (const y of HS_ALL) c.fillRect(0, y - SW2, W, SW2 * 2);
  c.fillStyle = "rgba(255,255,255,.06)";
  for (const x of VS) for (let y = 0; y < H; y += 9) { c.fillRect(x - SW2, y, SWK, 1); c.fillRect(x + ST / 2 + 3, y, SWK, 1); }
  for (const y of HS_ALL) for (let x = 0; x < W; x += 9) { c.fillRect(x, y - SW2, 1, SWK); c.fillRect(x, y + ST / 2 + 3, 1, SWK); }
  // streets
  c.fillStyle = "#262a33";
  for (const x of VS) c.fillRect(x - ST/2, 0, ST, H);
  for (const y of HS_ALL) c.fillRect(0, y - ST/2, W, ST);
  c.fillStyle = "#565c69";
  for (const x of VS) { c.fillRect(x - ST/2 - 3, 0, 3, H); c.fillRect(x + ST/2, 0, 3, H); }
  for (const y of HS_ALL) { c.fillRect(0, y - ST/2 - 3, W, 3); c.fillRect(0, y + ST/2, W, 3); }
  c.fillStyle = "#262a33";
  for (const x of VS) for (const y of HS_ALL) c.fillRect(x - ST/2 - 3, y - ST/2 - 3, ST + 6, ST + 6);
  // cobblestones in the old quarter
  c.fillStyle = "rgba(255,240,220,.06)";
  for (const x of VS) for (let y = LOCK_Y + 4; y < H; y += 7) for (let k = -14; k < 14; k += 7) c.fillRect(x + k + ((y / 7 | 0) % 2) * 3, y, 5, 4);
  for (let x = 0; x < W; x += 7) for (let k = -14; k < 14; k += 7) c.fillRect(x + (((k + 14) / 7) % 2) * 3, 840 + k, 5, 4);
  c.strokeStyle = "#6b6448"; c.lineWidth = 1.5; c.setLineDash([10, 12]);
  for (const x of VS) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, LOCK_Y); c.stroke(); }
  for (const y of HS_ALL.slice(0, 3)) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.setLineDash([]);
  if (S.zCen) { const r = ZONES2.cen.r; c.fillStyle = "#3b3833"; c.fillRect(r[0], r[1], r[2], r[3]); c.fillStyle = "rgba(255,240,215,.07)";
    for (let y = r[1] + 2; y < r[1] + r[3]; y += 9) for (let x = r[0] + 2 + ((y / 9 | 0) % 2) * 4; x < r[0] + r[2]; x += 9) c.fillRect(x, y, 7, 7); }
  if (S.zInd) { const r = ZONES2.ind.r; c.fillStyle = "#2a2d31"; c.fillRect(r[0], r[1], r[2], r[3]); }
  const hs0 = houses.filter(h => !(h.fac && !S.zInd));
  for (const h of hs0) { const z = BZ(h); c.fillStyle = "rgba(0,0,0,.36)"; for (let k = 0; k <= 1; k += .25) c.fillRect(h.x + SHV.x * z * k, h.y + SHV.y * z * k, h.w, h.h); }   // ground shadows
  for (const h of hs0.sort((a, b) => proj(a.x + a.w, a.y + a.h).y - proj(b.x + b.w, b.y + b.h).y)) {   // back to front
    const fac = S.zInd && inRect(h.cx, h.cy, ZONES2.ind.r);
    const z = BZ(h), o = up(z), rc = fac ? "#5b6068" : h.roof, X0 = h.x, X1 = h.x + h.w, Y0 = h.y, Y1 = h.y + h.h, ry = h.y;
    const quad = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
    quad([[X0, Y1], [X1, Y1], [X1 + o.x, Y1 + o.y], [X0 + o.x, Y1 + o.y]], shade(rc, .6));   // front wall (lit side)
    quad([[X1, Y0], [X1, Y1], [X1 + o.x, Y1 + o.y], [X1 + o.x, Y0 + o.y]], shade(rc, .42));   // side wall (in shade); flat view: none
    if (!fac) drawFacade(c, h, o, false);   // windows, doors and shop windows; the lit ones come at night
    c.save(); c.translate(o.x, o.y);   // the roof, lifted up
    c.fillStyle = rc; c.fillRect(h.x, ry, h.w, h.h);
    if (fac) { c.fillStyle = "#6e747d"; for (let x = h.x + 3; x < h.x + h.w - 4; x += 8) c.fillRect(x, ry + 3, 5, h.h - 6); c.fillStyle = "#7a3a2a"; c.fillRect(h.x + h.w - 9, ry + 3, 6, 6); }
    c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(h.x + h.w/2, ry); c.lineTo(h.x + h.w/2, ry + h.h); c.stroke();
    if (h.plot) { c.strokeStyle = "rgba(0,0,0,.18)"; for (let yy = ry + 5; yy < ry + h.h; yy += 5) { c.beginPath(); c.moveTo(h.x, yy); c.lineTo(h.x + h.w, yy); c.stroke(); } }
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(h.x, ry, h.w/2, h.h); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(h.x, ry, h.w, 1.2); c.fillRect(h.x, ry, 1.2, h.h);
    c.restore();
  }
  // generator
  if (!ISO) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(10, 118, 48, 84); c.fillStyle = "#262b35"; c.fillRect(6, 194, 46, 5); }
  c.fillStyle = "#39414f"; c.fillRect(6, 112, 46, 82);
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#222" : "#d8b23a"; c.fillRect(6 + i * 7.67, 186, 7.67, 8); }
  { const zg = 12 * (ISO ? 1.5 : 1); box3(c, 13, 122, 4, 4, zg + 9, "#2b2f36"); const o = box3(c, 11, 128, 36, 32, zg, "#56606f");   // the generator house with an exhaust stack
    c.fillStyle = "#333a46"; c.fillRect(16 + o.x, 132 + o.y, 10, 8); c.fillRect(30 + o.x, 132 + o.y, 10, 8); c.fillStyle = "rgba(0,0,0,.35)"; for (let y = 133; y < 140; y += 2) { c.fillRect(17 + o.x, y + o.y, 8, .8); c.fillRect(31 + o.x, y + o.y, 8, .8); }   // roof vents
    c.fillStyle = "#f1c453"; c.fillRect(13 + o.x * .3, 160 + o.y * .3, 8, 2); }
  c.fillStyle = "#cfd5df"; c.font = "700 11px Barlow Condensed, sans-serif"; c.textAlign = "center"; c.fillText("GEN", 29, lblFree(29, 177, 12) ? 177 : 132);
  // depot
  if (!ISO) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(552, 110, 66, 114); c.fillStyle = "#272b31"; c.fillRect(548, 216, 66, 6); }
  c.fillStyle = "#3a3f47"; c.fillRect(548, 104, 66, 112);
  c.strokeStyle = "#d8d2b8"; c.lineWidth = 1;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(552, 128 + i * 22); c.lineTo(610, 128 + i * 22); c.stroke(); }   // four bays, one for each van
  drawHQ(c, false);

}

// ---------- Rules ----------
const avail = s => (S.unlocked || !s.plot) && (!s.off || !!s.lamp || !!s.job);   // a hidden spot (real town) shows only if an old save has a lamp there
const isOn = s => s && s.lamp && s.lamp.state === "ok" && s.lamp.powered && avail(s);   // would shine at night
const isLit = s => isOn(s) && S.phase === "night";
// on = true: lamps that would shine (coverage). on = false: what actually shines now, reflectors included (scares hooligans)
const sensorIdle = L => L.sensor && !(L.wake > 0) && S.phase === "night";
const lr = s => s.lamp.m.r * wxK() * (sensorIdle(s.lamp) ? SENSOR_DIM : 1);
function litAt(x, y, k, on) {
  const f = on ? isOn : isLit;
  for (const s of slots) if (f(s) && Math.hypot(s.x - x, s.y - y) < lr(s) * k) return true;
  if (!on && S.phase === "night") for (const r of refls) if (Math.hypot(r.x - x, r.y - y) < REF.r * k) return true;
  if (!on && S.patrol && Math.hypot(S.patrol.x - x, S.patrol.y - y) < PATROL.r * k) return true;
  return false;
}
const byPark = s => { const d = 20; return [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => MAP ? inParkMap(s.x + dx, s.y + dy) : s.x + dx > PARK[0] && s.x + dx < PARK[0] + PARK[2] && s.y + dy > PARK[1] && s.y + dy < PARK[1] + PARK[3]); };
function houseNear(s) { let b = null, bd = 1e9; for (const h of houses) { if (h.gone) continue; const d = Math.hypot(h.cx - s.x, h.cy - s.y); if (d < bd) { bd = d; b = h; } } return b; }
// Around the industry zone (a ring this wide outside it) residents are used to strong factory light: LED is fine there too,
// so the zone edge is not a line where every other lamp must be a different style.
const IND_RING = MAP ? 90 : 0;   // real maps only: the main invented quarter keeps its sharp factory block
const nearInd = s => { if (!S.zInd || !IND_RING) return false; const r = ZONES2.ind.r; return inRect(s.x, s.y, [r[0] - IND_RING, r[1] - IND_RING, r[2] + 2 * IND_RING, r[3] + 2 * IND_RING]); };
function moodOf(s, m) {
  const zk = zoneAt(s.x, s.y);
  if (zk === "ind") {   // the whole zone, its yards and green corners too, likes one thing: strong cold LED
    if (m.style === "moderna") return [1, Tx("Industrijska zona voli jaku, hladnu LED rasvetu.")];
    if (m.kind === "park") return s.zone === "ulica" ? [-1, Tx("Fenjer ne valja za fabrike.")] : [0, Tx("Fenjer je lep, ali u industrijskoj zoni svuda vole LED.")];
    return [0, Tx("Fabrikama treba moderna LED rasveta.")];
  }
  if (!zk && m.style === "moderna" && nearInd(s)) return [1, Tx("Blizu fabrika: stanari su navikli na jako LED svetlo.")];
  if (s.zone === "park") return m.kind === "park" ? [1, Tx("U parku vole fenjere.")] : [-1, Tx("U parku stanari žele fenjer.")];
  if (s.zone === "dvoriste") return m.kind === "park" ? [1, Tx("Fenjer u dvorištu: stanari vole, a svetli bojom ulice.")] : [-1, Tx("U dvorište između zgrada ide fenjer.")];
  if (m.kind === "park" && byPark(s)) return [1, Tx("Fenjer uz park: stanari ga vole.")];   // a street spot at the park's edge looks like it is in the park
  if (zk === "cen") return m.style === "klasična" || m.style === "retro" ? [1, Tx("Šetalište voli toplo, dekorativno svetlo.")] : [-1, Tx("Na šetalištu ne vole hladnu LED svetiljku.")];
  if (s.district === "stari") return m.style === "klasična" ? [1, Tx("Stari kvart voli klasično, toplo svetlo.")] : m.style === "retro" ? [0, Tx("Retro je lep, ali stari kvart najviše voli klasični stub.")] : [-1, Tx("Stari kvart ne voli modernu LED svetiljku.")];
  if (MAP && s.district === "novi") { if (m.kind === "park") return [-1, Tx("Fenjer je preslab za ulicu sa zgradama.")];
    const fam = houseNear(s) && houseNear(s).k !== 2;   // small family houses like retro; blocks of flats like LED
    return m.style === "moderna" ? [1, Tx("Zgrade vole modernu, hladnu LED rasvetu.")] : m.style === "retro" ? (fam ? [1, Tx("Porodične kuće vole toplo retro svetlo.")] : [0, Tx("Retro je lep, ali soliteri više vole LED.")]) : [0, Tx("Klasični stub je u redu, ali zgrade više vole LED.")]; }
  if (m.kind !== "ulica") return [0, Tx("Fenjer je lep, ali je ulici potrebna jača lampa.")];
  if (s.y < 340) return m.style === "retro" ? [0, Tx("Gore su novije zgrade: više vole LED ili klasični stub nego retro.")] : [1, Tx("Ulična lampa na ulici, stanari zadovoljni.")];   // upper part: newer buildings
  return m.style === "moderna" ? [0, Tx("Dole su porodične kuće: vole toplo retro ili klasično svetlo, a ne hladnu LED.")] : [1, m.style === "retro" ? Tx("Porodične kuće vole toplo retro svetlo.") : Tx("Ulična lampa na ulici, stanari zadovoljni.")];   // lower part: family houses
}
const lampCol = s => s.zone === "dvoriste" && s.lamp.m.kind === "park" && districtTone(s.district).tone === "hladno" ? [215, 232, 255] : s.lamp.m.col;   // a yard lantern glows in the colour of its street lamps
function districtTone(d, extra) {   // extra: {slot, m} to test a placement
  const tones = new Set();
  for (const s of slots) if (s.district === d && avail(s) && !zoneAt(s.x, s.y) && !nearInd(s) && s.zone !== "dvoriste") {   // yard lanterns take the street colour   // bought zones (industry, promenade) and the ring around industry have their own taste and do not break the same-colour bonus
    const m = extra && extra.slot === s ? extra.m : s.lamp && s.lamp.m; if (m) tones.add(m.tone); }
  return {tones, bonus:tones.size === 1 ? 1.25 : 1, tone:tones.size === 1 ? [...tones][0] : null};
}
const repairCost = m => Math.ceil(m.repair * (S.phase === "day" ? .5 : 1) * (stars() >= 5 ? .8 : 1));
const bulbCost = m => Math.ceil(m.bulbCost * (S.phase === "day" ? .5 : 1) * (stars() >= 5 ? .8 : 1));
// Bulb wear: warnings at 40%, 20% and 15%. Replacing on time is cheaper; waiting until it burns out costs double.
const wearLv = L => { const p = Math.ceil(L.life * 100); return L.state === "burnt" || p <= 0 ? 4 : p <= 15 ? 3 : p <= 20 ? 2 : p <= 40 ? 1 : 0; };
const WEAR_F = [1, .8, 1.25, 1.5, 2], WEAR_COL = ["#9fe0b3", "#f1c453", "#ff9f43", "#ff6b5b", "#ff6b5b"];
const wearName = lv => [Tx("dobra"), Tx("pazi, uskoro zamena"), Tx("zameni je"), Tx("hitna zamena"), Tx("izgorela")][lv];
const swapCost = (L, m = L.m) => Math.ceil(bulbCost(m) * WEAR_F[wearLv(L)]);   // what a new bulb costs right now for this lamp
// What a tap on this lamp would charge for a new bulb, for its badge: "24 $ ×2". Only for lamps that need one (and, with the
// bulb tool in hand, for any worn one), so the surcharge is seen before the tap, not after.
const WEAR_TAG = ["", "−20%", "+25%", "+50%", "×2"];
function swapTag(s) {
  const L = s.lamp; if (!L || s.job || L.state === "broken" || !avail(s)) return "";
  const lv = wearLv(L), tm = toolModel(), bt = S.tool === "bulb";
  const hov = S.hover && slotAt(S.hover, hitR()) === s, sel = S.sel === s && S.whyAt && performance.now() - S.whyAt < 4500;
  if (!hov && !sel) return "";   // only the lamp under the mouse (or just tapped) shows its price, so 50 lamps are not 50 price tags
  if (lv < (bt ? 1 : 2)) return "";
  if (tm && tm.f !== L.m.f) return "";   // a tap would put up a new fixture, not change the bulb
  const m = bt ? combo(L.m.f.id, S.bulb) : tm || svcModel(L);
  return `${swapCost(L, m)} $ ${WEAR_TAG[lv]}`;
}
function wearTable() {   // when a new bulb is cheapest, for the intro: the prices of a regular bulb at each wear level
  const c = WEAR_F.map(f => Math.ceil(BULBS.ob.cost * f));
  return Tx`Obična sijalica: iznad 40% veka ${c[0]} $, od 40% do 20% samo ${c[1]} $ (tada je najjeftinije), ispod 20% ${c[2]} $, ispod 15% ${c[3]} $, a izgorela ${c[4]} $.`;
}
function swapShort(L, m = L.m) {   // the same, short enough to float over the lamp
  const lv = wearLv(L), b = bulbCost(m), x = swapCost(L, m) - b;
  return x < 0 ? Tx`${b} $ − ${-x} $ na vreme` : lv === 4 ? Tx`${b} $ + ${x} $ izgorela` : lv === 3 ? Tx`${b} $ + ${x} $ hitno` : Tx`${b} $ + ${x} $ kasno`;
}
function swapNote(L, m = L.m) {   // how a bulb swap price is made up, so 60 $ for a 40 $ bulb is never a surprise; "" when it is just the bulb
  const lv = wearLv(L), b = bulbCost(m), x = swapCost(L, m) - b;
  if (!x) return "";
  return lv === 1 ? Tx`sijalica ${b} $ − ${-x} $ jer je menjaš na vreme` : lv === 2 ? Tx`sijalica ${b} $ + ${x} $ jer je ispod 20%`
    : lv === 3 ? Tx`sijalica ${b} $ + ${x} $ jer je ispod 15%` : Tx`sijalica ${b} $ + ${x} $ jer je izgorela`;
}
// Which bulb the service crew puts in when it replaces one (shop setting S.svcBulb). "auto": the same bulb, but a saver one while the generator is over 85%.
const SVC_OPTS = ["auto", "same", "st", "led", "ob", "ja"];
const svcName = id => id === "auto" ? Tx("Pametno") : id === "same" ? Tx("Ista kao pre") : BULBS[id].name;
function svcModel(L) {
  const id = S.svcBulb || "auto";
  if (BULBS[id]) return combo(L.m.f.id, id);
  if (id === "auto" && L.m.b.power > 1 && S.load > .85) return combo(L.m.f.id, "st");
  return L.m;
}
const fixCost = L => L.state === "broken" ? repairCost(L.m) + bulbCost(L.m) : swapCost(L, svcModel(L));   // a smashed lamp: the post is repaired and a new bulb always goes in, so it costs more than a burnt bulb
let wearMsgT = 0;
function wearWarn(s, lv) {
  const L = s.lamp, c = swapCost(L);
  float(s.x, s.y - 14, [Tx("Pazi: 40%"), Tx("Zameni: 20%"), Tx("Hitno: 15%")][lv - 1], WEAR_COL[lv]);
  tip("wear", Tx("Sijalice se troše"), Tx("Na 40% zamena je 20% jeftinija. Ispod 20% skuplja je 25%, ispod 15% 50%, a izgorela duplo. Dodirni lampu da je zameniš."));
  if (performance.now() < wearMsgT) return; wearMsgT = performance.now() + 6000;
  msg(lv === 1 ? Tx`Sijalica je na 40%. Zameni je sad, na vreme je jeftinije: ${c} $.` : lv === 2 ? Tx`Sijalica je na 20%. Zamena sada ${c} $, kasnije još skuplje.` : Tx`Sijalica je na 15% i trepće! Hitna zamena ${c} $, a kad izgori, duplo.`, lv >= 2);
  if (lv >= 2) SFX.err();
}
const inZone = (x, y) => zones.some(z => Math.hypot(z.x - x, z.y - y) < z.r);
function routeOpen(r) {
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 15));
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; if (x >= TURF_X && inZone(x, y)) return false; }
  }
  return true;
}
const routesNow = () => ROUTES.filter(r => !r.plot || S.unlocked);
function lampAlpha(L) { return L.life < .15 ? (Math.random() < .12 ? .25 : .85) : 1; }
function msg(t, hot) { const el = document.getElementById("msg"); el.textContent = t; el.classList.toggle("hot", !!hot); S.msgT = 5; }
function banner(title, sub) { S.banner = {title, sub, t0:performance.now()}; msg(title + " " + sub); }   // a short card at the top of the map: 2.5 to 4.5 s (by text length), a tap closes it
function float(x, y, text, col = "#f1c453", big = false) {
  const o = floats.find(f => f.base === text && f.t < 1.2 && Math.hypot(f.x - x, f.y - y) < 160);   // the same note close by (two lamps got a bulb at once): one note "×2"
  if (o) { o.n++; o.text = text + " ×" + o.n; o.t = 0; return; }
  floats.push({x, y, text, base:text, n:1, col, t:0, big}); }
function burst(x, y, col, n, sp = 80) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(.3, 1) * sp; parts.push({x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:0, life:rnd(.4, .9), col, sz:rnd(1, 2.6)}); } }
let coverKey = "";
function computeCover() {
  let c = 0, t = 0;
  for (const [x, y] of coverPts()) { t++; if (litAt(x, y, LIGHT_K, true)) c++; }
  const v = t ? c / t : 0; return v >= .99 ? 1 : v;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function slotPosOk(s, x, y) {
  if (MAP) return mapPosOk(s, x, y);
  if (s.axis === "y" && HS_ALL.some(h => Math.abs(y - h) < 30)) return false;
  if (s.axis === "x" && VS.some(v => Math.abs(x - v) < 30)) return false;
  if (s.axis === "yd" && !yardOk(x, y)) return false;
  if (s.plot ? y < LOCK_Y + 8 : y > LOCK_Y - 8) return false;
  if (x < 8 || x > W - 8 || y < 8 || y > H - 8) return false;
  for (const o of slots) if (o !== s && (o.lamp || o.job) && avail(o) && Math.hypot(o.x - x, o.y - y) < 34) return false;
  return true;
}
function moveSlot(s, px, py) {
  if (MAP) return moveSlotMap(s, px, py);
  const M = 45; let x = s.x, y = s.y;
  const band = (v, road, base) => base < road ? road - LAMP_LAT : road + LAMP_LAT;   // stays at the kerb, same side (the sidewalk is for people)
  if (s.axis === "y") { y = clamp(py, s.by - M, s.by + M); x = band(px, s.rx, s.bx); }
  else if (s.axis === "x") { x = clamp(px, s.bx - M, s.bx + M); y = band(py, s.ry, s.by); }
  else if (s.axis === "yd") { x = clamp(px, s.bx - M, s.bx + M); y = clamp(py, s.by - M, s.by + M); }
  else { x = clamp(px, PARK[0] + 10, PARK[0] + PARK[2] - 10); y = clamp(py, PARK[1] + 10, PARK[1] + PARK[3] - 10); }
  for (const [tx, ty] of [[x, y], [x, s.y], [s.x, y]]) if (slotPosOk(s, tx, ty)) { const moved = tx !== s.x || ty !== s.y; setSlotPos(s, tx, ty); return moved; }
  return false;
}
function bestSpot(m) {
  let best = null;
  for (const s of slots) {
    if (!avail(s) || s.lamp || s.job) continue;
    const ox = s.x, oy = s.y, cands = [];
    if (s.axis === "y") for (let d = -40; d <= 40; d += 10) cands.push([s.bx, s.by + d]);
    else if (s.axis === "x") for (let d = -40; d <= 40; d += 10) cands.push([s.bx + d, s.by]);
    else if (s.axis === "s") mapCands(s, cands);
    else for (let dx = -60; dx <= 60; dx += 20) for (let dy = -60; dy <= 60; dy += 20) cands.push([s.bx + dx, s.by + dy]);
    const mood = moodOf(s, m)[0];
    for (const [x, y] of cands) {
      if (!moveSlot(s, x, y) || Math.abs(s.x - x) > .5 || Math.abs(s.y - y) > .5) continue;
      const score = coverGain(s, m) + (mood < 0 ? -100 : mood === 0 ? -4 : 0);
      if (!best || score > best.score) best = {s, x, y, score};
    }
    setSlotPos(s, ox, oy);
  }
  return best;
}
function coverGain(s, m) {
  let g = 0, t = 0; const rr = m.r * LIGHT_K;
  for (const [x, y] of coverPts()) { t++; if (Math.hypot(x - s.x, y - s.y) < rr && !litAt(x, y, LIGHT_K, true)) g++; }
  return t ? Math.round(g / t * 100) : 0;
}

// Route along the street grid
function route(P, Q) {
  if (MAP) return mroute(P, Q);
  const onV = p => VS.some(x => Math.abs(p.x - x) < .5), onH = p => hs().some(y => Math.abs(p.y - y) < .5);
  if (onV(P) && onV(Q) && Math.abs(P.x - Q.x) < .5) return [Q];
  if (onH(P) && onH(Q) && Math.abs(P.y - Q.y) < .5) return [Q];
  if (onV(P) && onH(Q)) return [{x:P.x, y:Q.y}, Q];
  if (onH(P) && onV(Q)) return [{x:Q.x, y:P.y}, Q];
  if (onV(P) && onV(Q)) { const y = hs().reduce((b, y) => Math.abs(P.y - y) + Math.abs(y - Q.y) < Math.abs(P.y - b) + Math.abs(b - Q.y) ? y : b); return [{x:P.x, y}, {x:Q.x, y}, Q]; }
  if (onH(P) && onH(Q)) { const x = VS.reduce((b, x) => Math.abs(P.x - x) + Math.abs(x - Q.x) < Math.abs(P.x - b) + Math.abs(b - Q.x) ? x : b); return [{x, y:P.y}, {x, y:Q.y}, Q]; }
  return [Q];
}

// ---------- Actions ----------
function order(s, type, m, cost, force) {
  if (type === "install" && !force && S.money >= cost && overWarn(s, m, cost)) return;   // would go over the generator: stop and explain first
  if (S.money < cost) { msg(Tx`Nemaš dovoljno novca. Treba ${cost} $.`, true);SFX.err(); float(s.x, s.y - 14, Tx("Fali novca"), "#ff6b5b"); return; }
  const note = type === "bulb" && s.lamp ? swapNote(s.lamp, m) : "";   // read before the job starts, while the old bulb is still in
  S.money -= cost; S.led.buy += cost; if (s === tmp) tmp = null;
  const j = {slot:s, type, m, assigned:false, wb:type === "repair", note, cost}; s.job = j; jobs.push(j);
  const explain = note && !S.tips.surcharge;   // the surcharge is explained once, the first time it is paid; after that just the price
  if (explain) float(s.x, s.y - 14, `−${cost} $ = ` + swapShort(s.lamp, m), "#ffb15c", true);   // right where the player looks: "−24 $ = 12 $ + 12 $ izgorela"
  else float(s.x, s.y - 14, `−${cost} $`, "#ff9d8f");
  const [mood, why] = moodOf(s, m);
  const full = type === "install" && !s.lamp && m.power > genCap() * OVER_MAX - S.used;
  msg(type === "install" ? Tx`${m.name}: servis kreće na montažu. ${full ? Tx("Pazi: generator je pun, lampa neće svetleti dok ne kupiš jači generator.") : mood < 0 ? Tx("Pazi: ") + why : ""}` : type === "bulb" ? Tx`Servis menja sijalicu: ${m.b.name} (${cost} $).` : Tx`Popravka ${cost} $ = stub ${repairCost(m)} $ + sijalica ${bulbCost(m)} $.`, type === "install" && (mood < 0 || full));
  if (explain && tut) S.tips.surcharge = 1;   // in the intro the step card explains it and stays on screen
  else if (explain) tip("surcharge", Tx("Zašto je zamena skuplja?"), Tx`Zamena ${cost} $ = ${note}. Menjaj sijalice na vreme i plaćaćeš manje.`);
  save();
  SFX.buy();
  return j;
  
}
function preview(s, tool, direct) {
  if (direct || S.pending === s) { S.pending = null; return false; }
  S.pending = s; const [mood, why] = moodOf(s, tool);
  const cb = !s.lamp && cableTo(s), cl = cb ? Tx`Cena ${tool.cost + cb.cost} $ (lampa ${tool.cost} $ + kabl ${Math.round(cb.d)} m ${cb.cost} $).` : "";
  msg(Tx`Radar: +${coverGain(s, tool)}% svetla. ${why} ${s.lamp ? "" : Tx("Prevuci prstom ili strelicama, pa Postavi.")}` + (cl ? " " + cl : ""), mood < 0); return true;
}
// The brush: once a fixture and its bulb are chosen, every tap on a free spot puts up that lamp at once, with no more questions.
// "Promeni" opens the bulb question again; "Gotovo", Esc, a right click or another tool puts the brush down.
let brush = false, bulbAsk = false;   // bulbAsk: the bulb question is open before a spot is picked
const brushOn = () => brush && !!toolModel();
function brushStop(s, m) {   // a tap that would likely be regretted is not bought at once: the spot waits for Place, with the reason
  const c = cableTo(s).cost, [mood, why] = moodOf(s, m);
  if (S.tips["over" + genCap()] && planPow() + m.power > genCap() * OVER_MAX) return Tx("Generator je pun: neće svetleti. Uzmi štedljivu ili jači generator.");   // the first time the big generator card (overWarn) says it
  if (mood < 0) return why;
  return c > m.cost ? Tx`Daleko je od generatora: kabl košta ${c} $, a lampa ${m.cost} $.` : "";
}
function brushPut(s) {   // s is the pending free spot
  const m = toolModel(), why = S.money >= instCost(m, s) && brushStop(s, m);
  if (why) { msg(why + " " + Tx("Ako ipak hoćeš, dodirni Postavi."), true); return; }
  tapSlot(s, false);
}
function tapSlot(s, direct) {
  S.sel = s; S.whyAt = performance.now();   // a sad lamp shows why for a few seconds
  if (S.addon) { applyAddon(s); return; }
  if (s.plot && !S.unlocked) { S.pending = null; msg(Tx`Ovo je stari kvart. Kupi ga u Prodavnici (${PLOT_COST} $).`, true); return; }
  if (s.job) { S.pending = null; msg(Tx("Servis je već zakazan za ovo mesto.")); return; }
  if (S.tool === "bulb") {   // bulb only: the fixture stays as it is
    S.pending = null; const L = s.lamp;
    if (!L) { msg(Tx("Sijalica ide u postojeću lampu. Za novo mesto izaberi svetiljku (Ulična, Klasični, Fenjer)."), true); return; }
    const nb = combo(L.m.f.id, S.bulb);
    if (L.state === "broken") { msg(Tx`Svetiljka je razbijena. Servis je popravlja i stavlja sijalicu ${L.m.b.name}.`); order(s, "repair", L.m, fixCost(L)); return; }
    if (nb === L.m && L.state === "ok" && L.life >= .95) { msg(Tx`${L.m.f.name} već ima sijalicu ${nb.b.name} (${Math.ceil(L.life * 100)}%).`); return; }
    order(s, "bulb", nb, swapCost(L, nb)); return;
  }
  const tool = toolModel(), L = s.lamp;
  if (!L) { if (!tool) { S.pending = null; msg(s.zone === "park" ? Tx("Mesto u parku. Ovde ide fenjer.") : Tx("Prazno mesto. Izaberi lampu dole, pa dodirni ovde.")); return; } if (preview(s, tool, direct)) return; if (order(s, "install", tool, instCost(tool, s)) && !tut) brush = true; return; }
  if (tool && tool.f !== L.m.f) { if (preview(s, tool, direct)) return; order(s, "install", tool, tool.cost); return; }
  S.pending = null;
  if (L.state === "broken") { order(s, "repair", L.m, fixCost(L)); return; }
  const nb = tool || (L.state === "burnt" || L.life < .95 ? svcModel(L) : L.m);
  if (L.state === "burnt" || L.life < .95 || nb !== L.m) { order(s, "bulb", nb, swapCost(L, nb)); return; }
  msg(Tx`${L.m.name} radi, ${Math.ceil(L.life * 100)}% veka. ${moodOf(s, L.m)[1]}`);
}
function tip(key, title, sub) { if (S.tips[key]) return; S.tips[key] = 1; banner(title, sub); }
function startPatrol() {
  if (S.phase !== "night") { msg(Tx("Patrola izlazi samo noću."), true); return; }
  if (S.patrol) { msg(Tx("Patrola je već na putu.")); return; }
  if (S.calm > 0) { msg(Tx`Kvart je već miran još ${Math.ceil(S.calm)} s.`); return; }
  if (S.money < PATROL.cost) { msg(Tx`Patrola košta ${PATROL.cost} $.`, true); return; }
  S.money -= PATROL.cost; S.led.buy += PATROL.cost; SFX.buy();
  const xs = [520, 100], ys = hs(); const path = MAP ? patrolPathMap() : [{x:520, y:90}];
  if (!MAP) ys.forEach((y, i) => { const a = xs[i % 2], b = xs[(i + 1) % 2]; path.push({x:a, y}, {x:b, y}); });
  if (!MAP) path.push({x:DEPOT.x, y:path[path.length - 1].y}, {x:DEPOT.x, y:DEPOT.y});
  S.patrol = {x:DEPOT.x, y:DEPOT.y, ang:-Math.PI / 2, path:[], siren:Infinity, dz:LANE_()}; S.patrol.path = smoothRoute(S.patrol, path);   // curves through the corners like the vans
  tip("patrol", Tx("Patrola je krenula"), Tx("Vozilo obilazi sve ulice, tera huligane i juri lopove. Kad završi krug, kvart je miran 30 sekundi."));
  msg(Tx("Patrola obilazi kvart…"));
}
// The patrol drives like a car: it turns at a limited rate, slows down into corners and turns almost on the spot for a U-turn,
// instead of snapping its nose around. It also hunts thieves: it leaves its round, drives to the nearest one along the streets,
// catches him when it gets close, and then goes back to its round.
const PATROL_TURN = 3.2, PATROL_CATCH = 34;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function onStreet(p) {   // nearest point on a street (the invented quarter; real maps route along their own streets)
  if (MAP) return {x:p.x, y:p.y};
  const x = VS.reduce((b, v) => Math.abs(v - p.x) < Math.abs(b - p.x) ? v : b), y = hs().reduce((b, v) => Math.abs(v - p.y) < Math.abs(b - p.y) ? v : b);
  return Math.abs(x - p.x) < Math.abs(y - p.y) ? {x, y:clamp(p.y, Math.min(...hs()), Math.max(...hs()))} : {x:clamp(p.x, VS[0], VS[VS.length - 1]), y};
}
const streetAt = p => MAP ? mproj(p) || p : onStreet(p);   // where a car can get closest to p without leaving the street
function patrolTick(P, dt) {
  // the hunt. The local police car notices only a thief near it (the saboteur is left to the player, the guard and the patrol)
  if (P.chase && (P.chase.gone || !thieves.includes(P.chase))) chaseEnd(P);
  if (!P.chase && S.phase === "night" && !(P.rest > 0)) { const t = thieves.filter(t => !t.gone && P.skip !== t && !(P.cop && (t.sab || dist(t, P) > COP.see))).sort((a, b) => dist(a, P) - dist(b, P))[0];
    if (t) { P.chase = t; P.chT = 14; P.round = P.path.length ? P.path : [{x:DEPOT.x, y:DEPOT.y}]; P.reT = 0; } }
  if (P.chase) {
    const t = P.chase, d = dist(t, P);
    if (d < PATROL_CATCH || P.at && d < 95) { flashes.push({x:t.x, y:t.y, t:0}); catchThief(t, P.cop ? "cop" : "patrol"); P.at = false; P.rest = P.cop ? COP.rest : 0; return; }   // the car stays on the street: from there an officer runs the last steps
    P.chT -= dt; if (P.chT <= 0) { P.skip = t; chaseEnd(P); }   // can't get to him: back to the round
    else { P.reT -= dt; if (P.reT <= 0) { P.reT = .8; const q = streetAt(t); P.at = dist(q, P) < 8; P.path = P.at ? [] : smoothRoute(P, streetRoute(P, {x:q.x, y:q.y})); } }   // he keeps moving: look again every moment
  }
  // the driving: along its smoothed route, the nose always the way it goes (a sharp turn: it turns first, almost on the spot)
  rollP(P, (P.cop ? P.chase ? COP.chase : COP.speed : PATROL.speed) * snowK(P.x, P.y, P.ang) * (P.path.length && P.path[0].sl ? P.path[0].sl * .8 : 1), dt);
  if (P.chase && !P.path.length) P.reT = 0;
}
function rollP(P, v, dt) {   // v units per second along P.path; used by the police and the snow plough
  let st = v * dt * (P.tf ?? 1);
  if (P.path.length) { const q = P.path[0], dd = wrapA(Math.atan2(q.y - P.y, q.x - P.x) - P.ang); if (Math.hypot(q.x - P.x, q.y - P.y) > 2 && Math.abs(dd) > 1.2) { P.ang = wrapA(P.ang + Math.sign(dd) * Math.min(Math.abs(dd), PATROL_TURN * dt)); st = 0; } }
  while (st > 0 && P.path.length) {
    const q = P.path[0], dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy);
    if (d > .01) P.ang = Math.atan2(dy, dx);
    if (d <= st) { P.x = q.x; P.y = q.y; P.path.shift(); st -= d; } else { P.x += dx / d * st; P.y += dy / d * st; st = 0; }
  }
}
function chaseEnd(P) {
  P.chase = null; P.at = false;
  if (P.cop) P.path = []; else if (P.round) P.path = smoothRoute(P, [...streetRoute(P, P.round[0]), ...P.round.slice(1)]);
  P.round = null;
}
// The local police: always on the way to some corner of the quarter; of a few corners it takes one that lies ahead, so it rarely turns back.
function copLeg(P) {
  const all = MAP ? MN.filter((p, i) => MOK[i] && p.x > 20 && p.x < W - 20 && p.y > 20 && p.y < H - 20) : VS.flatMap(x => hs().map(y => ({x, y})));
  const far = all.filter(p => dist(p, P) > 160), pool = far.length ? far : all; let best = [], bd = 9;
  for (let k = 0; k < 5 && pool.length; k++) { const q = pool[Math.random() * pool.length | 0], r = streetRoute(P, {x:q.x, y:q.y}), f = r.find(p => dist(p, P) > 12); if (!f) continue;
    const d = Math.abs(wrapA(Math.atan2(f.y - P.y, f.x - P.x) - P.ang)); if (d < bd) { bd = d; best = r; } }
  return best.length ? smoothRoute(P, best) : [];
}
function copTick(dt) {
  if (!S.cop) { copCar = null; return; }
  const P = copCar || (copCar = {cop:true, x:DEPOT.x, y:DEPOT.y, ang:-Math.PI / 2, path:[], siren:0, scT:0, rest:0, dz:LANE_()});
  P.scT = Math.max(0, P.scT - dt); P.rest = Math.max(0, P.rest - dt);
  if (P.chase) P.siren = performance.now() + 1500;
  if (!P.scT) { const h = hoods.find(h => h.state !== "flee" && !h.boss && dist(h, P) < COP.scare); if (h && scare(h)) { P.scT = 6; P.siren = performance.now() + 3000; float(h.x, h.y - 14, Tx("Policija!"), "#8fb8ff", true); } }
  if (!P.path.length && !P.chase) P.path = copLeg(P);
  patrolTick(P, dt);
}
function buyCop() {
  if (S.cop || S.money < COP.cost) return;
  S.money -= COP.cost; S.led.buy += COP.cost; S.cop = true; SFX.buy();
  banner(Tx("Lokalna policija je stigla"), Tx("Kola stalno obilaze kvart. Kad naiđu na huligana ili lopova, uključe rotaciju.")); save();
}
function pboxNext() { const n = (S.pbox || []).length; return n < PBOX_COST.length ? PBOX_COST[n] : null; }
function placePbox(p) {
  const c = pboxNext(); if (c == null) { setTool(null); return; }
  if (p.y > boundY() - 6) { msg(Tx("To je stari kvart. Prvo ga kupi."), true); return; }
  if (houses.some(h => hOn(h) && p.x > h.x - 4 && p.x < h.x + h.w + 4 && p.y > h.y - 4 && p.y < h.y + h.h + 4) || (MAP && inBld(p.x, p.y, 4))) { msg(Tx("Tu je zgrada. Izaberi slobodno mesto pored ulice."), true); return; }
  if (S.money < c) { msg(Tx`Razvodni ormar košta ${c} $.`, true); SFX.err(); return; }
  S.money -= c; S.led.buy += c; S.pbox = S.pbox || []; S.pbox.push({x:Math.round(p.x), y:Math.round(p.y)}); setTool(null); SFX.win();
  burst(p.x, p.y, "#ffd84a", 14, 60); float(p.x, p.y - 14, Tx`Razvodni ormar −${c} $`, "#ffd84a", true);
  msg(Tx`Razvodni ormar postavljen (+${PBOX_CAP} struje). Lampe oko njega imaju kratak kabl, pa su jeftinije.`); refreshTools(); save();
}
function drawPbox() {   // power cabinets, and the cable to the chosen spot while placing a lamp
  for (const q of S.pbox || []) uprightAt(ctx, q.x, q.y, () => { ctx.translate(q.x, q.y); ctx.scale(1.7, 1.7); ctx.translate(-q.x, -q.y); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(q.x - 5, q.y - 1, 12, 4);
    ctx.fillStyle = "#6b7590"; ctx.fillRect(q.x - 5, q.y - 13, 10, 13); ctx.strokeStyle = "#2a3040"; ctx.lineWidth = .8; ctx.strokeRect(q.x - 5, q.y - 13, 10, 13);
    ctx.fillStyle = "#ffd84a"; ctx.beginPath(); ctx.moveTo(q.x + 1, q.y - 11); ctx.lineTo(q.x - 2.5, q.y - 6); ctx.lineTo(q.x, q.y - 6); ctx.lineTo(q.x - 1, q.y - 2); ctx.lineTo(q.x + 2.5, q.y - 7.5); ctx.lineTo(q.x, q.y - 7.5); ctx.closePath(); ctx.fill(); });
  const s = S.pending; if (s && !s.lamp && toolModel()) { const c = cableTo(s); if (c.src) { ctx.save(); ctx.strokeStyle = "rgba(255,216,74,.75)"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(c.src.x, c.src.y); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.restore(); } }
}
function placeReflector(p) {
  if (S.phase !== "night") { msg(Tx("Reflektori rade samo noću. Postavi ih kad padne mrak."), true); return; }
  if (p.y > boundY() - 6) { msg(Tx("To je stari kvart. Prvo ga kupi."), true); return; }
  if (refls.length >= REF.max) { msg(Tx`Najviše ${REF.max} reflektora odjednom. Ugase se u zoru.`, true); return; }
  if (S.money < REF.cost) { msg(Tx`Reflektor košta ${REF.cost} $.`, true); return; }
  S.money -= REF.cost; S.led.buy += REF.cost; refls.push({x:p.x, y:p.y, t:0});
  burst(p.x, p.y, "#d6f0ff", 12, 60); float(p.x, p.y - 14, Tx`Reflektor −${REF.cost} $`, "#d6f0ff");
  msg(Tx`Reflektor postavljen (${refls.length}/${REF.max}). Tera huligane do zore.`);
}
function scare(h, quiet) {
  if (h.state === "flee") return false;
  h.state = "flee"; h.fear = 0; h.fy = ENTRIES.reduce((a, e) => Math.abs(e - h.y) < Math.abs(a - h.y) ? e : a) + rnd(-6, 6);
  if (quiet) return true;
  if (h.boss) bossDown(h);
  S.scared++; if (S.nst) S.nst.scared++; misProg("scare"); dailyInc("scare"); if (S.ev && S.ev.type === "hoods") S.ev.n++;
  const G = S.gang;
  if (h.x >= TURF_X && h.x < W && h.y > 0 && h.y < boundY()) {
    const z = zones.find(z => Math.hypot(z.x - h.x, z.y - h.y) < 60);
    if (z) { z.hits++; z.until = S.night + 2; if (z.hits >= 3 && !z.perm) { z.perm = true; float(z.x, z.y - 22, Tx("Banda se odavde iselila!"), "#7ed39a", true); } }
    else { zones.push({x:Math.round(h.x), y:Math.round(h.y), r:70, until:S.night + 2, hits:1, perm:false}); float(h.x, h.y + 20, Tx("Zatvoreno za bandu"), "#7ed39a"); }
  }
  G.rage = Math.min(100, G.rage + 8 * G.presence / 60);
  G.presence = Math.max(0, G.presence - 2);
  checkGone();
  return true;
}
function checkGone() {
  const G = S.gang; if (G.gone || G.presence >= 8) return;
  G.gone = true; G.rage = 0; G.back = S.night + 3; for (const z of zones) z.perm = true;
  S.money += 100 * G.lv; S.led.bounty += 100 * G.lv;
  for (const h of hoods) scare(h, true);
  banner(Tx`${GANG_NAMES[(G.lv - 1) % GANG_NAMES.length]} su napustili kvart!`, Tx`Bonus +${100 * G.lv} $. Ali priča se da jača banda gleda vaš kvart. Spremi svetla!`);
}
function slotAt(p, rad) {
  let best = null, bd = rad;
  for (const s of slots) { const hd = s.lamp ? Math.hypot(s.x + UPV.x * LPH(s) - p.x, s.y + UPV.y * LPH(s) - p.y) : 1e9;   // the lamp head (up on its post) counts too
    const d = Math.min(hd, s.axis === "xy" || s.axis === "yd" ? Math.hypot(s.x - p.x, s.y - p.y) : Math.min(Math.hypot(s.x - p.x, s.y - p.y), Math.hypot(s.rx - p.x, s.ry - p.y) + 6)); if (d < bd) { bd = d; best = s; } }
  return best;
}
function toWorld(e) { const c = scr2cv(e.clientX, e.clientY), pw = pbox().w; return unproj(c.u / cssW * pw / VZ + VX, c.v / cssW * pw / VZ + VY); }
const hitR = () => Math.max(22, 16 * W / cssW) / VZ;
// Thieves and hooligans are drawn standing up, about 19 units tall (times figK), so a tap on the body or the head must count, not only on the feet.
const figK = () => Math.max(1.5, 22 / (20 * pxPerU()));
function figDist(o, p) {   // distance from p to the figure: the line from its feet up to its head, in map units
  const h = 19 * figK(), vx = UPV.x * h, vy = UPV.y * h, t = clamp(((p.x - o.x) * vx + (p.y - o.y) * vy) / (vx * vx + vy * vy), 0, 1);
  return Math.hypot(o.x + vx * t - p.x, o.y + vy * t - p.y);
}
// Which thief or hooligan a tap hits. They come before lamps: on a phone the hit area is bigger, because a finger is wide and they move.
function figAt(p, touch) {
  const r = Math.max(hitR() * 1.1, 7 * figK()) * (touch ? 1.5 : 1);
  let best = null, bd = r;
  for (const t of thieves) if (!t.gone) { const d = figDist(t, p); if (d < bd) { bd = d; best = {th:t}; } }
  for (const h of hoods) if (h.state !== "flee") { const d = figDist(h, p) + 2; if (d < bd) { bd = d; best = {h}; } }   // a thief wins a tie: he is worth more
  return best;
}

cv.addEventListener("pointerdown", e => {
  e.preventDefault(); if (e.button > 0) return;   // the right button only puts the tool down
  const p = toWorld(e); if (e.pointerType === "mouse") S.hover = p; else S.tapAt = {x:p.x, y:p.y, t:performance.now()};
  if (S.paused) return;
  if (S.tool === "pbox") { placePbox(p); return; }
  if (S.tool === "ad") { adTap(p); return; }
  const R = hitR(), fig = figAt(p, e.pointerType !== "mouse"), th = fig && fig.th, h = fig && fig.h;
  if (th) { catchThief(th, "tap"); flashes.push({x:th.x, y:th.y, t:0}); return; }
  if (h) {
    if (S.flashCd > 0) { msg(Tx("Baterijska lampa se puni…")); return; }
    if (h.boss && h.hp > 1) { h.hp--; h.stun = .9; h.fear = 0; S.flashCd = .5; SFX.click(); flashes.push({x:h.x, y:h.y, t:0}); float(h.x, h.y - 24, Tx`Šef bande: još ${h.hp}`, "#f1c453", true); return; }
    scare(h); S.flashCd = 1.5; S.money += 5; SFX.coin(); S.led.bounty += 5; flashes.push({x:h.x, y:h.y, t:0});
    recInc("hoods"); float(h.x, h.y - 14, Tx("Oteran! +5 $"), "#7ed39a", true); msg(Tx("Oterao si huligana baterijom! +5 $")); return;
  }
  if (S.tool === "ref") { placeReflector(p); return; }
  const pd = S.pending, tm = toolModel();
  if (tm) {   // a lamp is chosen: touching an empty spot grabs the lamp right away, so it follows the finger
    const hit = slotAt(p, R), pdNear = pd && !pd.lamp && !pd.job && Math.hypot(pd.x - p.x, pd.y - p.y) < R * 1.6;
    let near = hit && hit !== pd ? hit : pdNear ? pd : hit;
    if (!near) { const c = freeSpot(p); if (c) { if (pd && pd !== tmp && !pd.lamp && !pd.job) setSlotPos(pd, pd.bx, pd.by); near = useTmp(c); } }   // any free sidewalk spot
    if (!near) { if (pd && !pd.lamp && !pd.job) setSlotPos(pd, pd.bx, pd.by); S.pending = null; S.sel = null; msg(MAP ? Tx("Ovde ne može: to su kuće i dvorišta. Lampa ide samo pored ulice ili u park, i samo se oni broje u Svetlo %.") : Tx("Ovde ne može: lampa ide pored ulice ili u park, ne preblizu druge lampe."), true); return; }
    if (near && !near.lamp && !near.job && avail(near)) {
      const was = S.pending === near;
      if (!was) { if (pd && !pd.lamp && !pd.job) setSlotPos(pd, pd.bx, pd.by); S.sel = near; preview(near, tm, false); }
      drag = {s:near, p0:p, x0:near.x, y0:near.y, moved:false, was}; try { cv.setPointerCapture(e.pointerId); } catch (err) {} return;
    }
  }
  const s = slotAt(p, R); if (s) tapSlot(s, e.pointerType === "mouse"); else { S.pending = null; if (S.addon) { S.addon = null; msg(Tx("Dodatak otkazan.")); } }
});
let drag = null;
cv.addEventListener("pointermove", e => {
  if (drag) {
    const p = toWorld(e), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
    if (!drag.moved && Math.hypot(dx, dy) > 12 * W / cssW / VZ) drag.moved = true;
    if (drag.moved) { moveSlot(drag.s, drag.x0 + dx, drag.y0 + dy); }
    return;
  }
  if (e.pointerType === "mouse") S.hover = toWorld(e);
});
const endDrag = () => {
  if (!drag) return; const d = drag; drag = null;
  if (!d.moved) { if (d.was) tapSlot(d.s, false); else if (brushOn() && S.pending === d.s) { brushPut(d.s); updateUI(); } }
  else msg(Tx`Pomereno. Radar: +${coverGain(d.s, toolModel())}% svetla. Dodirni Postavi.`);
};
cv.addEventListener("pointerup", endDrag);
cv.addEventListener("pointercancel", () => { if (drag && !drag.was && brushOn()) S.pending = null; drag = null; });   // a second finger came down to zoom: no lamp
cv.addEventListener("pointerleave", () => { S.hover = null; });
cv.addEventListener("contextmenu", e => { e.preventDefault(); setTool(null); });

// ---------- UI ----------
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);   // text from outside (town names from a search or a shared link) before it goes into innerHTML
const toolsEl = $("tools");
const shopClose = () => { if (document.body.classList.contains("shop-open")) setTimeout(() => setShop(false), 80); };
const grp = (cls, text) => { const d = document.createElement("div"); d.className = "grp " + cls; d.textContent = text; toolsEl.appendChild(d); };
grp("g1", Tx("Nova svetiljka"));
for (const F of Object.values(FIXTURES)) {
  const b = document.createElement("button"); b.type = "button"; b.className = "tool fx"; b.id = "tool-" + F.id; b.style.setProperty("--c", F.css);
  b.setAttribute("aria-pressed", "false");
  b.onclick = () => { if (palDone) { palDone = false; return; } setTool(S.tool === F.id ? null : F.id); shopClose(); };
  b.addEventListener("pointerdown", e => { if (document.body.classList.contains("shop-open")) return; pal = {f:F.id, x0:e.clientX, y0:e.clientY, moved:false, el:b}; try { b.setPointerCapture(e.pointerId); } catch (err) {} });
  toolsEl.appendChild(b);
}
grp("g2", Tx("Sijalica · samo zamena"));
const UI_ICO = {
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="#fbbf24" stroke-linecap="round" stroke-linejoin="round"/>',
  sun: '<circle cx="12" cy="12" r="5" stroke="#fbbf24"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#fbbf24" stroke-linecap="round"/>',
};
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const svgI = (inner, cls = "svg-ico") => Tx`<svg class="${cls}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`;
const SHOP_ICO = {
  crane: '<path d="M4 20h9M6 20V9l12-5v3" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 7v4" stroke="#94a3b8" stroke-width="1.6"/><rect x="15.5" y="11" width="5" height="4" rx="1" fill="#facc15"/><path d="M6 13l6-6M6 9l3 3" stroke="#facc15" stroke-width="1.4"/>',
  armor: '<path d="M2 8h13v9H2zM15 11h4l3 3v3h-7z" fill="#8b939e" stroke="#0b1120" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 11h3M10 11h3" stroke="#0b1120" stroke-width="1.6"/><circle cx="6" cy="18" r="2" fill="#0b1120" stroke="#fbbf24"/><circle cx="18" cy="18" r="2" fill="#0b1120" stroke="#fbbf24"/>',
  factory: '<path d="M2 21V11l6 3v-3l6 3V5h4v16z" fill="#64748b" stroke="#0b1120" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 17h2M10 17h2M15 17h2" stroke="#fde047" stroke-width="2"/><circle cx="16" cy="3" r="1.6" fill="#cbd5e1"/>',
  center: '<path d="M4 21h16" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M7 21v-8M17 21v-8" stroke="#94a3b8" stroke-width="2"/><rect x="5" y="9" width="4" height="4" rx="1" fill="#fbbf24"/><rect x="15" y="9" width="4" height="4" rx="1" fill="#fbbf24"/><ellipse cx="12" cy="18" rx="3.5" ry="1.8" fill="#38bdf8"/><path d="M12 16v-4" stroke="#7dd3fc" stroke-width="1.6"/>',
  heat: '<rect x="3" y="3" width="8" height="8" rx="1.5" fill="#ef4444"/><rect x="13" y="3" width="8" height="8" rx="1.5" fill="#facc15"/><rect x="3" y="13" width="8" height="8" rx="1.5" fill="#84cc16"/><rect x="13" y="13" width="8" height="8" rx="1.5" fill="#22c55e"/>',
  fixall: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 15v6M16 18h6" stroke="#34d399" stroke-width="2.2" stroke-linecap="round"/>',
  sensor: '<circle cx="12" cy="13" r="2.6" fill="#fbbf24"/><path d="M8 9.5a5 5 0 0 1 8 0M5.5 7a8.5 8.5 0 0 1 13 0" stroke="#34d399" stroke-width="2" stroke-linecap="round"/><path d="M12 15.6V21M9 21h6" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
  glass: '<path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8l-2 4M14 7l-4 8" stroke="#e0f2fe" stroke-width="1.6" stroke-linecap="round"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="#fbbf24"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  van: '<g stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h13v9H2z" fill="rgba(56,189,248,0.18)"/><path d="M15 10h4l3 3v3h-7v-6z" fill="rgba(56,189,248,0.28)"/><circle cx="6.5" cy="17.5" r="2" fill="#0f172a" stroke="#fbbf24"/><circle cx="18.5" cy="17.5" r="2" fill="#0f172a" stroke="#fbbf24"/></g>',
  sun: '<circle cx="12" cy="12" r="5" stroke="#fbbf24" stroke-width="2"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>',
  ups: '<rect x="6" y="4" width="12" height="17" rx="2" stroke="#34d399" stroke-width="1.8" fill="rgba(52,211,153,0.15)"/><path d="M10 2h4" stroke="#34d399" stroke-width="2" stroke-linecap="round"/><polygon points="13 7 9 13 12 13 11 18 15 11 12 11 13 7" fill="#fbbf24"/>',
  gen: '<rect x="3" y="7" width="18" height="12" rx="2" stroke="#94a3b8" stroke-width="1.8" fill="rgba(148,163,184,0.15)"/><polygon points="13 9 9 14 12 14 11 18 15 12 12 12 13 9" fill="#fbbf24"/><path d="M7 7V4M17 7V4" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
  plot: '<path d="M3 21V10l5-3 5 3v11M13 21V6l8-3v18M2 21h20" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="rgba(251,191,36,0.15)"/>',
  reflector: '<polygon points="4 6 20 6 16 15 8 15" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10.5" r="2.2" fill="#e0f2fe"/><path d="M8 19h8M12 15v4" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
};
// Borko's icons for later features (fleet auto-dispatch, bank loan, city tender, reputation). Not used yet.
const TY_ICO = {
  dispatch: '<g stroke="#0b1120" stroke-width="1.6" stroke-linejoin="round"><rect x="7" y="7" width="10" height="15" rx="2.5" fill="#22d3ee"/><rect x="9.5" y="10" width="5" height="4" rx="1" fill="#0e7490"/><path d="M14 7V2.5" stroke-width="2.4" stroke-linecap="round"/><circle cx="9.8" cy="17.5" r="1" fill="#0b1120"/><circle cx="12" cy="17.5" r="1" fill="#0b1120"/><circle cx="14.2" cy="17.5" r="1" fill="#0b1120"/></g><polygon points="20 3 17 8 19 8 18 12 22 6.5 20 6.5 21 3" fill="#fbbf24" stroke="#0b1120" stroke-width="1"/><path d="M8.8 8.6h2.5" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>',
  bank: '<g stroke="#0b1120" stroke-width="1.6" stroke-linejoin="round"><path d="M5 9c0-3 3-5 7-5s7 2 7 5c2 2 3 5 3 8 0 3-3 5-10 5S2 20 2 17c0-3 1-6 3-8z" fill="#fbbf24"/><path d="M8 4.5l4 3 4-3" fill="#d97706"/></g><text x="12" y="19" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="10" fill="#7c2d12">$%</text><path d="M5.5 10.5q1-2 3-3" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".85"/>',
  tender: '<g stroke="#0b1120" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="5" width="16" height="14" rx="1.5" fill="#3b82f6"/><path d="M19 5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" fill="#1d4ed8"/></g><path d="M6 9h9M6 12h6M6 15h7" stroke="#bfdbfe" stroke-width="1.3" stroke-linecap="round"/><circle cx="16" cy="16" r="3.6" fill="#ef4444" stroke="#0b1120" stroke-width="1.4"/><path d="M14.6 16l1 1 1.9-2" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M5 7h3" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>',
  star: '<g stroke="#0b1120" stroke-width="1.6" stroke-linejoin="round"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#fbbf24"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4" fill="none"/><path d="M12 13v4M8 21h8l-1-4H9z" fill="#d97706"/></g><polygon points="12 4.6 12.9 6.4 14.8 6.6 13.4 7.9 13.8 9.8 12 8.8 10.2 9.8 10.6 7.9 9.2 6.6 11.1 6.4" fill="#fff7cc"/><path d="M8.3 4.5v2" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>',
};
const LATER_ICO = {
  dispatch: '<g stroke="#34d399" stroke-width="1.8"><circle cx="12" cy="12" r="9" fill="rgba(52,211,153,0.15)"/></g><polygon points="13 6 8 13 12 13 11 18 16 11 12 11 13 6" fill="#fbbf24"/>',
  bank: '<g stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 2 8 22 8" fill="rgba(251,191,36,0.22)"/><line x1="6" y1="8" x2="6" y2="17"/><line x1="10" y1="8" x2="10" y2="17"/><line x1="14" y1="8" x2="14" y2="17"/><line x1="18" y1="8" x2="18" y2="17"/><rect x="2" y="17" width="20" height="3" rx="1" fill="rgba(251,191,36,0.3)"/></g>',
  tender: '<g stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="rgba(56,189,248,0.15)"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></g>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1.8" stroke-linejoin="round"/>',
};
const ICONS = {
  ul: '<svg viewBox="0 0 24 24"><circle cx="16" cy="6.5" r="5.5" fill="currentColor" opacity=".18"/><path d="M6 23V5q0-2 2-2h9" fill="none" stroke="#c9d2e3" stroke-width="1.8" stroke-linecap="round"/><rect x="12" y="2" width="8" height="3" rx="1.2" fill="#c9d2e3"/><rect x="13" y="5" width="6" height="1.6" rx=".8" fill="currentColor"/><path d="M4 23h4" stroke="#c9d2e3" stroke-width="2" stroke-linecap="round"/></svg>',
  kl: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="6" fill="currentColor" opacity=".2"/><path d="M12 23V11" stroke="#c9d2e3" stroke-width="2" stroke-linecap="round"/><path d="M8.5 4h7l-1 6h-5z" fill="currentColor" stroke="#c9d2e3" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 4l4-2.5L16 4" fill="none" stroke="#c9d2e3" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 23h6M10 15h4" stroke="#c9d2e3" stroke-width="1.6" stroke-linecap="round"/></svg>',
  re: '<svg viewBox="0 0 24 24"><circle cx="15" cy="10" r="5.5" fill="currentColor" opacity=".2"/><path d="M7 23V7q0-4 4-4t4 4" fill="none" stroke="#c9d2e3" stroke-width="1.8" stroke-linecap="round"/><path d="M11 9q4-4 8 0z" fill="#c9d2e3"/><circle cx="15" cy="10.3" r="2.2" fill="currentColor"/><path d="M5 23h4" stroke="#c9d2e3" stroke-width="2" stroke-linecap="round"/><circle cx="7" cy="15" r="1.2" fill="#c9d2e3"/></svg>',
  fe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="6" fill="currentColor" opacity=".2"/><path d="M12 23v-7" stroke="#c9d2e3" stroke-width="2" stroke-linecap="round"/><path d="M12 3v2" stroke="#c9d2e3" stroke-width="1.6" stroke-linecap="round"/><rect x="8.5" y="6" width="7" height="9" rx="1.5" fill="currentColor" stroke="#c9d2e3" stroke-width="1.4"/><path d="M12 6v9M8.5 10.5h7" stroke="#c9d2e3" stroke-width=".9" opacity=".7"/><path d="M7 5.5h10" stroke="#c9d2e3" stroke-width="1.8" stroke-linecap="round"/><path d="M8 23h8" stroke="#7ed39a" stroke-width="2" stroke-linecap="round"/></svg>',
  led: '<svg viewBox="0 0 24 24" fill="none"><path d="M7 10a5 5 0 0 1 10 0v2H7v-2z" fill="rgba(52,211,153,0.28)" stroke="#34d399" stroke-width="1.8"/><rect x="8" y="12" width="8" height="5" rx="1" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/><path d="M10 17v3M14 17v3" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/></svg>',
  st: '<svg viewBox="0 0 24 24" fill="none"><rect x="8.5" y="15" width="7" height="4" rx="1" fill="#334155" stroke="#94a3b8" stroke-width="1.6"/><path d="M10 19v2h4v-2" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/><path d="M9 14c0-1.5 6-1.5 6-3s-6-1.5-6-3 6-1.5 6-3c0-1-1.5-1.5-3-1.5s-3 .5-3 1.5" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/></svg>',
  ob: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 18h6M10 21h4" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M12 3a6 6 0 0 0-4.2 10.3c.7.7 1.2 1.7 1.2 2.7h6c0-1 .5-2 1.2-2.7A6 6 0 0 0 12 3z" fill="rgba(251,191,36,0.2)" stroke="#fbbf24" stroke-width="1.8"/><path d="M10 11l1-2 1 2 1-2 1 2" stroke="#fef08a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ja: '<svg viewBox="0 0 24 24" fill="none"><rect x="7" y="4" width="10" height="13" rx="3" fill="rgba(253,224,71,0.22)" stroke="#fde047" stroke-width="1.8"/><line x1="12" y1="7" x2="12" y2="14" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><path d="M9 17v3M15 17v3" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/></svg>',
};
const BULB_SHORT = {led:Tx("LED čip"), st:Tx("Štedlj."), ob:Tx("Obična"), ja:Tx("Jaka")};
for (const B of Object.values(BULBS)) {
  const b = document.createElement("button"); b.type = "button"; b.className = "tool bl"; b.id = "tool-b-" + B.id; b.style.setProperty("--c", "var(--warn)");
  b.setAttribute("aria-pressed", "false");
  b.onclick = () => { pickBulb(B.id); shopClose(); };
  toolsEl.appendChild(b);
}
// "Which bulb do you want?": asked on the map the moment a spot is picked for a new fixture. The last bulb stays chosen, so placing
// many lamps in a row needs no extra tap; another bulb changes the light circle and the price on Place at once.
const BULB_WHY = {ob:Tx("najjeftinija"), ja:Tx("najjače svetli"), st:Tx("troši malo struje"), led:Tx("najduže traje")};
for (const B of Object.values(BULBS)) {
  const b = document.createElement("button"); b.type = "button"; b.id = "bp-" + B.id; b.onclick = () => askBulb(B.id);
  $("bulbPick").querySelector(".bp-row").appendChild(b);
}
function askBulb(id) {
  const s = S.pending; if (!toolModel()) return;
  S.bulb = id; SFX.click(); refreshTools(); save();
  if (!s) { bulbAsk = false; brush = true; const m = toolModel(); msg(Tx`${m.f.name} + ${m.b.name}: svaki dodir na mapi odmah postavlja ovu lampu.`); updateUI(); return; }
  S.pending = null; preview(s, toolModel(), false);   // the radar note for the new bulb
  updateUI();
}
function bulbPickUI() {
  const el = $("bulbPick"), s = S.pending, on = !!toolModel() && (bulbAsk || !!s && !brushOn()) && !pal && !(drag && drag.moved);   // not while the lamp is being dragged: it would sit in the way
  el.hidden = !on; document.body.classList.toggle("placing", on); if (!on) return;
  const B = BULBS[S.bulb]; el.setAttribute("aria-label", Tx("Koju sijalicu hoćeš?"));
  setH(el.querySelector(".bp-t"), `<b>${Tx("Koju sijalicu hoćeš?")}</b><span>${Tx`svetlo ${Math.round(B.rf * 100)}% · struja ${B.power} · traje ${B.life} s`}</span>`);
  for (const b of Object.values(BULBS)) { const e = $("bp-" + b.id); setH(e, `${ICONS[b.id]}<b>${b.name}</b><span>${BULB_WHY[b.id]}</span><em>${b.cost} $</em>`); e.setAttribute("aria-pressed", String(b.id === S.bulb)); }
  if (!s) { el.classList.remove("bp-up"); return; }
  const q = proj(s.x, s.y), f = VZ * cssW / pbox().w, c = cv2scr((q.x - VX) * f, (q.y - VY) * f), R = stRect();
  el.classList.toggle("bp-up", c.y > (R.top + R.bottom) / 2);   // on the other half of the map, so it never covers the spot
}
// drag and drop: pull a fixture from the bar onto the map
let pal = null, palDone = false, ghost = null;
function palSpot(p) {
  let best = null, bd = 30;
  for (const o of slots) {   // a marked spot or a lamp with another fixture (it gets replaced) right under the finger
    if (o === tmp || o.job || !avail(o) || (o.lamp && o.lamp.m.f.id === pal.f)) continue;
    const d = o.lamp ? Math.hypot(o.x - p.x, o.y - p.y) : Math.hypot(o.bx - p.x, o.by - p.y); if (d < bd) { bd = d; best = o; }
  }
  if (best) return best;
  const c = freeSpot(p); return c ? useTmp(c) : null;   // otherwise any free sidewalk spot
}
document.addEventListener("pointermove", e => {
  if (!pal) return;
  if (!pal.moved) {
    if (Math.hypot(e.clientX - pal.x0, e.clientY - pal.y0) < 12) return;
    pal.moved = true; if (S.tool !== pal.f) setTool(pal.f);
    ghost = document.createElement("div"); ghost.className = "ghost-lamp"; ghost.style.setProperty("--c", FIXTURES[pal.f].css); document.body.appendChild(ghost);
  }
  ghost.style.left = e.clientX + "px"; ghost.style.top = (e.clientY - 34) + "px";   // a bit above the finger so it stays visible
  palXY = {x:e.clientX, y:e.clientY}; if (!palRaf) palRaf = requestAnimationFrame(palStep);   // the spot is looked up at most once a frame: a phone sends many more moves than it can work out, and they piled up (the lamp lagged behind the finger)
});
let palXY = null, palRaf = 0, palKey = "";
function palStep() {
  palRaf = 0; if (!pal || !palXY) return;
  const cx = palXY.x, cy = palXY.y - 34, cc = scr2cv(cx, cy), r = cc.r;
  const pd = S.pending;
  if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) { if (pd && !pd.lamp && !pd.job) setSlotPos(pd, pd.bx, pd.by); S.pending = null; palKey = ""; msg(Tx("Prevuci svetiljku na mapu, pored ulice ili u park.")); return; }
  const p = toWorld({clientX:cx, clientY:cy}), sp = palSpot(p);
  if (sp !== pd && pd && !pd.lamp && !pd.job) setSlotPos(pd, pd.bx, pd.by);
  if (!sp) { S.pending = null; palKey = ""; msg(lanternTool() ? Tx("Ovde ne može. Fenjer ide pored ulice, u park ili u dvorište između zgrada, ne preblizu druge lampe.") : MAP ? Tx("Ovde ne može: to su kuće i dvorišta. Lampa ide samo pored ulice ili u park, i samo se oni broje u Svetlo %.") : Tx("Ovde ne može: lampa ide pored ulice ili u park, ne preblizu druge lampe."), true); return; }
  S.pending = sp; S.sel = sp; if (!sp.lamp && sp !== tmp) moveSlot(sp, p.x, p.y);
  const key = sp.id + ":" + Math.round(sp.x) + ":" + Math.round(sp.y) + ":" + pal.f; if (key === palKey) return; palKey = key;   // same spot as last time: the note under the map is already right
  const [mood, why] = moodOf(sp, toolModel()); msg(sp.lamp ? Tx`Pusti ovde: menjaš ${sp.lamp.m.f.name} za ${FIXTURES[pal.f].name}. ${why}` : Tx`Pusti ovde: +${coverGain(sp, toolModel())}% svetla. ${why}`, mood < 0);
}
const palEnd = e => {
  if (!pal) return; if (palRaf) { cancelAnimationFrame(palRaf); palRaf = 0; if (e.type !== "pointercancel") palStep(); }   // the last move still counts
  const was = pal; pal = null; palKey = "";
  if (!was.moved) return;
  palDone = true; setTimeout(() => { palDone = false; }, 60);
  if (ghost) { ghost.remove(); ghost = null; }
  if (e.type === "pointercancel") return;
  const s = S.pending;
  if (s && !s.job) { S.pending = null; tapSlot(s, false); if (S.pending === s && !s.lamp && brushOn()) brushPut(s); updateUI(); }   // dropped: the bulb question comes up, Place puts it in
  else msg(Tx("Lampa nije postavljena. Pusti je pored ulice ili u parku."), true);
};
document.addEventListener("pointerup", palEnd); document.addEventListener("pointercancel", palEnd);
function refreshTools() {
  const B = BULBS[S.bulb];
  for (const F of Object.values(FIXTURES)) {
    const m = combo(F.id, S.bulb);
    $("tool-" + F.id).setAttribute("aria-label", `${F.name}, ${m.cost} $`); $("tool-" + F.id).title = F.name;
    $("tool-" + F.id).innerHTML = Tx`<span class="key">${F.key}</span><span class="ico">${ICONS[F.id]}</span>
      <span class="nm"><span class="long">${F.name}</span><span class="short">${F.short.replace(" LED", "")}</span></span><span class="pr">${m.cost} $</span>
      <span class="tg">${F.kind === "park" ? Tx("Park") : Tx("Ulica")} · ${F.tone}</span><span class="rbar"><i style="width:${Math.min(100, Math.round(m.r / (TOWN ? 235 : 180) * 100))}%"></i></span>
      <span class="st">${F.style} · svetiljka ${F.cost} $ + sijalica ${B.name} ${B.cost} $<br>Domet ${m.r} · struja ${m.power} · vek ${m.life}s · otpornost ${F.armor}×<br>${Tx("Plus kabl do generatora: što dalje, to skuplje.")}</span>`;
  }
  for (const b of Object.values(BULBS)) {
    const el = $("tool-b-" + b.id);
    el.innerHTML = Tx`<span class="tool-top"><span class="ico">${ICONS[b.id]}</span><span class="pct">${Math.round(b.rf * 100)}%</span></span><span class="nm"><span class="long">Sijalica ${b.name}</span><span class="short">${BULB_SHORT[b.id]}</span></span><span class="pr">${b.cost} $</span>
      <span class="tg">domet ${Math.round(b.rf * 100)}% · izgorela ×2</span><span class="rbar"><i style="width:${Math.round(b.rf / 1.2 * 100)}%"></i></span>
      <span class="st">Struja ${b.power} · vek ${b.life}s. Izaberi, pa dodirni lampu na mapi: menja se samo sijalica, stub ostaje. Nove svetiljke takođe dobijaju ovu sijalicu.</span>`.replace(/<\/span>\s*$/, "<br>" + Tx("Zamena: na 40% veka 20% jeftinije, ispod 20% +25%, ispod 15% +50%, izgorela duplo.") + "</span>");
    el.setAttribute("aria-label", Tx`Sijalica ${b.name}, ${b.cost} $, domet ${Math.round(b.rf * 100)}%`); el.title = Tx`Sijalica ${b.name}`;
    el.setAttribute("aria-pressed", String(S.tool === "bulb" && S.bulb === b.id));
    el.classList.toggle("cur", S.tool !== "bulb" && S.bulb === b.id);
  }
}
const bulbRule = B => { const c = bulbCost({bulbCost:B.cost}); return Tx`Cena ${c} $, ali izgorela se plaća duplo (${Math.ceil(c * 2)} $), a ispod 15% veka ${Math.ceil(c * 1.5)} $.`; };
function pickBulb(id) {
  S.bulb = id;SFX.click(); if (S.tool !== "bulb") setTool("bulb");  else { refreshTools(); const B = BULBS[id]; msg(Tx`Menjaš samo sijalicu: ${B.name}. Dodirni lampu na mapi.` + " " + bulbRule(B)); }
  save();
}
function cycleBulb() { const ids = Object.keys(BULBS), id = ids[(ids.indexOf(S.bulb) + 1) % ids.length]; if (toolModel()) askBulb(id); else pickBulb(id); }
refreshTools();
function setTool(id) {
  if (id && id !== S.tool && id !== "bulb") SFX.click();
  if (S.pending && !S.pending.lamp && !S.pending.job) setSlotPos(S.pending, S.pending.bx, S.pending.by);
  S.tool = id; S.pending = null; S.sel = null; if (id) S.addon = null;
  brush = false; bulbAsk = !!FIXTURES[id] && !tut;   // a new fixture: ask for its bulb right away
  for (const F of Object.values(FIXTURES)) $("tool-" + F.id).setAttribute("aria-pressed", String(id === F.id));
  $("btnRef").setAttribute("aria-pressed", String(id === "ref")); refreshTools();
  if (id === "ref") tip("ref", Tx("Kako radi reflektor"), Tx("Dodirni mesto na mapi gde dolaze huligani. Svetli odmah do zore i tera ih, ali ne broji se u osvetljenost. Košta 10 $, najviše 5."));
  if (id === "bulb") { const B = BULBS[S.bulb]; msg(Tx`Menjaš samo sijalicu: ${B.name}. Dodirni lampu na mapi. Stub ostaje isti.` + " " + bulbRule(B)); }
  else if (id === "ref") msg(S.phase === "night" ? Tx("Reflektor: dodirni mesto gde se skupljaju huligani.") : Tx("Reflektori rade samo noću."), S.phase !== "night");
  else if (id && toolModel()) { const m = toolModel(); msg(Tx`${m.f.name} sa sijalicom ${m.b.name} (${m.kind === "park" ? Tx("za park") : Tx("za ulicu")}, ${m.tone} svetlo). Dodirni mesto na mapi.`); }
  else msg(Tx("Bez alata: dodir na lampu = info ili popravka."));
}
$("btnRef").onclick = () => setTool(S.tool === "ref" ? null : "ref");
if ($("upPbox")) $("upPbox").onclick = () => { const c = pboxNext(); if (c == null) return; if (S.money < c) { msg(Tx`Razvodni ormar košta ${c} $.`, true); SFX.err(); return; }
  setTool("pbox"); setShop(false); msg(Tx("Dodirni mapu gde da postavim razvodni ormar. Najbolje u delu gde su lampe daleko od generatora.")); };
const nudge = (dx, dy) => { const s = S.pending; if (!s || s.lamp) return; if (!moveSlot(s, s.x + dx, s.y + dy)) msg(Tx("Dalje ne može: kraj ulice, raskrsnica ili druga lampa."), true); };
$("mvL").onclick = () => nudge(-5, 0); $("mvR").onclick = () => nudge(5, 0); $("mvU").onclick = () => nudge(0, -5); $("mvD").onclick = () => nudge(0, 5);
$("btnPlace").onclick = () => { if (S.pending) tapSlot(S.pending, false); };
$("btnCancel").onclick = () => { if (S.pending && !S.pending.lamp && !S.pending.job) setSlotPos(S.pending, S.pending.bx, S.pending.by); S.pending = null; msg(Tx("Otkazano.")); };
$("btnHint").onclick = () => {
  const m = toolModel(); if (!m) return;
  const b = bestSpot(m);
  if (!b) { msg(Tx("Nema slobodnog mesta za ovu lampu."), true); return; }
  if (S.pending && S.pending !== b.s && !S.pending.lamp) setSlotPos(S.pending, S.pending.bx, S.pending.by);
  setSlotPos(b.s, b.x, b.y); S.pending = b.s; S.sel = b.s;
  const [mood, why] = moodOf(b.s, m);
  msg(Tx`Savet: ovde ${m.name} daje +${coverGain(b.s, m)}% svetla. ${why}`, mood < 0);
};
$("btnNoTool").onclick = () => setTool(null);
$("brDone").onclick = () => setTool(null);
$("brChange").onclick = () => { bulbAsk = !bulbAsk; SFX.click(); updateUI(); };
function brushUI() {   // while the brush is on, the row under the map shows what it puts up instead of the gang bars and the floodlight
  const on = brushOn(), m = toolModel(); document.body.classList.toggle("brushing", on); $("brChange").hidden = $("brDone").hidden = !on; if (!on) return;
  setH($("brChange"), `<i style="color:${m.f.css}">${ICONS[m.f.id]}</i><i>${ICONS[m.b.id]}</i><span><b>${m.b.name} · ${m.cost} $</b><small>${Tx("Promeni")}</small></span>`);
  $("brChange").title = m.name; $("brChange").setAttribute("aria-pressed", String(bulbAsk));
}
function buyGen() { const c = GEN_COST[S.genLv]; if (!(c && S.money >= c)) return false; S.money -= c; S.led.buy += c; S.genLv++; S.genHp = 1; msg(Tx`Novi generator nivo ${S.genLv + 1}: kapacitet ${GEN_CAP[S.genLv]}, ispravnost 100%.`); save(); return true; }
$("upGen").onclick = buyGen;
const genFixCost = () => S.genHp >= .995 ? null : Math.ceil((1 - S.genHp) * 90 * (S.phase === "day" ? .5 : 1));
$("upGenFix").onclick = () => { const c = genFixCost(); if (c != null && S.money >= c) { S.money -= c; S.led.buy += c; S.genHp = 1; msg(Tx("Generator je servisiran: 100% ispravan.")); float(29 + GOFF.x, 140 + GOFF.y, Tx("Generator 100%"), "#7ed39a", true); save(); } };
$("upVan").onclick = () => { const c = VAN_COST[svcN() - 1]; if (c && S.money >= c) { S.money -= c; S.led.buy += c; addVan(); narVans(); msg(Tx`Novo servisno vozilo. Sada ih imaš ${svcN()}.`); save(); } };
$("upNarVan").onclick = narVanBuy;
$("upSpeed").onclick = () => { const c = SPEED_COST[S.speedLv]; if (c && S.money >= c) { S.money -= c; S.led.buy += c; S.speedLv++; msg(Tx("Majstori su brži i bolje opremljeni.")); save(); } };
$("upPatrol").onclick = () => startPatrol();
$("upCop").onclick = buyCop; $("upPlow").onclick = buyPlow;
$("upFixAll").onclick = () => fixAll();
$("upCrane").onclick = () => { if (!S.crane && S.money >= CRANE_COST) { S.money -= CRANE_COST; S.led.buy += CRANE_COST; S.crane = true; SFX.buy(); msg(Tx("Dizalica sa korpom: ulični stubovi se montiraju duplo brže.")); save(); } };
$("upArmor").onclick = () => { if (!S.armor && S.money >= ARMOR_COST) { S.money -= ARMOR_COST; S.led.buy += ARMOR_COST; S.armor = true; SFX.buy(); msg(Tx("Oklopni kombi: majstori rade i dok huligani bacaju kamenice.")); save(); } };
for (const k in ZONES2) $(k === "ind" ? "upInd" : "upCen").onclick = () => { const z = ZONES2[k]; if (!S[z.key] && S.money >= z.cost) { S.money -= z.cost; S.led.buy += z.cost; S[z.key] = true; SFX.buy(); drawBg(); coverKey = "";
  banner(Tx`Kupio si: ${z.name}!`, k === "ind" ? Tx("Fabrike plaćaju 60% više, ali vole jaku, modernu LED rasvetu (Ulična LED).") : Tx("Šetalište donosi 40% više, a voli toplo, dekorativno svetlo: fenjere i klasične stubove.")); save(); } };
$("upHeat").onclick = () => { S.heat = !S.heat; SFX.click(); if (S.heat) setShop(false); save(); };
$("upSensor").onclick = () => armAddon("sensor");
$("upGlass").onclick = () => armAddon("glass");
$("dawnOk").onclick = () => { $("dawn").hidden = true; };
$("awayOk").onclick = () => { $("away").hidden = true; };
$("gwOk").onclick = () => genWarnClose(false); $("gwShop").onclick = () => { if (gwBuy && buyGen()) genWarnClose(false, true); else genWarnClose(true); };   // enough money: one tap buys the generator (and installs the lamp that was waiting)
$("gwGo").onclick = () => genWarnClose(false, true);
$("upTrafo").onclick = () => { const c = TRAFO_COST[S.trafo || 0]; if (S.genLv >= 3 && c && S.money >= c) { S.money -= c; S.led.buy += c; S.trafo = (S.trafo || 0) + 1; SFX.buy(); msg(Tx`Nova trafostanica: kapacitet je sada ${genCap()}.`); save(); } };
$("upSolar").onclick = () => { if (S.unlocked && !S.solar && S.money >= SOLAR_COST) { S.money -= SOLAR_COST; S.led.buy += SOLAR_COST; S.solar = true; SFX.buy(); msg(Tx`Solarni paneli: kapacitet ${genCap()}, struja 30% jeftinija.`); save(); } };
$("upGuard").onclick = () => { if (!S.guard && S.money >= GUARD_COST) { S.money -= GUARD_COST; S.led.buy += GUARD_COST; S.guard = true; SFX.buy(); msg(Tx("Čuvar generatora: ograda i čuvar hvataju diverzanta pre nego što ugasi struju.")); save(); } };
$("upXmas").onclick = () => { const c = xmasCost(); if (!xmasNow() || xmasBought() || S.money < c) return; S.money -= c; S.led.buy += c; S.xmas = xmasSeason(); SFX.buy();
  colGive("garland", true); colSync(); xmasOn = true; msg(Tx("Novogodišnji ukrasi su postavljeni! Stanari su srećniji i plaćaju 10% više do 15. januara.")); save(); };
$("upUps").onclick = () => { if (!S.ups && S.money >= UPS_COST) { S.money -= UPS_COST; S.led.buy += UPS_COST; S.ups = true; S.upsCharge = UPS_SEC; SFX.buy(); msg(Tx`UPS baterija: kad generator stane, svetla rade još ${UPS_SEC} sekundi.`); save(); } };
$("upSvcBulb").onclick = () => { const i = SVC_OPTS.indexOf(S.svcBulb || "auto"); S.svcBulb = SVC_OPTS[(i + 1) % SVC_OPTS.length]; SFX.click();
  msg(S.svcBulb === "auto" ? Tx("Servis stavlja istu sijalicu, a kad je generator preko 85% stavlja štedljivu.") : S.svcBulb === "same" ? Tx("Servis stavlja istu sijalicu kakva je bila.") : Tx`Servis od sada stavlja sijalicu: ${BULBS[S.svcBulb].name} (struja ${BULBS[S.svcBulb].power}).`); updateUI(); save(); };
$("upDispatch").onclick = () => { if (S.dispatch) { S.dispOff = !S.dispOff; SFX.click(); msg(S.dispOff ? Tx("Auto-dispečing je ISKLJUČEN: štediš novac, lampe popravljaš sam.") : Tx("Auto-dispečing je UKLJUČEN: servis sam ide na kvarove.")); save(); return; }
  if (!S.dispatch && S.money >= DISPATCH_COST) { S.money -= DISPATCH_COST; S.led.buy += DISPATCH_COST; S.dispatch = true; SFX.buy(); msg(Tx("Auto-dispečing je uključen: servis sam ide na razbijene i izgorele lampe.")); save(); } };
$("upMgr").onclick = () => mgrHire();
for (const k of ["ads", "market", "contract", "homes"]) { const e = $("up" + k[0].toUpperCase() + k.slice(1)); if (e) e.onclick = () => invBuy(k); }
if ($("upProj")) $("upProj").onclick = projBuy;
$("upLoan").onclick = () => { if (S.loan <= 0) { S.money += LOAN_AMOUNT; S.loan = LOAN_BACK; SFX.coin(); msg(Tx`Banka ti je dala ${LOAN_AMOUNT} $. Svake zore ide rata od ${LOAN_RATE} $ dok ne vratiš ${LOAN_BACK} $.`); save(); } };
$("upPlot").onclick = () => { if (MAP) { autoQuarter(); return; } if (!S.unlocked && S.money >= PLOT_COST) { S.money -= PLOT_COST; S.led.buy += PLOT_COST; S.unlocked = true; if (S.goal === 1) S.goal = 2; banner(Tx("Kupio si stari kvart!"), Tx`Ovde vole klasično, toplo svetlo. Uz plac dobijaš i mali generator: +${PLOT_GEN} struje.`); save(); } };

const ov = $("ov");
function setPauseLabel() { $("btnPause").textContent = S.paused && S.started ? Tx("Dalje") : Tx("Pauza"); }
function begin() { MUSIC.start(); if (MAP) { const m = meta(); if (!m.started.includes(MAP.id)) { m.started.push(MAP.id); metaSave(m); } } refreshTools(); ov.hidden = true; S.paused = false; S.started = true; colSync(); setPauseLabel(); }
let saved = readSave();
if (saved && saved.S) { $("btnStart").textContent = Tx`Nastavi igru (${saved.S.phase === "day" ? "dan" : "noć"} ${saved.S.night || 1})`; $("btnNew2").hidden = false; }
$("btnStart").onclick = () => {
  if (!S.started && saved) { let ok = false; const saved0 = saved; try { ok = load(saved); } catch (e) {} saved = null;
    if (ok) { msg(Tx("Nastavljaš gde si stao.")); setTimeout(() => awayReport(saved0.at), 400); } else { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} resetGame(); msg(Tx("Stara sačuvana igra je bila oštećena, pa kreće nova igra."), true); } }
  else if (!S.started && IZM) { msg(izIntro()); takeBank(); setTimeout(() => onceTip("iz" + MAP.id, izName(MAP), izIntro()), 900); }
  else if (!S.started) { msg(MAP ? Tx`${qpName(MAP.part)}, kvart ${qNum(MAP)}: ${MAP.streets.slice(0, 2).join(", ")}. ${DIST0 === "stari" ? Tx("Stari kvart sa kućama: voli klasično, toplo svetlo.") : Tx("Kvart sa zgradama: voli modernu LED rasvetu.")}` : Tx("Izaberi lampu i dodirni prazno mesto. Razbijene lampe popravi dodirom.")); if (MAP) takeBank(); setTimeout(tutStart, 500); }
  begin();
};
// ---------- Map choice on the start card: the invented quarter or real Borča quarters ----------
const QCW = 66, QCH = 107;
const partName = k => k === "iz" ? Tx("Izmišljeni grad") : (BQ.parts.find(p => p[0] === k) || [k, k])[1];
if (isMy(MAP) && $("introP")) $("introP").textContent = Tx`Nasledio si kvart u mestu ${cityName()}. Generator zuji, a lampe su skoro sve ugašene. Stanari plaćaju kad im je noću svetlo i kad im se lampe sviđaju.`;   // own town: the story starts there, not in Borča
if (isMy(MAP)) { const sm = document.querySelector(".logo small"); if (sm) { sm.textContent = cityName(); sm.style.cssText = "max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block"; } }   // own town: its name under the logo
const qNum = q => q.part === "iz" ? q.num : BQ.q.filter(x => x.part === q.part).indexOf(q) + 1;
let QPART = MAP && !IZM ? MAP.part : "c2";
const cityP = () => CITYD && CITYD.parts || null;
const cpName = p => (p.name || Tx(p.dir || "Centar")) + (p.no ? " " + p.no : "");
const qpName = k => { const p = cityP() && cityP().find(p => p.k === k); return p ? cpName(p) : partName(k); };
function drawParts() {
  const el = $("qparts"), my = isMy({part:QPART}); el.innerHTML = "";
  for (const [k, n] of BQ.parts) { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", String(k === QPART || k === "my" && my)); b.onclick = () => { QPART = k; drawQ(); }; el.appendChild(b); }
  // the town: how much of it is lit, and its parts laid out like on the map
  const box = $("cparts"), P = cityP(); box.hidden = !my || !CITYD; box.innerHTML = ""; if (box.hidden) return;
  const h = document.createElement("div"); h.className = "cp-h"; h.innerHTML = `<b></b><div class="gl-bar"><em></em></div>`; h.querySelector("b").textContent = Tx`${cityName()}: osvetlio si ${cityPctT()}% grada`; h.querySelector("em").style.width = Math.max(1, cityPct()) + "%"; box.appendChild(h);
  box.appendChild(raceBox());
  if (!P || P.length < 2) return;
  const g = document.createElement("div"), i0 = Math.min(...P.map(p => p.bi)), j0 = Math.min(...P.map(p => p.bj)), m = meta(); g.className = "cp-g"; g.style.gridTemplateColumns = `repeat(${Math.max(...P.map(p => p.bi)) - i0 + 1},minmax(0,1fr))`;
  for (const p of P) {
    const b = document.createElement("button"), qs = BQ.q.filter(q => q.part === p.k), v = qs.reduce((a, q) => a + (m.auto[q.id] ? 1 : m.cov[q.id] || 0), 0) / Math.max(1, qs.length);
    b.type = "button"; b.style.gridColumn = p.bi - i0 + 1; b.style.gridRow = p.bj - j0 + 1; b.setAttribute("aria-pressed", String(p.k === QPART)); b.className = p.ok ? qs.length ? "ok" : "none" : "";
    b.style.setProperty("--lit", Math.round(v * 100) + "%"); b.innerHTML = "<span></span><small></small>"; b.firstChild.textContent = cpName(p); b.lastChild.textContent = !p.ok ? "⬇" : qs.length ? Math.floor(v * 100) + "%" : Tx("nema ulica");
    b.onclick = () => { QPART = p.k; drawQ(); if (!p.ok) partLoad(p); }; g.appendChild(b);
  }
  box.appendChild(g);
}
function qGrid() {
  const qs = BQ.q.filter(q => q.part === QPART), p = cityP() && cityP().find(p => p.k === QPART);
  if (isMy({part:QPART})) return {qs, fill:(CITYD.fill || []).filter(f => f.part === QPART), gx0:1000 + 3 * (p ? p.bi : 0), gy0:3 * (p ? p.bj : 0), nx:3, ny:3};   // a part of the town is always the full 3×3
  const gx0 = Math.min(...qs.map(q => q.gx)), gy0 = Math.min(...qs.map(q => q.gy)); return {qs, fill:[], gx0, gy0, nx:Math.max(...qs.map(q => q.gx)) - gx0 + 1, ny:Math.max(...qs.map(q => q.gy)) - gy0 + 1};
}
function drawQ() {
  drawParts();
  const G = qGrid(), c = $("qmap"), dpr = 2; c.width = G.nx * QCW * dpr; c.height = G.ny * QCH * dpr; c.style.maxWidth = Math.min(300, G.nx * 62) + "px"; const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const town = isMy({part:QPART}), P = town && cityP() && cityP().find(p => p.k === QPART); c.hidden = !!P && !P.ok;
  g.fillStyle = "#0e1320"; g.fillRect(0, 0, G.nx * QCW, G.ny * QCH);
  const m = meta(), gap = town ? 0 : 4, cw = QCW - gap, ch = QCH - gap, k = cw / W;
  const land = q => {   // green and water under the streets, so the town reads as one map
    for (const [t, f] of q.green || []) { g.fillStyle = t === 2 ? "#343741" : "#24482c"; g.beginPath(); for (let i = 0; i < f.length; i += 2) g.lineTo(f[i], f[i + 1]); g.fill(); }
    for (const f of q.water || []) { g.beginPath(); for (let i = 0; i < f.length; i += 2) g.lineTo(f[i], f[i + 1]); if (f.length > 6 && f[0] === f[f.length - 2] && f[1] === f[f.length - 1]) { g.fillStyle = "#24507a"; g.fill(); } else { g.strokeStyle = "#24507a"; g.lineWidth = 34; g.stroke(); } }
  };
  for (const q of [...G.fill, ...G.qs]) {
    const no = !q.streets, x = (q.gx - G.gx0) * QCW + gap / 2, y = (q.gy - G.gy0) * QCH + gap / 2, av = !no && qAvail(q.id, m), au = !no && !!m.auto[q.id], cur = !no && MAP && MAP.id === q.id;
    g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.fillStyle = no ? "#264a2e" : "#17211b"; g.fillRect(x, y, cw, ch);
    if (no) for (let n = 0, h = 7 + Math.abs(q.gx * 31 + q.gy * 17); n < 26; n++) { h = h * 9301 % 233280 + 497; const tx = x + h / 233800 * cw; h = h * 9301 % 233280 + 497; g.fillStyle = n % 2 ? "#33663d" : "#1d3a24"; g.beginPath(); g.arc(tx, y + h / 233800 * ch, 3 + n % 3, 0, 6.29); g.fill(); }   // woods and meadows, so it does not look like a hole
    g.translate(x, y); g.scale(k, k); g.lineCap = "round"; g.lineJoin = "round"; if (town) land(q); g.strokeStyle = "#59606f";
    if (q.rd) for (const [cl, f] of q.rd) { g.lineWidth = STW[cl] * 1.3; g.beginPath(); for (let i = 0; i < f.length; i += 2) g.lineTo(f[i], f[i + 1]); g.stroke(); }
    else for (const [cl, , ids] of q.roads) { g.lineWidth = STW[cl] * 1.3; g.beginPath(); ids.forEach((i, n) => n ? g.lineTo(q.nodes[2 * i], q.nodes[2 * i + 1]) : g.moveTo(q.nodes[2 * i], q.nodes[2 * i + 1])); g.stroke(); }
    g.restore(); g.textAlign = "center";
    if (no) { { g.fillStyle = "rgba(8,10,20,.6)"; g.fillRect(x + 10, y + ch / 2 - 8, cw - 20, 16); g.font = "700 9px Barlow, sans-serif"; g.fillStyle = q.t === "voda" ? "#9cc8ee" : "#9fe0b3"; g.fillText(q.t === "voda" ? Tx("VODA") : q.t ? Tx("PARK") : Tx("PRIRODA"), x + cw / 2, y + ch / 2 + 3); } continue; }
    g.fillStyle = au ? "rgba(52,160,90,.35)" : av ? "rgba(241,196,83,.10)" : "rgba(4,6,12," + (town ? .5 : .72) + ")"; g.fillRect(x, y, cw, ch);
    g.strokeStyle = cur ? "#f1c453" : au ? "#7ed39a" : av ? "rgba(241,196,83,.75)" : "rgba(120,130,150,.35)"; g.lineWidth = cur ? 3 : 1.5; g.setLineDash(av && !au && !cur ? [4, 3] : []); g.strokeRect(x + 1, y + 1, cw - 2, ch - 2); g.setLineDash([]);
    g.fillStyle = "rgba(8,10,20,.8)"; g.fillRect(x + 6, y + QCH / 2 - 20, QCW - 16, 36);
    g.font = "800 16px Barlow Condensed, sans-serif"; g.fillStyle = av || au ? "#fff" : "#8f98ae"; g.fillText(String(qNum(q)), x + QCW / 2 - 2, y + QCH / 2 - 4);
    g.font = "700 9px Barlow, sans-serif"; g.fillStyle = au ? "#9fe0b3" : cur ? "#f1c453" : av ? "#ece6d6" : "#8f98ae"; g.fillText(au ? Tx("RADI SAM") : cur ? Tx("OVDE SI") : av ? "SLOBODAN" : Tx("ZAKLJUČAN"), x + QCW / 2 - 2, y + QCH / 2 + 10);
    g.font = "600 8px Barlow, sans-serif"; g.fillStyle = "#c9cfdb"; g.fillText(qStyle(q) === "stari" ? Tx("kuće · toplo") : Tx("zgrade · LED"), x + QCW / 2 - 2, y + QCH - 10);
    if (q.lm && q.lm.length) { g.fillStyle = "#f1c453"; g.font = "700 9px Barlow, sans-serif"; g.textAlign = "left"; g.fillText("★ " + q.lm.length, x + 5, y + 12); }
  }
  if (P && !P.ok) { $("qinfo").textContent = Tx`${cpName(P)}: ovaj deo grada još nije preuzet. Dodirni ga da se preuzme.`; return; }
  const na = Object.keys(m.auto).length;
  $("qinfo").textContent = (na ? Tx`Automatizovano ${na} od ${BQ.q.length} kvartova. Donose +${Object.values(m.auto).reduce((a, b) => a + Math.min(AUTO_MAX, b), 0)} $ svake zore. ` : "") + Tx`${qpName(QPART)}: ${G.qs.length} kvartova sa pravim ulicama. ★ = prava mesta (škola, crkva, pijaca...). ` + (G.qs.some(q => m.started.includes(q.id) || m.auto[q.id]) ? Tx("Kad osvetliš 90% ulica, automatizuj kvart i otvaraju se susedni.") : Tx("Dodirni kvart odakle krećeš."));
}
// ---------- Your own town: turn OpenStreetMap data (Overpass JSON, "out geom") into playable quarters, like Borča ----------
const CITY_V = 3;   // town data version: 2 = real building levels/colours, rows of houses kept together, more road types; 3 = pedestrian streets are streets, squares paved, no sidewalk lines. An older download is fetched again
const CITY = (() => {
  const QW = 620, QH = 1000, KQ = 3, STW_ = [16, 34, 38, 44], NX = 3, NY = 3, PAD = 70;
  const ROADC = {trunk:3, primary:3, primary_link:2, secondary:3, secondary_link:2, tertiary:2, tertiary_link:2, trunk_link:2, motorway:3, motorway_link:2, busway:1, pedestrian:1, residential:1, unclassified:1, living_street:1, road:1, service:0};
  const TY = {school:"skola", place_of_worship:"crkva", marketplace:"pijaca", library:"biblioteka", kindergarten:"vrtic", clinic:"dom zdravlja", doctors:"dom zdravlja", police:"policija"};
  const DEF = {skola:"Škola", crkva:"Crkva", pijaca:"Pijaca", biblioteka:"Biblioteka", vrtic:"Vrtić", "dom zdravlja":"Dom zdravlja", policija:"Policija"};
  const CYR = "абвгдђежзијклљмнњопрстћуфхцчџшАБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ", LAT = "a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š A B V G D Đ E Ž Z I J K L Lj M N Nj O P R S T Ć U F H C Č Dž Š".split(" ");
  const lat_ = s => [...(s || "")].map(ch => { const i = CYR.indexOf(ch); return i < 0 ? ch : LAT[i]; }).join("").replace(/[„”"]/g, "");
  const hyp = Math.hypot, dist2 = (p, q) => hyp(p[0] - q[0], p[1] - q[1]);
  const BW = NX * QW / KQ, BH = NY * QH / KQ;   // one part (3×3 quarters) in metres
  function bbox(lat, lon, bi = 0, bj = 0) {   // the area the game asks for: one part of the town, plus a margin
    const K = Math.cos(lat * Math.PI / 180) * 111320, hw = BW / 2 + PAD, hh = BH / 2 + PAD, cy = bj * BH, cx = bi * BW;
    return [lat - (cy + hh) / 110540, lon + (cx - hw) / K, lat - (cy - hh) / 110540, lon + (cx + hw) / K];
  }
  function placesQ(lat, lon) {   // named parts of the town (suburbs, neighbourhoods) around the middle
    const K = Math.cos(lat * Math.PI / 180) * 111320, w = BW * 2.5, h = BH * 2.5;
    return `node["place"~"^(city|town|suburb|quarter|neighbourhood|village)$"](${[lat - h / 110540, lon - w / K, lat + h / 110540, lon + w / K].map(v => v.toFixed(6)).join(",")});`;
  }
  // The parts of the town: every block with a named neighbourhood in it, filled up to a full rectangle (no holes), at most 5×5 blocks (225 quarters). A town has at least 3×3 parts, a village one.
  function parts(els, lat, lon, city) {
    const K = Math.cos(lat * Math.PI / 180) * 111320, pl = [];
    for (const e of els) { const t = e.tags || {}; if (e.type !== "node" || !t.place || !t.name) continue; const x = (e.lon - lon) * K, y = (lat - e.lat) * 110540; pl.push({n:lat_(t.name).slice(0, 28), k:t.place, x, y, bi:Math.round(x / BW), bj:Math.round(y / BH)}); }
    const inn = p => Math.abs(p.bi) <= 2 && Math.abs(p.bj) <= 2, sub = pl.filter(p => /^(suburb|quarter|neighbourhood)$/.test(p.k)), big = sub.length || pl.some(p => /^(city|town)$/.test(p.k)) ? 1 : 0;
    const xs = sub.filter(inn).map(p => p.bi), ys = sub.filter(inn).map(p => p.bj), i0 = Math.min(-big, ...xs), i1 = Math.max(big, ...xs), j0 = Math.min(-big, ...ys), j1 = Math.max(big, ...ys);
    const out = [], dirs = {"0,0":"Centar", "0,-1":"Sever", "0,1":"Jug", "-1,0":"Zapad", "1,0":"Istok", "-1,-1":"Severozapad", "1,-1":"Severoistok", "-1,1":"Jugozapad", "1,1":"Jugoistok"};
    for (let bj = j0; bj <= j1; bj++) for (let bi = i0; bi <= i1; bi++) {
      const d = p => hyp(p.x - bi * BW, p.y - bj * BH) + (p.k === "neighbourhood" ? 600 : p.k === "quarter" ? 250 : 0), here = sub.filter(p => p.bi === bi && p.bj === bj).sort((a, b) => d(a) - d(b))[0], near = here || sub.filter(p => d(p) < 1500).sort((a, b) => d(a) - d(b))[0];
      out.push({k:bi || bj ? `my:${bi},${bj}` : "my", bi, bj, name:near ? near.n : "", dir:near ? "" : dirs[Math.sign(bi) + "," + Math.sign(bj)]});
    }
    const cnt = {}, no = {}; for (const p of out) { const n = p.name || p.dir; cnt[n] = (cnt[n] || 0) + 1; }
    for (const p of out) { const n = p.name || p.dir; if (cnt[n] > 1) p.no = no[n] = (no[n] || 0) + 1; }   // the same name on several blocks: Centar 1, Centar 2, like in Borča
    return out;
  }
  function query(lat, lon, bi = 0, bj = 0, places = !bi && !bj) {
    const b = bbox(lat, lon, bi, bj).map(v => v.toFixed(6)).join(",");
    return `[out:json][timeout:40];(way["highway"](${b});way["building"](${b});way["leisure"~"^(park|pitch|playground|garden)$"](${b});way["landuse"~"^(grass|meadow|park|cemetery|recreation_ground|village_green)$"](${b});way["natural"="water"](${b});way["waterway"](${b});node["amenity"~"^(school|place_of_worship|marketplace|library|kindergarten|clinic|doctors|police)$"](${b});way["amenity"~"^(school|place_of_worship|marketplace|library|kindergarten|clinic|doctors|police)$"](${b});${places ? placesQ(lat, lon) : ""});out geom;`;
  }
  function inPoly(x, y, P) { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; }
  function dseg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return [hyp(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy), t]; }
  function rectD(r, a, b) { const [x, y, w, h] = r, n = Math.max(1, Math.floor(dist2(a, b) / 5)); let best = 1e9; for (let k = 0; k <= n; k++) { const px = a[0] + (b[0] - a[0]) * k / n, py = a[1] + (b[1] - a[1]) * k / n, dx = Math.max(x - px, 0, px - (x + w)), dy = Math.max(y - py, 0, py - (y + h)); best = Math.min(best, hyp(dx, dy)); } return best; }
  const areaF = f => { let a = 0; const n = f.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += f[2 * i] * f[2 * j + 1] - f[2 * j] * f[2 * i + 1]; } return Math.abs(a) / 2; };
  let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Returns {q, fill}: playable quarters (the caller numbers them) and the places without enough streets. Together they always cover all 9 places of the part.
  function build(els, lat0, lon0, gxBase, bi = 0, bj = 0) {
    const K = Math.cos(lat0 * Math.PI / 180) * 111320, P = (lat, lon) => [Math.round((lon - lon0) * K), Math.round((lat0 - lat) * 110540)];
    const NODE = new Map(), roads = [], foot = [], bldg = [], green = [], water = [], lms = [];
    for (const e of els) if (e.type === "way" && e.geometry && e.nodes) e.nodes.forEach((id, i) => { const g = e.geometry[i]; if (g) NODE.set(id, P(g.lat, g.lon)); });
    for (const e of els) {
      const t = e.tags || {};
      if (t.amenity && TY[t.amenity]) { const pts = e.type === "node" ? [P(e.lat, e.lon)] : (e.geometry || []).filter(Boolean).map(g => P(g.lat, g.lon)); if (pts.length) { const ty = TY[t.amenity]; lms.push([ty, lat_(t.name) || DEF[ty], pts]); } }
      if (e.type !== "way" || !e.geometry || e.geometry.length < 2) continue;
      const pts = e.geometry.filter(Boolean).map(g => P(g.lat, g.lon)), h = t.highway;
      if (h === "pedestrian" && t.area === "yes") { green.push([2, pts]); continue; }   // a paved square (Leicester Square): drawn as pavement
      if (h in ROADC) { if (h === "service" && (t.service === "parking_aisle" || t.service === "driveway")) continue; roads.push([ROADC[h], lat_(t.name || ""), e.nodes.filter(id => NODE.has(id))]); }
      else if (h === "footway" || h === "path" || h === "steps") { if (!["sidewalk", "crossing", "traffic_island"].includes(t.footway)) foot.push({pts, ids:h === "steps" ? null : e.nodes.filter(id => NODE.has(id))}); }   // big cities map every sidewalk as its own line: those only made dashed clutter beside the streets
      else if (t.building) {
        let p = pts; if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p = p.slice(0, -1);
        const out = [p[0]]; for (const q of p.slice(1)) if (Math.abs(q[0] - out[out.length - 1][0]) + Math.abs(q[1] - out[out.length - 1][1]) >= 2) out.push(q);
        if (out.length >= 3) { const ar = areaF(out.flat()); const kind = ["school", "kindergarten", "townhall", "library", "place_of_worship", "post_office"].includes(t.amenity) || ["school", "church", "public", "commercial", "retail", "apartments"].includes(t.building) || +t["building:levels"] >= 4 ? 2 : (["garage", "garages", "shed", "roof", "hut"].includes(t.building) || ar < 35 ? 0 : 1);
          const lv = Math.round(Math.min(30, +t["building:levels"] || parseFloat(t.height) / 3.2 || 0)) || 0, col = /^#[0-9a-f]{6}$/i.test(t["roof:colour"] || "") ? t["roof:colour"] : /^#[0-9a-f]{6}$/i.test(t["building:colour"] || "") ? t["building:colour"] : "";
          bldg.push([kind, out, lv, col]); }
      }
      else if (["park", "pitch", "playground", "garden"].includes(t.leisure) || ["grass", "meadow", "park", "cemetery", "recreation_ground", "village_green"].includes(t.landuse)) green.push([t.leisure === "pitch" ? 1 : 0, pts]);
      else if (t.waterway || t.natural === "water") water.push(pts);
    }
    const ww = QW / KQ, wh = QH / KQ, ox = (bi - .5) * BW, oy = (bj - .5) * BH, OUT = [], FILL = [], part = bi || bj ? `my:${bi},${bj}` : "my";
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x0 = ox + i * ww, y0 = oy + j * wh, L = p => [Math.round((p[0] - x0) * KQ * 10) / 10, Math.round((p[1] - y0) * KQ * 10) / 10];
      const M = 140, inwin = (p, m = M) => p[0] >= -m && p[0] <= QW + m && p[1] >= -m && p[1] <= QH + m;
      const used = new Map(), NO = [], ni = k => { if (!used.has(k)) { used.set(k, NO.length); NO.push(L(NODE.get(k))); } return used.get(k); };
      const R = [], names = new Map();
      const addRoad = (cl, name, ids) => {
        let seg = [];   // keep every piece whose line crosses the window, even when both its ends are outside (a long straight street with few nodes)
        const cross = (p, q) => { if (inwin(p) || inwin(q)) return true; const x0 = -M, y0 = -M, x1 = QW + M, y1 = QH + M; if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1 || Math.max(p[1], q[1]) < y0 || Math.min(p[1], q[1]) > y1) return false;
          for (let k = 1; k < 40; k++) if (inwin([p[0] + (q[0] - p[0]) * k / 40, p[1] + (q[1] - p[1]) * k / 40])) return true; return false; };
        for (let n = 1; n < ids.length; n++) {
          if (cross(L(NODE.get(ids[n - 1])), L(NODE.get(ids[n])))) { if (!seg.length) seg.push(ids[n - 1]); seg.push(ids[n]); }
          else if (seg.length) { R.push([cl, name, seg.map(ni)]); seg = []; }
        }
        if (seg.length >= 2) R.push([cl, name, seg.map(ni)]);
      };
      for (const rd of roads) addRoad(...rd);
      const lenIn = ids => { let l = 0; for (let n = 1; n < ids.length; n++) { const p = NO[ids[n - 1]], q = NO[ids[n]], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (mx >= 0 && mx <= QW && my >= 0 && my <= QH) l += dist2(p, q); } return l; };
      const total = () => R.reduce((a, [cl, , ids]) => a + (cl >= 1 ? lenIn(ids) : 0), 0);
      // few streets (a park, a river bank, the edge of the town): the lanes and then the longest walking paths become lit streets, so the town has no hole there
      if (total() < 2200) for (const e of R.filter(e => !e[0]).map(e => [lenIn(e[2]), e]).sort((a, b) => b[0] - a[0])) { if (e[0] < 60 || total() >= 2600) break; e[1][0] = 1; }
      if (total() < 2200) {
        const cand = foot.filter(f => f.ids && f.ids.length > 1).map(f => { const p = f.ids.map(id => L(NODE.get(id))); let l = 0; for (let n = 1; n < p.length; n++) { const mx = (p[n][0] + p[n - 1][0]) / 2, my = (p[n][1] + p[n - 1][1]) / 2; if (mx >= 0 && mx <= QW && my >= 0 && my <= QH) l += dist2(p[n], p[n - 1]); } return {f, p, l}; }).filter(c => c.l > 90).sort((a, b) => b.l - a.l);
        const on = []; for (const [cl, , ids] of R) if (cl >= 1) for (let n = 1; n < ids.length; n++) on.push([NO[ids[n - 1]], NO[ids[n]]]);
        for (const c of cand) {
          if (total() >= 2600) break;
          let far = 0, all = 0; for (let n = 1; n < c.p.length; n++) for (let t = 0; t <= 1; t += .25) { const s = [c.p[n - 1][0] + (c.p[n][0] - c.p[n - 1][0]) * t, c.p[n - 1][1] + (c.p[n][1] - c.p[n - 1][1]) * t]; all++; if (!on.some(([a, b]) => dseg(s, a, b)[0] < 44)) far++; }
          if (far < all * .7) continue;   // runs along a street that is already there
          addRoad(1, "", c.f.ids); for (let n = 1; n < c.p.length; n++) on.push([c.p[n - 1], c.p[n]]);
        }
      }
      const gr = green.map(([t, p]) => [t, p.map(L)]).filter(([, p]) => p.some(q => inwin(q, 20))).map(([t, p]) => [t, p.flat()]);
      const wa = water.map(p => p.map(L)).filter(p => p.some(q => inwin(q))).map(p => p.flat());
      const filler = () => FILL.push({gx:gxBase + bi * NX + i, gy:bj * NY + j, part, t:wa.length ? "voda" : gr.some(g => g[0] !== 2) ? "park" : "", rd:R.map(([cl, , ids]) => [cl, ids.flatMap(k => NO[k].map(Math.round))]), green:gr, water:wa});
      let inner = 0;
      for (const [cl, name, ids] of R) for (let n = 1; n < ids.length; n++) { const p = NO[ids[n - 1]], q = NO[ids[n]], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (mx >= 0 && mx <= QW && my >= 0 && my <= QH && cl >= 1) { inner += dist2(p, q); if (name) names.set(name, (names.get(name) || 0) + dist2(p, q)); } }
      if (inner < 1200) { filler(); continue; }   // really nothing to light here: drawn as the river or park it is
      const segs = []; for (const [cl, , ids] of R) for (let n = 1; n < ids.length; n++) segs.push([NO[ids[n - 1]], NO[ids[n]], STW_[cl] / 2 + 3, cl]);
      const clash = pts => {
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bx0 = Math.min(...xs) - 30, bx1 = Math.max(...xs) + 30, by0 = Math.min(...ys) - 30, by1 = Math.max(...ys) + 30;
        const near = segs.filter(s => !(Math.max(s[0][0], s[1][0]) < bx0 || Math.min(s[0][0], s[1][0]) > bx1 || Math.max(s[0][1], s[1][1]) < by0 || Math.min(s[0][1], s[1][1]) > by1));
        if (!near.length) return false;
        const samp = []; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length], n = Math.max(1, Math.floor(dist2(p, q) / 4)); for (let t = 0; t < n; t++) samp.push([p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n]); }
        for (const [a, b, w] of near) { for (const p of samp) if (dseg(p, a, b)[0] < w) return true; const n = Math.max(1, Math.floor(dist2(a, b) / 6)); for (let t = 0; t <= n; t++) if (inPoly(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, pts)) return true; }
        return false;
      };
      let bl = [];
      const push = pts => {   // a building that touches the drawn street (wider than the real one): only its corners at the street move back, so a row of houses stays a row instead of shrinking into separate boxes
        const q = pts.map(p => p.slice());
        for (let it = 0; it < 3; it++) for (const p of q) for (const [a, b, w] of segs) { const [d, t] = dseg(p, a, b); if (d >= w + .5) continue; const nx = a[0] + (b[0] - a[0]) * t, ny = a[1] + (b[1] - a[1]) * t, l = hyp(p[0] - nx, p[1] - ny); if (l < .01) continue; p[0] = nx + (p[0] - nx) / l * (w + .6); p[1] = ny + (p[1] - ny) / l * (w + .6); }
        return areaF(q.flat()) > areaF(pts.flat()) * .45 ? q.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) : null; };
      for (const [kind, pts0, lv, col] of bldg) {
        const pts = pts0.map(L), gx = pts.reduce((a, p) => a + p[0], 0) / pts.length, gy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        if (!inwin([gx, gy], 30)) continue;
        const ex = lv || col ? [lv || 0, col || ""] : [], pq = push(pts);
        if (pq && !clash(pq)) { bl.push([kind, pq.flat(), ...ex]); continue; }
        for (const f of [1, .85, .72, .6]) { const q = (pq || pts).map(p => [Math.round((gx + (p[0] - gx) * f) * 10) / 10, Math.round((gy + (p[1] - gy) * f) * 10) / 10]); if (!clash(q)) { bl.push([kind, q.flat(), ...ex]); break; } }
      }
      if (bl.filter(([k, f]) => { let x = 0, y = 0; for (let n = 0; n < f.length; n += 2) { x += f[n]; y += f[n + 1]; } x /= f.length / 2; y /= f.length / 2; return k >= 1 && areaF(f) >= 150 && x > 8 && x < QW - 8 && y > 8 && y < QH - 8; }).length < 5) { filler(); continue; }   // nobody lives here (middle of a river, a big park): no one would pay for light
      const fo = foot.map(f => f.pts.map(L)).filter(p => p.some(q => inwin(q))).map(p => p.flat());
      const lm = [];
      for (const [typ, name, p0] of lms) { const pts = p0.map(L), gx = Math.round(pts.reduce((a, p) => a + p[0], 0) / pts.length), gy = Math.round(pts.reduce((a, p) => a + p[1], 0) / pts.length); if (gx > 30 && gx < QW - 30 && gy > 60 && gy < QH - 40 && !lm.some(l => l[1] === name)) lm.push([typ, name, gx, gy, pts.length > 2 ? pts.flat() : []]); }
      // depot, generator, kiosk, bus stop, parked cars (same rules as Borča)
      const main = segs.filter(s => s[3] >= 1);
      if (!main.length) { filler(); continue; }
      const lmr = lmRects(lm), lotQ = {nodes:NO.flat(), roads:R, bldg:bl, green:gr}, place = (w, h, prefer, avoid) => findLot(lotQ, w, h, prefer, avoid);
      const dep = place(66, 112, [QW - 60, 160], lmr); if (!dep) { filler(); continue; }
      const gen = place(50, 112, [60, 160], [dep, ...lmr]); if (!gen) { filler(); continue; }
      const c = [dep[0] + dep[2] / 2, dep[1] + dep[3] / 2]; let bp = null;
      for (const [a, b] of main) { const [d, t] = dseg(c, a, b); if (!bp || d < bp[0]) bp = [d, [Math.round((a[0] + (b[0] - a[0]) * t) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * t) * 10) / 10], Math.atan2(b[1] - a[1], b[0] - a[0])]; }
      const sideSpot = (cands, avoid) => {
        for (const [a, b, , cl] of cands) {
          const Ln = dist2(a, b); if (Ln < 60) continue; const ux = (b[0] - a[0]) / Ln, uy = (b[1] - a[1]) / Ln;
          for (const t of [.5, .35, .65, .2, .8]) for (const sd of [1, -1]) {
            const off = STW_[cl] / 2 + 22, x = a[0] + ux * Ln * t - uy * off * sd, y = a[1] + uy * Ln * t + ux * off * sd;
            if (!(x > 40 && x < QW - 40 && y > 90 && y < QH - 60)) continue;
            const r = [x - 13, y - 11, 26, 22];
            if (segs.some(([a2, b2, , c2]) => rectD(r, a2, b2) < STW_[c2] / 2 + 1)) continue;
            if (avoid.some(o => hyp(x - o[0], y - o[1]) < 120)) continue;
            if ([dep, gen, ...lmr].some(o => !(r[0] + r[2] < o[0] || r[0] > o[0] + o[2] || r[1] + r[3] < o[1] || r[1] > o[1] + o[3]))) continue;
            return [Math.round(x), Math.round(y)];
          }
        }
        return null;
      };
      const bus = sideSpot(main.slice().sort((s, t) => (t[3] - s[3]) || (dist2(t[0], t[1]) - dist2(s[0], s[1]))), []);
      const kiosk = sideSpot(main.slice().sort((s, t) => hyp((s[0][0] + s[1][0]) / 2 - QW / 2, (s[0][1] + s[1][1]) / 2 - QH * .4) - hyp((t[0][0] + t[1][0]) / 2 - QW / 2, (t[0][1] + t[1][1]) / 2 - QH * .4)), bus ? [bus] : []);
      seed = 7 + i * 31 + j * 17;
      const cars = [], cols = ["#8a2f2f", "#2f5a8a", "#c9c9c9", "#3d7a4a", "#b88a2f", "#5a3d7a"], cand = main.filter(s => s[3] === 1 && dist2(s[0], s[1]) > 70).sort(() => rand() - .5);
      for (const [a, b, , cl] of cand) {
        if (cars.length >= 6) break;
        const Ln = dist2(a, b), ux = (b[0] - a[0]) / Ln, uy = (b[1] - a[1]) / Ln, t = .3 + rand() * .4, sd = rand() < .5 ? 1 : -1, off = STW_[cl] / 2 - 7, x = a[0] + ux * Ln * t - uy * off * sd, y = a[1] + uy * Ln * t + ux * off * sd;
        if (!(x > 30 && x < QW - 30 && y > 90 && y < QH - 40) || cars.some(c2 => hyp(x - c2[0], y - c2[1]) < 90)) continue;
        cars.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(Math.atan2(uy, ux) * 1000) / 1000, cols[cars.length]]);
      }
      const clear = [dep, gen, ...[kiosk, bus].filter(Boolean).map(s => [s[0] - 18, s[1] - 16, 36, 30])];
      bl = bl.filter(b => !clear.some(r => rectHitsPoly(r, b[1], 5)));
      const top = [...names.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]);
      OUT.push({v:CITY_V, id:-1, gx:gxBase + bi * NX + i, gy:bj * NY + j, part, lm, name:"", streets:top.length ? top : ["ulice bez imena"], nodes:NO.flat(), roads:R, bldg:bl, green:gr, water:wa, foot:fo, border:[], depot:dep, gen, depotPt:bp[1], depotAng:Math.round(bp[2] * 1000) / 1000, spots:[kiosk, bus], cars});
    }
    return {q:OUT, fill:FILL};
  }
  return {query, build, bbox, parts, lat_};
})();

// ---------- Daily tasks and the gift for every day in a row (one set for all quarters and towns, by the phone's calendar) ----------
// Three tasks a day, the reward lands in the quarter you play when a task is done. The gift grows each day in a row, up to day 7.
const DAILY_KEY = "lightThemUp.daily";
const DAILY_T = {
  fix:    {n:[6, 10], r:100, t:n => Tx`Popravi ili zameni sijalicu na lampama: ${n}`},
  scare:  {n:[3, 6],  r:90,  t:n => Tx`Oteraj huligane: ${n}`},
  thief:  {n:[2, 3],  r:90,  t:n => Tx`Uhvati lopove: ${n}`},
  night:  {n:[2, 3],  r:80,  t:n => Tx`Dočekaj zoru: ${n} puta`},
  install:{n:[3, 5],  r:80,  t:n => Tx`Postavi nove lampe: ${n}`},
  order:  {n:[2, 4],  r:100, t:n => Tx`Završi narudžbine: ${n}`},
  mission:{n:[1, 2],  r:110, t:n => Tx`Ispuni noćne misije: ${n}`},
};
const giftFor = streak => 30 + 20 * Math.min(7, streak);   // day 1: 50 $, day 7 and later: 170 $
const dayStr = (d = new Date()) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
function dailyGet() {
  let d = null; try { d = JSON.parse(localStorage.getItem(DAILY_KEY) || "null"); } catch (e) {}
  if (!d || typeof d !== "object" || !Array.isArray(d.tasks)) d = {day:"", tasks:[], streak:0, last:"", seen:true};
  if (d.day !== dayStr()) {   // a new day: three new tasks (different kinds)
    const kinds = Object.keys(DAILY_T).sort(() => Math.random() - .5).slice(0, 3);
    d.day = dayStr(); d.seen = false;
    d.tasks = kinds.map(k => { const T = DAILY_T[k], n = T.n[0] + Math.floor(Math.random() * (T.n[1] - T.n[0] + 1)); return {k, n, p:0, r:Math.round(T.r * (.8 + .2 * n / T.n[1]) / 10) * 10, done:false}; });
  }
  return d;
}
function dailySet(d) { try { localStorage.setItem(DAILY_KEY, JSON.stringify(d)); } catch (e) {} }
function dailyInc(k, amt = 1) {
  if (!S.started) return; ugInc(k, amt);
  const d = dailyGet(); let won = null;
  for (const t of d.tasks) if (t.k === k && !t.done) { t.p = Math.min(t.n, t.p + amt); if (t.p >= t.n) { t.done = true; won = t; } }
  dailySet(d);
  if (won) {
    S.money += won.r; S.led.bounty += won.r; SFX.win(); d.seen = false; dailySet(d); recSet(r => { r.tasks = (r.tasks || 0) + 1; });
    const all = d.tasks.every(t => t.done);
    banner(Tx("Dnevni zadatak ispunjen!"), Tx`${DAILY_T[won.k].t(won.n)} · +${won.r} $.` + (all ? " " + Tx("Sva tri zadatka za danas su gotova. Novi stižu sutra.") : ""));
  }
  goalsDot();
}
// the gift: once a day, the first time the game runs (not during the tutorial)
function dailyGift() {
  const d = dailyGet(), today = dayStr();
  if (d.last === today) { dailySet(d); return; }
  const y = new Date(); y.setDate(y.getDate() - 1);
  d.streak = d.last === dayStr(y) ? (d.streak || 0) + 1 : 1; d.last = today; d.seen = false;
  const g = giftFor(d.streak); dailySet(d);
  S.money += g; S.led.bounty += g; SFX.coin();
  banner(d.streak > 1 ? Tx`Dan ${d.streak} zaredom!` : Tx("Dnevni poklon"), Tx`Poklon +${g} $. Dođi i sutra, poklon raste do 7. dana. Dnevni zadaci su pod dugmetom sa peharom.`);
  recSet(r => { r.streak = Math.max(r.streak || 0, d.streak); });
  goalsDot(); save();
}
let dailyT = 2;
function dailyTick(dt) {   // checks the calendar now and then, so playing past midnight also gives new tasks and the gift
  if (!S.started || S.paused || tut) return;
  dailyT -= dt; if (dailyT > 0) return; dailyT = 20;
  dailyGift();
}
// ---------- Goals panel (trophy button): daily tasks, and more tabs later ----------
const GOAL_TABS = [{id:"daily", name:Tx("Zadaci"), draw:drawDaily}, {id:"lv", name:Tx("Nivoi"), draw:drawLevels}, {id:"md", name:Tx("Medalje"), draw:drawMedals}, {id:"lk", name:Tx("Ukrasi"), draw:drawLooks}, {id:"col", name:Tx("Kolekcija"), draw:drawColl}, {id:"ct", name:Tx("Gradovi"), draw:drawCities}];
let glTab = "daily", glWasPaused = false;
function goalsOpen(tab) {
  if (tab) glTab = tab; glWasPaused = S.paused; S.paused = true; setPauseLabel();
  $("goals").hidden = false; goalsDraw();
  const d = dailyGet(); d.seen = true; dailySet(d); goalsDot();
}
function goalsClose() { $("goals").hidden = true; S.paused = glWasPaused; setPauseLabel(); }
function goalsDraw() {
  const tabs = $("glTabs"); tabs.innerHTML = "";
  if (GOAL_TABS.length > 1) for (const t of GOAL_TABS) { const b = document.createElement("button"); b.type = "button"; b.textContent = t.name; b.setAttribute("aria-pressed", String(t.id === glTab)); b.onclick = () => { glTab = t.id; goalsDraw(); }; tabs.appendChild(b); }
  else tabs.innerHTML = `<b>${GOAL_TABS[0].name}</b>`;
  const T = GOAL_TABS.find(t => t.id === glTab) || GOAL_TABS[0];
  $("glBody").innerHTML = T.draw();
}
function drawDaily() {
  const d = dailyGet(); dailySet(d);
  const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), left = Math.max(0, mid - now) / 60000, h = Math.floor(left / 60), mi = Math.floor(left % 60);
  const st = d.last === d.day ? d.streak || 1 : 0;
  return drawUg() + `<b class="nar-h">${Tx("Dnevni zadaci")}</b>` + (st ? `<div class="gl-gift"><span>${Tx`Dan ${st} zaredom`}</span><small>${Tx`Sutra poklon +${giftFor(st + 1)} $`}</small></div>` : "") +
    d.tasks.map(t => `<div class="gl-task${t.done ? " done" : ""}"><div class="gl-tt"><span>${DAILY_T[t.k].t(t.n)}</span><b>+${t.r} $</b></div><div class="gl-bar"><em style="width:${Math.round(t.p / t.n * 100)}%"></em></div><small>${t.done ? Tx("Gotovo, nagrada je isplaćena") : t.p + " / " + t.n}</small></div>`).join("") +
    `<p class="gl-note">${Tx`Novi zadaci za ${h} h ${mi} min.`} ${Tx("Zadaci važe u svim kvartovima i gradovima, a nagrada ide u kvart u kom igraš.")}</p>`;
}
function goalsDot() { const d = dailyGet(); $("btnGoals").classList.toggle("has", !d.seen || !achGet().seen); }
$("btnGoals").onclick = () => { SFX.click(); goalsOpen(); };
$("glClose").onclick = goalsClose;
$("goals").addEventListener("click", e => { if (e.target === $("goals")) goalsClose(); });
goalsDot();
// ---------- Levels: the invented quarter first, then real quarters (Borča, your own town), each one harder ----------
// Level = 1 + the invented quarter fully lit (with the old quarter) + every automated real quarter.
// Reaching a level puts a bonus in the bank, which you take into the next quarter you start.
const LV_KEY = "lightThemUp.levels", LV_LOCK = {borca:false, city:false};   // locks: Borko decides (off for now)
function lvGet() {
  let d = null; try { d = JSON.parse(localStorage.getItem(LV_KEY) || "null"); } catch (e) {}
  d = Object.assign({inv:false}, d && typeof d === "object" ? d : {});
  if (!d.inv) { const g = invGoal(true); if (g >= 3) { d.inv = true; try { localStorage.setItem(LV_KEY, JSON.stringify(d)); } catch (e) {} } }   // older games that already finished it
  return d;
}
function invGoal(saved) {   // how far the invented quarter got: 0 light it, 1 buy the old quarter, 2 light it all, 3 done
  if (!MAP && !saved) return S.goal || 0;
  try { const d = JSON.parse(localStorage.getItem("lightThemUp.save.v2") || "null"); return d && d.S ? d.S.goal || 0 : 0; } catch (e) { return 0; }
}
const lvNum = () => { const L = lvGet(); return 1 + (L.inv ? 1 : 0) + Object.keys(L.iz || {}).length + Object.keys(meta().auto).filter(k => !IZ.some(q => q.id === +k)).length; };
const lvBonus = n => 100 + 50 * Math.min(10, n - 2);   // level 2: 100 $, then +50 $ per level
const lvOpen = k => !LV_LOCK[k] || lvGet().inv;
// ---------- Invented quarters 2 and 3 ----------
const izName = q => !q ? "" : q.style === "ind" ? Tx("Industrijska zona uz reku") : q.style === "sea" ? Tx("Grad na moru") : Tx("Novo naselje sa soliterima");
const izSub = q => q.style === "ind" ? Tx("Hale, magacini i mračne ulice uz reku. Banda je jača, a stanari plaćaju manje.") : q.style === "sea" ? Tx("Novi svet: kamene kuće, hoteli na obali i luka. Svoje firme, stanari plaćaju najviše, a banda je najjača.") : Tx("Visoki soliteri i široki bulevari. Više stanara, ali i više lopova.");
const izIntro = () => Tx`Kvart ${MAP.num}: ${izName(MAP)}.` + " " + izSub(MAP) + " " + Tx("Cilj: osvetli 90% ulica.");
const izOpen = i => IZ[i] && IZ[i].style === "sea" ? PRES.n >= 1 : i === 0 ? lvGet().inv : !!(lvGet().iz || {})[IZ[i - 1].id];   // the new world opens with the first prestige
function izDone() {   // invented quarter 2 or 3 reached 90%: a level, and the next one opens
  const L = lvGet(); L.iz = L.iz || {}; const first = !L.iz[MAP.id]; L.iz[MAP.id] = true; try { localStorage.setItem(LV_KEY, JSON.stringify(L)); } catch (e) {}
  const nx = IZ.find(q => q.num === MAP.num + 1 && q.style !== "sea"), ln = first ? " " + lvUp() : "";
  banner(Tx("Kvart je rešen!"), Tx`Bonus +150 $.` + ln + " " + (nx ? Tx`Otključan je kvart ${nx.num}: ${izName(nx)}. Pod peharom, u Nivoima.` : Tx("Sledeći izazov: Borča i tvoj grad, pod peharom u Nivoima.")));
  if (first) setTimeout(() => goalsOpen("lv"), 4500);
}
function lvUp() {   // called right after a level is reached; returns the line for the banner
  const n = lvNum(), b = lvBonus(n), m = meta(); m.bank = (m.bank || 0) + b; metaSave(m);
  recSet(r => { r.level = Math.max(r.level || 1, n); });
  return Tx`Nivo ${n}! Sledeći kvart počinješ sa +${b} $.`;
}
function drawLevels() {
  const L = lvGet(), n = lvNum(), m = meta(), g = invGoal(), here = k => k === "inv" ? !MAP : k.startsWith("iz") ? IZM && MAP === IZ[+k.slice(2)] : k === "my" ? isMy(MAP) : MAP && !IZM && !isMy(MAP);
  const bq = BQ0.q.length, ba = Object.keys(m.auto).filter(k => BQ.q[k] && !isMy(BQ.q[k])).length;
  const myq = cityTotal(), ma = Object.keys(m.auto).filter(k => BQ.q[k] && isMy(BQ.q[k])).length;
  const stage = [Tx("Osvetli kvart do 100%"), Tx("Kupi stari kvart u Prodavnici"), Tx("Osvetli i stari kvart do 100%"), Tx("Ceo kvart zasijao")][Math.min(3, g)];
  const card = (k, num, title, sub, pct, done, btn, lock) => `<div class="gl-task lv${done ? " done" : ""}${lock ? " lock" : ""}"><div class="gl-tt"><span><em class="lv-n">${num}</em>${title}</span>${here(k) ? `<b class="lv-here">${Tx("Ovde si")}</b>` : ""}</div>` +
    `<div class="gl-bar"><em style="width:${Math.round(pct * 100)}%"></em></div><small>${sub}</small>${btn && !here(k) && !lock ? `<button class="ghost lv-go" type="button" data-go="${k}">${btn}</button>` : ""}</div>`;
  const pr = presReady(), pn = PRES.n, pg = presGain(), done = MAP ? S.goal >= 1 && !S.auto : S.goal >= 3;
  const presCard = `<div class="gl-task lv pres${pr ? " ready" : ""}"><div class="gl-tt"><span><em class="lv-n">★${PRES.pts}</em>${Tx("Prestiž")}</span>${PRES.pts ? `<b class="lv-here">+${presPct()}%</b>` : ""}</div>` +
    `<small>${pr ? Tx`Kvart je sređen! Kreni ispočetka i dobij ${pg} zvezda prestiža: stanari zauvek plaćaju +${presPct(PRES.pts + pg)}% i imaš +${(pn + 1) * 50} $ na početku.` : MAP && S.auto ? Tx("Ovaj kvart radi sam. Prestiž se uzima u kvartu koji igraš.") : done ? Tx("Zaradi još malo za prvu zvezdu prestiža.") : MAP ? Tx`Kad osvetliš 90% ovog kvarta (sad ${Math.floor(S.cover * 100)}%), možeš da kreneš ispočetka sa trajnim bonusom.` : Tx("Kad osvetliš ceo izmišljeni kvart sa starim kvartom, možeš da kreneš ispočetka sa trajnim bonusom.")}</small>` +
    `<small>${Tx`Zarađeno u ovoj igri: ${fmtK(Math.round(S.earn || 0))} $ = ${pg} zvezda. Sledeća zvezda na ${fmtK(presNextAt())} $. Svaka zvezda: +2% zauvek.`}</small>` +
    (pr ? `<button class="ghost pres-go" type="button">${Tx`Kreni ispočetka (+${pg} ★)`}</button>` : "") + `</div>`;
  return presCard + `<div class="gl-gift"><span>${Tx`Nivo ${n}`}</span><small>${L.inv ? Tx("Svaki sledeći kvart je teži, a donosi više.") : Tx("Osvetli ceo izmišljeni kvart da pređeš na nivo 2.")}</small></div>` +
    card("inv", "1", Tx("Izmišljeni kvart"), L.inv ? Tx("Gotovo! Ceo kvart zasijao.") : stage, L.inv ? 1 : g / 3, L.inv, Tx("Igraj ovde"), false) +
    IZ.map((q, i) => { const open = izOpen(i), done = !!(L.iz || {})[q.id];
      if (q.style === "sea") return "";
      return card("iz" + i, String(q.num), izName(q), done ? Tx("Gotovo! Kvart je rešen.") : open ? izSub(q) : i ? Tx`Zaključano: prvo osvetli 90% kvarta ${IZ[i - 1].num}.` : Tx("Zaključano: prvo osvetli ceo izmišljeni kvart."), done ? 1 : 0, done, Tx("Igraj ovde"), !open); }).join("") +
    card("borca", "4+", Tx("Borča, prave ulice"), lvOpen("borca") ? Tx`Automatizovano kvartova: ${ba} od ${bq}. Kad kvart zasija, automatizuj ga u Prodavnici i otvara se susedni, teži.` : Tx("Zaključano: prvo osvetli ceo izmišljeni kvart."), ba / bq, ba >= bq, Tx("Izaberi kvart"), !lvOpen("borca")) +
    card("my", "★", Tx("Tvoj grad"), !lvOpen("city") ? Tx("Zaključano: prvo osvetli ceo izmišljeni kvart.") : CITYD ? Tx`${esc(CITYD.name)}: automatizovano ${ma} od ${myq}.` + " " + Tx`Osvetlio si ${cityPctT()}% grada.` : Tx("Upiši svoje mesto i igraj na pravim ulicama."), myq ? ma / myq : 0, myq && ma >= myq, CITYD ? Tx("Izaberi kvart") : Tx("Upiši grad"), !lvOpen("city")) +
    IZ.map((q, i) => { if (q.style !== "sea") return ""; const open = izOpen(i), done = !!(L.iz || {})[q.id];
      return card("iz" + i, "🌊", Tx`Novi svet: ${izName(q)}`, done ? Tx("Gotovo! Grad na moru sija.") : open ? izSub(q) : Tx("Zaključano: otvara se posle prvog prestiža. Tamo su nove firme i jača banda."), done ? 1 : 0, done, Tx("Idi u novi svet"), !open); }).join("") +
    `<p class="gl-note">${Tx("Svaki novi nivo donosi bonus koji nosiš u sledeći kvart.")}</p>`;
}
$("glBody").addEventListener("click", e => {
  if (e.target.closest(".pres-go")) { presDo(); return; }
  const b = e.target.closest(".lv-go"); if (!b) return; const k = b.dataset.go; goalsClose();
  if (k === "inv") { goMap("fake"); return; }
  if (k.startsWith("iz")) { goMap("iz:" + k.slice(2)); return; }
  openPicker(); if (k === "my") setTimeout(cityShow, 50);
});
// ---------- Medals (kept for all quarters and towns) and decorations they unlock ----------
const XMAS_C = ["#ff4d4d", "#4dff88", "#ffd84a", "#4da6ff"];
const ACH_KEY = "lightThemUp.medals", LOOK_KEY = "lightThemUp.looks";
const ACH = [
  ["night1", Tx("Prva zora"), Tx("Dočekaj prvu zoru."), r => r.nights >= 1],
  ["night10", Tx("Noćna smena"), Tx("Dočekaj 10 zora."), r => r.nights >= 10],
  ["night50", Tx("Stari vuk"), Tx("Dočekaj 50 zora."), r => r.nights >= 50],
  ["thief10", Tx("Hvatač lopova"), Tx("Uhvati 10 lopova."), r => r.thieves >= 10],
  ["thief50", Tx("Šerif kvarta"), Tx("Uhvati 50 lopova."), r => r.thieves >= 50],
  ["hood25", Tx("Baterijska lampa"), Tx("Oteraj 25 huligana."), r => r.hoods >= 25],
  ["hood100", Tx("Strah i trepet"), Tx("Oteraj 100 huligana."), r => r.hoods >= 100],
  ["cover100", Tx("Sve svetli"), Tx("Osvetli ceo kvart do 100%."), r => r.cover >= 100],
  ["rep75", Tx("Ugledna firma"), Tx("Dostigni ugled 75."), r => r.rep >= 75],
  ["big", Tx("Velika noć"), Tx("Preživi Veliku noć sa najviše 5 razbijenih lampi."), r => r.big >= 1],
  ["storm", Tx("Posle oluje"), Tx("Preživi veliku oluju."), r => r.storms >= 1],
  ["holi", Tx("Praznična rasveta"), Tx("Osvetli kvart za praznik."), r => r.holi >= 1],
  ["hoodn", Tx("Noć huligana"), Tx("Preživi noć huligana."), r => r.hoodNight >= 1],
  ["tasks10", Tx("Vredni radnik"), Tx("Ispuni 10 dnevnih zadataka."), r => r.tasks >= 10],
  ["streak3", Tx("Verni majstor"), Tx("Igraj 3 dana zaredom."), r => r.streak >= 3],
  ["streak7", Tx("Cela nedelja"), Tx("Igraj 7 dana zaredom."), r => r.streak >= 7],
  ["lv2", Tx("Nivo 2"), Tx("Osvetli ceo izmišljeni kvart ili automatizuj pravi kvart."), (r, x) => x.lv >= 2],
  ["lv5", Tx("Nivo 5"), Tx("Dođi do nivoa 5."), (r, x) => x.lv >= 5],
  ["auto1", Tx("Kvart radi sam"), Tx("Automatizuj prvi pravi kvart."), r => r.auto >= 1],
  ["auto5", Tx("Gradski majstor"), Tx("Automatizuj 5 kvartova."), r => r.auto >= 5],
  ["city", Tx("Moj grad"), Tx("Igraj u svom gradu."), r => (r.cities || []).length >= 1],
  ["boss1", Tx("Šef je pao"), Tx("Oteraj šefa bande."), r => r.bosses >= 1],
  ["boss10", Tx("Kralj ulice"), Tx("Oteraj 10 šefova bande."), r => r.bosses >= 10],
  ["sab1", Tx("Čuvar struje"), Tx("Uhvati diverzanta."), r => r.sabs >= 1],
  ["sab10", Tx("Bez sabotaže"), Tx("Uhvati 10 diverzanata."), r => r.sabs >= 10],
  ["night15", Tx("Teške noći"), Tx("Dočekaj 15. zoru u jednoj igri."), r => r.maxNight >= 15],
  ["night30", Tx("Neuništiv"), Tx("Dočekaj 30. zoru u jednoj igri."), r => r.maxNight >= 30],
  ["coll4", Tx("Kolekcionar"), Tx("Skupi 4 ukrasa za kolekciju."), r => r.coll >= 4],
  ["coll8", Tx("Cela kolekcija"), Tx("Skupi sve ukrase za kolekciju."), r => r.coll >= 8],
  ["mgr3", Tx("Šef ekipe"), Tx("Obuči majstora do šefa ekipe."), r => r.mgrLv >= 3],
  ["grow50", Tx("Kvart koji raste"), Tx("Neka stanari plaćaju +50% zbog novih suseda."), r => r.grow >= 50],
  ["inv3", Tx("Investitor"), Tx("Kupi sva tri ulaganja u jednoj igri."), r => r.inv >= 3],
  ["pres1", Tx("Novi početak"), Tx("Kreni kvart ispočetka sa prestižom."), (r, x) => x.pres >= 1],
  ["pres5", Tx("Legenda rasvete"), Tx("Dostigni prestiž 5."), (r, x) => x.pres >= 5],
  ["deal1", Tx("Prvi investitor"), Tx("Ispuni uslov investitora i otvori prvu zgradu."), r => r.deals >= 1],
  ["deal5", Tx("Grad investitora"), Tx("Otvori svih pet investitorskih zgrada u jednoj igri."), r => r.deals >= 5],
  ["cc1", Tx("Gradski ugovor"), Tx("Preuzmi prvi kvart koji ti grad ponudi."), r => r.cc >= 1],
  ["cc4", Tx("Gazda grada"), Tx("Preuzmi sva četiri ugovorna kvarta u jednoj igri."), r => r.cc >= 4],
  ["firmUp5", Tx("Unapređivač"), Tx("Kupi 5 unapređenja firmi u jednoj igri."), r => r.firmUp >= 5],
  ["nar1", Tx("Prva mušterija"), Tx("Završi prvu narudžbinu."), r => r.nar >= 1],
  ["nar50", Tx("Svi te zovu"), Tx("Završi 50 narudžbina."), r => r.nar >= 50],
  ["nar5s", Tx("Pet zvezdica"), Tx("Dobij ocenu 5 za 20 narudžbina."), r => r.nar5 >= 20],
  ["narLv5", Tx("Ozbiljna firma"), Tx("Dođi do nivoa firme 5."), r => r.narLv >= 5],
  ["narLv10", Tx("Svetlo za prestonicu"), Tx("Dođi do nivoa firme 10."), r => r.narLv >= 10],
  ["firm1", Tx("Biznismen"), Tx("Otvori prvu firmu."), r => r.firms >= 1],
  ["rival1", Tx("Bez konkurencije"), Tx("Pobedi ili kupi konkurenta."), r => r.rivals >= 1],
  ["gala1", Tx("Domaćin"), Tx("Osvetli put gostima na prvom velikom događaju."), r => r.gala >= 1],
  ["gala5s", Tx("Crveni tepih"), Tx("Dobij 5 zvezdica na 5 velikih događaja."), r => r.gala5 >= 5],
  ["rush5", Tx("Grad slavi"), Tx("Doživi 5 kratkih događaja: utakmicu, praznik ili koncert."), r => r.rush >= 5],
  ["firm25", Tx("Duplo!"), Tx("Imaj 25 komada jedne firme."), r => r.firmN >= 25],
  ["firm100", Tx("Carstvo"), Tx("Imaj 100 komada jedne firme."), r => r.firmN >= 100],
  ["firmMgr5", Tx("Direktor"), Tx("Zaposli svih pet menadžera firmi."), r => r.firmMgr >= 5],
  ["proj1", Tx("Veliki graditelj"), Tx("Završi prvi veliki projekat."), r => r.proj >= 1],
  ["proj5", Tx("Prestonica svetla"), Tx("Završi svih pet velikih projekata u jednoj igri."), r => r.proj >= 5],
  ["inv20", Tx("Tajkun"), Tx("Skupi 20 nivoa ulaganja u jednoj igri."), r => r.invLv >= 20],
  ["star50", Tx("Zvezda grada"), Tx("Skupi 50 zvezda prestiža."), r => r.presPts >= 50],
];
const LOOKS = {   // [value, name, medal that unlocks it]
  van:[["", Tx("Bela"), ""], ["#d94141", Tx("Crvena"), "thief10"], ["#2f6fd6", Tx("Plava"), "night10"], ["#2e9e5b", Tx("Zelena"), "hood25"], ["#f1b434", Tx("Zlatna"), "auto1"], ["#23262e", Tx("Crna"), "night50"], ["#e8772e", Tx("Narandžasta"), "boss1"]],
  cap:[["", Tx("Tamna"), ""], ["#d4a72c", Tx("Zlatna"), "cover100"], ["#c0392b", Tx("Crvena"), "hood100"], ["#2a9d8f", Tx("Tirkizna"), "rep75"], ["#8e5cd6", Tx("Ljubičasta"), "lv2"], ["#c8ccd4", Tx("Srebrna"), "sab1"]],
};
// New Year decorations from the Shop (Borko, 2026-12-21): only in the holiday season (15 Dec – 15 Jan), bought once per season.
// Garlands on every lamp + lights on the roofs; residents get happy faster and pay 10% more at night.
const xmasSeason = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1; };
const xmasBought = () => xmasNow() && S.xmas === xmasSeason();
const xmasCost = () => Math.round((120 + 4 * slots.filter(s => s.lamp).length) / 10) * 10;
const xmasNow = () => { const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(); return md >= 1215 || md <= 115; };
function achGet() { let d = null; try { d = JSON.parse(localStorage.getItem(ACH_KEY) || "null"); } catch (e) {} return Object.assign({got:{}, seen:true}, d && typeof d === "object" ? d : {}); }
let LOOK = (() => { try { return Object.assign({van:"", cap:"", lights:false}, JSON.parse(localStorage.getItem(LOOK_KEY) || "{}")); } catch (e) { return {van:"", cap:"", lights:false}; } })();
const lookSave = () => { try { localStorage.setItem(LOOK_KEY, JSON.stringify(LOOK)); } catch (e) {} };
const lightsOpen = () => xmasNow() || !!achGet().got.holi;
const lookFree = (k, v) => { const o = LOOKS[k].find(x => x[0] === v); return !!o && (!o[2] || !!achGet().got[o[2]]); };
function achCheck() {
  const r = recs(), x = {lv:lvNum(), pres:PRES.n}, d = achGet(), fresh = [];
  for (const [id, name, , test] of ACH) if (!d.got[id] && test(r, x)) { d.got[id] = Date.now(); fresh.push(id); }
  if (!fresh.length) return;
  d.seen = false; try { localStorage.setItem(ACH_KEY, JSON.stringify(d)); } catch (e) {}
  if (!S.started) return;
  const a = ACH.find(z => z[0] === fresh[0]), un = [...LOOKS.van, ...LOOKS.cap].filter(o => fresh.includes(o[2])).map(o => o[1]);
  SFX.win(); banner(Tx`Nova medalja: ${a[1]}!`, a[2] + (un.length ? " " + Tx("Otključan je novi ukras. Pogledaj ga pod peharom.") : "") + (fresh.length > 1 ? " " + Tx`I još medalja: ${fresh.length - 1}.` : ""));
  goalsDot();
}
let achT = 0, xmasOn = false;
function achTick(dt) { achT -= dt; if (achT > 0) return; achT = 4; xmasOn = LOOK.lights && lightsOpen() || xmasBought(); if (S.started && !tut) achCheck(); }   // no medal banners during the tutorial
function drawMedals() {
  const d = achGet(), n = Object.keys(d.got).length; d.seen = true; try { localStorage.setItem(ACH_KEY, JSON.stringify(d)); } catch (e) {}
  return `<div class="gl-gift"><span>${Tx`Medalje: ${n} od ${ACH.length}`}</span></div><div class="md-grid">` +
    ACH.map(([id, name, desc]) => `<div class="md${d.got[id] ? " got" : ""}"><i>${d.got[id] ? "🏅" : "🔒"}</i><b>${name}</b><small>${desc}</small></div>`).join("") + "</div>";
}
function drawLooks() {
  const d = achGet(), mname = id => (ACH.find(a => a[0] === id) || [0, id])[1];
  const row = (k, title) => `<div class="gl-task"><div class="gl-tt"><span>${title}</span></div><div class="lk-row">` + LOOKS[k].map(([v, nm, m]) => {
    const free = !m || d.got[m], on = LOOK[k] === v;
    return `<button type="button" class="lk${on ? " on" : ""}" data-k="${k}" data-v="${v}" ${free ? "" : "disabled"} title="${free ? nm : Tx`Treba medalja: ${mname(m)}`}"><i style="background:${v || (k === "van" ? "#f1efe6" : "#2a2d35")}"></i><span>${free ? nm : "🔒 " + mname(m)}</span></button>`; }).join("") + `</div></div>`;
  const lo = lightsOpen();
  return row("van", Tx("Boja servisnog kombija")) + row("cap", Tx("Boja kape na lampama")) +
    `<div class="gl-task"><div class="gl-tt"><span>${Tx("Novogodišnje lampice na kućama")}</span></div><div class="lk-row"><button type="button" class="lk${LOOK.lights ? " on" : ""}" data-k="lights" data-v="1" ${lo ? "" : "disabled"}><i class="lk-xmas"></i><span>${LOOK.lights ? Tx("Uključene") : Tx("Isključene")}</span></button></div><small>${lo ? Tx("Svetle noću na osvetljenim kućama.") : Tx`Otvara se u decembru i januaru, ili sa medaljom: ${mname("holi")}.`}</small></div>` +
    `<p class="gl-note">${Tx("Ukrasi ne menjaju igru, samo izgled. Nove otključavaš medaljama.")}</p>`;
}
$("glBody").addEventListener("click", e => {
  const b = e.target.closest(".lk"); if (!b || b.disabled) return; const k = b.dataset.k;
  if (k === "lights") LOOK.lights = !LOOK.lights; else if (lookFree(k, b.dataset.v)) LOOK[k] = b.dataset.v;
  lookSave(); xmasOn = LOOK.lights && lightsOpen() || xmasBought(); SFX.click(); goalsDraw();
});
// ---------- Collection: rare decorations for the lamp posts, earned in the harder late game (kept for all games) ----------
const COLL_KEY = "lightThemUp.coll";
const COLL = [   // [id, name, how to get it]
  ["flags", Tx("Zastavice"), Tx("Oteraj šefa bande.")],
  ["crown", Tx("Krune na fenjerima"), Tx("Uhvati diverzanta.")],
  ["star", Tx("Zvezde na stubovima"), Tx("Preživi Veliku noć.")],
  ["flowers", Tx("Cveće na stubovima"), Tx("Od 4. noći završi noć sa bar 90% svetla.")],
  ["halo", Tx("Mesečev sjaj"), Tx("Prođi tešku noć (od 6.) bez ijedne razbijene lampe.")],
  ["garland", Tx("Novogodišnje girlande"), Tx("Kupi Novogodišnje ukrase u Prodavnici (od 15. decembra do 15. januara).")],
  ["bow", Tx("Crvene mašne"), Tx("Dočekaj 10. zoru u jednoj igri.")],
  ["gold", Tx("Zlatni stubovi"), Tx("Skupi svih ostalih 7 ukrasa.")],
];
const colGet = () => { try { const d = JSON.parse(localStorage.getItem(COLL_KEY) || "null"); return Object.assign({got:{}, off:{}}, d && typeof d === "object" ? d : {}); } catch (e) { return {got:{}, off:{}}; } };
let COLL_ON = null;   // the decorations drawn right now, {id:true}, or null when there are none
// Every town and quarter starts with bare lamps: a piece shows only once it is earned (or bought) there, S.deco = {id:1}.
// The collection itself stays for all games.
const decoHere = id => !!S.deco[id];
const DECO_NIGHT = {flowers:4, flags:HARD_FROM, crown:HARD_FROM, star:HARD_FROM, halo:HARD_FROM, bow:10, gold:10};   // the first night each piece can be earned
const decoOld = () => { const o = {}, d = colGet(); for (const id in d.got) if (id === "garland" ? S.xmas : S.night >= DECO_NIGHT[id]) o[id] = 1; return o; };   // saves from before S.deco: keep what could have been earned there
const colSync = () => { const d = colGet(), o = {}; for (const id in d.got) if (!d.off[id] && decoHere(id)) o[id] = true; if (o.garland && !xmasBought()) delete o.garland; COLL_ON = Object.keys(o).length ? o : null; };
colSync();
function colGive(id, quiet) {   // returns the name when the piece is new or new in this quarter
  const d = colGet(), all = () => COLL.every(c => c[0] === "gold" || S.deco[c[0]]);
  if (d.got[id] && (decoHere(id) || id === "gold" && !all())) return "";
  if (id !== "gold" || all()) S.deco[id] = 1;
  if (!d.got[id]) { d.got[id] = Date.now(); delete d.off[id]; }
  const n = Object.keys(d.got).length; try { localStorage.setItem(COLL_KEY, JSON.stringify(d)); } catch (e) {} colSync(); recSet(r => { r.coll = n; });
  const nm = (COLL.find(c => c[0] === id) || [0, id])[1];
  if (!quiet) { SFX.win(); banner(Tx`Nov ukras: ${nm}!`, decoHere(id) ? Tx("Već stoji na lampama. Pod peharom, u Kolekciji, ga uključuješ i isključuješ.") : Tx("Ukrasi za stubove lampi. Samo izgled.")); }
  if (id !== "gold" && n >= COLL.length - 1) setTimeout(() => colGive("gold"), 4000);
  return nm;
}
function drawColl() {
  const d = colGet(), n = Object.keys(d.got).length;
  return `<div class="gl-gift"><span>${Tx`Kolekcija: ${n} od ${COLL.length}`}</span><small>${Tx("Ukrasi za stubove lampi. Samo izgled.")}</small></div><div class="md-grid">` +
    COLL.map(([id, name, how]) => { const g = d.got[id], on = g && !d.off[id], here = decoHere(id);
      return `<div class="md${g ? " got" : ""}"><i>${g ? COLL_ICO[id] : "🔒"}</i><b>${name}</b><small>${how}</small>${g && !here ? `<small>${Tx("Imaš ga u kolekciji, ali ga ovde još nisi zaradio.")}</small>` : g ? `<button type="button" class="lk cl${on ? " on" : ""}" data-c="${id}"><span>${on ? Tx("Uključene") : Tx("Isključene")}</span></button>` : ""}</div>`; }).join("") + "</div>";
}
const COLL_ICO = {flags:"🚩", crown:"👑", star:"⭐", flowers:"🌸", halo:"🌙", garland:"🎄", bow:"🎀", gold:"🏆"};
$("glBody").addEventListener("click", e => {
  const b = e.target.closest(".cl"); if (!b) return; const d = colGet(), id = b.dataset.c; if (!d.got[id]) return;
  if (d.off[id]) delete d.off[id]; else d.off[id] = 1; try { localStorage.setItem(COLL_KEY, JSON.stringify(d)); } catch (e2) {} colSync(); SFX.click(); goalsDraw();
});
function drawDeco(s) {   // decorations around the lamp head, drawn right after it (upright, head at 0,0)
  const C = COLL_ON, fid = s.lamp.m.f.id, night = S.phase === "night", t = performance.now(), k = 1.6;
  ctx.save(); ctx.shadowBlur = 0; ctx.translate(s.x, s.y); ctx.scale(k, k);
  if (C.halo && night && s.lamp.state === "ok") { const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 8); g.addColorStop(0, "rgba(170,205,255,.35)"); g.addColorStop(1, "rgba(170,205,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.28); ctx.fill(); }
  if (C.gold) { ctx.strokeStyle = "#e2b33c"; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 7); ctx.stroke(); ctx.fillStyle = "#e2b33c"; ctx.fillRect(-1.6, 2.6, 3.2, .9); }
  if (C.garland) for (let i = 0; i < 7; i++) { const a = Math.PI * (.1 + .8 * i / 6), on = !night || ((t / 400 | 0) + i) % 3; ctx.fillStyle = on ? XMAS_C[i % 4] : "#333"; ctx.beginPath(); ctx.arc(Math.cos(a) * 4.6, 1 + Math.sin(a) * 2.6, .75, 0, 6.28); ctx.fill(); }
  if (C.flowers) { ctx.fillStyle = "#6b4a2f"; ctx.beginPath(); ctx.arc(-3.4, 5.2, 1.6, 0, Math.PI); ctx.fill(); [["#ff7eb6", -1.2], ["#ffd84a", 0], ["#b48cff", 1.2]].forEach(([c, o]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-3.4 + o, 4.7, .8, 0, 6.28); ctx.fill(); }); }
  if (C.bow) { const bx = 3.4, by = 5; ctx.fillStyle = "#d62f3f"; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 1.8, by - 1.2); ctx.lineTo(bx - 1.8, by + 1.2); ctx.closePath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 1.8, by - 1.2); ctx.lineTo(bx + 1.8, by + 1.2); ctx.closePath(); ctx.fill(); }
  if (C.flags) { ctx.strokeStyle = "#cfd6e6"; ctx.lineWidth = .4; ctx.beginPath(); ctx.moveTo(4.4, -1); ctx.lineTo(4.4, -6); ctx.stroke(); ctx.fillStyle = "#d62f3f"; ctx.beginPath(); ctx.moveTo(4.4, -6); ctx.lineTo(7.4, -5); ctx.lineTo(4.4, -4); ctx.closePath(); ctx.fill(); }
  const top = fid === "fe" ? -6.6 : fid === "kl" ? -5 : fid === "re" ? -4.6 : -3.4;
  if (C.crown && fid === "fe") { ctx.fillStyle = "#f1c453"; ctx.beginPath(); ctx.moveTo(-2, top); ctx.lineTo(-2, top - 2); ctx.lineTo(-1, top - 1); ctx.lineTo(0, top - 2.6); ctx.lineTo(1, top - 1); ctx.lineTo(2, top - 2); ctx.lineTo(2, top); ctx.closePath(); ctx.fill(); }
  if (C.star && fid !== "fe") { ctx.fillStyle = "#ffe27a"; if (night) { ctx.shadowColor = "#ffe27a"; ctx.shadowBlur = 4; } ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .7 : 1.8; ctx.lineTo(Math.cos(a) * r, top - 1.6 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.restore();
}
let dawnCol = [];   // pieces earned during the night, handed out on the dawn card
function dawnExtra(net) {   // records and collection pieces on the dawn card
  const r0 = recs(), n = S.dawn.notes, lit = S.dawn.st.lit;
  if (r0.best > 0 && net > r0.best) n.push(Tx`Nov rekord: najbolja noć, +${net} $!`);
  recSet(r => { r.best = Math.max(r.best || 0, net); r.maxNight = Math.max(r.maxNight || 0, S.night); });
  const got = dawnCol; dawnCol = [];
  const many = slots.filter(x => x.lamp).length >= 8;   // a real quarter, not two lamps
  if (many && lit != null && lit >= 90 && S.night >= 4) got.push("flowers");
  if (many && S.night >= HARD_FROM && S.nst && !S.nst.smashed) got.push("halo");
  if (S.night >= 10) got.push("bow");
  for (const id of got) { const nm = colGive(id, true); if (nm) n.push(Tx`Nov ukras za kolekciju: ${nm}! Pogledaj ga pod peharom.`); }
}
// ---------- The race: light as many quarters of your town as you can in RACE_N nights ----------
// Started by the player from the map of the town. Counts quarters that reach 90% after the start; the nights run only while you play in that town. One race at a time, the best result is kept per town.
const RACE_KEY = "lightThemUp.race", RACE_N = 15, racePay = n => 200 * n * n;   // 1 quarter 200 $, 2 800 $, 3 1800 $
const raceAll = () => { try { const d = JSON.parse(localStorage.getItem(RACE_KEY) || "{}"); return d && typeof d === "object" ? d : {}; } catch (e) { return {}; } };
const raceKey = () => CDB.key(CITYD.lat, CITYD.lon);
let raceC = null;   // {left, n, best}: the race of this town; left 0 = none is running
const race = () => raceC || (raceC = CITYD ? Object.assign({left:0, n:0, best:0}, raceAll()[raceKey()]) : {left:0, n:0, best:0});
function raceSave() { const d = raceAll(); d[raceKey()] = race(); try { localStorage.setItem(RACE_KEY, JSON.stringify(d)); } catch (e) {} }
function raceStart() { const R = race(); if (R.left > 0) return; R.left = RACE_N; R.n = 0; R.done = []; raceSave(); SFX.buy(); drawQ(); }
function raceGoal() { const R = race(); if (!isMy(MAP) || R.left <= 0 || (R.done || []).includes(MAP.id)) return; R.n++; R.done = [...(R.done || []), MAP.id]; raceSave(); setTimeout(() => banner(Tx("Trka kroz grad"), Tx`Osvetljenih kvartova: ${R.n}. Još noći: ${R.left}.`), 5000); }
function raceDawn() {
  const R = race(); if (!isMy(MAP) || R.left <= 0) return; R.left--;
  if (!R.left) { const pay = racePay(R.n), rec = R.n > R.best; R.best = Math.max(R.best, R.n); S.money += pay;
    setTimeout(() => banner(Tx("Trka je gotova!"), Tx`Osvetljenih kvartova: ${R.n}. Nagrada: +${pay} $.` + (rec ? " " + Tx("Novi rekord!") : "")), 1200); }
  raceSave();
}
const raceLabel = () => { const R = race(); return isMy(MAP) && R.left > 0 ? Tx`Trka: kvartova ${R.n}, još noći ${R.left}` : ""; };
function raceBox() {
  const R = race(), d = document.createElement("div"); d.className = "cp-r"; const t = document.createElement("span");
  t.textContent = R.left > 0 ? Tx`Trka: kvartova ${R.n}, još noći ${R.left}` : Tx`Trka: osvetli što više kvartova za ${RACE_N} noći. Što više, to veća nagrada.` + (R.best ? " " + Tx`Tvoj rekord: ${R.best}.` : ""); d.appendChild(t);
  if (R.left <= 0) { const b = document.createElement("button"); b.type = "button"; b.className = "ghost"; b.id = "raceGo"; b.textContent = Tx("Počni trku"); b.onclick = raceStart; d.appendChild(b); }
  return d;
}
// ---------- City table: the best result in every town played on this device (no server, so it is a personal table) ----------
const CT_KEY = "lightThemUp.cities";
const ctGet = () => { try { const d = JSON.parse(localStorage.getItem(CT_KEY) || "{}"); return d && typeof d === "object" ? d : {}; } catch (e) { return {}; } };
const ctShow = n => n === "~inv" ? Tx("Izmišljeni kvart") : n.startsWith("~iz") ? izName(IZ.find(q => "~iz" + q.num === n)) : n;
const ctName = () => !MAP ? "~inv" : IZM ? "~iz" + MAP.num : isMy(MAP) && CITYD ? CITYD.name : "Borča";
const ctScore = c => Math.round(c.cover * 10 + Math.min(c.nights, 100) * 3 + c.pay / 10);   // light first, then how long and how well
function ctDawn(pay) {   // called every dawn
  const d = ctGet(), k = ctName(), c = Object.assign({cover:0, nights:0, pay:0, lamps:0, t:0}, d[k]);
  c.cover = Math.max(c.cover, Math.floor(S.cover * 100)); c.nights++; c.pay = Math.max(c.pay, Math.round(pay || 0)); c.lamps = Math.max(c.lamps, slots.filter(s => s.lamp && s.lamp.state === "ok").length); c.t = Date.now();
  d[k] = c; try { localStorage.setItem(CT_KEY, JSON.stringify(d)); } catch (e) {}
}
function drawCities() {
  const d = ctGet(), here = ctName(), rows = Object.entries(d).map(([n, c]) => ({n, ...c, sc:ctScore(c)})).sort((a, b) => b.sc - a.sc);
  if (!rows.length) return `<p class="gl-note">${Tx("Ovde se upisuje svaki grad u kom dočekaš zoru: koliko si ga osvetlio, koliko noći i najbolja noć. Dočekaj prvu zoru!")}</p>`;
  return `<table class="ct-t"><thead><tr><th>#</th><th>${Tx("Grad")}</th><th>${Tx("Svetlo")}</th><th>${Tx("Noći")}</th><th>${Tx("Najbolja noć")}</th><th>${Tx("Poeni")}</th></tr></thead><tbody>` +
    rows.map((r, i) => `<tr${r.n === here ? ' class="here"' : ""}><td>${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td><td>${esc(ctShow(r.n))}</td><td>${r.cover}%</td><td>${r.nights}</td><td>${r.pay} $</td><td><b>${r.sc}</b></td></tr>`).join("") + `</tbody></table>` +
    `<button class="ghost ct-share" type="button" id="ctShare">${Tx("Podeli rezultat")}</button>` +
    `<p class="gl-note">${Tx("Ovo je tvoja lična tabela na ovom uređaju. Poeni: svetlo × 10, plus 3 za svaku noć i deseti deo najbolje noći. Zajednička tabela sa drugim igračima iz celog sveta traži server i dolazi kasnije.")}</p>`;
}
function ctShare() {
  const d = ctGet(), k = d[ctName()] ? ctName() : Object.keys(d)[0], c = d[k]; if (!c) return;
  const t = Tx`Light Them Up: ${ctShow(k)} je osvetljen ${c.cover}% posle ${c.nights} noći (${ctScore(c)} poena). Možeš li bolje u svom gradu?`, url = location.origin + location.pathname;
  if (navigator.share) navigator.share({title:"Light Them Up", text:t, url}).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(t + " " + url).then(() => { const b = $("ctShare"); if (b) b.textContent = Tx("Kopirano ✓"); }, () => {});
}
$("glBody").addEventListener("click", e => { if (e.target.closest("#ctShare")) { SFX.click(); ctShare(); } });
// ---------- Records: a few numbers that follow the player across games and towns ----------
const REC_KEY = "lightThemUp.records";
function recs() { try { return Object.assign({nights:0, thieves:0, hoods:0, rep:0, cover:0, auto:0, cities:[]}, JSON.parse(localStorage.getItem(REC_KEY) || "{}")); } catch (e) { return {nights:0, thieves:0, hoods:0, rep:0, cover:0, auto:0, cities:[]}; } }
function recSet(fn) { const r = recs(); fn(r); try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) {} }
const recInc = k => recSet(r => { r[k] = (r[k] || 0) + 1; });
function RECS_ADD_CITY(n) { recSet(r => { r.cities = [n, ...r.cities.filter(x => x !== n)].slice(0, 12); }); }
function recShow() {
  const r = recs(), box = $("recs"); if (!box) return; box.hidden = !(r.nights || r.thieves || r.hoods);
  box.innerHTML = Tx`<b>Rekordi</b><div class="rec-g"><span><em>${r.nights}</em>noći</span><span><em>${r.cover}%</em>najviše svetla</span><span><em>${r.rep}</em>najveći ugled</span><span><em>${r.thieves}</em>uhvaćenih lopova</span><span><em>${r.hoods}</em>oteranih huligana</span><span><em>${r.auto}</em>automatizovanih kvartova</span></div>`
    + (r.bosses || r.sabs || r.best ? Tx`<div class="rec-g"><span><em>${r.maxNight || 0}</em>najduža igra (noći)</span><span><em>${r.best || 0} $</em>najbolja noć</span><span><em>${r.bosses || 0}</em>oteranih šefova bande</span><span><em>${r.sabs || 0}</em>uhvaćenih diverzanata</span></div>` : "")
    + (r.cities.length ? Tx`<p class="qinfo">Gradovi: ${r.cities.map(esc).join(", ")}</p>` : "");
}
// downloaded towns are kept in IndexedDB (hundreds of MB, not the ~5 MB of localStorage), so going back to one needs no new download
const CDB = (() => {
  let dbp = null; const db = () => dbp || (dbp = new Promise((ok, no) => { try { const r = indexedDB.open("lightThemUp", 1); r.onupgradeneeded = () => r.result.createObjectStore("cities", {keyPath:"key"}); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }));
  const tx = (mode, fn) => db().then(d => new Promise((ok, no) => { const t = d.transaction("cities", mode), st = t.objectStore("cities"), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return {key:(lat, lon) => (+lat).toFixed(3) + "," + (+lon).toFixed(3),
    get:k => tx("readonly", st => st.get(k)).catch(() => null),
    put:rec => tx("readwrite", st => st.put(rec)).then(() => CDB.all()).then(a => Promise.all(a.slice(6).filter(x => !localStorage.getItem("lightThemUp.prog." + x.key) && !(CITYD && CDB.key(CITYD.lat, CITYD.lon) === x.key)).map(x => tx("readwrite", st => st.delete(x.key))))).catch(() => null),
    all:() => tx("readonly", st => st.getAll()).then(a => (a || []).sort((x, y) => y.t - x.t)).catch(() => [])};
})();
const cityClue = (c, all) => {   // two downloaded places called the same: add the name of a part, so they can be told apart
  const f = x => trLat(x.name.split(",")[0]); if (!c.parts || !all.some(o => o.key !== c.key && f(o) === f(c))) return "";
  const mid = c.parts.find(p => p.k === "my"); if (mid && mid.name) return ` (${mid.name})`;
  const n = {}; for (const p of c.parts) if (p.name) n[p.name] = (n[p.name] || 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return top ? ` (${top})` : ""; };
const trLat = t => CITY.lat_(t).toLowerCase();
async function cityRecent() {   // up to 3 buttons for the last downloaded towns
  const box = $("cityRecent"); if (!box) return; const a = (await CDB.all()).slice(0, 3); box.innerHTML = ""; box.hidden = !a.length;
  for (const c of a) { const b = document.createElement("button"); b.type = "button"; b.className = "ghost"; b.textContent = c.name + cityClue(c, a); b.onclick = () => cityLoad(c.lat, c.lon, c.name, c.cc); box.appendChild(b); }
}
function cityLink(c) { const u = new URL(location.href); u.search = ""; u.hash = ""; u.searchParams.set("city", c.name); u.searchParams.set("lat", (+c.lat).toFixed(5)); u.searchParams.set("lon", (+c.lon).toFixed(5)); return u.toString(); }
const CITY_HOSTS = ["https://overpass-api.de/api/interpreter", "https://lz4.overpass-api.de/api/interpreter", "https://z.overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
// asks all map servers at once (40 s each); the first answer wins. If none answers, tries again after a pause (busy servers often answer a bit later). Gives {data, why}
async function cityFetch(query, say, name, ROUNDS = 3) {
  let data = null, why = "";
  for (let round = 1; round <= ROUNDS && !data; round++) {
    if (round > 1) { const wait = round === 2 ? 6 : 15; for (let k = wait; k > 0; k--) { say(Tx`Serveri sa mapama su zauzeti. Pokušavam ponovo za ${k} s…`); await new Promise(r => setTimeout(r, 1000)); } why = ""; }
    const acs = CITY_HOSTS.map(() => new AbortController()), t0 = Date.now(), body = "data=" + encodeURIComponent(query);
    const tick = setInterval(() => say(Tx`Preuzimam ulice za „${name}"… server ${round}/${ROUNDS}, ${Math.round((Date.now() - t0) / 1000)} s`), 1000), kill = setTimeout(() => acs.forEach(a => a.abort()), 40000);
    const one = (h, ac) => fetch(h, {method:"POST", body, headers:{"Content-Type":"application/x-www-form-urlencoded"}, signal:ac.signal}).then(async r => {
      if (!r.ok) { why = r.status === 429 ? Tx("server je zauzet (previše zahteva)") : r.status >= 500 ? Tx("serveri sa mapama su trenutno preopterećeni") : Tx`server javlja grešku ${r.status}`; throw 0; }
      const d = await r.json(); if (!d || !d.elements || d.remark && !d.elements.length) throw 0; return d; }, e => { if (!why || ac.signal.aborted) why = ac.signal.aborted ? Tx("server se ne javlja (isteklo 40 s)") : Tx("nema veze sa serverom (internet ili blokada)"); throw e; });
    try { data = await Promise.any(CITY_HOSTS.map((h, k) => one(h, acs[k]))); acs.forEach(a => a.abort()); } catch (e) {}
    finally { clearInterval(tick); clearTimeout(kill); }
  }
  return {data, why};
}
// ---------- The town on the device ----------
// The whole town (all downloaded parts, with houses) is in IndexedDB. localStorage holds the part being played in full and the others "lite" (streets only), so a big city fits.
// A quarter's number (id) is its place in the list and saves are stored by it: quarters are only ever added at the end, never moved or removed.
function qLite(q) {
  if (q.lite) return q;
  return {v:q.v, id:q.id, gx:q.gx, gy:q.gy, part:q.part, lite:1, st:qStyle(q), streets:q.streets.slice(0, 2), lm:(q.lm || []).map(l => l[0]), rd:q.roads.filter(([cl]) => cl >= 1).map(([cl, , ids]) => [cl, ids.flatMap(i => [Math.round(q.nodes[2 * i]), Math.round(q.nodes[2 * i + 1])])])};
}
const cityRec = c => ({name:c.name, lat:c.lat, lon:c.lon, cc:c.cc, parts:c.parts, fill:c.fill});
function cityStore(c, part, inDb) { localStorage.setItem("lightThemUp.city", JSON.stringify({...cityRec(c), q:c.q.map(q => inDb && q.part !== part ? qLite(q) : q)})); }
async function cityDb(c) {   // the full copy; true only if it is really there
  const key = CDB.key(c.lat, c.lon); if (c.q.some(q => q.lite)) return false;
  await CDB.put({key, ...cityRec(c), q:c.q, t:Date.now()}); const b = await CDB.get(key); return !!(b && b.q && b.q.length === c.q.length);
}
async function cityFull() {   // the played town with every quarter in full, as far as this device still has it
  const h = await CDB.get(CDB.key(CITYD.lat, CITYD.lon)), byId = new Map(((h && h.q) || []).map(q => [q.id, q]));
  return {...cityRec(CITYD), q:CITYD.q.map(q => { if (!q.lite) return q; const b = byId.get(q.id); return b && !b.lite && b.gx === q.gx && b.gy === q.gy ? b : q; })};
}
function cityMerge(c, got, idBase) {   // new quarters go to the end of the list; the ones already there keep their number, streets and progress
  const at = (a, f) => a.findIndex(q => q.gx === f.gx && q.gy === f.gy); c.fill = c.fill || [];
  for (const n of got.q) { const i = at(c.q, n); if (i < 0) c.q.push({...n, id:idBase + c.q.length}); else if (c.q[i].lite) c.q[i] = {...n, id:c.q[i].id}; }
  for (const f of got.fill) if (at(c.q, f) < 0 && at(c.fill, f) < 0) c.fill.push(f);
}
function cityUse(c, part) {   // the running game sees the new quarters at once, without a reload
  const n0 = BQ0.q.length; CITYD.parts = c.parts; CITYD.fill = c.fill;
  c.q.forEach((q, i) => { if (i >= CITYD.q.length) { const x = q.part === part ? q : qLite(q); CITYD.q.push(x); BQ.q[n0 + i] = x; } }); cityPctT0 = 0;
}
const citySame = () => { try { const d = JSON.parse(localStorage.getItem("lightThemUp.city")); return !NOSAVE && d.lat === CITYD.lat && d.lon === CITYD.lon; } catch (e) { return false; } };
let cityBusy = false;
async function cityAdd(p, say, rounds, openPart) {   // downloads one part of the played town; p = null: the middle again, to fill the holes of a town downloaded before 30 Dec 2026 and to learn its parts
  if (cityBusy) return false; cityBusy = true;
  try {
    const bi = p ? p.bi : 0, bj = p ? p.bj : 0, {data, why} = await cityFetch(CITY.query(CITYD.lat, CITYD.lon, bi, bj), say, p ? cpName(p) : cityName(), rounds);
    if (!data) { say(Tx`Mapa ne može da se preuzme: ${why}. Probaj ponovo za minut.`); return false; }
    say(Tx("Pravim kvartove…")); await new Promise(r => setTimeout(r, 50));
    const got = CITY.build(data.elements, CITYD.lat, CITYD.lon, 1000, bi, bj), c = await cityFull(); if (!citySame()) return false;
    if (!c.parts) c.parts = CITY.parts(data.elements, CITYD.lat, CITYD.lon);
    cityMerge(c, got, BQ0.q.length); c.parts.find(x => x.bi === bi && x.bj === bj).ok = 1;
    const db = await cityDb(c); if (!citySame()) return false;
    const keep = openPart || (isMy(MAP) ? MAP.part : "my");   // the part that stays in full in localStorage
    try { cityStore(c, keep, db); } catch (e) { say(Tx("Nema mesta za čuvanje mape na ovom uređaju.")); return false; }
    cityUse(c, keep); return true;
  } finally { cityBusy = false; }
}
async function partLoad(p) {
  const say = t => { if (QPART === p.k) $("qinfo").textContent = t; }; if (cityBusy) { say(Tx("Sačekaj, još preuzimam drugi deo grada.")); return; }
  say(Tx`Preuzimam ulice za „${cpName(p)}"… (do pola minuta)`);
  if (await cityAdd(p, say, 3) && !$("qbox").hidden) drawQ();
}
async function cityOpen(q) {   // a quarter in another part: put that part in full where the game reads it, then go there
  $("qinfo").textContent = Tx("Otvaram kvart…");
  let c = await cityFull(); const has = c => !c.q.some(x => x.part === q.part && x.lite);
  if (!has(c)) { const p = cityP().find(p => p.k === q.part); if (!await cityAdd(p, t => { $("qinfo").textContent = t; }, 3, q.part)) return; }   // the full copy is gone (another phone, cleaned storage): download that part again
  else { if (!citySame()) return; const db = c.q.every(x => !x.lite); try { localStorage.setItem("lightThemUp.city", JSON.stringify({...cityRec(c), q:c.q.map(x => x.part !== q.part && (db || x.lite) ? qLite(x) : x)})); } catch (e) { $("qinfo").textContent = Tx("Nema mesta za čuvanje mape na ovom uređaju."); return; } }
  goMap("borca:" + q.id);
}
async function cityUpgrade() {   // a town downloaded before: fill its holes and name its parts, quietly, without touching what is already there
  if (!CITYD || CITYD.parts || navigator.onLine === false) return;
  if (await cityAdd(null, () => {}, 1) && !$("qbox").hidden) drawQ();
}
setTimeout(cityUpgrade, 2500);
async function cityLoad(lat, lon, name, cc) {
  const say = t => { $("cityMsg").textContent = t; };
  $("cityGo").disabled = $("cityGeo").disabled = true;
  try {
    let key = CDB.key(lat, lon), hit = await CDB.get(key);
    if (!hit) { const near = (await CDB.all()).find(c => Math.abs(c.lat - lat) < .01 && Math.abs(c.lon - lon) < .015); if (near) { hit = near; key = near.key; lat = near.lat; lon = near.lon; } }   // the same town searched again by name lands a few metres off: use the copy already downloaded
    let q = hit && hit.q && hit.q[0] && hit.q[0].v >= CITY_V ? hit.q : null, parts = q && hit.parts, fill = q && hit.fill;
    let stale = !!(hit && hit.q && !q);   // downloaded with an older version: fetch it again (its quarters change, so its old progress can't be kept)
    const base = BQ0.q.length;
    if (!q) {
      say(Tx`Preuzimam ulice za „${name}"… (do pola minuta)`);
      const {data, why} = await cityFetch(CITY.query(lat, lon), say, name);
      if (!data && stale) { q = hit.q; stale = false; }   // the map servers are down: play the copy downloaded before (the new look comes next time)
      else if (!data) { say(Tx`Mapa ne može da se preuzme: ${why}. Probaj ponovo za minut.`); return; }
      else {
        say(Tx("Pravim kvartove…")); await new Promise(r => setTimeout(r, 50));
        const got = CITY.build(data.elements || [], lat, lon, 1000);
        if (!got.q.length) { say(Tx("Ovde nema dovoljno ulica za igru. Probaj centar mesta ili neki gušći deo.")); return; }
        q = got.q.map((x, i) => ({...x, id:base + i})); fill = got.fill; parts = CITY.parts(data.elements, lat, lon); parts.find(p => p.k === "my").ok = 1;
      }
    }
    const PK = "lightThemUp.prog.", same = CITYD && CDB.key(CITYD.lat, CITYD.lon) === key;
    let city = {name, lat, lon, cc, q, parts:parts || undefined, fill:fill || undefined};
    if (same && !stale) { city = await cityFull(); q = city.q; }   // the town being played: what the game has now is the newest
    const inDb = await cityDb(city); RECS_ADD_CITY(name);
    const END = base + 400;   // 400: room for every quarter of the biggest town (25 parts)
    let m = meta();
    const playIn = m => q.find(x => m.started.includes(x.id) && !m.auto[x.id]) || q.find(x => !m.auto[x.id]) || q[0];
    if (stale) try {
      localStorage.removeItem(PK + key);
      if (same) { NOSAVE = true; for (let id = base; id < END; id++) localStorage.removeItem("lightThemUp.borca.q" + id); for (const o of [m.auto, m.cov]) for (const k of Object.keys(o)) if (+k >= base && +k < END) delete o[k]; m.started = m.started.filter(k => k < base || k >= END); metaSave(m); }
    } catch (e) {}
    try {   // every town keeps its own progress: park the old town's saves and quarters, bring back this town's
      if (!same) {
        if (S.started && isMy(MAP)) { save(); NOSAVE = true; m = meta(); }
        const pr = {saves:{}, auto:{}, cov:{}, started:m.started.filter(k => k >= base && k < END)};
        for (let id = base; id < END; id++) { const v = localStorage.getItem("lightThemUp.borca.q" + id); if (v) pr.saves[id] = v; localStorage.removeItem("lightThemUp.borca.q" + id); }
        for (const f of ["auto", "cov"]) for (const k of Object.keys(m[f])) if (+k >= base && +k < END) { pr[f][k] = m[f][k]; delete m[f][k]; }
        m.started = m.started.filter(k => k < base || k >= END);   // 900+ are the invented quarters
        if (CITYD && (pr.started.length || Object.keys(pr.auto).length || Object.keys(pr.saves).length)) localStorage.setItem(PK + CDB.key(CITYD.lat, CITYD.lon), JSON.stringify(pr));
        const back = JSON.parse(localStorage.getItem(PK + key) || "null");
        if (back) { for (const id in back.saves) localStorage.setItem("lightThemUp.borca.q" + id, back.saves[id]); Object.assign(m.auto, back.auto); Object.assign(m.cov, back.cov || {}); m.started.push(...back.started); localStorage.removeItem(PK + key); }
        metaSave(m);
      }
      cityStore(city, playIn(m).part, inDb);
    } catch (e) { say(Tx("Nema mesta za čuvanje mape na ovom uređaju.")); return; }
    const last = q.find(x => m.started.includes(x.id) && !m.auto[x.id]) || q.find(x => !m.auto[x.id]) || q[0];
    const local = cc && LANGS[CC_LANG[cc]] ? CC_LANG[cc] : null, go = () => last.lite ? cityOpen(last) : goMap("borca:" + last.id, !same && isMy(MAP));
    const offer = [...new Set([LANG, "en", local].filter(l => l && LANGS[l]))];
    if (cc && offer.length > 1 && (local !== LANG || LANG !== "en")) {   // a town abroad: offer my language, English and the local one; never switch by itself
      $("cityMsg").innerHTML = ""; $("cityMsg").append(Tx`Gotovo: ${q.length} kvartova. Na kom jeziku da igraš?`);
      const row = document.createElement("div"); row.className = "city-row";
      for (const l of offer) { const b = document.createElement("button"); b.type = "button"; b.textContent = LANGS[l]; if (l !== LANG) b.className = "ghost"; b.onclick = () => { if (l !== LANG) { try { localStorage.setItem("lightThemUp.lang", l); } catch (e) {} } go(); }; row.append(b); }
      $("cityMsg").append(row); return;
    }
    say(Tx`Gotovo: ${q.length} kvartova. Krećem…`); setTimeout(go, 600);
  } finally { $("cityGo").disabled = $("cityGeo").disabled = false; }
}
// ---------- Search results: which "Porto" is meant ----------
// Nominatim also finds districts and provinces with a city's name. Their middle is somewhere in the countryside (Porto district: near Paredes, 30 km from Porto), so they are left out when a real place is found.
const PLACE_T = {city:5, town:4, municipality:3, borough:3, village:3, suburb:3, city_district:3, quarter:2, neighbourhood:2, hamlet:2, locality:1, isolated_dwelling:1};
const placeT = x => { const t = x.addresstype || x.type; return PLACE_T[t] ? t : PLACE_T[x.type] && x.class === "place" ? x.type : /^(place|boundary)$/.test(x.class) ? "region" : ""; };   // "" = a street, a building, a shop
const placeKind = x => { const t = placeT(x); return t === "city" ? Tx("Veliki grad") : t === "town" ? Tx("Manji grad") : t === "municipality" ? Tx("Opština") : /^(village|hamlet|locality|isolated_dwelling)$/.test(t) ? Tx("Selo") : t === "region" ? Tx("Oblast") : t ? Tx("Deo grada") : ""; };
const placeName = x => { const ad = x.address || {}, n = x.display_name.split(",")[0].trim(), up = /^(suburb|city_district|borough|quarter|neighbourhood)$/.test(placeT(x)) ? ad.city || ad.town : ""; return [n, up && up !== n ? up : ad.country || (x.display_name.split(",")[1] || "").trim()].filter(Boolean).join(", ").slice(0, 40); };
function placeSort(list) {   // cities first, then by how well known the place is; the same place found twice (its point and its border) only once; at most 6
  const real = list.filter(x => PLACE_T[placeT(x)]), rest = list.filter(x => placeT(x) === "region"), a = real.length ? real : rest.length ? rest : list, sc = x => (PLACE_T[placeT(x)] || 0) * .12 + (+x.importance || 0), out = [];
  for (const x of a.slice().sort((p, q) => sc(q) - sc(p))) if (!out.some(o => o.display_name.split(",")[0] === x.display_name.split(",")[0] && Math.abs(o.lat - x.lat) < .05 && Math.abs(o.lon - x.lon) < .07)) out.push(x);
  return out.slice(0, 6);
}
$("cityGo").onclick = async () => {
  const v = $("cityQ").value.trim(); if (!v) { $("cityMsg").textContent = Tx("Upiši ime mesta."); return; }
  $("cityQ").blur(); $("cityMsg").textContent = Tx("Tražim mesto…");   // close the phone keyboard so the answer below is visible
  const seeMsg = () => $("cityMsg").scrollIntoView({block:"nearest"}); seeMsg();
  const pick = async x => {
    let name = placeName(x); const key = CDB.key(+x.lat, +x.lon), ad = x.address || {};
    if ((await CDB.all()).some(c => c.name === name && c.key !== key && !(Math.abs(c.lat - x.lat) < .01 && Math.abs(c.lon - x.lon) < .015))) name = [name.split(",")[0], ad.county || ad.state || ad.region, ad.country].filter(Boolean).join(", ").slice(0, 60);   // another downloaded place has the same name: they must not mix in the table of towns
    cityLoad(+x.lat, +x.lon, name, (ad.country_code || "").toLowerCase());
  };
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=15&addressdetails=1&extratags=1&accept-language=" + (LANG === "sr" ? "sr-Latn,en" : LANG) + "&q=" + encodeURIComponent(v));
    const a = placeSort(await r.json()); if (!a.length)
    { $("cityMsg").textContent = Tx("Ne nalazim to mesto. Probaj sa imenom grada, npr. „Kotež, Beograd”."); return; }
    if (a.length === 1) { pick(a[0]); return; }
    // several places with that name: let the player choose the right one
    const box = $("cityMsg"); box.textContent = Tx("Našao sam više mesta. Koje je tvoje?");
    for (const x of a) {
      const b = document.createElement("button"), t = document.createElement("b"), sm = document.createElement("small"), pop = +((x.extratags || {}).population || "").replace(/\D/g, "");
      b.type = "button"; b.className = "ghost city-pick"; t.textContent = x.display_name.split(",")[0].trim();
      sm.textContent = [placeKind(x), pop ? Tx`${pop.toLocaleString(LANG)} stanovnika` : "", [...new Set(x.display_name.split(",").slice(1).map(t => t.trim()).filter(t => t && !/^[\d\s-]+$/.test(t)))].slice(-3).join(", ")].filter(Boolean).join(" · ");
      b.append(t, sm); b.onclick = () => pick(x); box.appendChild(b); }
    seeMsg();
  } catch (e) { $("cityMsg").textContent = Tx("Pretraga ne radi bez interneta."); }
};
cityRecent(); recShow();
if (CITYD) { $("cityShare").hidden = false; $("cityShare").onclick = async () => {
  const url = cityLink(CITYD), txt = Tx`Igraj Light Them Up u mom gradu: ${CITYD.name}`;
  try { if (navigator.share) { await navigator.share({title:"Light Them Up", text:txt, url}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); $("qinfo").textContent = Tx("Link je kopiran. Pošalji ga drugaru."); } catch (e) { $("qinfo").textContent = url; }
}; }
{ const P = new URLSearchParams(location.search), pc = P.get("city"), plat = parseFloat(P.get("lat")), plon = parseFloat(P.get("lon"));   // a shared link: ?city=Name&lat=..&lon=..
  if (pc) { history.replaceState(null, "", location.pathname); setTimeout(() => { cityShow(); $("cityQ").value = pc;
    if (isFinite(plat) && isFinite(plon)) cityLoad(plat, plon, pc.slice(0, 40), ""); else $("cityGo").click(); }, 400); } }
// start card: the town search and the help are closed until asked for, so the play button stays near the top
function ovFold(id, on) { $(id).hidden = !on; $(id === "cityBox" ? "mapCity" : "btnHow").setAttribute("aria-expanded", String(on)); }
function cityShow() { ovFold("howBox", false); ovFold("cityBox", true); $("cityBox").scrollIntoView({block:"nearest"}); setTimeout(() => { if (!$("cityBox").hidden) $("cityQ").focus(); }, 300); }
$("mapCity").onclick = () => { if ($("cityBox").hidden) cityShow(); else ovFold("cityBox", false); };
$("btnHow").onclick = () => { const on = $("howBox").hidden; ovFold("cityBox", false); ovFold("howBox", on); };
const setLangSave = l => setLang(l, () => { if (S.started) save(); });
for (const l in LANGS) { const b = document.createElement("button"); b.type = "button"; b.textContent = LANGS[l]; b.setAttribute("aria-pressed", String(l === LANG)); b.onclick = () => { if (l !== LANG) setLangSave(l); }; $("langs").appendChild(b); }
for (const l in LANGS) { const o = document.createElement("option"); o.value = l; o.textContent = l.toUpperCase(); o.title = LANGS[l]; if (l === LANG) o.selected = true; $("langSel").appendChild(o); }   // quick language switch in the top bar
$("langSel").onchange = e => setLangSave(e.target.value);
$("cityQ").addEventListener("keydown", e => { if (e.key === "Enter") $("cityGo").click(); });
$("cityGeo").onclick = () => {
  if (!navigator.geolocation) { $("cityMsg").textContent = Tx("Ovaj uređaj ne daje lokaciju."); return; }
  $("cityMsg").textContent = Tx("Čekam lokaciju…");
  navigator.geolocation.getCurrentPosition(p => cityLoad(p.coords.latitude, p.coords.longitude, Tx("Moj kraj")), () => { $("cityMsg").textContent = Tx("Lokacija nije dozvoljena. Upiši ime mesta."); }, {timeout:15000});
};
function goMap(v, noSave) { if (S.started && !noSave) save(); try { localStorage.setItem("lightThemUp.map", v); } catch (e) {} location.reload(); }
$("mapBorca").onclick = () => { if (MAP) { goMap("fake"); return; } $("qbox").hidden = !$("qbox").hidden; if (!$("qbox").hidden) { drawQ(); $("qbox").scrollIntoView({block:"nearest"}); } };
$("qmap").onclick = e => {
  const G = qGrid(), r = $("qmap").getBoundingClientRect(), x = (e.clientX - r.left) / r.width * G.nx * QCW + G.gx0 * QCW, y = (e.clientY - r.top) / r.height * G.ny * QCH + G.gy0 * QCH;
  const q = G.qs.find(q => x >= q.gx * QCW && x < (q.gx + 1) * QCW && y >= q.gy * QCH && y < (q.gy + 1) * QCH); if (!q) { if (isMy({part:QPART})) $("qinfo").textContent = Tx("Ovde nema dovoljno kuća ili ulica, pa nema šta da se osvetli."); return; }
  if (MAP && q.id === MAP.id) { $("qinfo").textContent = Tx`Već si u kvartu ${qNum(q)} (${q.streets.slice(0, 2).join(", ")}). Dodirni dugme na vrhu.`; return; }
  if (!qAvail(q.id, meta())) { $("qinfo").textContent = Tx`Kvart ${qNum(q)} (${q.streets.slice(0, 2).join(", ")}) je zaključan. Automatizuj kvart pored njega da ga otvoriš.`; return; }
  if (q.lite) { cityOpen(q); return; }
  goMap("borca:" + q.id);
};
if (MAP) {
  $("mapBorca").textContent = Tx("Nazad na izmišljeni kvart");
  const pl = IZM ? izName(MAP) : [...new Set([isMy(MAP) ? cityName() : "", qpName(MAP.part)].filter(Boolean))].join(" · "), w = $("ovWhere");   // where the play button leads
  w.textContent = IZM ? pl : Tx`${pl}, kvart ${qNum(MAP)}`; w.hidden = false;
}
if (isMy(MAP)) $("mapCity").textContent = Tx("Promeni grad");
if (saved && saved.S) $("introP").hidden = true;   // the story is for the first evening in a quarter
if (MAP && !IZM) { $("qbox").hidden = false; drawQ(); }
function takeBank() { const m = meta(); if (m.bank > 0) { S.money += m.bank; msg(Tx`Doneo si ${m.bank} $ iz prethodnog kvarta.`); } m.bank = 0; metaSave(m); }
function openPicker() { S.paused = true; setPauseLabel(); ov.hidden = false; $("btnStart").textContent = Tx("Ostani ovde"); $("btnNew2").hidden = true; $("introP").hidden = true; ovFold("cityBox", false); ovFold("howBox", false); $("qbox").hidden = false; drawQ(); }
function autoQuarter() {
  if (S.auto) { openPicker(); return; }
  if (S.goal < 1) { msg(Tx`Prvo osvetli 90% ulica ovog kvarta (sad ${Math.floor(S.cover * 100)}%).`, true); return; }
  if (S.money < autoCost()) { msg(Tx`Automatizacija košta ${autoCost()} $.`, true); return; }
  S.money -= autoCost(); S.led.buy += autoCost(); S.auto = true;
  const m = meta(), rate = Math.min(AUTO_MAX, Math.max(30, Math.round((S.lastPay || 80) * .4 / 5) * 5)); S.autoRate = rate;
  const keep = Math.floor(S.money * .5); m.auto[MAP.id] = rate; m.bank = (m.bank || 0) + keep; S.money = 0; metaSave(m); SFX.win(); save();
  recInc("auto"); const ln = lvUp(); banner(Tx`Kvart ${qNum(MAP)} radi sam!`, Tx`Donosi +${rate} $ svake zore dok igraš u drugim kvartovima. Pola novca (${m.bank} $) nosiš sa sobom, pola ostaje za održavanje. Sledeći kvart je teži.` + " " + ln);
  setTimeout(IZM ? () => goalsOpen("lv") : openPicker, 2600);
}

$("btnBackup").onclick = () => { SFX.click(); backupFile(); };
$("btnRestore").onclick = () => { SFX.click(); $("bkFile").value = ""; $("bkFile").click(); };
$("bkFile").onchange = e => { const f = e.target.files && e.target.files[0]; if (f) backupLoad(f); };
$("btnNew2").onclick = () => { clearSave(); saved = null; resetGame(); try { localStorage.removeItem(TUT_KEY); } catch (e) {} begin(); setTimeout(tutStart, 500); msg(Tx("Nova igra. Srećno!")); };
let newArm = 0;
$("btnNew").onclick = () => {
  const b = $("btnNew");
  if (Date.now() - newArm > 3000) { newArm = Date.now(); b.textContent = Tx("Sigurno? Dodirni ponovo"); b.classList.add("danger"); setTimeout(() => { b.textContent = Tx("Nova igra"); b.classList.remove("danger"); }, 3000); return; }
  newArm = 0; b.textContent = Tx("Nova igra"); b.classList.remove("danger");
  clearSave(); resetGame(); setTool(null); setShop(false); try { localStorage.removeItem(TUT_KEY); } catch (e) {} begin(); setTimeout(tutStart, 500); msg(Tx("Nova igra. Srećno!"));   // a new game offers the tutorial again (it can be skipped with "Igram sam")
};
$("btnHelp").onclick = () => { ov.hidden = false; S.paused = true; ovFold("cityBox", false); ovFold("howBox", true); if (S.started) $("introP").hidden = true; document.querySelector("#ov .card").scrollTop = 0; $("btnTut").hidden = !S.started; if (S.started) $("btnStart").textContent = Tx("Nastavi"); $("btnNew2").hidden = true; };
const SVG_SND_ON = '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SVG_SND_OFF = '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
const ICO_THIEF = '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="#ffd84a" stroke-width="2"><path d="M3 11c2-3 5-4 9-4s7 1 9 4c-2 3-5 4-9 4s-7-1-9-4z"/><circle cx="9" cy="11" r="1.5" fill="#ffd84a"/><circle cx="15" cy="11" r="1.5" fill="#ffd84a"/></svg>';
const ICO_HOOD = '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="#ff6b5b" stroke-width="2"><path d="M12 3c-4 0-7 3-7 8v6h14v-6c0-5-3-8-7-8z"/><circle cx="9.5" cy="11" r="1.2" fill="#ff6b5b"/><circle cx="14.5" cy="11" r="1.2" fill="#ff6b5b"/></svg>';
// background music: soft chords and a slow arpeggio, calmer at night. Made with Web Audio, no files.
const MUSIC = (() => {
  let ac = null, on = true, timer = null, step = 0, master = null, next = 0;
  try { on = localStorage.getItem("lightThemUp.music") !== "off"; } catch (e) {}
  const CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am F C G
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function note(n, t, dur, vol, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.6, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05); }
  function tick() {
    if (!ac) return;
    while (next < ac.currentTime + .6) {
      const ch = CH[Math.floor(step / 8) % 4], night = S.phase === "night", t = next;
      if (step % 8 === 0) for (const n of ch) { note(n, t, 4.2, .02, "triangle"); note(n - 12, t, 4.2, .012, "sine"); }
      const arp = [0, 1, 2, 1, 0, 2, 1, 2][step % 8]; if (!night || step % 2 === 0) note(ch[arp] + 12, t, .9, night ? .009 : .013, "sine");
      step++; next += night ? .55 : .45;
    }
  }
  function start() {
    if (!on || SFX.muted || timer) return;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1800; master.connect(f); f.connect(ac.destination); }
      if (ac.state === "suspended") ac.resume();
      next = ac.currentTime + .1; timer = setInterval(tick, 200);
    } catch (e) {}
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } try { if (ac && ac.state === "running") ac.suspend(); } catch (e) {} }
  return {start, stop, get on() { return on; }, set on(v) { on = v; try { localStorage.setItem("lightThemUp.music", v ? "on" : "off"); } catch (e) {} if (v) start(); else stop(); }};
})();
// ---------- Ambient sound: night crickets, the hum of the lamps, van engines, rain and thunder, birds by day (no files, all made here) ----------
const AMB = (() => {
  let ac = null, out = null, nb = null, hum = null, eng = null, rain = null, wind = null, chirpT = 2, birdT = 4, dogT = 9, carT = 6, lastL = 0;
  const g = (v) => { const n = ac.createGain(); n.gain.value = v; return n; };
  function init() {
    if (ac) return true;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = g(1); out.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = g(0); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(); return gg; };
      rain = noise("bandpass", 2400, .6); wind = noise("lowpass", 380, .7);
      { const o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 100; o2.type = "sine"; o2.frequency.value = 200; fl.type = "lowpass"; fl.frequency.value = 420; hum = g(0); o.connect(fl); o2.connect(fl); fl.connect(hum); hum.connect(out); o.start(); o2.start(); }   // mains hum of the lamps
      { const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = g(6), fl = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 52; lfo.frequency.value = 7; lfo.connect(lg); lg.connect(o.frequency); fl.type = "lowpass"; fl.frequency.value = 260; eng = g(0); o.connect(fl); fl.connect(eng); eng.connect(out); o.start(); lfo.start(); }   // van engine
      return true;
    } catch (e) { ac = null; return false; }
  }
  const to = (n, v) => { try { n.gain.setTargetAtTime(v, ac.currentTime, .4); } catch (e) {} };
  function blip(f, f2, dur, vol, type = "sine", at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), gg = g(0); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(vol, t + dur * .2); gg.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + dur + .02); }
  function thunder() { const t = ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gg = g(0); s.buffer = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = s.buffer.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .98 + (Math.random() * 2 - 1) * .2; d[i] = v; } fl.type = "lowpass"; fl.frequency.value = 160; gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(.5, t + .08); gg.gain.exponentialRampToValueAtTime(.001, t + 2.8); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(t); }
  // a dog barking somewhere in the quarter: two or three short, rough "woofs"
  function bark(vol) { const n = 1 + (Math.random() * 3 | 0), f0 = 260 + Math.random() * 160, pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
    const fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1100; if (pan) { pan.pan.value = Math.random() * 1.6 - .8; fl.connect(pan); pan.connect(out); } else fl.connect(out);
    for (let k = 0; k < n; k++) { const t = ac.currentTime + k * (.22 + Math.random() * .08), o = ac.createOscillator(), gg = g(0); o.type = "sawtooth";
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .62, t + .13); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(vol, t + .015); gg.gain.exponentialRampToValueAtTime(.0005, t + .16);
      o.connect(gg); gg.connect(fl); o.start(t); o.stop(t + .18); } }
  // a car passing on a far-off road: road noise that swells and fades, its pitch sliding down as it goes by
  function farCar(vol) { const t = ac.currentTime, d = 3 + Math.random() * 2.5, src = ac.createBufferSource(), fl = ac.createBiquadFilter(), gg = g(0); src.buffer = nb; src.loop = true;
    fl.type = "lowpass"; fl.Q.value = 1.2; fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(720, t + d * .5); fl.frequency.linearRampToValueAtTime(240, t + d);
    gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(vol, t + d * .5); gg.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(fl); fl.connect(gg); gg.connect(out); src.start(t, Math.random() * 1.5); src.stop(t + d + .05); }
  let on = false;
  function update(dt) {
    const want = S.started && !S.paused && !SFX.muted && !document.hidden;
    if (!want) { if (on && ac) { try { ac.suspend(); } catch (e) {} } on = false; return; }
    if (!ac) return;   // created on the first touch, browsers do not allow sound before that
    if (!on) { try { ac.resume(); } catch (e) {} on = true; }
    const night = S.phase === "night", wx = night ? S.weather : "";
    const lit = slots.filter(s => isLit(s)).length, moving = vans.filter(v => v.state === "drive" || v.state === "return").length;
    to(hum, night ? Math.min(.012, .0018 * Math.sqrt(lit)) : 0);
    // a dark quarter is a quiet quarter: crickets, dogs and far-off cars get louder as more lamps shine
    const sh = night ? litShare() : 1, life = night ? .3 + .7 * (sh == null ? 0 : sh) : 1, wet = wx === "rain" || wx === "storm";
    to(eng, Math.min(2, moving) * .022);
    to(rain, wx === "storm" ? .07 : wx === "rain" ? .045 : wx === "snow" ? .006 : 0);
    to(wind, wx === "snow" || wx === "storm" ? .05 : wx === "fog" ? .02 : night ? .012 : .008);
    if (S.lightning > lastL + .3) thunder(); lastL = S.lightning;
    if (night && wx !== "storm" && wx !== "rain" && wx !== "snow" && SEASON().id !== "winter") { chirpT -= dt; if (chirpT <= 0) { chirpT = .6 + Math.random() * 2.4; const f = 4200 + Math.random() * 900, n = 2 + (Math.random() * 3 | 0); for (let k = 0; k < n; k++) blip(f, 0, .05, .006 * life, "sine", k * .09); } }   // crickets
    dogT -= dt; if (dogT <= 0) { const rowdy = night && (hoods.length || thieves.length); dogT = (night ? 7 + Math.random() * 16 : 20 + Math.random() * 30) * (rowdy ? .45 : 1) * (wet ? 2 : 1); bark(.022 * life * (.45 + Math.random() * .55)); }   // dogs, more of them when hooligans or thieves are about
    carT -= dt; if (carT <= 0) { carT = (night ? 9 + Math.random() * 18 : 5 + Math.random() * 10); farCar((wet ? .03 : .02) * life * (.5 + Math.random() * .5)); }   // cars on far-off roads
    if (!night && wx === "") { birdT -= dt; if (birdT <= 0) { birdT = 2 + Math.random() * 5; const f = 2400 + Math.random() * 1600; blip(f, f * 1.4, .12, .01); blip(f * 1.3, f * .9, .14, .008, "sine", .16); } }   // birds by day
  }
  const kick = () => { if (!SFX.muted && init() && ac.state === "suspended" && S.started && !S.paused) try { ac.resume(); } catch (e) {} };
  addEventListener("pointerdown", kick, {passive:true}); addEventListener("keydown", kick);
  return {update};
})();
function setSoundBtn() { const b = $("btnSound"); b.innerHTML = SFX.muted ? SVG_SND_OFF : SVG_SND_ON; b.setAttribute("aria-pressed", String(!SFX.muted)); b.title = SFX.muted ? Tx("Zvuk je isključen") : !MUSIC.on ? Tx("Samo zvukovi, bez muzike") : Tx("Zvuk i muzika"); }
setSoundBtn(); $("btnSound").onclick = () => {   // three steps: sound and music, sound only, silence
  if (!SFX.muted && MUSIC.on) { MUSIC.on = false; msg(Tx("Muzika je isključena, zvukovi rade.")); }
  else if (!SFX.muted) { SFX.toggle(); MUSIC.stop(); msg(Tx("Zvuk je isključen.")); }
  else { SFX.toggle(); MUSIC.on = true; msg(Tx("Zvuk i muzika su uključeni.")); }
  setSoundBtn(); };
document.addEventListener("visibilitychange", () => { if (document.hidden) MUSIC.stop(); else if (S.started) MUSIC.start(); });
$("btnPause").onclick = () => { if (!S.started) return; S.paused = !S.paused; setPauseLabel(); };
$("btnSkip").onclick = () => { if (S.phase === "day") S.phaseT = 0; };
document.addEventListener("keydown", e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;   // typing a town name must not pick lamps or pause
  if (e.key === "Escape" && document.body.classList.contains("shop-open")) { setShop(false); return; }   // Esc: first close the Shop, then cancel the placement, then drop the tool
  if (e.key === "Escape" && S.pending && !S.pending.lamp && !S.pending.job) { $("btnCancel").click(); return; }
  const k = {"1":"ul", "2":"kl", "3":"fe", "4":"re", "5":"ref"}[e.key];
  if (e.key === "4" && S.started && ov.hidden) startPatrol();
  else if (k) setTool(k); else if (e.key === "b" || e.key === "B") cycleBulb(); else if (e.key === "Escape") { setTool(null); S.addon = null; } else if (e.key === "h" || e.key === "H") { S.heat = !S.heat; }
  else if ((e.key === " " || e.key === "p" || e.key === "P") && S.started && ov.hidden) { e.preventDefault(); $("btnPause").click(); }
});
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => { if (document.hidden) { hiddenAt = Date.now(); save(); if (S.started && !S.paused) $("btnPause").click(); } else if (hiddenAt && S.started) { const t = hiddenAt; hiddenAt = 0; awayReport(t); } });
window.addEventListener("pagehide", save);

const UP_ICO = {upCrane:"crane", upArmor:"armor", upInd:"factory", upCen:"center", upHeat:"heat", upFixAll:"fixall", upSensor:"sensor", upGlass:"glass", upDispatch:"dispatch", upSvcBulb:"fixall", upMgr:"wrench", upAds:"bolt", upMarket:"center", upContract:"tender", upPbox:"bolt", upHomes:"plot", upProj:"sun", upLoan:"bank", upTender:"tender", upGen:"gen", upTrafo:"bolt", upSolar:"sun", upXmas:"star", upUps:"ups", upGuard:"armor", upCop:"armor", upPlow:"van", upGenFix:"wrench", upVan:"van", upNarVan:"van", upSpeed:"van", upPlot:"plot"};
const setH = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };   // rewrite a button only when its text changes: a rewrite in the middle of a tap swallowed the click on the phone
const fmtK = v => v >= 1e6 ? +(v / 1e6).toFixed(2) + "M" : v >= 1e4 ? +(v / 1e3).toFixed(1) + "k" : v;
function setUp(el, title, desc, cost) {
  const can = cost != null && S.money >= cost, ic = UP_ICO[el.id];
  const h = Tx`<b>${ic ? svgI(SHOP_ICO[ic] || TY_ICO[ic], "svg-ico up-ico") : ""}${title}</b><span>${desc}</span><span>${cost == null ? Tx("Maksimum") : Tx`<em>${fmtK(cost)} $</em>`}</span>`;
  setH(el, h);
  el.disabled = cost == null; el.classList.toggle("cant", cost != null && !can);
}
// The Shop shows what can be bought now. Bought and locked upgrades wait in two folded rows under the list, whole sections fold by their title.
const UPG = (() => {
  const end = document.querySelector(".side .rules"), mk = name => { const d = document.createElement("details"); d.className = "up-grp sec-done"; d.hidden = true; d.innerHTML = `<summary>${name} <i></i></summary><div class="ups"></div>`; end.before(d); return d; };
  const list = [...document.querySelectorAll(".sec-ups > .ups > .up")]; list.forEach((e, i) => { e._ord = i; e._box = e.parentNode; });
  return {list, own:mk(Tx("Kupljeno")), lock:mk(Tx("Zaključano"))};
})();
let upTap = -1e9; $("side").addEventListener("pointerdown", () => { upTap = performance.now(); });
function upGroup(now) {
  if (!now && performance.now() - upTap < 1500) return;   // nothing moves right after a tap, so a second tap never lands on another button
  for (const e of UPG.list) {
    const t = (e.querySelector("span:last-child") || e).textContent, k = e.id === "upGenFix" ? "" : t === Tx("Zaključano") || t.startsWith("🔒") ? "lock" : e.disabled && (t === Tx("Kupljeno") || t === Tx("Maksimum")) ? "own" : "";
    const to = k ? UPG[k].lastChild : e._box; if (e.parentNode !== to) to.insertBefore(e, [...to.children].find(c => c._ord > e._ord) || null);
  }
  for (const d of [UPG.own, UPG.lock]) { const n = [...d.lastChild.children].filter(e => !e.hidden).length, i = d.querySelector("summary i"); d.hidden = !n; if (i.textContent !== String(n)) i.textContent = n; }
  for (const sec of SECS) { const u = sec.querySelector(".ups"); if (u) sec.hidden = !sec.querySelector("p") && ![...u.children].some(e => !e.hidden); }
}
const FOLDS = (() => { try { return JSON.parse(localStorage.getItem("lightThemUp.folds")) || {}; } catch (e) { return {}; } })();   // {"sec-ads": 1 folded, 0 open}
const foldKey = sec => ["sec-firms", "sec-ads", "sec-inv", "sec-pow", "sec-crew", "sec-town", "sec-fin"].find(c => sec.classList.contains(c));
function foldSet(sec, on, keep) {
  sec.classList.toggle("folded", on); sec.querySelector("h2").setAttribute("aria-expanded", String(!on));
  if (keep) { FOLDS[foldKey(sec)] = on ? 1 : 0; try { localStorage.setItem("lightThemUp.folds", JSON.stringify(FOLDS)); } catch (e) {} }
}
const SECS = [...document.querySelectorAll(".sec-ups")];
for (const sec of SECS) {
  const h = sec.querySelector("h2"), k = foldKey(sec); h.tabIndex = 0; h.setAttribute("role", "button");
  const go = e => { if (e.target.closest("button")) return; if (e.type === "keydown") { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); } foldSet(sec, !sec.classList.contains("folded"), true); };
  h.addEventListener("click", go); h.addEventListener("keydown", go);
  foldSet(sec, FOLDS[k] != null ? !!FOLDS[k] : k !== "sec-firms" && k !== "sec-pow");
}
function foldDots() { for (const sec of SECS) sec.classList.toggle("can", sec.classList.contains("folded") && !!sec.querySelector(".up:not(.cant):not(:disabled):not([hidden]), .firm-btns button:not(.cant):not(:disabled)")); }   // folded, but something in it can be bought now
let lastSub = false, lastLm = 0;
const fmtT = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function updateUI() {
  if (VH() !== lastVH) { fitStage(); resize(); }
  if (tmp && S.pending !== tmp && !pal && !drag) dropTmp();
  { const G = S.gang, g = $("gang"), pr = Math.round(G.presence), rg = Math.round(G.rage);
    g.classList.toggle("gone", G.gone); g.classList.toggle("mad", !G.gone && rg > 50);
    if (G.gone) { $("gangR").textContent = ""; g.querySelectorAll(".gb").forEach(e => e.hidden = true); }
    const nT = thieves.length; $("gang").title = nT ? Tx`Lopova u kvartu: ${nT}` : Tx("Banda: prisustvo i bes");
    if (G.gone) { $("gangP").innerHTML = nT ? Tx`${ICO_THIEF} Lopovi: ${nT}` : Tx`Nova banda za ${Math.max(0, G.back - S.night)} n.`; }
    else { const nH = hoods.filter(h => h.state !== "flee").length; $("gangP").innerHTML = Tx`Banda${G.lv > 1 ? " " + G.lv : ""} ${pr}%` + (nT ? ` · ${ICO_THIEF} ${nT}` : "") + (nH ? ` · ${ICO_HOOD} ${nH}` : ""); $("gangR").textContent = rg > 50 ? Tx`Bes ${rg}%!` : Tx`Bes ${rg}%`; g.querySelectorAll(".gb").forEach(e => e.hidden = false);
      $("gPb").style.width = Math.min(100, pr) + "%"; $("gRb").style.width = Math.min(100, rg) + "%"; } }
  $("hMoney").textContent = Math.floor(S.money) + " $";
  $("hIncL").textContent = S.phase === "day" ? Tx("Dnevnica") : Tx("Prihod");
  { const ps = S.pending, tm = toolModel(), t = ps && tm ? Tx("Postavi") + " · " + (ps.lamp ? tm.cost : instCost(tm, ps)) + " $" : Tx("Postavi"); if ($("btnPlace").textContent !== t) $("btnPlace").textContent = t; }   // the price, with the cable, right on the button
  { const inc = S.inc + FIRMS.reduce((a, F) => { const f = S.firm && S.firm[F.id]; return a + (f && f.n && f.m ? firmPay(F) / F.t : 0); }, 0);   // managed businesses count in the income chip
    $("hInc").textContent = (inc >= 0 ? "+" : "−") + (Math.abs(inc) >= 1000 ? fmtK(Math.round(Math.abs(inc))) : Math.abs(inc).toFixed(1)) + "/s";
    $("hInc").style.color = inc > 0 ? "var(--good)" : inc < 0 ? "var(--bad)" : ""; }
  $("hCover").textContent = Math.floor(S.cover * 100) + "%";
  $("hCover").style.color = S.cover > .95 ? "var(--good)" : S.cover > .6 ? "var(--warn)" : "var(--bad)";
  const pw = v => Number.isInteger(v) ? v : v.toFixed(1);
  $("hPow").textContent = pw(S.used + (S.adUsed || 0) + spicX) + "/" + genCap();
  $("hPowL").textContent = `Gen ${Math.round(S.genHp * 100)}%`; $("hPowL").title = Tx("Ispravnost generatora");
  $("hPowL").style.color = S.genHp < .3 ? "var(--bad)" : S.genHp < .6 ? "var(--warn)" : "";
  $("hPow").style.color = S.overload || S.out > 0 || S.trip > 0 || S.genHp <= 0 || S.load > .95 ? "var(--bad)" : S.load > .8 ? "var(--sodium)" : S.load > 0 ? "var(--good)" : "";
  if (S.out > 0 && !S.upsOn) $("hPow").textContent = "½ " + pw(S.used + (S.adUsed || 0) + spicX) + "/" + Math.floor(genCap() / 2);
  if (S.trip > 0) $("hPow").textContent = S.upsOn ? "UPS " + Math.ceil(S.upsCharge) + "s" : "OFF";
  $("hPhase").textContent = (S.phase === "day" ? "Dan " : Tx("Noć ")) + S.night;
  $("hPhaseT").textContent = (S.phase === "day" ? Tx("do noći ") : Tx("do zore ")) + fmtT(Math.max(0, S.phaseT));
  $("hPhaseC").classList.toggle("day", S.phase === "day");
  { const ico = $("hPhaseIco"), want = S.phase === "day" ? "sun" : "moon"; if (ico.dataset.k !== want) { ico.dataset.k = want; ico.innerHTML = UI_ICO[want]; } }
  $("btnSkip").hidden = !(S.phase === "day" && S.started);
  $("btnRef").classList.toggle("off", S.phase !== "night");
  document.body.classList.toggle("bignight", !!S.big && S.phase === "night");
  { const placing = !!(S.pending && toolModel()) && !(brushOn() && drag && !drag.moved), ax = placing && !S.pending.lamp ? S.pending.axis : "";
    $("placeBar").hidden = !placing; $("actions").hidden = placing; $("btnHint").hidden = !toolModel();
    $("mvL").hidden = $("mvR").hidden = $("mvU").hidden = $("mvD").hidden = !ax; if (S.pending) bulbAsk = false; bulbPickUI(); brushUI(); }
  $("btnRef").querySelector("span").textContent = refls.length ? `${refls.length}/${REF.max}` : `${REF.cost} $`;
  { const c = pboxNext(), n = (S.pbox || []).length; setUp($("upPbox"), Tx("Razvodni ormar"), S.tool === "pbox" ? Tx("Dodirni mapu gde da ga postavim") : Tx`Postaviš ga gde hoćeš: lampe oko njega imaju kratak kabl i jeftinije su. +${PBOX_CAP} struje. Imaš ${n} od ${PBOX_COST.length}`, c); }
  setUp($("upGen"), Tx("Jači generator"), Tx`Nivo ${S.genLv + 1}, kapacitet ${GEN_CAP[S.genLv]}${S.genLv < 3 ? " → " + GEN_CAP[S.genLv + 1] : ""}`, GEN_COST[S.genLv]);
  setUp($("upTrafo"), Tx("Trafostanica"), S.genLv < 3 ? Tx("Prvo jači generator do kraja") : Tx`+${TRAFO_CAP} struje. Imaš ${S.trafo || 0} od ${TRAFO_COST.length}`, S.genLv < 3 ? null : TRAFO_COST[S.trafo || 0]);
  if (S.genLv < 3) $("upTrafo").querySelector("span:last-child").textContent = Tx("Zaključano");
  setUp($("upSolar"), Tx("Solarni paneli"), S.unlocked ? Tx`+${SOLAR_CAP} struje i 30% jeftinija struja` : Tx("Posle kupovine starog kvarta"), S.unlocked && !S.solar ? SOLAR_COST : null);
  if (!S.unlocked) $("upSolar").querySelector("span:last-child").textContent = Tx("Zaključano");
  setUp($("upGuard"), Tx("Čuvar generatora"), S.guard ? Tx("Ograda i čuvar hvataju diverzante") : Tx("Ograda i čuvar: diverzant ne stigne da ugasi generator"), S.guard ? null : GUARD_COST); $("upGuard").hidden = !S.guard && S.night < HARD_FROM;
  $("upXmas").hidden = !xmasNow();
  if (xmasNow()) setUp($("upXmas"), Tx("Novogodišnji ukrasi"), xmasBought() ? Tx("Postavljeni: girlande na lampama i lampice na krovovima. Stanari su srećniji, noću +10% para.") : Tx("Girlande na svim lampama i lampice na krovovima. Stanari brže postaju srećni i plaćaju 10% više do 15. januara."), xmasBought() ? null : xmasCost());
  if (xmasBought()) $("upXmas").querySelector("span:last-child").textContent = Tx("Kupljeno");
  setUp($("upUps"), Tx("UPS baterija"), S.ups ? Tx`Drži svetla ${UPS_SEC}s kad generator stane. Puni se danju` : Tx`Kad generator štucne ili osigurač iskoči, drži svetla još ${UPS_SEC}s`, S.ups ? null : UPS_COST);
  { const id = S.svcBulb || "auto", B = BULBS[id];
    setUp($("upSvcBulb"), Tx("Servis stavlja"), id === "auto" ? Tx("Istu sijalicu, a štedljivu kad je generator preko 85%. Dodirni da promeniš") : id === "same" ? Tx("Istu sijalicu kakva je bila. Dodirni da promeniš") : Tx`${B.name}: struja ${B.power}, vek ${B.life}s. Dodirni da promeniš`, 0);
    const e = $("upSvcBulb"); e.disabled = false; e.classList.remove("cant"); setH(e.querySelector("span:last-child"), `<span class="sw on">${esc(svcName(id))}</span>`); }
  setUp($("upDispatch"), Tx("Auto-dispečing"), S.dispatch ? (S.dispOff ? Tx("Isključen: dodirni da ga uključiš") : Tx("Servis sam ide na kvarove. Dodirni da isključiš")) : Tx("Servis sam popravlja lampe čim ima para"), S.dispatch ? null : DISPATCH_COST);
  if (S.dispatch) { const e = $("upDispatch"); e.disabled = false; e.classList.toggle("toggle-off", S.dispOff); setH(e.querySelector("span:last-child"), S.dispOff ? Tx('<span class="sw">ISKLJ</span>') : Tx('<span class="sw on">UKLJ</span>')); } else $("upDispatch").classList.remove("toggle-off");
  { const fl = fixList(), tot = fl.reduce((a, f) => a + f.cost, 0);
    setUp($("upFixAll"), Tx("Popravi / zameni sve"), fl.length ? Tx`${fl.length} lamp${fl.length === 1 ? "a" : "i"}: razbijene, izgorele i ispod 20% veka` : Tx("Sve lampe su ispravne"), fl.length ? tot : null);
    if (!fl.length) $("upFixAll").querySelector("span:last-child").textContent = Tx("Nema posla"); }
  { const ns = slots.filter(s => s.lamp && s.lamp.sensor).length, ng = slots.filter(s => s.lamp && s.lamp.glass).length;
    setUp($("upSensor"), Tx("Senzor pokreta"), Tx`Za jednu lampu: 0 struje dok niko ne priđe, plaši huligane. Ugrađeno ${ns}`, SENSOR_COST);
    setUp($("upGlass"), Tx("Ojačano staklo"), Tx`Za jednu lampu: duplo trpi kamenice. Ugrađeno ${ng}`, GLASS_COST);
    $("upSensor").classList.toggle("armed", S.addon === "sensor"); $("upGlass").classList.toggle("armed", S.addon === "glass"); }
  if (S.started && stars() !== S.lastStars) { const up = stars() > S.lastStars; S.lastStars = stars();
    if (up) { SFX.win(); banner(Tx`Reputacija ${starStr(stars())}`, Tx`Nova nagrada: ${STAR_PERK[stars() - 1]}.`); } else msg(Tx`Reputacija je pala na ${starStr(stars())}.`, true); }
  if (subsidy() !== lastSub) { lastSub = subsidy(); BULBS.led.cost = lastSub ? 27 : 32; refreshTools(); if (lastSub) S.tips.rep75 = 1; }
  setUp($("upCrane"), Tx("Dizalica (korpa)"), S.crane ? Tx("Ulični stubovi se montiraju duplo brže") : Tx("Duplo brža montaža uličnih stubova"), S.crane ? null : CRANE_COST);
  setUp($("upArmor"), Tx("Oklopni kombi"), S.armor ? Tx("Majstori rade i pod kamenicama") : Tx("Obični majstori čekaju kad su huligani blizu"), S.armor ? null : ARMOR_COST);
  setUp($("upInd"), Tx("Industrijska zona"), S.zInd ? (IND_RING ? Tx("Fabrike plaćaju +60%, vole LED, i ulice oko njih") : Tx("Fabrike plaćaju +60%, vole LED")) : Tx("Fabrike plaćaju +60%, traže jaku LED rasvetu"), S.zInd ? null : ZONES2.ind.cost);
  setUp($("upCen"), Tx("Centar · Šetalište"), S.zCen ? Tx("+40% prihoda, vole toplo svetlo") : Tx("+40% prihoda, traži fenjere i klasične stubove"), S.zCen ? null : ZONES2.cen.cost);
  for (const id of ["upCrane", "upArmor", "upInd", "upCen"]) if ($(id).disabled) $(id).querySelector("span:last-child").textContent = Tx("Kupljeno");
  setUp($("upHeat"), Tx("Toplotna mapa zadovoljstva"), Tx("Kuće obojene po zadovoljstvu: zeleno srećni, crveno nezadovoljni (taster H)"), null);
  { const e = $("upHeat"); e.disabled = false; setH(e.querySelector("span:last-child"), S.heat ? Tx('<span class="sw on">UKLJ</span>') : Tx('<span class="sw">ISKLJ</span>')); }
  { const n = Object.keys(S.mgr).length, free = MGR_AREAS().filter(([a]) => !S.mgr[a]).length;
    const hire = free && n < MGR_COST.length, u = !hire && mgrNext(), list = Object.keys(S.mgr).map(a => `${mgrName(a)} (${mgrLv(a)}★)`).join(", ");
    setUp($("upMgr"), hire ? Tx("Majstor za deo kvarta") : u ? Tx`Obuka: ${mgrName(u.a)} → ${mgrTitle(u.lv + 1)}` : Tx("Majstori"),
      !n ? Tx`Sam održava jedan deo kvarta: popravlja i menja istrošene sijalice danju, upola cene. Plata ${MGR_WAGE} $ po zori.`
        : u ? (u.lv + 1 >= 3 ? Tx`Noću tera huligane, a dok nisi u igri drži deo ispravnim. Imaš: ${list}. Plata ${MGR_WAGE} $ po zvezdici.` : Tx`Menja sijalice na 40–20% veka (najjeftinije), radovi 20% jeftiniji. Imaš: ${list}. Plata ${MGR_WAGE} $ po zvezdici.`)
        : hire ? Tx`Imaš: ${list}. Plata ${MGR_WAGE} $ po zvezdici, svake zore.` : Tx`Svi su šefovi ekipe: ${list}.`,
      hire ? MGR_COST[n] : u ? u.cost : null); }
  for (const k in INV) { const I = INV[k], id = "up" + k[0].toUpperCase() + k.slice(1), e = $(id); if (!e) continue;
    const lv = invLv(k), max = lv >= I.max;
    setUp(e, invTitle(k) + (lv ? ` <small class="lvl">${lv}/${I.max}</small>` : ""), invDesc(k), max ? null : invCost(k));
    if (!max && !I.need(lv)) { e.classList.add("cant"); e.querySelector("span:last-child").textContent = Tx("Zaključano"); } }
  firmUI(); dealUI(); ccUI(); rivalUI(); adUI(); propUI(); narUI(); galaUI(); nextQUI();
  { const P = projNext(), e = $("upProj"); if (e) { setUp(e, Tx`Veliki projekat ${Math.min(PROJ.length, (S.proj | 0) + 1)}/${PROJ.length}` + (P ? ": " + projName(P.id) : ""),
      P ? Tx`Stanari plaćaju još +${Math.round(P.k * 100)}% (sad +${Math.round((projMult() - 1) * 100)}%). Važi do prestiža.` : Tx`Svi projekti su gotovi: stanari plaćaju +${Math.round((projMult() - 1) * 100)}%.`, P ? P.cost : null); } }
  $("invGrow").textContent = Tx`Rast kvarta: stanari plaćaju +${grPct()}%${PRES.pts ? Tx` · prestiž +${presPct()}%` : ""}` + (S.proj ? Tx` · projekti +${Math.round((projMult() - 1) * 100)}%` : "") + " · " + Tx`kuća može da raste do ${grMax()} koraka`;
  setUp($("upLoan"), Tx("Kredit u banci"), S.loan > 0 ? Tx`Dug ${S.loan} $, rata ${LOAN_RATE} $ svake zore` : Tx`+${LOAN_AMOUNT} $ odmah, vraćaš ${LOAN_BACK} $ u ratama`, null);
  { const e = $("upLoan"); e.disabled = S.loan > 0; setH(e.querySelector("span:last-child"), S.loan > 0 ? Tx("Otplaćuješ") : Tx`<em>+${LOAN_AMOUNT} $</em>`); e.classList.remove("cant"); }
  { const e = $("upTender"), T = S.tender; setH(e, Tx`<b>${svgI(TY_ICO.tender, "svg-ico up-ico")}Gradski tender</b><span>${T ? tenderText(T) : S.night < 3 ? Tx("Grad nudi tendere od 3. noći") : Tx("Novi tender stiže uskoro")}</span><span>${svgI(TY_ICO.star, "svg-ico up-ico")}${starStr(stars())} ${S.rep}/100 · ${STAR_PERK[stars() - 1]} · struja −${Math.round(repDiscount() * 100)}%</span>`); e.disabled = false; }
  setUp($("upGenFix"), Tx("Servis generatora"), Tx`Ispravnost ${Math.round(S.genHp * 100)}%. Najduže traje na 80–85% opterećenja`, genFixCost());
  setUp($("upVan"), Tx("Servisno vozilo"), Tx`Imaš ${svcN()} od 4 · plata +20 $ po zori`, VAN_COST[svcN() - 1]);
  { const e = $("upNarVan"), V = NAR_VAN[S.nar.vans], lock = V && narLv() < V.lv; e.hidden = !narOpen();
    setUp(e, Tx("Kombi za narudžbine"), (S.nar.vans ? Tx`Imaš ${S.nar.vans} od ${NAR_VAN.length} · toliko poslova odjednom` : Tx("Vozi narudžbine, a servisni kombi samo popravlja")) + " · " + Tx("plata +20 $ po zori"), lock ? null : V ? V.cost : null);
    if (lock) { const t = "🔒 " + Tx`Nivo firme ${V.lv}`, q = e.querySelector("span:last-child"); if (q.textContent !== t) q.textContent = t; } }
  setUp($("upSpeed"), Tx("Brža vozila i majstori"), Tx`Brzina ${Math.round(SPEED_MULT[S.speedLv] * 100)}% · plata +10 $ po zori · sad plate ${wageOf()} $`, SPEED_COST[S.speedLv]);
  setUp($("upCop"), Tx("Lokalna policija"), S.cop ? Tx`Obilazi kvart danju i noću · plata ${COP.wage} $ po zori` : Tx`Kola stalno obilaze kvart, teraju huligane i jure lopove u blizini · plata ${COP.wage} $ po zori`, S.cop ? null : COP.cost); $("upCop").hidden = !S.cop && S.night < 2;
  $("upPlow").hidden = !S.plow && !snowOn() && !snowing(); setUp($("upPlow"), Tx("Čistač snega"), S.plow ? Tx`Čisti kad padne sneg · plata ${PLOW.wage} $ po zori, samo dok ima snega` : Tx`Čisti ulice: gde prođe, vozila idu brže, a grad plaća do ${PLOW.pay} $ po zori`, S.plow ? null : PLOW.cost); if (S.plow) $("upPlow").querySelector("span:last-child").textContent = Tx("Kupljeno");
  if (S.cop) $("upCop").querySelector("span:last-child").textContent = Tx("Kupljeno");
  { const e = $("upPatrol"), busy = S.patrol || S.calm > 0;
    setH(e, Tx`<b>${svgI(SHOP_ICO.van, "svg-ico up-ico")}Patrola</b><span>${S.patrol ? Tx("Obilazi kvart…") : S.calm > 0 ? Tx`Kvart je miran još ${Math.ceil(S.calm)} s` : S.phase !== "night" ? Tx("Izlazi samo noću") : Tx("Obiđe kvart, pa 30 s nema huligana")}</span><span><em>${PATROL.cost} $</em></span>`);
    e.disabled = !!busy || S.phase !== "night"; e.classList.toggle("cant", S.money < PATROL.cost); }
  if (MAP) { setUp($("upPlot"), S.auto ? Tx("Kvart radi sam") : Tx("Automatizuj kvart"), S.auto ? Tx`+${S.autoRate || 0} $ svake zore u drugim kvartovima` : S.goal >= 1 ? Tx("Kvart radi sam, a ti prelaziš u susedni") : Tx`Prvo osvetli 90% ulica (sad ${Math.floor(S.cover * 100)}%)`, autoCost());
    if (S.auto) { const e = $("upPlot"); e.disabled = false; e.classList.remove("cant"); e.querySelector("span:last-child").textContent = Tx("Izaberi kvart"); } else if (S.goal < 1) $("upPlot").classList.add("cant"); }
  else setUp($("upPlot"), Tx("Stari kvart"), S.unlocked ? Tx("Kupljen, jug mape") : Tx("Novi plac na jugu, 10 mesta"), S.unlocked ? null : PLOT_COST);
  upGroup(); foldDots();
  $("fScared").textContent = S.scared; $("fBroken").textContent = S.broken; $("fHoods").textContent = hoods.filter(h => h.state !== "flee").length;
  const any = [S.genHp < .6 ? genFixCost() : null, GEN_COST[S.genLv], VAN_COST[svcN() - 1], narOpen() && NAR_VAN[S.nar.vans] && narLv() >= NAR_VAN[S.nar.vans].lv ? NAR_VAN[S.nar.vans].cost : null, SPEED_COST[S.speedLv], MAP ? (S.goal >= 1 && !S.auto ? autoCost() : null) : S.unlocked ? null : PLOT_COST,
    S.genLv >= 3 ? TRAFO_COST[S.trafo || 0] : null, S.unlocked && !S.solar ? SOLAR_COST : null, S.ups ? null : UPS_COST, S.dispatch ? null : DISPATCH_COST,
    S.crane ? null : CRANE_COST, S.armor ? null : ARMOR_COST, ...Object.keys(INV).map(k => invOk(k) ? invCost(k) : null), projNext() ? projNext().cost : null, firmReady() ? 0 : null, ...Object.values(ZONES2).map(z => S[z.key] ? null : z.cost)].some(c => c != null && S.money >= c);
  $("btnShop").classList.toggle("has", any); $("btnShop2").classList.toggle("has", any);
  const s2 = S.sel || (S.hover && slotAt(S.hover, hitR()));
  let html;
  if (s2 && s2.plot && !S.unlocked) html = Tx`<b>Stari kvart</b><br>Zaključano. Kupi ga u nadogradnjama.`;
  else if (s2 && s2.lamp) {
    const L = s2.lamp, [mood, why] = moodOf(s2, L.m);
    const st = s2.job ? Tx("servis je na putu") : L.state === "broken" ? Tx`razbijena svetiljka, dodir = popravka ${fixCost(L)} $` : L.state === "burnt" ? Tx`izgorela sijalica, dodir = nova ${svcModel(L).b.name} za ${fixCost(L)} $ (duplo, jer je izgorela)` : !L.powered ? Tx("bez struje, generator je pun") : wearLv(L) ? Tx`radi, ${wearName(wearLv(L))}: dodir = nova ${svcModel(L).b.name} za ${fixCost(L)} $` : Tx("radi");
    html = Tx`<b>${L.m.name}</b> · ${Math.ceil(L.life * 100)}% veka<br>Stanje: ${st}<br>Stanari: ${mood > 0 ? "srećni" : mood < 0 ? "nesrećni" : "ravnodušni"}. ${why}`; if (!s2.job && L.state !== "broken" && swapNote(L, svcModel(L))) html += "<br>" + Tx`Cena: ${swapNote(L, svcModel(L))}.`; if (mgrHas(s2)) html += "<br>" + Tx`Ovaj deo održava majstor (${mgrName(mgrArea(s2))}).`;
  } else if (s2) html = Tx`<b>${s2.zone === "park" ? Tx("Mesto u parku") : s2.district === "stari" ? Tx("Mesto u starom kvartu") : Tx("Prazno mesto na ulici")}</b><br>${toolModel() ? Tx`Dodir = radar, drugi dodir = montaža (${toolModel().name}, ${toolModel().cost} $)` : Tx("Izaberi svetiljku, pa dodirni ovde.")}`;
  else { const L = S.led, r = v => Math.round(v);
    html = Tx`<b>Novac od prošle zore</b><br>Stanari +${r(L.pay)} $ · nagrade +${r(L.bounty)} $ · struja −${r(L.fuel)} $ · kupovina i popravke −${r(L.buy)} $${L.theft ? Tx` · lopovi −${r(L.theft)} $` : ""}` +
      (S.report ? Tx`<br><span style="color:var(--muted)">Prošla ${S.report}</span>` : "") + Tx`<br>Zadovoljstvo stanara: ${Math.round(S.sat * 100)}%` +
      Tx`<br>Banda: ${S.gang.gone ? Tx("odselila se") : Tx`prisustvo ${Math.round(S.gang.presence)}%, bes ${Math.round(S.gang.rage)}%, otvorenih ruta ${routesNow().filter(routeOpen).length} od ${routesNow().length}`}`; }
  $("info").innerHTML = html;
}

// ---------- Simulation ----------
function step(dt) {
  S.t += dt; S.flashCd = Math.max(0, S.flashCd - dt);
  if (S.phase === "night" && S.boAt > 0 && S.phaseT < S.boAt && dt > 0) {   // blackout in all of Borča: only the UPS keeps lamps on
    S.boAt = -1; S.trip = 14 + 2 * Math.min(5, BL); SFX.outage(); S.thiefT = Math.min(S.thiefT, 3);
    banner((!MAP ? Tx("Nestala struja u celom gradu!") : isMy(MAP) ? Tx`Nestala struja u celom mestu: ${cityName()}!` : IZM ? Tx("Nestala struja u celom gradu!") : Tx("Nestala struja u celoj Borči!")), S.ups ? Tx("UPS baterija drži deo lampi. Banda jedva čeka mrak!") : Tx("Sve lampe su ugašene. UPS baterija iz Prodavnice bi ih držala upaljene."));
    if (!S.gang.gone) { spawnHood(false); spawnHood(false); }
  }
  if (S.phase === "night" && S.outAt > 0 && S.phaseT < S.outAt && dt > 0) { S.outAt = -1; S.out = 9; SFX.outage(); tip("outage", Tx("Generator štuca!"), Tx("Nekoliko sekundi radi samo pola struje i deo lampi se gasi. Lopovi i banda jedva čekaju mrak!")); msg(Tx("Generator štuca! 9 sekundi pola struje."), true); }
  if (S.out > 0) S.out = Math.max(0, S.out - dt);
  if (S.trip > 0) { S.trip = Math.max(0, S.trip - dt); if (S.trip === 0) { msg(Tx("Osigurač je vraćen, struja opet radi.")); SFX.done(); } }
  const fullCap = genCap(), dead = S.genHp <= 0 || S.trip > 0;
  S.upsOn = (dead || S.out > 0) && S.ups && S.upsCharge > 0 && S.phase === "night";
  if (S.upsOn) S.upsCharge = Math.max(0, S.upsCharge - dt);
  const baseCap = dead && !S.upsOn ? 0 : fullCap * OVER_MAX;
  const cap = S.out > 0 && !S.upsOn ? Math.floor(fullCap / 2) : baseCap; spicX = spicOn() ? S.spic.x : 0; let used = 0; S.overload = false;
  const on = slots.filter(s => s.lamp && s.lamp.state === "ok" && avail(s)).sort((a, b) => a.lamp.order - b.lamp.order);
  for (const s of on) { const p = sensorIdle(s.lamp) ? 0 : s.lamp.m.power; if (used + p <= cap - spicX) { s.lamp.powered = true; used += p; } else { s.lamp.powered = false; S.overload = true; } }
  S.used = used; S.load = genCap() ? (used + spicX) / genCap() : 0; adPower(Math.min(cap, fullCap) - used - spicX); adTick(dt);
  if (!S.tips.gen80 && S.load >= .8 && dt > 0) genWarn();   // once: the generator is 80% full, time to plan a stronger one
  if (S.phase === "night" && dt > 0 && !S.trip) {
    S.tripCd -= dt;
    if (S.load > 1 && S.tripCd <= 0) {   // red zone: every few seconds the breaker may trip
      S.tripCd = 5;
      if (Math.random() < .1 + (S.load - 1) * 2) { S.trip = rnd(5, 8); SFX.outage(); S.thiefT = Math.min(S.thiefT, 2);
        banner(Tx("Iskočio osigurač!"), S.ups && S.upsCharge > 0 ? Tx("Preopterećenje! UPS baterija drži svetla dok se osigurač ne vrati.") : Tx("Preopterećenje! Mrak na nekoliko sekundi, lopovi jedva čekaju. Smanji potrošnju ispod 100%."));
        if (!S.tips.trip) tip("trip", Tx("Osigurač je iskočio"), Tx("Generator može da radi i preko 100% (do 110%), ali tada osigurač povremeno iskoči i nastane mrak. Na 85–100% radi, ali se brže troši. Najbolje je 80–85%.")); }
    }
    if (S.load > .85) { S.humT -= dt; if (S.humT <= 0) { S.humT = S.load > 1 ? 1.2 : 3; SFX.hum(); } }
  }
  if (S.phase === "night" && dt > 0 && S.mission && S.mission.type === "load" && !S.mission.fail && S.load > .86) { S.mission.over += dt; if (S.mission.over > 3) misFail(Tx("Generator je predugo bio preopterećen.")); }
  if (S.phase === "night" && S.genHp > 0 && dt > 0) {   // wear: gentle at 80-85% load, fast near 100%
    const L = S.load, f = L <= .85 ? .45 : L <= 1 ? .9 : 3.2;
    const was = S.genHp; S.genHp = Math.max(0, S.genHp - dt * .00045 * f);
    if (was > .3 && S.genHp <= .3) msg(Tx("Generator je istrošen (30%). Servisiraj ga u Prodavnici, inače češće štuca."), true);
    if (S.genHp <= 0) { S.genHp = 0; SFX.outage(); banner(Tx("Generator se pokvario!"), Tx("Sve lampe su ugašene. Servisiraj ga u Prodavnici (danju upola cene).")); }
  }
  let mh = 0, ms = 0;
  for (const s of slots) if (s.lamp && avail(s)) { const md = moodOf(s, s.lamp.m)[0]; s.lamp.mood = md; if (md > 0) mh++; else if (md < 0) ms++; }
  S.moodHappy = mh; S.moodSad = ms;
  // day / night
  S.phaseT -= dt;
  S.dark += ((S.phase === "night" ? .78 : .12 - .09 * S.snow.lv) - S.dark) * Math.min(1, dt * .9);
  if (S.phaseT <= 0 && dt > 0) {
    if (S.phase === "night") {
      S.phase = "day"; S.phaseT = SEASON().day; reqDawn(); recSet(r => { r.nights++; r.rep = Math.max(r.rep, Math.round(S.rep)); r.cover = Math.max(r.cover, Math.floor(S.cover * 100)); });
      S.dayRate = S.nightN ? .5 * S.nightVal / S.nightN * (S.nLen || NIGHT_LEN) / S.phaseT : 0; S.nightVal = 0; S.nightN = 0;
      if (S.mission && !S.mission.done && !S.mission.fail) { if (["house", "nobreak", "load"].includes(S.mission.type) || S.mission.type === "lit" && nightLit() >= S.mission.n) misWin(); else misFail(S.mission.type === "lit" ? Tx("Lampe nisu svetlele dovoljno.") : Tx("Nisi stigao do cilja.")); }
      const misD = S.mission ? {goal:misGoal(S.mission), ok:S.mission.done, reward:S.mission.reward} : null;
      ugDawn(); const repD = repStep(S.cover);
      if (S.tender && (S.tender.type === "cover" && S.cover >= .9 || S.tender.type === "safe" && !S.tenderTheft)) S.tender.prog++;
      S.tenderTheft = 0; checkTender();
      let tenLine = "";
      if (S.tender && S.night >= S.tender.until) { const pen = Math.min(Math.floor(S.money), S.tender.pen || 0); S.money -= pen; S.led.ten -= pen; tenLine = Tx` Tender je propao: penal −${pen} $.`; SFX.fail(); S.rep = Math.max(0, S.rep - 5); S.tender = null; S.tenderCd = 2; }
      else if (!S.tender && S.night >= 3 && --S.tenderCd <= 0) { S.tender = newTender(); S.money += S.tender.adv; S.led.ten += S.tender.adv; tenLine = Tx` Novi gradski tender: ${S.tender.text}. Avans +${S.tender.adv} $ odmah, na kraju +${S.tender.reward} $, a ako ne uspeš penal −${S.tender.pen} $.`; }
      const wage = Math.min(Math.floor(S.money), wageOf()); if (wage > 0) { S.money -= wage; S.led.wage += wage; }
      if (stars() >= 5) { S.money += 60; S.led.ten += 60; }
      let loanLine = "";
      if (S.loan > 0) { const p = Math.min(S.loan, LOAN_RATE, Math.floor(S.money)); S.money -= p; S.loan -= p; S.led.buy += p; loanLine = S.loan > 0 ? Tx` Rata kredita −${p} $ (ostalo ${S.loan} $).` : Tx(" Kredit je otplaćen!"); }
      const misLine = S.mission ? (S.mission.done ? Tx` Misija uspela (+${S.mission.reward} $).` : Tx(" Misija propala.")) : ""; S.mission = null;
      if (S.ups) S.upsCharge = UPS_SEC; S.trip = 0;
      let bigLine = "";
      if (S.big) { S.big = false;
        if (S.bigBroke <= 5) { const bonus = Math.round(Math.max(150, .5 * (S.led.pay || 0)) / 10) * 10; S.money += bonus; S.led.bounty += bonus; recSet(r => { r.big = (r.big || 0) + 1; }); bigLine = Tx` Preživeo si Veliku noć: +${bonus} $!`; SFX.win(); dawnCol.push("star"); }
        else bigLine = Tx` Velika noć: razbijeno ${S.bigBroke} lampi, bez nagrade.`; }
      const snowP = snowDawn(), evLine = evDawn(), galaL = galaDawn(); S.nextEv = S.gala && S.gala.at === S.night + 1 ? "" : evPick(S.night + 1);
      const grD = growDawn(), invLine = invDawn(), adLine = adDawn(), dealLine = dealDawn();
      if (MAP) { const ai = autoIncome(); if (ai) { const up = Math.round(ai * Math.min(.5, .1 + .06 * BL) + (Math.random() < .2 ? ai * .4 : 0)); S.money += ai - up; S.led.auto = ai - up; S.autoUp = up; } }
      const L = S.led, r = v => Math.round(v);
      S.earn = (S.earn || 0) + Math.max(0, L.pay + L.bounty + (L.obj || 0) + Math.max(0, L.ten || 0) + (L.auto || 0) + (L.inv || 0) + (L.firm || 0) + (L.adv || 0) + (L.nar || 0));   // all money earned in this game: prestige stars come from it
      const net = r(L.pay + L.bounty + (L.obj || 0) + (L.ten || 0) + (L.auto || 0) + (L.inv || 0) + (L.firm || 0) + (L.adv || 0) + (L.nar || 0) - L.fuel - L.buy - (L.wage || 0) - (L.theft || 0) - (L.mis || 0));
      S.report = Tx`Noć ${S.night}: stanari +${r(L.pay)} $, nagrade +${r(L.bounty)} $,${L.obj ? Tx` trafika i stajalište +${r(L.obj)} $,` : ""} struja −${r(L.fuel)} $${S.tariff > 1 ? Tx(" (skupa tarifa)") : ""}, kupovina i popravke −${r(L.buy)} $${L.wage ? Tx`, plate −${r(L.wage)} $` : ""}${L.ten ? Tx`, tender ${L.ten > 0 ? "+" : "−"}${r(Math.abs(L.ten))} $` : ""}${L.theft ? Tx`, lopovi −${r(L.theft)} $` : ""}${L.mis ? Tx`, kazna misije −${r(L.mis)} $` : ""}. Ukupno ${net >= 0 ? "+" : ""}${net} $.${misLine}${bigLine}${tenLine}${loanLine} Reputacija ${S.rep}${repD >= 0 ? " (+" + repD + ")" : " (" + repD + ")"}.${S.trafficPay ? Tx` Putarina +${S.trafficPay} $.` : ""}${(S.night + 1) % 5 === 0 ? Tx(" Sledeća noć je VELIKA NOĆ!") : ""}`;
      S.trafficPay0 = S.trafficPay; S.trafficPay = 0; S.lastPay = L.pay; ctDawn(L.pay); raceDawn(); S.led = {pay:0, fuel:0, buy:0, bounty:0, theft:0, mis:0, obj:0, wage:0, ten:0, inv:0, firm:0, adv:0};
      for (const t of thieves) if (t.state !== "flee") { t.state = "flee"; t.exit = edgeFor(t); }
      for (const c of CARS) c.gone = false;
      for (const h of hoods) scare(h, true);
      { const G = S.gang; G.rage = Math.max(0, G.rage - 15); const before = zones.length; zones = zones.filter(z => z.perm || z.until > S.night); if (zones.length < before && !G.gone) S.reopened = before - zones.length; }
      refls = []; S.patrol = null; S.calm = 0;
      SFX.dawn(); msg(Tx`Svanulo! Noć ${S.night} je prošla. Ukupno ${net >= 0 ? "+" : ""}${net} $.`);
      S.dawn = {st:{lit:S.nst && S.nst.t > 0 ? nightLit() : null, scared:S.nst ? S.nst.scared : 0, caught:S.nst ? S.nst.caught : 0, smashed:S.nst ? S.nst.smashed : 0, mis:misD}, night:S.night, net, day:Math.round(S.dayRate * SEASON().day), rows:[[Tx("Stanari"), L.pay], [Tx("Nagrade"), L.bounty], [Tx("Automatizovani kvartovi (posle održavanja)"), L.auto || 0], [Tx("Ulaganja"), L.inv || 0], [Tx("Firme"), L.firm || 0], [Tx("Svetleće reklame"), L.adv || 0], [Tx("Narudžbine"), L.nar || 0], [MAP ? Tx("Trafika, stajalište i mesta") : Tx("Trafika i stajalište"), L.obj], [stars() >= 5 ? Tx("Grad i tenderi") : Tx("Tender (avans / penal)"), L.ten || 0], [S.tariff > 1 ? Tx("Struja (skupa tarifa)") : Tx("Struja"), -L.fuel], [Tx("Kupovina i popravke"), -L.buy], [Tx("Plate radnika"), -(L.wage || 0)], [Tx("Lopovi"), -(L.theft || 0)], [Tx("Kazna misije"), -(L.mis || 0)]].filter(r => Math.round(r[1]) !== 0),
        notes:[snowP ? Tx`Očišćene ulice: grad ti je platio +${snowP} $.` : "", grD, invLine, adLine, dealLine, PRES.pts ? Tx`Prestiž ${PRES.n}: stanari plaćaju +${presPct()}%.` : "", S.nst && S.nst.smashed ? Tx`Huligani su razbili lampi: ${S.nst.smashed}.` : "", bigLine, evLine, galaL, S.reqLine || "", S.nextEv ? Tx`Sledeće noći: ${EV_NAME[S.nextEv]}!` : "", tenLine, loanLine, S.trafficPay0 ? Tx` Putarina +${S.trafficPay0} $.` : "", Tx` Reputacija ${starStr(stars())} ${S.rep}/100 (${repD >= 0 ? "+" : ""}${repD}).`, (n => n ? Tx`Lampi ispod 20% veka: ${n}. Zameni ih danju, upola je cene.` : "")(slots.filter(s => s.lamp && s.lamp.state === "ok" && wearLv(s.lamp) >= 2).length), (S.night + 1) % 5 === 0 ? Tx(" Sledeća noć je VELIKA NOĆ!") : ""].map(t => t.trim()).filter(Boolean)};
      dawnExtra(net);
      dailyInc("night"); { const dd = dailyGet(), nd = dd.tasks.filter(t => t.done).length; if (nd < dd.tasks.length) S.dawn.notes.push(Tx`Dnevni zadaci: gotovo ${nd} od ${dd.tasks.length}.`); }
      showDawn(); S.weather = ""; S.tariff = 1;
      if (S.tool === "ref") setTool(null);
    } else {
      $("dawn").hidden = true; SFX.night(); S.phase = "night"; S.nLen = S.phaseT = SEASON().night; S.night++; S.nst = {lit:0, t:0, scared:0, caught:0, smashed:0}; S.req = null; S.reqAt = S.night >= 2 && Math.random() < .6 ? S.nLen * rnd(.78, .92) : -1; S.spawnT = 8; S.thiefT = rnd(12, 25);
      S.outAt = S.night >= 3 && Math.random() < .3 + (1 - S.genHp) * .7 ? rnd(15, S.nLen - 15) : -1;
      S.boAt = BL && S.night >= 2 && Math.random() < Math.min(.6, .2 + .08 * BL) ? rnd(20, S.nLen - 30) : -1;
      const G = S.gang;
      if (G.gone && G.back && S.night >= G.back) {
        G.lv++; Object.assign(G, {presence:60 + 10 * G.lv, rage:0, gone:false, back:0}); zones = [];
        banner(Tx`Stigla je nova banda: ${GANG_NAMES[(G.lv - 1) % GANG_NAMES.length]}!`, Tx`Jači su od prošlih: manje se plaše svetla i gađaju iz daljine. Nivo bande ${G.lv}.`);
      } else banner(Tx`Pada noć ${S.night}.`, S.gang.gone ? Tx`Banda se odselila. Nova stiže za ${S.gang.back - S.night} noć${S.gang.back - S.night === 1 ? "" : "i"}. Pazi na lopove!` : S.night === 2 ? Tx("Pazi, stižu prvi huligani! Dolaze iz baze na levoj ivici, crvenim rutama.") : S.reopened ? Tx("Neki zatvoreni delovi su se opet otvorili za bandu.") : Tx("Lampe svetle, banda vreba."));
      S.reopened = 0;
      S.tariff = S.night >= 2 && Math.random() < .25 ? TARIFF : 1;
      if (S.tariff > 1) { S.banner.sub += " " + Tx("Skupa struja +40%") + "."; if (!S.tips.tariff) { S.tips.tariff = 1; S.banner.sub += " " + Tx("Večeras je struja za generator skuplja, pa je zarada manja."); } }
      { const se = SEASON(); S.weather = ""; if (S.night >= 2) { let r = Math.random(); for (const k in se.wx) { if ((k === "storm" || k === "fog") && S.night < 3) continue; if (r < se.wx[k]) { S.weather = k; break; } r -= se.wx[k]; } } S.stormT = rnd(6, 10);
        { const was = S.snow.left; if (S.night >= 2 && snowNight(S.weather === "snow")) { S.weather = "snow"; if (!was) S.banner.sub += " " + Tx`Sneg će padati ${SNOW.days} dana: ulice polako postaju bele, a vozila sve sporija.`; } else if (S.weather === "snow") S.weather = ""; }
        if (S.night === 1 || !S.tips["season_" + se.id]) { S.tips["season_" + se.id] = 1; S.banner.sub += " " + Tx`${se.ico} ${se.name}: noć traje ${se.night} s, dan ${se.day} s.`; }
        if (S.weather) { S.banner.sub += " " + WX_LABEL() + ". " + Tx("Sijalice se po ovakvom vremenu brže troše."); if (!S.tips[S.weather]) { S.tips[S.weather] = 1; if (S.weather === "fog") S.banner.sub += " " + Tx("U magli lopova duže držiš na svetlu dok ga ne uhvatiš."); } } }
      S.mission = newMission(); if (S.mission) { S.banner.sub += " " + misText(S.mission); S.msgT = 0; }
      S.big = S.night >= 5 && S.night % 5 === 0; S.bigBroke = 0; evStart(); planHard();
      if (S.big) {
        banner(Tx`VELIKA NOĆ ${S.night}!`, Tx`Banda i lopovi napadaju duplo jače. Ako do zore ostane najviše 5 razbijenih lampi, dobijaš veliku nagradu.${S.mission ? " " + misText(S.mission) : ""}`);
        SFX.alarm(); S.thiefT *= .5; S.spawnT = 2; if (!S.gang.gone) { S.gang.rage = Math.min(100, S.gang.rage + 20); spawnHood(false); spawnHood(false); }
      }
    }
    save();
  }
  if (S.phase === "night" && dt > 0 && S.nst) { const sh = litShare(); if (sh != null) { S.nst.lit += sh * dt; S.nst.t += dt; } }
  for (const s of slots) if (isLit(s)) {
    s.lamp.life -= dt / s.lamp.m.life * wxWear();
    { const lv = wearLv(s.lamp); if (s.lamp.warn == null) s.lamp.warn = lv; else if (lv > s.lamp.warn) { s.lamp.warn = lv; if (lv < 4) wearWarn(s, lv); } }
    if (s.lamp.life <= 0) { s.lamp.life = 0; s.lamp.state = "burnt"; SFX.fizz(); float(s.x, s.y - 14, Tx("Izgorela!"), "#ff6b5b"); }
  }
  S.coverT -= dt;
  if (S.coverT <= 0) {
    S.coverT = .25;
    let key = boundY() + "|";
    for (const s of slots) if (isOn(s)) key += s.id + ":" + Math.round(s.x) + ":" + Math.round(s.y) + ":" + Math.round(lr(s)) + ",";
    if (key !== coverKey) { coverKey = key; S.cover = computeCover(); }
    if (S.started && S.cover >= (MAP ? .9 : 1) && S.goal === 0 && IZM) { S.goal = 1; S.money += 150; izDone(); }
    else if (S.started && S.cover >= (MAP ? .9 : 1) && S.goal === 0) { S.goal = 1; S.money += 150; raceGoal(); banner(MAP ? Tx("Kvart je rešen!") : Tx("Ceo kvart je osvetljen!"), MAP ? Tx`Bonus +150 $. U Prodavnici ga sad možeš automatizovati (${autoCost()} $): radi sam, a ti prelaziš u susedni kvart.` : Tx("Bonus +150 $. Sledeći cilj: kupi stari kvart.")); }
    if (S.started && S.cover >= 1 && S.goal === 2) { S.goal = 3; S.money += 300; const w = lvGet(); let ln = ""; if (!w.inv) { w.inv = true; try { localStorage.setItem(LV_KEY, JSON.stringify(w)); } catch (e) {} ln = " " + lvUp(); setTimeout(() => goalsOpen("lv"), 4500); } banner(Tx("Ceo prošireni kvart svetli!"), Tx("Bonus +300 $. Bravo, majstore rasvete!") + ln + " " + Tx`Otključan je kvart 2: ${izName(IZ[0])}. Pod peharom, u Nivoima.`); }
  }
  // houses: mood of their light and satisfaction that grows while lit
  const tone = {novi:districtTone("novi").bonus, stari:districtTone("stari").bonus};
  let val = 0, satSum = 0, n = 0;
  for (const h of houses) {
    if (!hOn(h)) continue;
    let best = -2;
    for (const s of slots) if (isOn(s) && Math.hypot(s.x - h.cx, s.y - h.cy) < lr(s) * LIGHT_K) best = Math.max(best, s.lamp.mood);
    h.mood = best; h.lit = best > -2 && S.phase === "night" ? 1 : 0;
    if (S.phase === "night") {
      const target = best > 0 ? 1 : best === 0 ? .7 : best === -1 ? .35 : 0;
      if (h.lit && h.sat < target) h.sat = Math.min(target, h.sat + SAT_UP * (xmasBought() ? 1.6 : 1) * dt);
      else if (!h.lit || h.sat > target) h.sat = Math.max(h.lit ? target : 0, h.sat - SAT_DOWN * dt);
    }
    if (best > -2) { const zk = zoneAt(h.cx, h.cy); val += INCOME_PER_HOUSE * (h.wt || 1) * HOUSE_K * (1 + GR_K * (h.gr || 0)) * (best > 0 ? 1 : best === 0 ? .7 : .35) * (0.5 + h.sat) * tone[h.plot || (MAP && DIST0 === "stari") ? "stari" : "novi"] * (zk ? ZONES2[zk].mult : 1) * (stars() >= 2 ? 1.05 : 1); }
    satSum += h.sat; n++;
    h.glow += (h.lit - h.glow) * Math.min(1, dt * 2);
  }
  S.sat = n ? satSum / n : 0;
  const active = hoods.filter(h => h.state !== "flee").length;
  if (S.phase === "night") {
    const pay = Math.max(0, val - active * .2) * (S.ev && S.ev.type === "holiday" ? 1.3 : 1) * (xmasBought() ? 1.1 : 1) * PRES.mult * (1 + INV.market.mult * invLv("market")) * projMult() * rivalPayK() * (S.ug.lv >= 5 ? 1.2 : 1) * rushK(), fuel = (used + (S.adUsed || 0)) * FUEL_PER_POWER * (S.solar ? .7 : 1) * (1 - repDiscount()) * (S.tariff || 1);
    S.nightVal += pay * dt / rushK(); S.nightN += dt;   // an event does not raise the day pay
    S.money += pay * dt; S.led.pay += pay * dt; rushGot(pay * dt, rushK());
    S.money = Math.max(0, S.money - fuel * dt); S.led.fuel += fuel * dt;
    S.inc = pay - fuel;
  } else { const k = rushK(); S.inc = S.dayRate * k; S.money += S.dayRate * k * dt; S.led.pay += S.dayRate * k * dt; rushGot(S.dayRate * k * dt, k); }
  // jobs & vans
  const spd = 92 * SPEED_MULT[S.speedLv] * (S.phase === "day" ? 1.2 : 1);   // a bit faster than traffic, not flying past it
  keepDistance(dt);   // every vehicle brakes behind the one in front, cars pull aside for the service van and the patrol
  for (const v of vans) {
    narVanTick(v, dt);
    if (!v.job && !narVanGo(v)) {
      const free = v.nar ? [] : jobs.filter(j => !j.assigned);
      if (free.length) {
        const j = free.sort((a, b) => (Math.abs(a.slot.rx - v.x) + Math.abs(a.slot.ry - v.y)) - (Math.abs(b.slot.rx - v.x) + Math.abs(b.slot.ry - v.y)))[0];
        j.assigned = true; v.job = j; v.path = vanRoute(v, {x:j.slot.rx, y:j.slot.ry}); v.state = "drive";
      } else if (v.state !== "home" && v.state !== "return") { v.path = vanBack(v); v.state = "return"; }
    }
    if (v.state === "drive" || v.state === "return") {
      let st = spd * snowK(v.x, v.y, v.ang || 0) * dt * (v.tf ?? 1) * (v.path.length && v.path[0].sl || 1);
      if (v.path.length && v.va != null && !v.path[0].rev) { const q = v.path[0], d = Math.atan2(q.y - v.y, q.x - v.x) - v.va; const dd = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.hypot(q.x - v.x, q.y - v.y) > 2 && Math.abs(dd) > 1.2) { st = 0; v.ang = v.va + dd; v.va += Math.sign(dd) * Math.min(Math.abs(dd), 4 * dt); } }   // a sharp turn (leaving the depot, U-turn): turn on the spot first, don't spin while driving. It turns here in the simulation (it used to wait for the drawing, and a van whose heading never changed stood still forever)
      while (st > 0 && v.path.length) {
        const q = v.path[0], dx = q.x - v.x, dy = q.y - v.y, d = Math.hypot(dx, dy);
        if (d > .01) v.ang = q.rev ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);   // backing up: the nose points away from where it goes
        if (d <= st) { v.x = q.x; v.y = q.y; v.path.shift(); st -= d; } else { v.x += dx / d * st; v.y += dy / d * st; st = 0; }
      }
      if (!v.path.length) { if (v.state === "drive") { v.state = "work"; if (!v.job.nar) v.t = WORK_TIME / SPEED_MULT[S.speedLv] * (S.crane && v.job.type === "install" && v.job.m.kind === "ulica" ? .5 : 1); } else { v.state = "home"; v.ang = v.homeAng; } }   // back in its bay: it turns to face the street like the others
    } else if (v.state === "work" && !v.job.nar) {
      const threat = !S.armor && S.phase === "night" && hoods.some(h => h.state !== "flee" && Math.hypot(h.x - v.x, h.y - v.y) < 80);
      v.wait = threat; v.waitCd = Math.max(0, (v.waitCd || 0) - dt);
      if (threat && v.waitCd <= 0) { v.waitCd = 4; float(v.x, v.y - 16, Tx("Majstori čekaju!"), "#ffb02e"); if (!S.tips.armor) { S.tips.armor = 1; msg(Tx("Huligani bacaju kamenice, pa majstori čekaju. Oteraj ih, ili kupi oklopni kombi."), true); } }
      if (!threat) v.t -= dt;
      if (!v.wait && Math.random() < dt * 5) burst(v.job.slot.x, v.job.slot.y - 6, "#ffd84a", 2 + (Math.random() * 2 | 0), 55);
      if (v.t <= 0) {
        const j = v.job, s = j.slot;
        if (j.type === "install") { s.lamp = newLamp(j.m); const md = moodOf(s, j.m)[0]; float(s.x, s.y - 14, md > 0 ? Tx("Montirano, stanari srećni") : md < 0 ? Tx("Montirano, stanari nesrećni") : Tx("Montirano"), md < 0 ? "#ff9d8f" : "#7ed39a"); }
        else if (j.type === "bulb") { s.lamp.m = j.m; s.lamp.life = 1; s.lamp.warn = 0; if (s.lamp.state === "burnt") s.lamp.state = "ok"; float(s.x, s.y - 14, Tx`Nova sijalica: ${j.m.b.name}`, "#7ed39a"); }
        else { if (j.wb) { s.lamp.life = 1; s.lamp.warn = 0; } s.lamp.state = s.lamp.life > 0 ? "ok" : "burnt"; s.lamp.hp = LAMP_HP; float(s.x, s.y - 14, s.lamp.state === "ok" ? Tx("Popravljeno") : Tx("Popravljeno, fali sijalica"), s.lamp.state === "ok" ? "#7ed39a" : "#f1c453"); }
        burst(s.x, s.y, "rgb(" + s.lamp.m.col + ")", 14, 70); SFX.done();
        dailyInc(j.type === "install" ? "install" : "fix");
        s.job = null; jobs.splice(jobs.indexOf(j), 1); v.job = null; v.state = "return"; v.path = vanBack(v);
        save();
      }
    }
  }
  copTick(dt); snowTick(dt);
  if (S.patrol) patrolTick(S.patrol, dt);
  if (S.patrol) {
    const P = S.patrol;
    if (!P.path.length && !P.chase) { S.patrol = null; S.calm = PATROL.calm; for (const h of hoods) scare(h, true); banner(Tx("Kvart je miran"), Tx`Patrola je završila krug. Huligani ne dolaze ${PATROL.calm} sekundi.`); }
  }
  if (S.calm > 0) S.calm = Math.max(0, S.calm - dt);
  const G = S.gang;
  if (!G.gone) G.rage = Math.max(0, G.rage - dt * .12);
  if (S.phase === "night" && dt > 0 && !tut && S.bossAt > 0 && S.phaseT < S.bossAt) { S.bossAt = -1; if (!G.gone) spawnBoss(); }
  if (S.phase === "night" && dt > 0 && !tut && S.sabAt > 0 && S.phaseT < S.sabAt) { S.sabAt = -1; spawnSab(); }
  if (S.phase === "night" && S.night >= GANG_N && S.calm <= 0 && !G.gone && !tut) {   // no gang walks in on its own during the tutorial: its hooligan comes only in its own step
    S.spawnT -= dt;
    if (S.spawnT <= 0) {
      S.spawnT = Math.max(6, 16 - (S.night - 2) * 1.5) * (60 / Math.max(15, G.presence)) * (1 - G.rage / 200) * (S.unlocked ? .85 : 1) * (S.big ? .5 : 1) * (S.ev && S.ev.type === "hoods" ? .4 : 1) / Math.min(2.2, 1 + .3 * BL) / (1 + .08 * hardLv()) / (IZM && IZ_GANG[MAP.style] || 1);
      if (G.rage > 50) {
        G.rage -= 20; spawnHood(true); spawnHood(true);
        if (!S.tips.revenge) tip("revenge", Tx("Banda je besna!"), Tx("Previše si ih terao, pa dolaze u osvetu: po dvojica, brži i jače bacaju. Ako ih opet oteraš, bes i prisustvo im padaju."));
        else msg(Tx("Banda je besna i dolazi da se osveti!"), true);
      } else { let k = 1 + (S.night >= 4 && Math.random() < .3 ? 1 : 0) + (BL >= 2 && Math.random() < Math.min(.5, .12 * BL) ? 1 : 0); while (k--) spawnHood(false); }
    }
  }
  for (const h of hoods) updateHood(h, dt);
  if (S.phase === "night" && S.night >= 2 && dt > 0 && !(S.ev && S.ev.type === "hoods")) { S.thiefT -= dt; if (S.thiefT <= 0) { S.thiefT = rnd(18, 30) * (IZM && IZ_THIEF[MAP.style] || 1) * (S.gang.gone ? .8 : 1) * (S.mission && S.mission.type === "thief" && !S.mission.done ? .5 : 1) * (S.big ? .5 : 1); spawnThief(); } }
  for (const t of thieves) updateThief(t, dt);
  if (dt > 0) { updateSensors(dt); updateSpots(dt); updateStorm(dt); evTick(); }
  if (dt > 0) { updateTraffic(dt); galaTick(dt); updatePeds(dt); autoDispatch(dt); if (S.tender && (S.tender.type === "park" || S.tender.type === "led")) checkTender(); }
  thieves = thieves.filter(t => !t.gone);
  hoods = hoods.filter(h => !h.gone);
  for (const r of refls) r.t += dt;
  for (const r of rocks) {
    r.t += dt;
    if (r.t >= r.dur) {
      r.done = true; const s = r.slot;
      if (s.lamp && s.lamp.state === "ok") {
        s.lamp.hp -= (r.big ? 2 : 1) / (s.lamp.m.armor * (s.lamp.glass ? 2 : 1)); burst(s.x, s.y, "#cfd6e6", 4, 50);
        if (s.lamp.hp <= 0) { s.lamp.state = "broken"; if (S.big) S.bigBroke++; if (S.nst) S.nst.smashed++;SFX.smash(); S.broken++; if (S.mission && S.mission.type === "nobreak") misFail(Tx("Huligani su razbili lampu.")); S.gang.presence = Math.min(100, S.gang.presence + 3); S.gang.rage = Math.max(0, S.gang.rage - 5); burst(s.x, s.y, "rgb(" + s.lamp.m.col + ")", 22, 110); float(s.x, s.y - 14, Tx("Razbijena!"), "#ff6b5b"); msg(Tx("Huligani su razbili lampu! Dodirni je za popravku."), true); }
      }
    }
  }
  rocks = rocks.filter(r => !r.done);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .94; p.vy *= .94; }
  parts = parts.filter(p => p.t < p.life);
  for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.4);
  for (const f of flashes) f.t += dt; flashes = flashes.filter(f => f.t < .5);
  if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) { const el = $("msg"); el.textContent = ""; el.classList.remove("hot"); } }
  misHint();
}


// ---------- Snow: falls for several days, slowly whitens the town, and the snow plough clears it street by street ----------
// S.snow = {left: days of snowfall still to come, lv: how deep it is (0..1), n: snowfalls so far, cd: no new one before this night, c: saved cleared lanes}
// Every street is cut into cells 10 long; cl[0] is the lane along the street's direction, cl[1] the other one: 1 = just cleared, 0 = buried again.
const SNOW = {days:4, full:2.2, melt:200, refill:210, slow:.45, cell:10};   // full: after this many days it is at its deepest; refill, melt: seconds
const PLOW = {cost:180, wage:10, speed:58, pay:40};   // pay: from the city at dawn when every street is clean
const snowing = () => S.snow.left > 0;
const snowOn = () => S.snow.lv > .04;
function snowCells() {   // streets as pieces between crossings (SNG) and their cells (SNC), made once, the first time there is snow
  if (SNC) return SNC;
  SNC = []; SNG = [];
  const add = (ax, ay, bx, by, w, ok) => { const len = Math.hypot(bx - ax, by - ay); if (len < 1) return; const g = {ax, ay, bx, by, ux:(bx - ax) / len, uy:(by - ay) / len, len, w, ok, cells:[]}, n = Math.max(1, Math.round(len / SNOW.cell)); SNG.push(g);
    for (let i = 0; i < n; i++) { const t = (i + .5) * len / n, c = {x:ax + g.ux * t, y:ay + g.uy * t, g, hl:len / n / 2, cl:[0, 0]}; if (c.x < -40 || c.x > W + 40 || c.y < -40 || c.y > H + 40) continue; g.cells.push(c); SNC.push(c); } };
  if (MAP) for (const g of MSEG) add(g.ax, g.ay, g.bx, g.by, g.w, g.ok && g.cl >= 1);
  else { const cut = (a, max) => [0, ...a, max];
    for (const x of VS) cut(HS_ALL, H).forEach((y, i, a) => i && add(x, a[i - 1], x, y, ST, true));
    for (const y of HS_ALL) cut(VS, W).forEach((x, i, a) => i && add(a[i - 1], y, x, y, ST, true)); }
  const s = S.snow.c; if (typeof s === "string" && s.length === SNC.length * 2) SNC.forEach((c, i) => { c.cl[0] = (+s[2 * i] || 0) / 9; c.cl[1] = (+s[2 * i + 1] || 0) / 9; });
  SNB = new Map(); const q = 20; for (const c of SNC) { const k = Math.floor(c.x / q) + "," + Math.floor(c.y / q); (SNB.get(k) || SNB.set(k, []).get(k)).push(c); }
  return SNC;
}
function snowNear(x, y, R, fn) { snowCells(); const q = 20; for (let i = Math.floor((x - R) / q); i <= Math.floor((x + R) / q); i++) for (let j = Math.floor((y - R) / q); j <= Math.floor((y + R) / q); j++) for (const c of SNB.get(i + "," + j) || []) { const d = Math.hypot(c.x - x, c.y - y); if (d < R) fn(c, d); } }
function snowAt(x, y, a) {   // how much snow lies in the lane here, for someone heading a: 0..1
  if (!snowOn()) return 0;
  const ca = Math.cos(a), sa = Math.sin(a); let b = null, bd = 1e9; snowNear(x, y, 26, (c, d) => { const dot = ca * c.g.ux + sa * c.g.uy, e = d + (1 - Math.abs(dot)) * 14; if (e < bd) { bd = e; b = c.cl[dot >= 0 ? 0 : 1]; } });
  return S.snow.lv * (1 - (b || 0));
}
const snowK = (x, y, a) => snowOn() ? 1 - SNOW.slow * snowAt(x, y, a) : 1;   // speed: slow through the snow, full speed where the plough has been
const snowSave = () => SNC && snowOn() ? SNC.map(c => "" + Math.round(c.cl[0] * 9) + Math.round(c.cl[1] * 9)).join("") : "";
const snowLoad = o => { const n = (v, a, b) => Math.max(a, Math.min(b, +v || 0)); return {left:n(o && o.left, 0, 9), lv:n(o && o.lv, 0, 1), n:n(o && o.n, 0, 1e6), cd:n(o && o.cd, 0, 1e9), c:o && typeof o.c === "string" ? o.c : ""}; };
function snowClean() {   // share of the quarter's lanes that are clean, 0..1
  let a = 0, n = 0; for (const c of snowCells()) if (c.g.ok && c.y < boundY() && c.y > 0 && c.x > 0 && c.x < W) { a += c.cl[0] + c.cl[1]; n += 2; } return n ? a / n : 0; }
function snowNight(rolled) {   // at nightfall: does a snowfall start, go on or end? true = it snows tonight
  const N = S.snow;
  if (N.left > 0) return true;
  if (SEASON().id !== "winter" || S.night < N.cd || S.nextEv === "storm" || (N.n && !rolled)) return false;   // the first snow of the game comes for sure, later ones by chance
  N.left = SNOW.days; N.n++; return true;
}
function snowDawn() {   // one more night of it has passed; the city pays for clean streets
  const N = S.snow; if (N.left > 0 && --N.left <= 0) { N.left = 0; N.cd = S.night + 4; }
  if (!S.plow || N.lv < .3) return 0;
  const p = Math.round(PLOW.pay * snowClean()); S.money += p; S.led.bounty += p; return p;
}
function snowTick(dt) {
  const N = S.snow; if (!dt) return;
  if (N.left > 0) N.lv = Math.min(1, N.lv + dt / (SNOW.full * (SEASON().night + SEASON().day)));
  else if (N.lv > 0) { N.lv = Math.max(0, N.lv - dt / SNOW.melt); if (!N.lv) { N.c = ""; if (SNC) for (const c of SNC) c.cl[0] = c.cl[1] = 0; snowV++; } }
  if (snowOn() && N.left > 0) for (const c of snowCells()) for (const k of [0, 1]) if (c.cl[k] > 0) c.cl[k] = Math.max(0, c.cl[k] - dt / SNOW.refill);   // fresh snow covers the cleared trail again
  plowTick(dt);
}
// The plough: it always takes the most snowed-up lane worth the drive, goes down it in its own lane and leaves it clean behind.
function plowLeg(P) {
  snowCells(); let best = null, bs = 0;
  const top = boundY() - 14, seen = [];
  for (const g of SNG) { if (!g.ok || !g.cells.length) continue;
    for (const k of [0, 1]) {
      let d = 0, n = 0, len = 0; for (const c of g.cells) if (c.x > 8 && c.x < W - 8 && c.y > 8 && c.y < top) { d += 1 - c.cl[k]; n++; len += 2 * c.hl; } if (!n || d / n < .12) continue;
      const at = t => ({x:g.ax + g.ux * t, y:g.ay + g.uy * t});
      let t0 = 1e9, t1 = -1e9; for (const c of g.cells) if (c.x > 8 && c.x < W - 8 && c.y > 8 && c.y < top) { const t = (c.x - g.ax) * g.ux + (c.y - g.ay) * g.uy; t0 = Math.min(t0, t - c.hl); t1 = Math.max(t1, t + c.hl); }
      const A = at(k ? t1 : t0), E = at(k ? t0 : t1), s = k ? -1 : 1, far = Math.abs(A.x - P.x) + Math.abs(A.y - P.y), dr = Math.cos(P.ang) * g.ux * s + Math.sin(P.ang) * g.uy * s;
      seen.push([d / n * len / (len + far * 1.3 + 25 * (1 - dr)) * Math.min(1, d / n * 2), A, E]); } }
  for (const q of seen) if (q[0] > bs) { bs = q[0]; best = q; }
  if (!best) return [];
  const r = streetRoute(P, best[1]); return smoothRoute(P, [...r, best[2]]);
}
function plowTick(dt) {
  if (!S.plow || !snowOn() && !plow) { plow = null; return; }
  const P = plow || (plow = {x:DEPOT.x, y:DEPOT.y, ang:-Math.PI / 2, path:[], dz:LANE_(), sharp:true, sp:0});
  if (!snowOn() && !P.home1) { P.home1 = true; P.path = smoothRoute(P, streetRoute(P, {x:DEPOT.x, y:DEPOT.y})); }   // the streets are dry: back to the depot
  if (snowOn()) P.home1 = false;
  if (!P.path.length) { if (P.home1) { plow = null; return; } P.wait = (P.wait || 0) - dt; if (P.wait <= 0) { P.path = plowLeg(P); P.wait = P.path.length ? 0 : 1; } }
  rollP(P, PLOW.speed * (P.path.length && P.path[0].sl ? P.path[0].sl * .8 + .2 : 1), dt);
  if (!P.path.length || !snowOn()) return;
  const ca = Math.cos(P.ang), sa = Math.sin(P.ang), bx = P.x + ca * 8, by = P.y + sa * 8; let hit = 0;
  snowNear(bx, by, 11, c => { const dot = ca * c.g.ux + sa * c.g.uy; if (Math.abs(dot) < .6) return; for (const k of c.g.w < 20 ? [0, 1] : [dot > 0 ? 0 : 1]) { if (c.cl[k] < .9) hit++; c.cl[k] = 1; } });
  if (hit && S.snow.lv > .15) { const o = vOff(P), L = vHL("plow"); for (let i = 0; i < 3; i++) { const v = rnd(18, 42); parts.push({x:o.x + ca * L - sa * 7, y:o.y + sa * L + ca * 7, vx:-sa * v + ca * 12, vy:ca * v + sa * 12, t:0, life:rnd(.3, .6), col:"#f4f8ff", sz:rnd(1.2, 2.8)}); } }   // the blade throws the snow to the kerb
}
function buyPlow() {
  if (S.plow || S.money < PLOW.cost) return;
  S.money -= PLOW.cost; S.led.buy += PLOW.cost; S.plow = true; SFX.buy();
  banner(Tx("Čistač snega je stigao"), Tx("Čisti ulicu po ulicu. Po očišćenom tragu sva vozila idu brže, a grad svake zore plaća za čiste ulice.")); save();
}
// The picture of the snow: sgA = ground and streets without the cleared trails, sgB = the same with the trails wiped out, sgR = snow on roofs and trees.
// Same view as the map picture, at half the pixels on sharp phone screens (snow is soft, and this saves graphics memory). Made only while there is snow.
const sgA = document.createElement("canvas"), sgB = document.createElement("canvas"), sgR = document.createElement("canvas"), gA = sgA.getContext("2d"), gB = sgB.getContext("2d"), gR = sgR.getContext("2d"); upright(gA);
for (const c of [sgA, sgB, sgR]) c.width = c.height = 1;
let TREES = [], sgKey = "", sgT = 0, sgK = 1;
function snowVT(c) { const k = sc * bgV.z * sgK; c.setTransform(k * B[0], k * B[1], k * B[2], k * B[3], -bgV.x * k + cv.width * BGM * sgK, -bgV.y * k + cv.height * BGM * sgK); }
function snowPaint() {   // after every new map picture
  sgK = (window.devicePixelRatio || 1) > 1 ? .5 : 1; const w = Math.ceil(bg.width * sgK), h = Math.ceil(bg.height * sgK);
  for (const c of [sgA, sgB, sgR]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const a = gA, r = gR; for (const c of [a, r]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, w, h); }
  a.fillStyle = "rgba(226,234,246,.8)"; a.fillRect(0, 0, w, h); snowVT(a); snowVT(r);   // gardens and parks: the grass shows through a little
  a.lineCap = MAP ? "round" : "butt"; a.lineJoin = "round"; const roads = (grow, col) => { a.strokeStyle = col;
    if (MAP) for (const [cl, , ids] of MAP.roads) { a.lineWidth = STW[cl] + grow; a.beginPath(); ids.forEach((i, k) => k ? a.lineTo(MN[i].x, MN[i].y) : a.moveTo(MN[i].x, MN[i].y)); a.stroke(); }
    else { a.lineWidth = ST + grow; a.beginPath(); for (const x of VS) { a.moveTo(x, 0); a.lineTo(x, H); } for (const y of HS_ALL) { a.moveTo(0, y); a.lineTo(W, y); } a.stroke(); } };
  roads(6, "#b4c1d6"); roads(0, "#f3f7fd");   // the kerb stays visible as a soft blue line
  a.globalCompositeOperation = r.globalCompositeOperation = "destination-out"; a.fillStyle = a.strokeStyle = "#000";
  if (MAP) { if (MAP.river) { polyPath(a, MAP.river); a.fill(); } for (const f of MAP.water) { a.lineWidth = 10; a.beginPath(); a.moveTo(f[0], f[1]); for (let i = 2; i < f.length; i += 2) a.lineTo(f[i], f[i + 1]); if (TOWN && f.length > 6 && f[0] === f[f.length - 2] && f[1] === f[f.length - 1]) a.fill(); a.stroke(); } }
  else { a.beginPath(); a.ellipse(PARK[0] + PARK[2] / 2, PARK[1] + PARK[3] / 2, 22, 14, 0, 0, 6.28); a.fill(); }
  for (const [x, y, tr] of TREES) { const q = tr * .95, ht = q * 1.6; uprightAt(a, x, y, () => { a.beginPath(); a.arc(x, y - ht, q, 0, 6.28); a.fill(); a.fillRect(x - q * .13, y - ht, q * .26, ht); });
    r.globalCompositeOperation = "source-over"; uprightAt(r, x, y, () => { r.fillStyle = "rgba(236,242,250,.9)"; r.beginPath(); r.arc(x, y - ht, q * .97, 3.5, 5.95); r.quadraticCurveTo(x, y - ht - q * .1, x - q * .9, y - ht - q * .35); r.fill(); }); }
  // buildings, back to front: cut out of the ground snow; on the roof layer every building first hides what is behind it, then gets its own white roof
  const body = (c, f, z) => { const o = up(z), n = f.length / 2; c.fillStyle = "#000"; for (const q of [0, 1]) { c.save(); if (q) c.translate(o.x, o.y); polyPath(c, f); c.fill(); c.restore(); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = f[2 * i], ay = f[2 * i + 1], bx = f[2 * j], by = f[2 * j + 1]; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(bx + o.x, by + o.y); c.lineTo(ax + o.x, ay + o.y); c.closePath(); c.fill(); } };
  const rect = h => [h.x, h.y, h.x + h.w, h.y, h.x + h.w, h.y + h.h, h.x, h.y + h.h];
  const list = MAP ? BLD.map(b => ({f:b.f, z:bldZ(b), k:proj(b.x1, b.y1).y})) : houses.filter(h => !(h.fac && !S.zInd)).map(h => ({f:rect(h), z:BZ(h), k:proj(h.x + h.w, h.y + h.h).y}));
  for (const b of list.sort((p, q) => p.k - q.k)) { body(a, b.f, b.z); r.globalCompositeOperation = "destination-out"; body(r, b.f, b.z);
    const o = up(b.z); r.globalCompositeOperation = "source-over"; r.save(); r.translate(o.x, o.y); polyPath(r, b.f); r.fillStyle = "rgba(238,244,252,.9)"; r.fill(); r.strokeStyle = "rgba(150,166,190,.8)"; r.lineWidth = .8; r.stroke(); r.restore(); }
  r.globalCompositeOperation = "destination-out";
  for (const [x, y, w2, h2, z] of [[GOFF.x + 6, GOFF.y + 112, 46, 82, 0], [GOFF.x + 11, GOFF.y + 122, 36, 38, 27 * (ISO ? 1 : .7)], [DEPR.x, DEPR.y, 66, 112, 0]]) for (const c of [a, r]) body(c, [x, y, x + w2, y, x + w2, y + h2, x, y + h2], z);   // the generator and the service lot are kept clear
  a.globalCompositeOperation = "source-over"; if (MAP) mapNames(a, "rgba(70,84,112,.8)");   // street names in dark letters, to be read on the white street
  sgKey = bgV.z + "|" + bgV.x + "|" + bgV.y + "|" + bg.width + "|" + snowV + "|" + S.zInd; sgT = 0;
}
function snowTrails() {   // wipe the cleared lanes out of the white streets: what is under them is the dark asphalt of the map picture
  const c = gB; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "copy"; c.drawImage(sgA, 0, 0); c.globalCompositeOperation = "destination-out"; snowVT(c); c.lineCap = "butt";
  const Q = new Map(); for (const s of snowCells()) for (const k of [0, 1]) { const v = Math.round(s.cl[k] * 8); if (!v) continue; const w = s.g.w, key = v + "|" + w; (Q.get(key) || Q.set(key, []).get(key)).push([s, k ? -1 : 1]); }
  for (const [key, L] of Q) { const [v, w] = key.split("|").map(Number), lw = w / 2 - 1.5, off = w / 4 - .4; c.strokeStyle = `rgba(0,0,0,${Math.min(.94, v / 8 * 1.05)})`; c.lineWidth = lw; c.beginPath();
    for (const [s, sd] of L) { const ox = -s.g.uy * off * sd, oy = s.g.ux * off * sd, e = s.hl + .3; c.moveTo(s.x - s.g.ux * e + ox, s.y - s.g.uy * e + oy); c.lineTo(s.x + s.g.ux * e + ox, s.y + s.g.uy * e + oy); } c.stroke(); }
}
function drawSnowGround() {   // in render(), right over the map picture
  if (!snowOn()) { if (sgA.width > 1) { for (const c of [sgA, sgB, sgR]) c.width = c.height = 1; sgKey = ""; } return; }
  if (sgKey !== bgV.z + "|" + bgV.x + "|" + bgV.y + "|" + bg.width + "|" + snowV + "|" + S.zInd) snowPaint();
  const now = performance.now(); if (!sgT || now - sgT > (plow ? 120 : 1000)) { sgT = now; snowTrails(); }
  const k = VZ / bgV.z, ox = (bgV.x - VX) * sc * VZ - cv.width * BGM * k, oy = (bgV.y - VY) * sc * VZ - cv.height * BGM * k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(.96, S.snow.lv * 1.05);
  for (const c of [sgB, sgR]) ctx.drawImage(c, ox, oy, bg.width * k, bg.height * k);
  ctx.restore();
}
// Winter clothes while there is snow: a puffy longer jacket, a woolly hat with a bobble, a scarf, boots and gloves
const WIN_HAT = ["#d9483b", "#2f6fb0", "#f0ead8", "#3f8a5a", "#e0a13a", "#7a4f9a"];
function drawWinterPed(p, sw) {
  if (p.hat == null) { p.hat = Math.random() * WIN_HAT.length | 0; p.scarf = (p.hat + 1 + (Math.random() * 4 | 0)) % WIN_HAT.length; }
  const hat = WIN_HAT[p.hat], scarf = WIN_HAT[p.scarf];
  ctx.fillStyle = "#3a2a20"; ctx.beginPath(); ctx.roundRect(-3 + sw * .9, -2, 2.9, 2.6, .9); ctx.roundRect(.2 - sw * .9, -2, 2.9, 2.6, .9); ctx.fill();   // boots
  ctx.fillStyle = shade(p.col, .72); ctx.beginPath(); ctx.roundRect(-5.2 - sw * .5, -11.8, 2.5, 6, 1.2); ctx.roundRect(2.7 + sw * .5, -11.8, 2.5, 6, 1.2); ctx.fill();   // thick sleeves
  ctx.fillStyle = scarf; ctx.beginPath(); ctx.arc(-4 - sw * .5, -5.6, 1.2, 0, 6.28); ctx.arc(4 + sw * .5, -5.6, 1.2, 0, 6.28); ctx.fill();   // gloves
  ctx.fillStyle = shade(p.col, .9); ctx.beginPath(); ctx.roundRect(-3.9, -12.4, 7.8, 9.2, 2.4); ctx.fill();   // jacket down to the thighs
  ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = .5; ctx.beginPath(); for (const y of [-9.4, -6.8]) { ctx.moveTo(-3.7, y); ctx.lineTo(3.7, y); } ctx.stroke();   // quilting
  ctx.fillStyle = "#f1d3b3"; ctx.beginPath(); ctx.arc(0, -14.6, 2.5, 0, 6.28); ctx.fill();   // head
  ctx.fillStyle = scarf; ctx.beginPath(); ctx.roundRect(-3, -13, 6, 1.9, .9); ctx.roundRect(1, -12.4, 1.7, 4.2, .6); ctx.fill();   // scarf, one end hanging
  ctx.fillStyle = hat; ctx.beginPath(); ctx.arc(0, -15.5, 2.8, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#f6f3ea"; ctx.beginPath(); ctx.roundRect(-3, -16, 6, 1.2, .6); ctx.arc(0, -18.7, 1.1, 0, 6.28); ctx.fill();   // hat and bobble
}

// ---------- Live traffic: cars drive the streets, use high beams in the dark, honk at hooligans ----------
const CAR_COLS = ["#b8bec7", "#2f4a78", "#7a2e3a", "#4a4f58", "#8c8f94"];   // muted, so the lamps and the van stand out
const CAR_MIX = {hatch:2, small:2, wagon:2, moto:1.6, taxi:1, police:1, bus:1, truck:1.2, tipper:.7, garbage:.7, ambulance:.8, fire:.6};   // how often each kind drives by
const CAR_COL = {taxi:["#f2c230"], police:["#eef1f6"], bus:["#b8463c"], truck:["#2f6fd0", "#c8402f", "#2e8b57", "#e0852a"], tipper:["#f0b429", "#e07a2a"], garbage:["#f3f1ea"], ambulance:["#f6f7f9"], fire:["#d0261f"], moto:["#e0482f", "#2f8fd0", "#3aa35f", "#f0b429"]};
const CAR_SP = {truck:.8, bus:.8, tipper:.75, garbage:.6, moto:1.1, ambulance:1.1, fire:1};
const carCol = type => { const a = CAR_COL[type] || CAR_COLS; return a[Math.random() * a.length | 0]; };
const carCall = type => (type === "ambulance" || type === "fire") && Math.random() < .5 ? Infinity : 0;   // half of them are on a call, with the blue lights turning
function pickCarType() {
  if (S.zInd && Math.random() < .4) return Math.random() < .65 ? "truck" : "tipper";   // industry bought: more trucks
  const pool = Object.keys(CAR_MIX).filter(k => !["garbage", "ambulance", "fire", "tipper"].includes(k) || !traffic.some(c => c.type === k));   // never two fire engines at once
  let n = Math.random() * pool.reduce((a, k) => a + CAR_MIX[k], 0); for (const k of pool) if ((n -= CAR_MIX[k]) < 0) return k; return "hatch";
}
function spawnCar() {
  if (traffic.length >= MAX_CARS) return;
  if (MAP) return spawnCarMap();
  const by = boundY(), vert = Math.random() < .5, dir = Math.random() < .5 ? 1 : -1;
  const type = pickCarType();
  const c = {type, col:carCol(type), sp:rnd(62, 80) * (CAR_SP[type] || 1), dir, vert, honked:new Set(), lit:0, n:0, siren:carCall(type)};
  if (vert) { const x = VS[Math.random() * VS.length | 0]; c.x = x + (dir > 0 ? -LANE_() : LANE_()); c.y = dir > 0 ? -20 : by + 20; }
  else { const ys = hs(), y = ys[Math.random() * ys.length | 0]; c.y = y + (dir > 0 ? LANE_() : -LANE_()); c.x = dir > 0 ? -20 : W + 20; }
  traffic.push(c);
}
function updateTraffic(dt) {
  S.carT -= dt;
  if (S.carT <= 0) { S.carT = S.phase === "night" ? rnd(5, 9) : rnd(3, 6); spawnCar(); }
  S.honkT = Math.max(0, S.honkT - dt);
  const by = boundY();
  for (const c of traffic) {
    const night = S.phase === "night", lit = !night || litAt(c.x, c.y, LIGHT_K);
    c.dark = night && !lit;
    const sp = c.sp * (c.dark ? .6 : 1) * snowK(c.x, c.y, c.path ? c.ang : c.vert ? c.dir * Math.PI / 2 : c.dir > 0 ? 0 : Math.PI) * dt * (c.hold > 0 ? 0 : c.tf ?? 1);
    { const t = c.dzT || 0, o = c.dz || 0, go = sp * (c.ov ? .8 : .35), n = o + clamp(t - o, -go, go); c.dz = n; c.yaw = sp > 0 ? Math.atan2(n - o, sp) : 0;   // change lanes only while rolling forward, nose first (no sliding sideways)
      if (c.path) c.lane = LANE_() + n; else if (c.vert) c.x -= c.dir * (n - o); else c.y += c.dir * (n - o); }
    if (c.path) movePath(c, sp); else if (c.vert) c.y += sp * c.dir; else c.x += sp * c.dir;
    if (night) { c.n++; if (lit) c.lit++; }
    if (c.type === "police" && S.phase === "night") for (const h of hoods) if (h.state !== "flee" && Math.hypot(h.x - c.x, h.y - c.y) < 60 && scare(h)) { c.siren = performance.now() + 3000; S.money += 3; S.led.bounty += 3; float(h.x, h.y - 14, Tx("Policija! +3 $"), "#7ed39a", true); }
    for (const h of hoods) if (h.state !== "flee" && !c.honked.has(h) && Math.abs(h.x - c.x) < 24 && Math.abs(h.y - c.y) < 24) {
      c.honked.add(h); h.fear = (h.fear || 0) + .3; float(c.x, c.y - 12, Tx("Biiip!"), "#ffd37a");
      if (S.honkT <= 0) { SFX.honk(); S.honkT = 1; }
    }
    if (c.path ? c.done : c.x < -30 || c.x > W + 30 || c.y < -30 || c.y > by + 30) {
      c.gone = true;
      if (night && c.n > 20 && c.lit / c.n > .8) { S.money += 2; S.led.bounty += 2; S.trafficPay += 2; float(Math.max(20, Math.min(W - 20, c.x)), Math.max(20, Math.min(by - 20, c.y)), Tx("+2 $ putarina"), "#7ed39a"); }
    }
  }
  traffic = traffic.filter(c => !c.gone);
}
// ---------- Keeping distance: no vehicle drives through another ----------
// Everything drives on the right, in its own lane: cars, the service and orders vans, the police. The lanes are as wide as the
// drawn vehicles allow, so two coming at each other pass side by side; wide ones (van, bus, truck) edge a little toward the kerb
// as they meet. Each vehicle looks ahead and brakes down to a stop behind whatever is in its lane or crossing its way, measured with
// the real drawn size (box against box), not a fixed number. A vehicle standing in the lane (a van at work, a stopped police car,
// a jam) is overtaken through the other lane once that lane is clear. Lane changes happen only while rolling, nose first.
// Only if two are truly stuck for several seconds does one squeeze past.
const LANE_ = () => MAP ? 6 : 6.5;
const VSZ = {van:[14, 7], plow:[17, 7], police:[10, 5], truck:[17, 6.5], tipper:[15.5, 6.5], garbage:[16, 6.5], fire:[18, 6.5], ambulance:[12.5, 5.8], moto:[5.6, 2.4], bus:[21, 6.6], small:[8.4, 4.7], wagon:[11, 5.1]};   // half length, half width: drawing and keeping distance both use these
let VUID = 0;
const vOff = o => { const z = o.dz || 0, a = o.ang || 0; return {x:o.x - Math.sin(a) * z, y:o.y + Math.cos(a) * z}; };   // where the van or patrol is drawn: in its lane, right of the route's middle line
function shiftV(k) { for (const o of [...vans, ...cops(), ...(plow ? [plow] : [])]) if (o.dz) { const a = o.ang || 0; o.x -= k * Math.sin(a) * o.dz; o.y += k * Math.cos(a) * o.dz; } }
function vDim(kind) { const s = VSZ[kind] || [10, 5], L0 = kind === "van" && S.crane ? 16 : s[0], k = 1.3 * vSize(L0 * 1.3); return [L0 * k, s[1] * k]; }   // half length, half width as drawn
function vHL(kind) { return vDim(kind)[0]; }
function pathLeft(o, lim) { let d = 0, p = o; for (const q of o.path || []) { if (q.rev) return 0; d += Math.hypot(q.x - p.x, q.y - p.y); if (d > lim) break; p = q; } return d; }
function lookA(o) {   // where a van or police car is heading a little further on: in a corner it already looks into the new street
  let p = o, d = 0; for (const q of o.path || []) { if (q.rev) break; d += Math.hypot(q.x - p.x, q.y - p.y); p = q; if (d > 22) break; }
  const a = o.ang || 0; if (p === o || d < 6) return a; const b = Math.atan2(p.y - o.y, p.x - o.x), e = wrapA(b - a); return a + clamp(e, -1.2, 1.2);
}
function keepDistance(dt) {
  const M = [], add = (o, kind, x, y, a, pri, mv, car) => { const [hl, w] = vDim(kind); M.push({o, car, x, y, a, hl, w, pri, mv}); };
  for (const c of traffic) add(c, CAR_KIND[c.type] || "car", c.x, c.y, c.path ? c.ang : c.vert ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI), 1, !(c.hold > 0), true);
  for (const v of vans) if (v.state !== "home" && !(v.al < .5)) { const p = vOff(v); add(v, "van", p.x, p.y, lookA(v), 2, v.state === "drive" || v.state === "return"); }
  for (const P of cops()) { const p = vOff(P); add(P, "police", p.x, p.y, lookA(P), P.cop && !P.chase ? 2 : 3, !P.at && !!P.path.length); }
  if (plow) { const p = vOff(plow); add(plow, "plow", p.x, p.y, lookA(plow), 2, !!plow.path.length); }
  for (const w of walkers()) M.push({o:w.o, ped:true, stray:w.stray, x:w.x, y:w.y, a:w.a, hl:w.vr, w:w.vr, pri:0, mv:false});   // people, dogs and cats: every vehicle stops for them
  for (const m of M) { if (!m.o.uid) m.o.uid = ++VUID; m.c = Math.cos(m.a); m.s = Math.sin(m.a); }
  const rel = (m, n) => { const dx = n.x - m.x, dy = n.y - m.y; return [dx * m.c + dy * m.s, -dx * m.s + dy * m.c]; };   // along, sideways (+ = right)
  const ext = (m, n) => { const cc = Math.abs(m.c * n.c + m.s * n.s), ss = Math.abs(m.c * n.s - m.s * n.c); return [n.hl * cc + n.w * ss, n.hl * ss + n.w * cc]; };   // n's half size along m and across m
  const over = (m, n) => m.pri !== n.pri ? m.pri > n.pri : m.o.uid < n.o.uid;   // who goes first when two block each other
  const byId = new Map(M.map(m => [m.o, m]));
  for (const m of M) {
    if (m.ped) continue;
    const o = m.o; let f = 1, mutual = false, meet = 0, block = null, dodge = 0, crawl = false, byPed = false, fP = 1;
    o.ghostT = Math.max(0, (o.ghostT || 0) - dt);
    if (o.ov) { const n = byId.get(o.ov), r = n && rel(m, n); if (!n || r[0] < -(m.hl + n.hl + 4) || (o.ovT += dt) > 9) o.ov = null; }   // passed it (or it is gone): back to its own lane
    if (m.mv && !o.ghostT) for (const n of M) {
      if (n === m || n.o.ghostT && !n.ped) continue;
      if (n.ped) {   // someone on foot (or a dog, a cat) in its way: brake and wait; one already waiting for this vehicle to pass lets it go first
        const [al, lat] = rel(m, n), [ea, el] = ext(m, n), g = al - m.hl - ea;
        if (n.o.waitV === o && (Math.abs(lat) >= m.w + el - 1 || n.o.yieldT > 0 && Math.abs(lat) > m.w * .4)) continue;   // waiting at the side for this vehicle to pass (or letting it go after both waited): go
        if (n.stray && m.mv && !n.o.flee && al > -m.hl && g < 90 && Math.abs(lat) < m.w + el + 3) {   // a cat or dog in the road with a vehicle coming: it dashes off to the kerb (the near one, unless it is already past the middle)
          const sd = lat > -m.w * .3 ? 1 : -1, mv = Math.max(4, sd * (m.w + el + 7) - lat) * sd;
          n.o.flee = {x:n.x - m.s * mv, y:n.y + m.c * mv, t:1.2};
        }
        if (al <= 0 || g > 60 || Math.abs(lat) >= m.w + el + .5) continue;
        const k = n.stray ? clamp((g - 2) / 10, 0, 1) : clamp((g - 3) / 24, 0, 1);   // an animal is quick to get out of the way: brake only at the last moment, it is gone by then if (k < fP) fP = k; if (k < f) { f = k; o.lb = n.o; block = null; byPed = true; }
        continue;
      }
      const [al, lat] = rel(m, n), [ea, el] = ext(m, n), g = al - m.hl - ea, dot = m.c * n.c + m.s * n.s;
      if (dot < -.7 && lat < -(m.w + n.w) * .45 && !o.ov && !n.o.ov) { if (al > -(m.hl + ea) && g < 50 && Math.abs(lat) < m.w + n.w + 4) meet = Math.max(meet, (m.w + n.w + 1.5) / 2 - LANE_()); continue; }   // coming the other way in its own lane: pass side by side, both edging to the kerb while they meet if they are wide
      if (al <= 0 || g > (m.pri > 2 ? 90 : 60)) continue;   // coming the other way in its own lane: pass side by side, edging to the kerb if both are wide
      if (Math.abs(lat) >= m.w + el - 1) continue;   // beside, not in the way
      if (n.o === o.ov) continue;   // the one it is overtaking
      const back = n.mv && (() => { const [al2, lat2] = rel(n, m), [, el2] = ext(n, m); return al2 > 0 && Math.abs(lat2) < n.w + el2 - 1; })();
      const nose = back && dot < -.7;   // nose to nose in one lane (a van turning round, one leaving the depot): both steer right to get past each other
      if (nose) { dodge = Math.max(dodge, Math.min(8, (m.w + n.w + 1.5 - Math.abs(lat)) / 2 + (o.meet || 0))); if (g > 6 || g < 0 && over(m, n)) { crawl = true; continue; } }
      if (back && !nose) { if (over(m, n)) continue; mutual = true; }
      if (g < -4 && over(m, n) && !n.mv) continue;   // already on top of one standing still (it came out of the depot, a turn went wide): drive on out of it rather than freeze there   // both in each other's way (a crossing, a turn): the first one goes, the other waits
      const still = !n.mv || (n.o.tf ?? 1) < .1 && (n.o.bT || 0) > 1;
      const k = clamp((g - (still ? 16 : 4)) / (m.pri > 2 ? 40 : 24), 0, 1); if (k < f) { f = k; o.lb = n.o; block = still && dot > .5 ? n : null; }
    }
    o.tf = f; o.lbP = byPed ? o.lb : null;
    o.bT = f < .25 ? (o.bT || 0) + dt : Math.max(0, (o.bT || 0) - dt * 2);
    if (block && !o.ov && o.bT > .6) {   // stuck behind something standing still: overtake through the other lane, if nothing comes the other way
      const clear = !M.some(k => { if (k === m || k === block || k.ped && Math.abs(rel(m, k)[1]) > 2 * LANE_() + m.w) return false; const [al, lat] = rel(m, k); return al > -m.hl - k.hl && al < m.hl + block.hl * 2 + 140 && lat < 4 && lat > -(2 * LANE_() + m.w + k.w); });
      if (clear) { o.ov = block.o; o.ovT = 0; o.bT = 0; o.ovZ = (o.dz || 0) - (m.w + block.w + 1.5 + rel(m, block)[1]); }   // far enough left to pass it side by side
    }
    if (o.ov) o.tf = Math.max(o.tf, .35);
    if (dodge) { meet = Math.max(meet, dodge); if (crawl) o.tf = Math.min(Math.max(o.tf, .3), .5); }
    o.tf = Math.min(o.tf, fP);   // never drive on into someone on foot, not even while overtaking or squeezing round
    if (o.bT > (byPed && o.lb === o.lbP ? 14 : mutual ? 2 : 6)) { o.bT = 0; o.ghostT = 1.6; o.tf = 1; o.ov = null; }   // truly stuck: squeeze past instead of standing there forever
    o.meetT = meet > 0 ? .5 : Math.max(0, (o.meetT || 0) - dt); if (meet > 0) o.meet = meet; else if (!o.meetT) o.meet = 0;   // keep the kerb a moment after the other one has passed
    const lane2 = Math.min(o.meet || 0, dodge ? 8 : 3.5);
    if (m.car) o.dzT = o.ov ? o.ovZ : lane2;
    else {   // vans and police: their route runs along the middle line, so the lane is a sideways offset; none in the service lot
      const home = o.home ? Math.hypot(o.x - o.home.x, o.y - o.home.y) < 45 || o.state === "return" && pathLeft(o, 40) < 30 : false;
      const park = o.state === "drive" && o.job && pathLeft(o, 50) < 45 ? 2.5 : 0;   // pulls in to the kerb before it stops at a job, so the others can get past it
      const t = home ? 0 : o.ov ? o.ovZ : LANE_() + Math.max(lane2, park), z = o.dz || 0, fw = m.mv ? (o === S.patrol || o.cop ? (o.cop ? (o.chase ? COP.chase : COP.speed) : PATROL.speed) : o === plow ? PLOW.speed : 92 * SPEED_MULT[S.speedLv]) * o.tf * dt : 0, go = fw * (o.ov ? .8 : .35);
      o.dz = z + clamp(t - z, -go, go); o.yaw = fw > 0 ? Math.atan2(o.dz - z, fw) : 0;   // it steers over while rolling, nose first, so it doesn't float sideways like a boat
    }
  }
}
// Vehicles as real little boxes: each part is a box turned along the street. Only the walls that face the viewer are drawn,
// lit by the same light as the buildings (light from the upper left, shadow down right), so they look right in both views and all 4 directions.
const nrm = v => { const l = Math.hypot(v.x, v.y) || 1; return {x:v.x / l, y:v.y / l}; };
const VDN = nrm(unproj(0, 1)), LDN = nrm(unproj(-1, .35));   // on the ground: toward the viewer, toward the light
const pxPerU = () => sc * VZ / Math.min(2, window.devicePixelRatio || 1);   // css px per projected unit
function vSize(L) { return Math.min(2.2, Math.max(1, 20 / (2 * L * pxPerU()))); }   // zoomed far out, cars keep a readable size
function smoothAng(o, a) { if (o.va == null || !isFinite(o.va)) o.va = a; let d = a - o.va; d = Math.atan2(Math.sin(d), Math.cos(d)); o.va += d * (o.sharp ? .65 : .22); return o.va; }   // turn into a corner, don't snap
// One box: length a0..a1 along the car, half width w, from height z0 to z1 (screen units). ti = how much the top is pulled in (a rounded cabin).
// col = body colour; opt.face(i, pts) draws details on a visible wall (i: 0 front, 1 left, 2 rear, 3 right), opt.top(pts) on the roof.
function vBox(x, y, c, s, a0, a1, w, z0, z1, col, opt = {}) {
  const ti = opt.ti || 0, tw = opt.tw != null ? opt.tw : ti;
  const P = (a, b, z) => ({x:x + a * c - b * s + UPV.x * z, y:y + a * s + b * c + UPV.y * z});
  const lo = [P(a1, -w, z0), P(a1, w, z0), P(a0, w, z0), P(a0, -w, z0)];
  const hi = [P(a1 - ti, -w + tw, z1), P(a1 - ti, w - tw, z1), P(a0 + (opt.tr != null ? opt.tr : ti), w - tw, z1), P(a0 + (opt.tr != null ? opt.tr : ti), -w + tw, z1)];
  const N = [{x:c, y:s}, {x:-s, y:c}, {x:-c, y:-s}, {x:s, y:-c}];   // front, left(+b), rear, right(-b)
  const E = [[0, 1], [1, 2], [2, 3], [3, 0]];
  for (let i = 0; i < 4; i++) {
    const n = N[i], vis = n.x * VDN.x + n.y * VDN.y; if (vis <= .02) continue;
    const lit = n.x * LDN.x + n.y * LDN.y, [p, q] = E[i], pts = [lo[p], lo[q], hi[q], hi[p]];
    if (!opt.ghost) { ctx.fillStyle = shade(col, .62 + .26 * lit); ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(pts[k].x, pts[k].y); ctx.closePath(); ctx.fill(); }
    if (opt.face) opt.face(i, pts, vis);
  }
  if (!opt.ghost) { ctx.fillStyle = opt.roof || shade(col, 1.12); ctx.beginPath(); ctx.moveTo(hi[0].x, hi[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(hi[k].x, hi[k].y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = .7; ctx.stroke(); }   // light top edge: shows the shape on a dark street (ghost: only the details on the walls, the body is drawn round elsewhere)
  if (opt.top) opt.top(hi, P);
}
const quadAt = (pts, u0, u1, v0, v1) => { const L = (A, B, t) => ({x:A.x + (B.x - A.x) * t, y:A.y + (B.y - A.y) * t});   // a part of a wall: u along the bottom edge, v up the wall
  const b0 = L(pts[0], pts[1], u0), b1 = L(pts[0], pts[1], u1), t0 = L(pts[3], pts[2], u0), t1 = L(pts[3], pts[2], u1);
  return [L(b0, t0, v0), L(b1, t1, v0), L(b1, t1, v1), L(b0, t0, v1)]; };
const fillQ = (q, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(q[k].x, q[k].y); ctx.closePath(); ctx.fill(); };
let vNoShadow = false;   // set while a parked car is drawn a second time (its shadow is already on the road)
// Trucks, fire engine, ambulance and motorbike. Each is a few boxes along the vehicle, drawn far to near; details are set by where
// they sit on the vehicle (u: 0 = rear, 1 = front), so both sides match.
const GLASS = "#1d2738", GLASS_HI = "#56708f", RUBBER = "#101116", CHASSIS = "#262a32";
function bigV(v) {
  const {o, x, y, c, s, k, Z, L, Wd, night, lights} = v, nearB = Math.sign(-s * VDN.x + c * VDN.y) || 1, side = Math.abs(-s * VDN.x + c * VDN.y), front = c * VDN.x + s * VDN.y > 0;
  const P = (a, b, z) => ({x:x + a * c - b * s + UPV.x * z, y:y + a * s + b * c + UPV.y * z});
  const box = (a0, a1, w, z0, z1, col, opt) => vBox(x, y, c, s, a0, a1, w, z0 * Z, z1 * Z, col, opt);
  const boxAt = (a0, a1, b, w, z0, z1, col, opt) => vBox(x - b * s, y + b * c, c, s, a0, a1, w, z0 * Z, z1 * Z, col, opt);
  const sd = (i, pts, u0, u1, v0, v1, f) => fillQ(i === 3 ? quadAt(pts, u0, u1, v0, v1) : quadAt(pts, 1 - u1, 1 - u0, v0, v1), f);
  const inOrder = parts => { for (const p of front ? parts : parts.reverse()) p(); };   // parts listed from rear to front
  const disc = (a, b, r, hub) => { const p = P(a, b, r), q = ctx; q.save(); q.transform(c * r, s * r, UPV.x * r, UPV.y * r, p.x, p.y);
    q.fillStyle = RUBBER; q.beginPath(); q.arc(0, 0, 1, 0, 6.28); q.fill(); q.fillStyle = hub; q.beginPath(); q.arc(0, 0, .55, 0, 6.28); q.fill(); q.fillStyle = "#3a3f4a"; q.beginPath(); q.arc(0, 0, .2, 0, 6.28); q.fill(); q.restore(); };
  const wheels = (as, r = 2.7) => { if (side > .1) for (const a of as) disc(a * L, nearB * (Wd + .1 * k), r * Z, "#aab1bd"); };
  const shine = (f, b, fn) => { ctx.shadowColor = f; ctx.shadowBlur = b; fn(); ctx.shadowBlur = 0; };
  const heads = (pts, v0, v1) => { const f = night ? "#fff6d0" : "#f4efdc", go = () => { fillQ(quadAt(pts, .05, .24, v0, v1), f); fillQ(quadAt(pts, .76, .95, v0, v1), f); }; night ? shine("#fff2b0", 8, go) : go(); };
  const tails = (pts, v0, v1) => { const br = lights === "brake", f = br ? "#ff2a1f" : night ? "#d3261c" : "#a3221b", go = () => { fillQ(quadAt(pts, .05, .2, v0, v1), f); fillQ(quadAt(pts, .8, .95, v0, v1), f); }; br ? shine(f, 8, go) : go(); };
  const blues = (a, z, w = .8) => {   // a light bar across the roof, two blue lamps blinking in turn
    const on = sirenOn(o), ph = performance.now() / 1000 * 9.2; if (o) { o.lp = P(a, 0, (z + 1.4) * Z); o.lk = k; } boxAt(a - 1.2 * k, a + 1.2 * k, 0, Wd * w, z, z + .5, "#2b303a");
    for (const b of [-nearB, nearB]) { const q = on ? Math.max(0, Math.cos(ph + (b > 0 ? 0 : Math.PI))) : 0, f = on ? .55 + .45 * q : night ? .7 : .6, go = () => boxAt(a - 1 * k, a + 1 * k, b * Wd * w * .6, Wd * w * .36, z + .5, z + 2, "#" + [90, 155, 255].map(n => Math.round(n * f).toString(16).padStart(2, "0")).join("")); on ? shine("#5a96ff", 4 + 12 * q, go) : go(); } };
  const amber = (a, z) => { const p = P(a, 0, z * Z), on = Math.sin(performance.now() / 160) > 0; uprightAt(ctx, p.x, p.y, () => { ctx.fillStyle = "#2b303a"; ctx.fillRect(p.x - 2.6 * k, p.y - .2 * k, 5.2 * k, 1.1 * k); const go = () => { ctx.fillStyle = on ? "#ffc35a" : "#b85f14"; ctx.beginPath(); ctx.arc(p.x, p.y, 1.9 * k, Math.PI, 0); ctx.fill(); }; on ? shine("#ff9a2a", 10, go) : go(); }); };
  // a lorry's cab, a0 to the nose: bumper, grille and lights low down, a big windscreen leaning back, door, side window, mirrors
  const cab = (a0, h, col, {crew = false, bumper = "#30343d"} = {}) => {
    const mid = h * .55, a1 = L, mirror = b => boxAt(a1 - 1.5 * k, a1 - .7 * k, b * (Wd + .35 * k), .35 * k, mid + .2, h - 1.2, "#1b1e25");
    mirror(-nearB);   // the far one first: the cab hides it
    box(a0, a1, Wd * .97, 1.3, 2.9, bumper, {face:(i, pts) => { if (i === 0) heads(pts, .25, .9); }});
    box(a0, a1 - .2 * k, Wd * .95, 2.9, mid, col, {face:(i, pts) => {
      if (i === 0) { fillQ(quadAt(pts, .2, .8, .12, .72), "#20242c"); for (const q of [.28, .5]) fillQ(quadAt(pts, .24, .76, q - .03, q + .05), "#8f97a5"); }
      else if (i !== 2) { sd(i, pts, crew ? .5 : .2, crew ? .52 : .23, 0, 1, "rgba(0,0,0,.25)"); sd(i, pts, crew ? .56 : .28, crew ? .66 : .42, .6, .74, "rgba(0,0,0,.4)"); } }});
    box(a0, a1 - .2 * k, Wd * .95, mid, h, col, {ti:1.5 * k, tr:0, tw:.5 * k, face:(i, pts) => {
      if (i === 0) { fillQ(quadAt(pts, .07, .93, .06, .84), GLASS); fillQ(quadAt(pts, .1, .42, .12, .78), GLASS_HI); }
      else if (i !== 2) { if (crew) { sd(i, pts, .08, .44, .12, .82, GLASS); sd(i, pts, .54, .9, .12, .82, GLASS); } else sd(i, pts, .3, .88, .1, .82, GLASS); } }});
    mirror(nearB);
  };
  const frame = (a0 = -L) => box(a0, L * .9, Wd * .8, 1.5, 3.3, CHASSIS, {face:(i, pts) => { if (i === 2) tails(pts, .2, .9); }});
  return {P, box, boxAt, sd, inOrder, disc, wheels, shine, heads, tails, blues, amber, cab, frame, nearB, side, front};
}
const BIG_V = {
  plow(v) {   // snow plough: orange lorry, a salt hopper behind, a wide blade in front, amber light
    const {k, L, Wd, col} = v, V = bigV(v); V.frame();
    V.inOrder([() => { V.box(-L, L * .24, Wd * .9, 3.4, 9, "#7d8490", {ti:.5 * k, tr:.5 * k, tw:-.5 * k, roof:"#d9dfe8", face:(i, pts) => { if (i === 1 || i === 3) for (const u of [.08, .36, .64, .9]) V.sd(i, pts, u, u + .035, 0, .95, "rgba(0,0,0,.3)");
          if (i === 2) for (let n = 0; n < 6; n++) fillQ(quadAt(pts, .04 + n * .155, .19 + n * .155, .08, .26), n % 2 ? "#f4f1e6" : "#d3352a"); }}); V.box(-L * .85, L * .1, Wd * .6, 9, 10.6, "#f2f5fa", {ti:2 * k}); },
      () => V.cab(L * .3, 10.2, col),
      () => { V.box(L, L + 2 * k, Wd * .3, 1.5, 3.5, "#30343d"); V.box(L + 1.6 * k, L + 3.6 * k, Wd * 1.28, .3, 5.6, "#f0a21e", {ti:-.8 * k, face:(i, pts) => { if (i === 0 || i === 2) { for (let n = 0; n < 5; n++) fillQ(quadAt(pts, .03 + n * .2, .11 + n * .2, .1, .95), "rgba(30,24,16,.75)"); fillQ(quadAt(pts, 0, 1, 0, .14), "#4a4f58"); } }}); }]);
    V.wheels([-.68, .6]); V.amber(L * .6, 10.3);
  },
  truck(v) {   // delivery lorry: a tall cab in the firm's colour with a wind deflector, a light box with a band in the same colour
    const {k, L, Wd, col} = v, V = bigV(v); V.frame();
    V.inOrder([() => V.box(-L, L * .36, Wd, 3.3, 13, "#efece3", {roof:"#faf8f2", face:(i, pts) => {
        if (i === 1 || i === 3) { V.sd(i, pts, 0, 1, 0, .07, "#8d929c"); V.sd(i, pts, 0, 1, .2, .36, shadeHex(col, i)); V.sd(i, pts, 0, 1, .95, 1, "rgba(0,0,0,.16)"); }
        else if (i === 2) { fillQ(quadAt(pts, .05, .95, .06, .94), "rgba(0,0,0,.1)"); fillQ(quadAt(pts, .49, .51, .04, .96), "rgba(0,0,0,.45)"); for (const u of [.4, .6]) fillQ(quadAt(pts, u - .015, u + .015, .1, .9), "#8d929c"); } }}),
      () => { V.cab(L * .44, 10.2, col); V.box(L * .46, L * .8, Wd * .8, 10.2, 12.6, col, {ti:3.2 * k, tr:0, tw:.5 * k}); }]);
    V.wheels([-.72, -.4, .7]);
  },
  tipper(v) {   // building-site tipper: ribbed steel body, heaped with sand
    const {k, L, Wd, col} = v, V = bigV(v); V.frame();
    V.inOrder([() => { V.box(-L, L * .3, Wd * .92, 3.5, 9, "#8b919c", {ti:-.7 * k, tr:-.9 * k, tw:-.55 * k, roof:"#4b505a", face:(i, pts) => {
          if (i === 1 || i === 3) for (const u of [.06, .28, .5, .72, .92]) V.sd(i, pts, u, u + .035, 0, .92, "rgba(0,0,0,.3)"); else if (i === 2) fillQ(quadAt(pts, .08, .92, .1, .85), "rgba(0,0,0,.14)");
          fillQ(quadAt(pts, 0, 1, .9, 1), "rgba(255,255,255,.3)"); }});
        V.box(-L + .6 * k, L * .28, Wd * .88, 8.9, 10, "#b98d4c", {ti:1.6 * k}); V.box(-L * .8, L * .1, Wd * .58, 10, 11.4, "#cfa25c", {ti:2.6 * k}); },
      () => { V.box(L * .36, L * .42, Wd * .9, 3.3, 10.6, "#6d737f"); V.cab(L * .44, 10.2, col); }]);
    V.wheels([-.74, -.4, .7]); V.amber(L * .66, 10.3);
  },
  garbage(v) {   // dustcart: white cab, green rounded body, the loading hopper with warning stripes at the back
    const {k, L, Wd, col} = v, V = bigV(v), G = "#3f9a52"; V.frame(-L * .7);
    V.inOrder([() => V.box(-L, -L * .56, Wd * .96, 2.6, 10.6, "#2f7a40", {tr:3 * k, ti:0, tw:.3 * k, face:(i, pts) => {
          if (i === 2) { fillQ(quadAt(pts, .1, .9, .3, .74), "#15191a"); for (let n = 0; n < 6; n++) fillQ(quadAt(pts, .04 + n * .155, .04 + n * .155 + .15, .2, .29), n % 2 ? "#f4f1e6" : "#d3352a"); V.tails(pts, .04, .17); } }}),
      () => { V.box(-L * .56, L * .36, Wd, 3.3, 10.4, G, {face:(i, pts) => { if (i === 1 || i === 3) { V.sd(i, pts, 0, 1, .1, .24, "#f4f1e6"); for (const u of [.24, .5, .76]) V.sd(i, pts, u, u + .025, .3, 1, "rgba(0,0,0,.2)"); } }});
        V.box(-L * .56, L * .36, Wd, 10.4, 12, G, {ti:.5 * k, tw:1.8 * k}); },
      () => V.cab(L * .44, 9.8, col)]);
    V.wheels([-.66, -.34, .7]); V.amber(L * .66, 9.9);
  },
  fire(v) {   // fire engine: crew cab, steel roller shutters, white band, ladder on the roof
    const {k, Z, L, Wd, col} = v, V = bigV(v), z = 11; V.frame();
    V.inOrder([() => { V.box(-L, L * .26, Wd, 2.6, z, col, {roof:"#9aa1ad", face:(i, pts) => {
          if (i === 1 || i === 3) { V.sd(i, pts, 0, 1, .1, .24, "#f6f3ea"); for (const u of [.05, .37, .69]) { V.sd(i, pts, u, u + .27, .32, .9, "#b9c0ca"); for (const q of [.44, .56, .68, .8]) V.sd(i, pts, u, u + .27, q, q + .025, "rgba(0,0,0,.25)"); } }
          else if (i === 2) { fillQ(quadAt(pts, .25, .75, .3, .88), "#b9c0ca"); for (const q of [.45, .6, .75]) fillQ(quadAt(pts, .25, .75, q, q + .025), "rgba(0,0,0,.25)"); V.tails(pts, .06, .22); } }});
      }, () => V.cab(L * .28, 10.6, col, {crew:true, bumper:"#f1eee6"})]);
    V.wheels([-.55, .68]); V.blues(L * .78, 10.6);
    const q = ctx, lz = (z + 1.6) * Z, ln = (a0, b0, a1, b1) => { const m = V.P(a0, b0, lz), n = V.P(a1, b1, lz); q.moveTo(m.x, m.y); q.lineTo(n.x, n.y); };   // the ladder lies over the body and the cab's back half
    V.boxAt(-L * .8, -L * .5, 0, Wd * .4, z, z + 1.4, "#5d6470"); q.lineCap = "round";
    for (const [w, f] of [[2.1, "#5a606c"], [1.2, "#eef1f5"]]) { q.strokeStyle = f; q.lineWidth = w * k; q.beginPath(); for (const b of [-.34, .34]) ln(-L * .95, Wd * b, L * .58, Wd * b); for (let a = -.85; a < .55; a += .16) ln(L * a, -Wd * .34, L * a, Wd * .34); q.stroke(); }
    q.lineCap = "butt";
  },
  ambulance(v) {   // high-roof van: short bonnet, leaning windscreen, red band and a blue cross (not red: the red cross is a protected emblem)
    const {k, L, Wd, col} = v, V = bigV(v), R = "#d8302a";
    V.box(-L, L, Wd * .96, 1.3, 2.4, "#3a3f49");
    V.box(-L, L, Wd, 2.4, 5.8, col, {ti:.5 * k, tr:0, tw:0, face:(i, pts) => {
      if (i === 0) { fillQ(quadAt(pts, .28, .72, .2, .6), "#20242c"); V.heads(pts, .4, .85); } else if (i === 2) { fillQ(quadAt(pts, .22, .78, .3, .62), R); V.tails(pts, .25, .8); } else V.sd(i, pts, 0, .97, .28, .68, R); }});
    V.box(-L, L * .74, Wd, 5.8, 11.4, col, {ti:3.4 * k, tr:0, tw:.5 * k, face:(i, pts) => {
      if (i === 0) { fillQ(quadAt(pts, .07, .93, .06, .8), GLASS); fillQ(quadAt(pts, .1, .42, .12, .74), GLASS_HI); }
      else if (i === 2) { fillQ(quadAt(pts, .1, .47, .3, .8), GLASS); fillQ(quadAt(pts, .53, .9, .3, .8), GLASS); fillQ(quadAt(pts, .49, .51, 0, .95), "rgba(0,0,0,.35)"); }
      else { V.sd(i, pts, .7, .93, .08, .68, GLASS); V.sd(i, pts, .3, .37, .16, .84, "#2b62c9"); V.sd(i, pts, .215, .455, .39, .61, "#2b62c9"); } }});
    V.wheels([-.6, .62], 2.5); V.blues(L * .34, 11.4, .75);
  },
  moto(v) {   // courier on a scooter with a delivery box
    const {k, Z, L, Wd, col, night, lights} = v, V = bigV(v), W1 = .8 * k, thin = V.side < .35;
    for (const a of [-.68, .72]) if (thin) V.box(a * L - 1.6 * k, a * L + 1.6 * k, .6 * k, 0, 3.6, RUBBER); else V.disc(a * L, 0, 1.9 * Z, "#aab1bd");
    V.box(-L * .8, L * .45, W1, 1.6, 2.8, "#2b2f38");
    V.inOrder([
      () => V.box(-L * .95, L * .02, W1 * 1.4, 2.8, 4.6, col, {ti:.5 * k, face:(i, pts) => { if (i === 2) { const br = lights === "brake", f = br || night ? "#ff3a2c" : "#a3221b", go = () => fillQ(quadAt(pts, .3, .7, .35, .75), f); br ? V.shine(f, 6, go) : go(); } }}),
      () => V.box(-L * 1.02, -L * .32, Wd * .95, 4.8, 8.8, col, {face:(i, pts) => fillQ(quadAt(pts, .2, .8, .35, .7), "#f6f3ea")}),
      () => { for (const b of [-V.nearB, V.nearB]) V.boxAt(-L * .12, L * .3, b * 1.2 * k, .6 * k, 2.4, 5, "#2d3950"); V.box(-L * .26, L * .12, 1.7 * k, 4.6, 8.8, "#3d4b66", {ti:.3 * k});
        const h = V.P(-L * .02, 0, 10.3 * Z); ctx.save(); uprightAt(ctx, h.x, h.y, () => { ctx.fillStyle = "#f4f1e6"; ctx.beginPath(); ctx.arc(h.x, h.y, 2 * k, 0, 6.28); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(h.x - .5 * k, h.y - 2 * k, k, 1.6 * k); });
        ctx.restore(); if (V.front) { const g = V.P(L * .2, 0, 10 * Z); ctx.fillStyle = GLASS; ctx.beginPath(); ctx.arc(g.x, g.y, 1.1 * k, 0, 6.28); ctx.fill(); } },
      () => { V.box(L * .5, L * .78, W1 * 1.5, 2.6, 6.6, col, {ti:.9 * k, tr:0, face:(i, pts) => { if (i === 0) { const go = () => fillQ(quadAt(pts, .25, .75, .55, .9), night ? "#fff6d0" : "#f4efdc"); night ? V.shine("#fff2b0", 8, go) : go(); } }}); V.box(L * .46, L * .56, Wd, 6.5, 7.2, "#1b1e25"); }]);
  }
};
const shadeHex = (col, i) => shade(col, i === 1 ? .9 : .78);
// A whole vehicle. kind: a key of VSZ, or car, taxi. o = the object (for smooth turning), lights: "off" | "on" | "brake".
function drawVehicle(o, x, y, ang, kind, col, lights, extra) {
  const SZ = kind === "van" && S.crane ? [16, 7.6] : VSZ[kind] || [10, 5], L0 = SZ[0], W0 = SZ[1];
  const G = 1.3, k = G * lotScale(o, vSize(L0 * G)), L = L0 * k, Wd = W0 * k, a = o ? smoothAng(o, ang) : ang, c = Math.cos(a), s = Math.sin(a), Z = (ISO ? 1.35 : 1) * k;
  // layer 1: soft shadow on the road + wheels
  if (!vNoShadow) { ctx.save(); const sh = kind === "moto" ? 1 : 3; ctx.translate(x + SHV.x * sh * Z, y + SHV.y * sh * Z); ctx.rotate(a); ctx.fillStyle = "rgba(0,0,0,.42)"; ctx.beginPath(); ctx.roundRect(-L - 1.5, -Wd - 1.5, 2 * L + 3, 2 * Wd + 3, 4 * k); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "#0d0e12";
  if (kind !== "moto" && Math.abs(-s * VDN.x + c * VDN.y) < .1) for (const sx of [-.6, .62]) for (const sy of [-1, 1]) { ctx.beginPath(); ctx.ellipse(L * sx, sy * (Wd - .3 * k), 2.6 * k, 1.5 * k, 0, 0, 6.28); ctx.fill(); }   // wheels on the road only when no side is in view (else the side wheels show, and these peeked out as extra wheels)
  ctx.restore();
  const night = lights !== "off", glass = "#1d2738", glassHi = "#5d7896";
  const wheels = (pts, us = [.2, .8]) => { for (const u of us) { const p = quadAt(pts, u, u, .12, .12)[0], r = 2.3 * Z;   // wheels on the visible sides, lying in the side wall (turn with the car, not flat circles facing the screen)
    ctx.save(); ctx.transform(c * r, s * r, UPV.x * r, UPV.y * r, p.x, p.y); ctx.fillStyle = "#101116"; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.28); ctx.fill(); ctx.fillStyle = "#6b7280"; ctx.beginPath(); ctx.arc(0, 0, .42, 0, 6.28); ctx.fill(); ctx.restore(); } };
  const lamps = (i, pts, vis, lo = .35, hi = .75) => {   // headlights on the front wall (lo..hi of its height: low, at the bumper, on tall cabs), tail lights on the rear wall
    if (i === 0) { const f = night ? "#fff6d0" : "#e9e4cf"; if (night) { ctx.shadowColor = "#fff2b0"; ctx.shadowBlur = 8; } fillQ(quadAt(pts, .08, .26, lo, hi), f); fillQ(quadAt(pts, .74, .92, lo, hi), f); ctx.shadowBlur = 0; }
    if (i === 2) { const f = lights === "brake" ? "#ff2a1f" : night ? "#d3261c" : "#8f1f1a"; if (lights === "brake") { ctx.shadowColor = "#ff2a1f"; ctx.shadowBlur = 8; } fillQ(quadAt(pts, .06, .24, .4, .78), f); fillQ(quadAt(pts, .76, .94, .4, .78), f); ctx.shadowBlur = 0; }
    if (i === 1 || i === 3) wheels(pts);
  };
  if (BIG_V[kind]) { BIG_V[kind]({o, x, y, c, s, k, Z, L, Wd, col, night, lights}); return; }
  if (kind === "van") {   // a modern rounded van: the body is stacked rounded slices (round nose and corners), the details sit on the walls
    const vslab = (a0, a1, w, rr, z, fill) => { ctx.save(); ctx.translate(x + UPV.x * z, y + UPV.y * z); ctx.rotate(a); ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(a0, -w, a1 - a0, 2 * w, Math.min(rr, w, (a1 - a0) / 2)); ctx.fill(); ctx.restore(); };
    const z0 = 1.2 * Z, z1 = 6 * Z, z2 = 10 * Z, rake = 2.6 * k, ppu = pxPerU();
    const n1 = Math.max(3, Math.min(7, Math.ceil((z1 - z0) * ppu / 1.5))), n2 = Math.max(3, Math.min(7, Math.ceil((z2 - z1) * ppu / 1.5)));
    for (let i = 0; i <= n1; i++) { const t = i / n1; vslab(-L, L, Wd - (1 - Math.sin(t * 3.14)) * .35 * k, 3.4 * k, z0 + (z1 - z0) * t, shade(col, i === 0 ? .42 : .6 + .28 * t)); }   // lower body, a little bulge
    for (let i = 0; i <= n2; i++) { const t = i / n2; vslab(-L, L * .8 - t * rake, Wd - t * .7 * k, 3 * k - t * .6 * k, z1 + (z2 - z1) * t, i === n2 ? shade(col, 1.14) : shade(col, .66 + .26 * t)); }   // the tall box, nose raked back
    { const m = {x:x + UPV.x * z2 - .2 * L * c, y:y + UPV.y * z2 - .2 * L * s}; ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.ellipse(m.x, m.y, L * .55, Wd * .32, a, 0, 6.28); ctx.fill(); }   // shine on the roof
    vBox(x, y, c, s, -L, L, Wd, z0, z1, col, {ghost:true, face:(i, pts, v) => { if (i === 1 || i === 3) { fillQ(quadAt(pts, .12, .88, .5, .74), "#f08a24"); fillQ(quadAt(pts, i === 1 ? .42 : .3, i === 1 ? .7 : .58, .08, .95), "rgba(0,0,0,.12)"); } lamps(i, pts, v); }});   // orange stripe, side door, lights, wheels
    vBox(x, y, c, s, -L, L * .8, Wd - .2 * k, z1, z2, col, {ghost:true, ti:rake, tr:0, tw:.7 * k, face:(i, pts) => { if (i === 0) fillQ(quadAt(pts, .2, .8, .1, .88), glass); else if (i === 1 || i === 3) fillQ(quadAt(pts, i === 1 ? .7 : .1, i === 1 ? .9 : .3, .15, .85), glass); else fillQ(quadAt(pts, .25, .75, .2, .8), "rgba(0,0,0,.2)"); },
      top:(hi, P) => extra && extra(P, z2, L, Wd, k, (a0, a1, w, za, zb, cc, o) => vBox(x, y, c, s, a0, a1, w, za, zb, cc, o || {}))});   // windscreen and side windows; ladder, beacon, crane on the roof
    return;
  }
  if (kind === "bus") {   // city bus: long, a band of windows, big windscreen, two axles
    vBox(x, y, c, s, -L, L, Wd, 1.2 * Z, 10.5 * Z, col, {ti:.5 * k, tw:.5 * k, roof:"#e9e6df", face:(i, pts, v) => {
      if (i === 1 || i === 3) { fillQ(quadAt(pts, .04, .96, 0, .12), "rgba(0,0,0,.35)"); for (let w = 0; w < 6; w++) fillQ(quadAt(pts, .05 + w * .152, .18 + w * .152, .5, .86), glass); fillQ(quadAt(pts, .04, .96, .4, .46), "#f2f0ea"); wheels(pts, [.18, .78]); }
      else if (i === 0) { fillQ(quadAt(pts, .06, .94, .42, .92), glassHi); fillQ(quadAt(pts, .1, .9, .9, .99), "#20242c"); lamps(0, pts, v, .06, .16); }
      else { fillQ(quadAt(pts, .15, .85, .55, .85), glass); lamps(2, pts, v); } },
      top:(hi, P) => { ctx.fillStyle = "rgba(0,0,0,.18)"; const a = P(-L * .55, -Wd * .5, 10.5 * Z), b = P(-L * .15, -Wd * .5, 10.5 * Z), d = P(-L * .15, Wd * .5, 10.5 * Z), e = P(-L * .55, Wd * .5, 10.5 * Z); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.fill(); }});   // roof unit
    return;
  }
  // cars: a rounded body (stacked rounded slices, so nose, tail and corners are round), a tapered glass cabin with a raked windscreen, wheels in the sides
  const cab = kind === "small" ? [-.78, .3] : kind === "wagon" ? [-.95, .34] : [-.6, .3], cabH = kind === "small" ? 7.6 : 7.1, zb = 1.2 * Z, zt = 4.2 * Z;
  const nearB = Math.sign(-s * VDN.x + c * VDN.y) || 1, rw = 2.2 * Z;
  const wheel = (sa, sb) => { const a0 = sa * L, b0 = sb * (Wd + .15 * k), px = x + a0 * c - b0 * s + UPV.x * rw, py = y + a0 * s + b0 * c + UPV.y * rw;
    ctx.save(); ctx.transform(c * rw, s * rw, UPV.x * rw, UPV.y * rw, px, py); ctx.fillStyle = "#101116"; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.28); ctx.fill(); ctx.fillStyle = "#9aa1ad"; ctx.beginPath(); ctx.arc(0, 0, .45, 0, 6.28); ctx.fill(); ctx.restore(); };
  for (const sa of [-.6, .62]) wheel(sa, -nearB);   // far wheels first, the body hides most of them
  const slab = (a0, a1, w, rr, z, fill) => { ctx.save(); ctx.translate(x + UPV.x * z, y + UPV.y * z); ctx.rotate(a); ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(a0, -w, a1 - a0, 2 * w, Math.min(rr, w, (a1 - a0) / 2)); ctx.fill(); ctx.restore(); };
  const nS = Math.max(3, Math.min(6, Math.ceil((zt - zb) * pxPerU() / 1.6)));
  for (let i = 0; i <= nS; i++) { const t = i / nS; slab(-L + t * .5 * k, L - t * .7 * k, Wd - (1 - Math.sin(t * 3.14)) * .5 * k, 3.2 * k, zb + (zt - zb) * t, shade(col, i === 0 ? .4 : .58 + .3 * t)); }   // body sides: darker low down, bulging in the middle
  slab(-L + .6 * k, L - .8 * k, Wd - .5 * k, 3 * k, zt, shade(col, 1.08));   // bonnet, roof line and boot lid
  if (kind === "police") vBox(x, y, c, s, -L + .8 * k, L - 1.2 * k, Wd, zb, zt, col, {ghost:true, face:(i, pts) => { if (i === 1 || i === 3) fillQ(quadAt(pts, 0, 1, .42, .82), "#2457c5"); }});   // blue stripe along the doors
  const front = c * VDN.x + s * VDN.y > 0, P3 = (aa, bb, z) => ({x:x + aa * c - bb * s + UPV.x * z, y:y + aa * s + bb * c + UPV.y * z});
  const nC = Math.max(3, Math.min(5, Math.ceil((cabH * Z - zt) * pxPerU() / 1.6)));
  for (let i = 0; i <= nC; i++) { const t = i / nC; slab(L * cab[0] + t * 1.3 * k, L * cab[1] - t * 2.6 * k, Wd * .84 - t * .9 * k, 2.4 * k, zt + (cabH * Z - zt) * t, i === nC ? shade(col, 1.25) : t > .8 ? shade(col, .9) : t > .45 ? "#2a3852" : glass); }   // glass all round, a thin body-coloured rim, light roof
  { const m = P3((L * cab[0] + L * cab[1]) / 2 - .6 * k, 0, cabH * Z); ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.ellipse(m.x - 1 * k, m.y - .6 * k, 2.4 * k, 1.1 * k, a, 0, 6.28); ctx.fill(); }   // shine on the roof
  for (const sa of [-.6, .62]) wheel(sa, nearB);
  // lights on the nose and the tail
  const dot = (aa, bb, z, r, f, glow) => { const p = P3(aa, bb, z); if (glow) { ctx.shadowColor = f; ctx.shadowBlur = 8; } ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * .75, a, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0; };
  if (front) for (const sb of [-.62, .62]) dot(L - .3 * k, sb * Wd, 3 * Z, 1.1 * k, night ? "#fff6d0" : "#e9e4cf", night);
  else for (const sb of [-.66, .66]) dot(-L + .2 * k, sb * Wd, 3.1 * Z, 1.05 * k, lights === "brake" ? "#ff2a1f" : night ? "#d3261c" : "#8f1f1a", lights === "brake");
  const top = P3(L * (cab[0] + cab[1]) / 2 - .6 * k, 0, cabH * Z), cx = top.x, cy = top.y;
  if (kind === "taxi") uprightAt(ctx, cx, cy, () => { ctx.fillStyle = night ? "#fff3b0" : "#2c2f38"; if (night) { ctx.shadowColor = "#fff3b0"; ctx.shadowBlur = 8; } ctx.beginPath(); ctx.roundRect(cx - 3 * k, cy - 3 * k, 6 * k, 3 * k, k); ctx.fill(); ctx.shadowBlur = 0; });
  if (kind === "police") {   // the light bar: two little boxes across the roof, blue and red, turning lights on a call
    const on = sirenOn(o), ph = performance.now() / 1000 * 4.6, m = L * (cab[0] + cab[1]) / 2 - .6 * k, bz = cabH * Z; if (o) { o.lp = P3(m, 0, bz + .9 * Z); o.lk = k; }
    for (const sb of [-nearB, nearB]) { const blue = sb > 0, w = Math.max(0, Math.cos(ph * 2 + (blue ? 0 : Math.PI))), f = on ? .45 + .55 * w : night ? .6 : .42, cc = (blue ? [90, 150, 255] : [255, 80, 80]).map(v => Math.round(v * f));
      if (on) { ctx.shadowColor = blue ? "#5a96ff" : "#ff5050"; ctx.shadowBlur = 4 + 12 * w; }
      vBox(x + m * c - sb * .38 * Wd * s, y + m * s + sb * .38 * Wd * c, c, s, -1.3 * k, 1.3 * k, .36 * Wd, bz, bz + 1.5 * Z, "#" + cc.map(v => v.toString(16).padStart(2, "0")).join("")); ctx.shadowBlur = 0; }
  }
}
const CAR_KIND = {hatch:"car", small:"small", wagon:"wagon", bus:"bus", taxi:"taxi", police:"police", truck:"truck", tipper:"tipper", garbage:"garbage", fire:"fire", ambulance:"ambulance", moto:"moto"};
const ZLBL = {};
function zoneLabelAt(k, r, tw) {   // the zone's name goes where no lamp badge sits on it
  const key = k + "|" + Math.round(tw); if (ZLBL[key]) return ZLBL[key];
  const cx = r[0] + r[2] / 2, c = [[cx, r[1] + r[3] - 10], [r[0] + tw / 2 + 8, r[1] + r[3] - 10], [r[0] + r[2] - tw / 2 - 8, r[1] + r[3] - 10], [cx, r[1] + r[3] - 34], [cx, r[1] + 18], [cx, r[1] + r[3] / 2]];
  const free = ([x, y]) => lblFree(x, y, tw / 2);
  return (ZLBL[key] = c.find(free) || c[0]);
}
// The turning lights, drawn after the vehicles and from the lamp bar on the roof (o.lp, set when the vehicle is drawn), never from the
// road: on a call two beams sweep round at roof height, otherwise a weak steady blue at the lamps. c2: the second beam, red for the police.
function roofLights(o, r, c2 = "255,70,70") {
  const q = o.lp, on = sirenOn(o), night = S.phase === "night"; if (!q || !on && !night) return;
  const a0 = performance.now() / 1000 * 4.6, k = night ? 1 : .55, sz = o.lk || 1.3;
  const halo = (c, R, al) => uprightAt(ctx, q.x, q.y, () => { const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, R); g.addColorStop(0, `rgba(${c},${al})`); g.addColorStop(.4, `rgba(${c},${al * .35})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, 6.28); ctx.fill(); });
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  if (!on) halo("90,140,255", 9 * sz, .35);
  else {
    for (const [c, d] of [["80,140,255", 0], [c2, Math.PI]]) { const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); g.addColorStop(0, `rgba(${c},${.3 * k})`); g.addColorStop(.5, `rgba(${c},${.11 * k})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g;
      for (const w of [.5, .36, .23, .11]) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, r, a0 + d - w, a0 + d + w); ctx.closePath(); ctx.fill(); } }   // wedges on top of each other: a soft edge
    halo(Math.sin(a0 * 2) > 0 ? "90,150,255" : c2, 12 * sz, .75);
  }
  ctx.restore();
}
function drawTraffic() {
  const night = S.phase === "night";
  for (const c of [...traffic].sort((a, b) => proj(a.x, a.y).y - proj(b.x, b.y).y)) drawVehicle(c, c.x, c.y, (c.path ? c.ang : c.vert ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI)) + (c.yaw || 0), CAR_KIND[c.type] || "car", c.col, night ? (c.dark ? "brake" : "on") : "off");
}

// ---------- Pedestrians: worried in the dark, happy under the lamps ----------
const PED_COLS = ["#e07a5f", "#81b29a", "#f2cc8f", "#a5a6f6", "#9ad1d4", "#e5989b"];
function updatePeds(dt) {
  crowdTick(dt);
  updateStrays(dt);
  if (MAP && peds.length < 6 && Math.random() < dt * .35) spawnPedMap();
  else if (!MAP && peds.length < (promOn() ? 10 : 5) && Math.random() < dt * (promOn() ? .8 : .35)) {
    const by = boundY(), dir = Math.random() < .5 ? 1 : -1, prom = promOn() && Math.random() < .6, pv = prom ? PROM_ST[Math.random() * PROM_ST.length | 0] : null, vert = pv ? pv[0] === "v" : Math.random() < .5, side = pv ? pv[2] * PED_LAT : (Math.random() < .5 ? -1 : 1) * PED_LAT;   // on the promenade's sidewalks when it is lit
    const p = {vert, dir, ang:vert ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI), col:PED_COLS[Math.random() * PED_COLS.length | 0], sp:rnd(16, 22), bob:Math.random() * 6, mood:0, moodT:0, happy:false, worried:false, dog:Math.random() < .25};
    if (pv) { if (vert) { p.x = pv[1] + side; p.y = dir > 0 ? -8 : by + 8; } else { p.y = pv[1] + side; p.x = dir > 0 ? -8 : W + 8; } }
    else if (vert) { p.x = VS[Math.random() * VS.length | 0] + side; p.y = dir > 0 ? -8 : by + 8; } else { const ys = hs(); p.y = ys[Math.random() * ys.length | 0] + side; p.x = dir > 0 ? -8 : W + 8; }
    peds.push(p);
  }
  const night = S.phase === "night", by = boundY();
  for (const p of peds) {
    const lit = !night || litAt(p.x, p.y, LIGHT_K);
    if (p.chat > 0) p.chat -= dt; else if (night && lit && !p.chatted && Math.random() < dt * .25) { const o = peds.find(q => q !== p && !(q.chat > 0) && !q.sitting && Math.hypot(q.x - p.x, q.y - p.y) < 30 && Math.hypot(q.x - p.x, q.y - p.y) > pedR() * 2 + 2); if (o) { p.chat = o.chat = 3.5; p.chatted = o.chatted = true; } }   // two people meet under a lamp and stop to talk
    if (p.sitting) { p.sitT -= dt; if (p.sitT <= 0 || (night && !lit)) visitLeave(p); continue; }   // sitting on a bench or at a café table; gets up after a while, or at once when the light goes out
    if (p.visit && p.path && p.done) { visitSit(p); continue; }
    if (p.leaving && p.path && p.done) { p.path = null; p.leaving = false; p.done = false; p.kr = 0; p.ang = p.vert ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.dir > 0 ? 0 : Math.PI); }   // back on the sidewalk: walk on to the edge of the map
    const sp = p.sp * (night && !lit ? 1.4 : night ? .75 : 1) * (p.chat > 0 ? 0 : 1) * (p.wf ?? 1) * dt;   // they hurry through the dark and stroll under the lamps
    if (!p.visit && !p.leaving && sp > 0) { const z = p.kr || 0, d = clamp((p.krT ?? 3) - z, -sp * .6, sp * .6); p.kr = z + d; if (p.path) p.lane += d; else if (p.vert) p.x -= p.dir * d; else p.y += p.dir * d; }   // keep right on the sidewalk, step aside while walking
    if (p.path) movePath(p, sp); else if (p.vert) p.y += sp * p.dir; else p.x += sp * p.dir; if (sp > 0) p.bob += dt * 9 * (night && !lit ? 1.3 : 1);
    p.moodT = Math.max(0, p.moodT - dt);
    if (night && !lit && !p.worried && p.moodT <= 0) { p.worried = true; p.mood = -1; p.moodT = 2.2; }
    if (night && lit && p.worried && !p.happy) { p.happy = true; p.mood = 1; p.moodT = 2; S.money += 1; S.led.bounty += 1; float(p.x, p.y - 18, "+1", "#7ed39a"); }
    if (p.path ? p.done && !p.visit && !p.leaving : p.x < -12 || p.x > W + 12 || p.y < -12 || p.y > by + 12) p.gone = true;
  }
  peds = peds.filter(p => !p.gone);
  if (!MAP) visitTick(dt);
}
// ---------- Nobody walks through anybody: people, dogs on a lead and stray cats and dogs ----------
// Everyone on foot keeps to the right of their sidewalk, so two coming at each other pass side by side (a little wider when they meet).
// Someone slower or standing in front: slow down behind them, and after a moment step round them on the left. At a crossing the first
// one goes, the other waits. A vehicle in the way (at a crossing): wait until it has passed; vehicles in turn stop for anyone on the road.
// Nothing waits forever: stuck for a few seconds, one slips past. A dog on a lead is part of its owner, so they always stay together.
const pedR = () => 3.5 * Math.max(1, 15 / (17 * pxPerU())), strayR = () => 2.6 * Math.max(1, 12 / (14 * pxPerU()));
let WUID = 0;
function walkers() {
  const L = [], pr = pedR(), sr = strayR();
  for (const p of peds) if (!p.sitting) L.push({o:p, x:p.x, y:p.y, a:p.ang || 0, r:pr, hl:pr + (p.dog ? 6 : 0), vr:pr + (p.dog ? 3.5 : 0), mv:!(p.chat > 0) && !p.done});   // vr: room vehicles leave (the dog on its lead too)
  if (S.phase === "night") for (const a of strays) L.push({o:a, x:a.x, y:a.y, a:Math.atan2(a.ty - a.y, a.tx - a.x), r:sr, hl:sr + 1, vr:sr + 1, mv:!a.sit, stray:true});
  return L;
}
function crowdTick(dt) {
  const Wk = walkers(), V = [];
  const addV = (o, kind, x, y, a) => { const [hl, w] = vDim(kind); V.push({o, x, y, c:Math.cos(a), s:Math.sin(a), hl, w}); };
  for (const c of traffic) addV(c, CAR_KIND[c.type] || "car", c.x, c.y, (c.path ? c.ang : c.vert ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI)) + (c.yaw || 0));
  for (const v of vans) if (v.state !== "home" && !(v.al < .5)) { const p = vOff(v); addV(v, "van", p.x, p.y, (v.ang || 0) + (v.yaw || 0)); }
  for (const P of cops()) { const p = vOff(P); addV(P, "police", p.x, p.y, (P.ang || 0) + (P.yaw || 0)); }
  if (plow) { const p = vOff(plow); addV(plow, "plow", p.x, p.y, (plow.ang || 0) + (plow.yaw || 0)); }
  for (const m of Wk) { m.c = Math.cos(m.a); m.s = Math.sin(m.a); if (!m.o.wid) m.o.wid = ++WUID; }
  const rel = (m, x, y) => { const dx = x - m.x, dy = y - m.y; return [dx * m.c + dy * m.s, -dx * m.s + dy * m.c]; };
  const byO = new Map(Wk.map(m => [m.o, m]));
  for (const m of Wk) {
    const o = m.o; let f = 1, still = null, head = false, waitV = null, mutual = false;
    o.ghostT = Math.max(0, (o.ghostT || 0) - dt); o.yieldT = Math.max(0, (o.yieldT || 0) - dt);
    if (o.pass) { const n = byO.get(o.pass); if (!n || rel(m, n.x, n.y)[0] < -(m.hl + n.hl + 2) || (o.passT += dt) > 6) o.pass = null; }
    if (m.mv && !(o.ghostT && o.ghostV)) {
      for (const v of V) {   // a vehicle across its way
        const [al, lat] = rel(m, v.x, v.y), cc = Math.abs(m.c * v.c + m.s * v.s), ss = Math.abs(m.c * v.s - m.s * v.c), ea = v.hl * cc + v.w * ss, el = v.hl * ss + v.w * cc;
        if (al > 0 && al - m.hl - ea < 7 && Math.abs(lat) < el + m.vr + 1 && !(v.o.lbP === o && (v.o.tf ?? 1) < .15 && al - m.hl - ea > 1.5)) { f = 0; waitV = v.o; }   // (a vehicle that has stopped for me: I go first)
      }
      if (!o.ghostT) for (const n of Wk) {
        if (n === m || n.o.ghostT || n.o === o.pass) continue;
        const [al, lat] = rel(m, n.x, n.y), g = al - m.hl - n.r, R = m.r + n.r;
        if (al <= 0 || g > 14 || Math.abs(lat) >= R - .5) continue;
        const dot = m.c * n.c + m.s * n.s;
        if (dot < -.7 && n.mv) { head = true; f = Math.min(f, g > 1.5 ? .5 : 0); continue; }   // coming at each other: slow down and both step right
        if (n.mv && Math.abs(dot) < .7) { const [a2, l2] = rel(n, m.x, m.y); if (a2 > 0 && a2 - n.hl - m.r < 14 && Math.abs(l2) < R - .5) { if (o.wid < n.o.wid) continue; mutual = true; } }   // crossing paths: the first one goes
        const k = clamp((g - 1.5) / 8, 0, 1); if (k < f) f = k;
        if (dot > .3 && (!n.mv || (n.o.wf ?? 1) < .1 && (n.o.pb || 0) > 1)) still = n;
      }
    }
    o.pb = f < .2 && m.mv ? (o.pb || 0) + dt : Math.max(0, (o.pb || 0) - dt * 2);
    if (still && !o.pass && !waitV && o.pb > .6 && !m.stray) {   // someone standing in front (two people talking, a jam): step round them on the left
      const clear = !Wk.some(k => { if (k === m || k === still) return false; const [al, lat] = rel(m, k.x, k.y); return al > -m.r * 2 && al < 24 && lat < 0 && lat > -12; });
      if (clear) { o.pass = still.o; o.passT = 0; o.pb = 0; }
    }
    if (o.pass) f = Math.max(f, .6);
    o.krT = o.pass ? -3.5 : head ? 5 : 3;
    const vStuck = waitV && waitV.lb === o && (waitV.tf ?? 1) < .1;   // it waits for me, I wait for it
    if (m.stray && !waitV && f < .2 && o.pb > .8) { o.t = 0; o.pb = 0; }   // a cat that can't get past (or finds its spot taken) picks another lamp
    if (!m.stray && o.pb > (vStuck ? 2.5 : waitV ? 30 : mutual ? 1.5 : 3.5)) { o.pb = 0; if (vStuck && !(o.yieldT > 0)) o.yieldT = 3; else { o.ghostT = 1.2; o.ghostV = !!vStuck; if (vStuck) { f = 1; waitV = null; } } }   // both waiting for each other: first the vehicle gets to go round me; only if that doesn't help do I slip past   // stuck: slip past rather than stand there forever
    o.wf = f; o.waitV = waitV;
  }
}
// ---------- Seats come alive (invented quarter): someone walks up, sits for a while, gets up and walks on, then the next one comes ----------
const PROM_ST = [["h", 340, 1], ["h", 590, -1], ["v", 100, 1], ["v", 310, -1]];   // the promenade's four sidewalks (street, and the side toward the zone)
const promOn = () => !MAP && S.zCen && S.phase === "night" && promLit();
let promLitT = 0, promLitV = false;
function promLit() { const t = performance.now(); if (t - promLitT > 1000) { promLitT = t; const r = ZONES2.cen.r, pts = [[r[0] + r[2] * .25, r[1] + r[3] - 8], [r[0] + r[2] * .75, r[1] + r[3] - 8], [r[0] + r[2] * .5, r[1] + 8], [r[0] + 8, r[1] + r[3] / 2]]; promLitV = pts.filter(([x, y]) => litAt(x, y, LIGHT_K)).length >= 2; } return promLitV; }
function sideEntry(x, y) {   // the nearest point on a sidewalk walking line
  let best = null, bd = 1e9;
  for (const v of VS) for (const sd of [-1, 1]) { const q = {x:v + sd * PED_LAT, y, vert:true}, d = Math.abs(q.x - x); if (d < bd) { bd = d; best = q; } }
  for (const h of hs()) for (const sd of [-1, 1]) { const q = {x, y:h + sd * PED_LAT, vert:false}, d = Math.abs(q.y - y); if (d < bd) { bd = d; best = q; } }
  return best;
}
function visitTick(dt) {
  const night = S.phase === "night";
  for (const st of seats()) {
    if (st.zone === "cen" && !S.zCen) continue;
    st.occ = st.occ || 0; st.coming = st.coming || 0;
    const lit = !night || litAt(st.x, st.y, LIGHT_K), cap = 2, prom = st.zone === "cen" || st.prom;
    if (!lit || st.occ + st.coming >= cap || peds.length >= 14) continue;
    if (Math.random() < dt * (prom && night ? .14 : night ? .05 : .03)) {
      const E = sideEntry(st.x, st.y); if (!E) continue;
      const p = {path:[{x:E.x, y:E.y}, {x:st.x + (st.coming % 2 ? 5 : -5), y:st.y + 3}], i:0, bx:E.x, by:E.y, lane:0, ang:0, visit:st, col:PED_COLS[Math.random() * PED_COLS.length | 0], sp:rnd(14, 19), bob:Math.random() * 6, mood:0, moodT:0, happy:false, worried:false, dog:Math.random() < .2};
      movePath(p, 0); peds.push(p); st.coming++;
    }
  }
}
function visitSit(p) { const st = p.visit; st.coming = Math.max(0, st.coming - 1); if (st.occ >= 2) { visitLeave(p, true); return; } st.occ++; p.sitting = true; p.sitT = rnd(5, 12); }
function visitLeave(p, noSeat) {
  const st = p.visit; if (!noSeat && p.sitting) st.occ = Math.max(0, st.occ - 1); p.sitting = false; p.visit = null;
  const E = sideEntry(st.x + rnd(-20, 20), st.y + rnd(-20, 20)); p.path = [{x:st.x, y:st.y + 3}, {x:E.x, y:E.y}]; p.i = 0; p.bx = st.x; p.by = st.y + 3; p.done = false; p.leaving = true;
  p.vert = E.vert; p.dir = Math.random() < .5 ? 1 : -1; p.ang = p.vert ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.dir > 0 ? 0 : Math.PI); movePath(p, 0);
}
function drawPeds() {
  for (const p of peds) { if (p.sitting) continue;
    // a small standing person: shadow, walking legs, swinging arms, coat in their colour, head with hair (smaller and calmer than the hooligan)
    const sw = Math.sin(p.bob * 1.6), k = Math.max(1, 15 / (17 * pxPerU()));
    if (p.hair == null) { p.hair = ["#2b2118", "#5a3a22", "#c9a16a", "#1b1b1f", "#8a8a8a"][Math.random() * 5 | 0]; p.legs = ["#2c3344", "#3b3b40", "#4a3f35"][Math.random() * 3 | 0]; }
    uprightAt(ctx, p.x, p.y, () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(1, 1, 4.2, 1.6, 0, 0, 6.28); ctx.fill();   // shadow
      ctx.fillStyle = p.legs; ctx.beginPath(); ctx.roundRect(-2.6 + sw * .9, -6, 2.2, 6.4, 1); ctx.roundRect(.4 - sw * .9, -6, 2.2, 6.4, 1); ctx.fill();   // legs
      if (snowOn()) drawWinterPed(p, sw); else {
      ctx.fillStyle = shade(p.col, .75); ctx.beginPath(); ctx.roundRect(-4.4 - sw * .5, -11.5, 1.8, 5.6, .9); ctx.roundRect(2.6 + sw * .5, -11.5, 1.8, 5.6, .9); ctx.fill();   // arms
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.roundRect(-3.2, -12.2, 6.4, 7.2, 2.2); ctx.fill();   // coat
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.roundRect(-2.6, -11.6, 2.2, 5.6, 1.1); ctx.fill();   // light side
      ctx.fillStyle = "#f1d3b3"; ctx.beginPath(); ctx.arc(0, -14.6, 2.5, 0, 6.28); ctx.fill();   // head
      ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(0, -15.3, 2.6, 3.3, 6.1); ctx.fill(); }   // hair
      if (p.dog) { const dx = (Math.cos(p.ang || 0) >= 0 ? 7 : -7), db = Math.abs(Math.sin(p.bob * 1.6)) * .8, f = dx > 0 ? 1 : -1;   // a small dog on a lead, a step ahead
        ctx.strokeStyle = "rgba(220,220,220,.5)"; ctx.lineWidth = .5; ctx.beginPath(); ctx.moveTo(f * 3.5, -7); ctx.lineTo(dx - f * 1.5, -3.2 - db); ctx.stroke();
        ctx.fillStyle = "#8a6a48"; ctx.beginPath(); ctx.roundRect(dx - 2.8, -3.6 - db, 5.6, 2.6, 1.2); ctx.fill(); ctx.fillRect(dx - 2.4, -1.2 - db, 1, 1.4 + db); ctx.fillRect(dx + 1.5, -1.2 - db, 1, 1.4 + db);
        ctx.beginPath(); ctx.arc(dx + f * 3, -4.2 - db, 1.5, 0, 6.28); ctx.fill(); ctx.fillStyle = "#5a4330"; ctx.fillRect(dx + f * 2.6 - .5, -6 - db, 1, 1.4); }
      if (p.torch && S.phase === "night") { const hx = Math.cos(p.ang || 0) >= 0 ? 3.6 : -3.6; ctx.fillStyle = "#fff4c2"; ctx.shadowColor = "#fff0a0"; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(hx + sw * .5, -6.2, 1.3, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0; }   // the torch in the hand
      ctx.restore(); });
    if (p.chat > 0 && !(p.moodT > 0)) uprightAt(ctx, p.x, p.y, () => { const bx = p.x + 4, bY = p.y - 18 * k - 6; ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.beginPath(); ctx.roundRect(bx - 5, bY - 3.5, 10, 7, 3); ctx.fill(); ctx.fillStyle = "#475569"; for (let d = -1; d <= 1; d++) { ctx.beginPath(); ctx.arc(bx + d * 2.6, bY, .9, 0, 6.28); ctx.fill(); } });   // talking
    if (p.moodT > 0) uprightAt(ctx, p.x, p.y, () => {   // emotion bubble above the head
      const bx = p.x, bY = p.y - 18 * k - 8;
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.arc(bx, bY, 6, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx - 2, bY + 4); ctx.lineTo(bx, bY + 8); ctx.lineTo(bx + 2, bY + 4); ctx.fill();
      ctx.font = "800 10px Barlow, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = p.mood > 0 ? "#e11d48" : "#475569"; ctx.fillText(p.mood > 0 ? "♥" : "?", bx, bY + 3.5); });
  }
  // a person walking behind a parked car: draw the car again over them, so they pass behind it instead of standing on its roof
  const dep = (x, y) => x * VDN.x + y * VDN.y;
  vNoShadow = true;
  for (const c of CARS) { if (c.gone || c.y > boundY()) continue;
    if (peds.some(p => !p.sitting && Math.hypot(p.x - c.x, p.y - c.y) < 32 && dep(p.x, p.y) < dep(c.x, c.y))) drawVehicle(null, c.x, c.y, c.ang != null ? c.ang : c.v ? Math.PI / 2 : 0, "car", c.col, "off"); }
  vNoShadow = false;
}

// ---------- Life around the light: stray cats and dogs sit under lamps, moths circle the bulbs, people on park benches and at a café ----------
let strays = [];
function updateStrays(dt) {
  const night = S.phase === "night";
  if (!night) { strays = []; return; }
  if (strays.length < 3 && Math.random() < dt * .2) { const e = Math.random() < .5 ? 0 : W, y = 40 + Math.random() * (boundY() - 80); strays.push({x:e, y, tx:e, ty:y, t:0, dog:Math.random() < .35, col:["#2b2b2f", "#c98a4a", "#8a8a90", "#e8e2d6"][Math.random() * 4 | 0], bob:0}); }
  for (const a of strays) {
    if (a.flee) {   // running off the road, fast
      const F = a.flee, dx = F.x - a.x, dy = F.y - a.y, d = Math.hypot(dx, dy), st = (a.dog ? 95 : 85) * dt; F.t -= dt;
      if (d > 1) { a.x += dx / d * Math.min(d, st); a.y += dy / d * Math.min(d, st); a.f = dx >= 0 ? 1 : -1; a.bob += dt * 22; a.sit = false; }
      if (d <= 1 || F.t <= 0) { a.flee = null; a.tx = a.x; a.ty = a.y; a.t = rnd(2.5, 5); }   // safe on the side: it waits a moment, then looks for a lamp again
      continue;
    }
    a.t -= dt;
    if (a.t <= 0) { const lit = slots.filter(s => isLit(s) && !strays.some(b => b !== a && Math.hypot(b.tx - s.x, b.ty - s.y) < 22)); const s = lit[Math.random() * lit.length | 0]; if (s) {   // a lamp no other cat or dog has taken
 const ox = s.x - s.rx, oy = s.y - s.ry, ol = Math.hypot(ox, oy); if (ol > 1) { a.tx = s.x + ox / ol * 9 + oy / ol * rnd(-8, 8); a.ty = s.y + oy / ol * 9 - ox / ol * rnd(-8, 8); } else { a.tx = s.x + rnd(-10, 10); a.ty = s.y + rnd(6, 14); } } a.t = rnd(8, 14); }   // it sits under the lamp on the sidewalk side, never out in the lane
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), st = (a.dog ? 30 : 24) * dt * (a.wf ?? 1);
    if (d > 2) { a.x += dx / d * Math.min(d, st); a.y += dy / d * Math.min(d, st); a.f = dx >= 0 ? 1 : -1; a.bob += dt * 12; a.sit = false; } else a.sit = true;
  }
}
function drawStrays() {
  if (S.phase !== "night") return;
  const k = Math.max(1, 12 / (14 * pxPerU()));
  for (const a of strays) uprightAt(ctx, a.x, a.y, () => { ctx.save(); ctx.translate(a.x, a.y); ctx.scale(k * (a.f || 1), k); const b = a.sit ? 0 : Math.abs(Math.sin(a.bob)) * .6;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, .5, 3.4, 1.1, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = a.col;
    if (a.sit) { ctx.beginPath(); ctx.ellipse(0, -2.4, 2, 2.6, 0, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.arc(.6, -5.6, 1.5, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.moveTo(-.4, -6.6); ctx.lineTo(-.1, -8); ctx.lineTo(.5, -6.9); ctx.moveTo(1.1, -6.9); ctx.lineTo(1.7, -8); ctx.lineTo(2, -6.6); ctx.fill(); ctx.strokeStyle = a.col; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-1.6, -.6); ctx.quadraticCurveTo(-4, -.4, -3.4, -2.6); ctx.stroke(); }   // sitting, tail curled
    else { ctx.beginPath(); ctx.roundRect(-2.8, -3.6 - b, 5.6, 2.4, 1.1); ctx.fill(); ctx.fillRect(-2.4, -1.4 - b, .9, 1.4 + b); ctx.fillRect(1.6, -1.4 - b, .9, 1.4 + b); ctx.beginPath(); ctx.arc(3.2, -4.2 - b, 1.4, 0, 6.28); ctx.fill();
      ctx.strokeStyle = a.col; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-2.6, -3.2 - b); ctx.lineTo(-4.2, a.dog ? -3.6 - b : -5.4 - b); ctx.stroke(); }
    ctx.restore(); });
}
function drawMoths() {   // tiny moths circling lit bulbs, only when zoomed in enough to see them
  if (S.phase !== "night" || pxPerU() < 1.3) return; const t = performance.now() / 1000; ctx.fillStyle = "rgba(255,250,225,.85)";
  for (const s of slots) if (isLit(s)) for (let i = 0; i < 3; i++) { const a = t * (2.2 + i * .7) + s.id * 1.7 + i * 2.1, r = 4 + i * 1.6; uprightAt(ctx, s.x, s.y, () => { ctx.translate(0, -LPH(s)); ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r, s.y - 3 + Math.sin(a * 1.3) * r * .6, .7, 0, 6.28); ctx.fill(); }); }
}
let SEATS = null;   // park benches and café tables, worked out once per map
function seats() {
  if (SEATS) return SEATS; SEATS = [];
  if (!MAP) { const [px, py, pw, ph] = PARK; for (const [fx, fy] of [[.22, .2], [.78, .26], [.2, .8], [.74, .78]]) SEATS.push({x:px + pw * fx, y:py + ph * fy, kind:"bench"}); }
  else { const pk = PARKS.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0]; if (pk) { let n = 0; for (let i = 0; i < 60 && n < 4; i++) { const x = pk.x0 + (pk.x1 - pk.x0) * ((i * .618) % 1), y = pk.y0 + (pk.y1 - pk.y0) * ((i * .377 + .2) % 1); if (ptIn(x, y, pk.f) && !onRoad(x, y, 10) && x > 10 && x < W - 10 && y > 10 && y < H - 10) { SEATS.push({x, y, kind:"bench"}); n++; } } } }
  // café tables never stand on the road or in a building: each one moves to the nearest free spot of sidewalk or yard
  const road = (x, y, p) => MAP ? onRoad(x, y, p) : VS.some(v => Math.abs(x - v) < ST / 2 + p) || HS_ALL.some(h => Math.abs(y - h) < ST / 2 + p);
  const inHouse = (x, y, p) => houses.some(h => x > h.x - p && x < h.x + h.w + p && y > h.y - p && y < h.y + h.h + p) || (MAP && inBld(x, y, 0));
  const free = (x, y, k) => x > 8 && x < W - 8 && y > 8 && y < boundY() - 8 && !road(x, y, 3) && !inHouse(x, y, 2) && !(k && Math.hypot(x - k.x, y - k.y) < 13) && !SEATS.some(o => Math.hypot(o.x - x, o.y - y) < 15);
  const place = (x, y, k) => { for (let r = 0; r <= 90; r += 3) for (let a = 0; a < 16; a++) { const q = {x:x + Math.cos(a / 16 * 6.283) * r, y:y + Math.sin(a / 16 * 6.283) * r}; if (free(q.x, q.y, k)) return q; if (!r) break; } return null; };
  const k = SPOTS.find(o => o.id === "kiosk"); if (k) for (const [dx, dy] of [[-22, 18], [0, 24], [22, 18]]) { const q = place(k.x + dx, k.y + dy, k); if (q) SEATS.push({x:q.x, y:q.y, kind:"cafe", cen:true}); }   // a small café garden by the kiosk
  if (!MAP) { const r = ZONES2.cen.r; for (const [fx, fy] of [[.3, .93], [.5, .95], [.7, .93]]) { const q = place(r[0] + r[2] * fx, r[1] + r[3] * fy); if (q) SEATS.push({x:q.x, y:q.y, kind:"cafe", zone:"cen"}); }
    for (const fx of [.3, .7]) { const q = place(r[0] + r[2] * fx, r[1] + 15); if (q) SEATS.push({x:q.x, y:q.y, kind:"bench", zone:"cen"}); } }   // promenade benches
  return SEATS;
}
function drawSeats() {
  const night = S.phase === "night", k = Math.max(1, 13 / (15 * pxPerU()));
  for (const st of seats()) {
    if (st.zone === "cen" && !S.zCen) continue;
    const lit = !night || litAt(st.x, st.y, LIGHT_K), busy = MAP ? lit && ((st.x * 7 + st.y * 3) % 5 < (night ? 3 : 2)) : (st.occ || 0) > 0, nSit = MAP ? 2 : st.occ || 0;   // people sit only where it is light (invented quarter: real visitors come and go)
    uprightAt(ctx, st.x, st.y, () => { ctx.save(); ctx.translate(st.x, st.y); ctx.scale(k, k);
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, .5, 6, 1.6, 0, 0, 6.28); ctx.fill();
      if (st.kind === "bench") { ctx.fillStyle = "#6b4a2e"; ctx.fillRect(-6, -3.2, 12, 1.6); ctx.fillRect(-6, -6.4, 12, 1.4); ctx.fillStyle = "#2c2f36"; ctx.fillRect(-5.5, -1.8, 1, 1.8); ctx.fillRect(4.5, -1.8, 1, 1.8); }
      else { ctx.fillStyle = "#3a3f4a"; ctx.fillRect(-7.5, -2.6, 2.4, 2.6); ctx.fillRect(5.1, -2.6, 2.4, 2.6); ctx.fillStyle = "#cfc8b4"; ctx.fillRect(-.4, -9, .8, 5); ctx.fillRect(-.6, -3, 1.2, 3); ctx.fillStyle = "#e8e4da"; ctx.beginPath(); ctx.ellipse(0, -3.6, 4.2, 1.3, 0, 0, 6.28); ctx.fill();   // chairs, a round table
        ctx.fillStyle = (st.x | 0) % 2 ? "#c84a3c" : "#3d7a4a"; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.quadraticCurveTo(0, -14.5, 8, -9); ctx.closePath(); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(-8, -9.4, 16, .8); }   // umbrella
      if (busy) for (const dx of (st.kind === "bench" ? [-2.8, 2.6] : [-5, 5]).slice(0, nSit)) { const c = PED_COLS[(st.x + dx * 3 | 0) % PED_COLS.length & 7] || "#81b29a"; ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(dx - 1.8, -8.6, 3.6, 5, 1.4); ctx.fill(); ctx.fillStyle = "#2c3344"; ctx.fillRect(dx - 1.6, -3.8, 3.2, 1.4); ctx.fillStyle = "#f1d3b3"; ctx.beginPath(); ctx.arc(dx, -10.2, 1.7, 0, 6.28); ctx.fill(); if (snowOn()) { ctx.fillStyle = WIN_HAT[Math.abs(st.x + dx * 3 | 0) % WIN_HAT.length]; ctx.beginPath(); ctx.arc(dx, -10.7, 1.9, Math.PI, 0); ctx.fill(); ctx.fillRect(dx - 1.9, -9, 3.8, 1.1); } }
      ctx.restore(); });
  }
}

// ---------- Motion sensors: zero power until someone comes near, then full light that scares hooligans ----------
function updateSensors(dt) {
  const night = S.phase === "night";
  for (const s of slots) {
    const L = s.lamp; if (!L || !L.sensor || !avail(s)) continue;
    if (L.wake > 0) L.wake -= dt; if (L.cd > 0) L.cd -= dt;
    if (!night || L.state !== "ok") continue;
    const R = L.m.r * LIGHT_K * wxK(), near = o => Math.hypot(o.x - s.x, o.y - s.y) < R;
    const hood = hoods.find(h => h.state !== "flee" && near(h)), thief = thieves.find(near);
    if (hood || thief || peds.some(near) || traffic.some(near)) { if (!(L.wake > 0) && (hood || thief)) burst(s.x, s.y, "#fff3c4", 6, 40); L.wake = 3; }
    if (hood && L.powered && !(L.cd > 0) && scare(hood)) { L.cd = 2; S.money += 3; S.led.bounty += 3; SFX.coin(); float(hood.x, hood.y - 14, Tx("Senzor! +3 $"), "#7ed39a", true); }
  }
}
// ---------- Kiosk and bus stop: steady bonus when lit at night ----------
function updateSpots(dt) {
  if (MAP) updateLandmarks(dt);
  for (const o of SPOTS) {
    o.lit = S.phase === "night" && litAt(o.x, o.y, LIGHT_K, true);
    if (o.lit) { const v = spotRate() * dt; S.money += v; S.led.obj += v; o.acc = (o.acc || 0) + v; if (o.acc >= 5) { o.acc -= 5; float(o.x, o.y - 16, "+5 $", "#7ed39a"); } }
  }
}
// ---------- Storm: lightning and short circuits on worn or damaged lamps ----------
function updateStorm(dt) {
  if (S.lightning > 0) S.lightning = Math.max(0, S.lightning - dt);
  if (S.weather !== "storm" || S.phase !== "night") return;
  S.stormT -= dt; if (S.stormT > 0) return;
  S.stormT = rnd(6, 11); S.lightning = .35;
  const weak = slots.filter(s => isOn(s) && (s.lamp.life < .5 || s.lamp.hp < LAMP_HP));
  if (!weak.length || Math.random() < .35) return;
  const s = weak[Math.random() * weak.length | 0];
  s.lamp.state = "broken"; SFX.smash(); burst(s.x, s.y, "#bfe3ff", 20, 120); float(s.x, s.y - 14, Tx("Kratki spoj!"), "#ff6b5b", true);
  msg(Tx("Oluja: kratki spoj na staroj lampi! Drži lampe iznad 50% veka."), true);
}

// ---------- Events: announced at dawn for the next night ----------
// storm: a big storm, around midnight lightning knocks out many lamps in one part of the quarter;
// holiday: everything must shine, residents pay +30% and at dawn enough light brings a big bonus (not enough costs reputation);
// hoods: night of the hooligans, many more of them and no thieves, every one chased off pays +10 $ at dawn.
// Never on a Big night (every 5th). From night 3, about one night in four; around Christmas and New Year holidays come more often.
const EV_NAME = {storm:Tx("Velika oluja"), holiday:Tx("Praznik"), hoods:Tx("Noć huligana")};
const EV_HOLI = () => MAP ? .85 : .95;   // light needed at dawn on a holiday
function evPick(n) {   // the event for night n, or ""
  if (n < 3 || n % 5 === 0) return "";
  const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), xmas = md >= 1224 || md <= 107;
  if (Math.random() > (xmas ? .4 : .27)) return "";
  const pool = ["storm", "holiday", "hoods"]; if (xmas) pool.push("holiday", "holiday");
  if (S.gang.gone) pool.splice(pool.indexOf("hoods"), 1); if (snowing()) pool.splice(pool.indexOf("storm"), 1);   // no thunderstorm in the middle of a snowfall
  return pool[Math.random() * pool.length | 0];
}
function evStart() {   // at nightfall
  const t = S.nextEv; S.nextEv = ""; S.ev = null;
  if (!t || S.big || t === "hoods" && S.gang.gone) return;
  S.ev = {type:t, n:0, at:rnd(28, 45), hit:false};
  if (t === "storm") { S.weather = "storm"; S.stormT = 3; banner(Tx`${EV_NAME.storm}!`, Tx("Oko ponoći grom može da pogasi mnogo lampi u jednom delu kvarta. Ojačano staklo pomaže, a majstori i auto-dispečing brzo popravljaju.")); }
  if (t === "holiday") banner(Tx`${EV_NAME.holiday}!`, Tx`Večeras sve mora da svetli. Stanari plaćaju 30% više, a ako u zoru bude bar ${Math.round(EV_HOLI() * 100)}% svetla, grad daje veliku nagradu.`);
  if (t === "hoods") { banner(Tx`${EV_NAME.hoods}!`, Tx("Večeras dolazi mnogo više huligana, ali nema lopova. Svaki oteran huligan donosi +10 $ u zoru.")); S.thiefT = 9999; spawnHood(false); }
  SFX.alarm();
}
function evTick() {   // during the night
  const E = S.ev; if (!E || S.phase !== "night") return;
  if (E.type === "storm" && !E.hit && S.phaseT < E.at) {
    E.hit = true; S.lightning = 1; SFX.outage();
    const parts = MGR_AREAS().map(([a, nm]) => [a, nm, slots.filter(s => s.lamp && s.lamp.state === "ok" && avail(s) && mgrArea(s) === a)]).filter(x => x[2].length);
    if (!parts.length) return;
    const [, nm, list] = parts.sort((x, y) => y[2].length - x[2].length)[Math.random() < .6 ? 0 : Math.random() * parts.length | 0];
    let n = 0; for (const s of list) if (Math.random() < (s.lamp.glass ? .25 : .55)) { s.lamp.state = "broken"; s.lamp.hp = 0; n++; burst(s.x, s.y, "#bfe3ff", 10, 90); }
    E.n = n; coverKey = "";
    banner(Tx("Grom!"), n ? Tx`Oluja je pogasila lampi: ${n} (${nm}). Dodirni ih ili uzmi „Popravi / zameni sve“ u Prodavnici.` : Tx("Grom je udario, ali su lampe izdržale."));
  }
}
function evDawn() {   // the result, at dawn; returns a line for the report
  const E = S.ev; S.ev = null; if (!E) return "";
  if (E.type === "holiday") {
    if (S.cover >= EV_HOLI()) { const b = Math.round(Math.max(150, .6 * (S.led.pay || 0)) / 10) * 10; S.money += b; S.led.bounty += b; S.rep = Math.min(100, S.rep + 4); SFX.win(); recSet(r => { r.holi = (r.holi || 0) + 1; }); return Tx`Praznik je uspeo: kvart je sijao, grad daje +${b} $.`; }
    S.rep = Math.max(0, S.rep - 3); return Tx`Praznik: bilo je samo ${Math.floor(S.cover * 100)}% svetla, stanari su razočarani (reputacija −3).`;
  }
  if (E.type === "hoods") { const b = 10 * E.n; S.money += b; S.led.bounty += b; recSet(r => { r.hoodNight = (r.hoodNight || 0) + 1; }); return Tx`Noć huligana: oterano ${E.n}, nagrada +${b} $.`; }
  recSet(r => { r.storms = (r.storms || 0) + 1; });
  return E.n ? Tx`Velika oluja je prošla. Pogašeno je bilo lampi: ${E.n}.` : Tx("Velika oluja je prošla bez štete.");
}
const evLabel = () => { const E = S.ev; if (S.phase === "day" && S.nextEv) return Tx`Noćas: ${EV_NAME[S.nextEv]}`; if (!E || S.phase !== "night") return "";
  return E.type === "holiday" ? Tx`Praznik: svetlo ${Math.floor(S.cover * 100)}% od ${Math.round(EV_HOLI() * 100)}%` : E.type === "hoods" ? Tx`Noć huligana: oterano ${E.n}` : Tx("Velika oluja!"); };
// ---------- Lamp add-ons and "fix everything" ----------
function armAddon(kind) {
  const c = kind === "sensor" ? SENSOR_COST : GLASS_COST;
  if (S.money < c) { msg(Tx`Treba ti ${c} $.`, true); SFX.err(); return; }
  setTool(null); S.addon = kind; setShop(false);
  msg(kind === "sensor" ? Tx`Dodirni lampu da ugradiš senzor pokreta (${c} $).` : Tx`Dodirni lampu da staviš ojačano staklo (${c} $).`);
}
function applyAddon(s) {
  const kind = S.addon; S.addon = null; const L = s.lamp, c = kind === "sensor" ? SENSOR_COST : GLASS_COST;
  if (!L) { msg(Tx("Tu nema lampe. Dodatak ide na postojeću lampu."), true); return; }
  if (L[kind]) { msg(kind === "sensor" ? Tx("Ova lampa već ima senzor.") : Tx("Ova lampa već ima ojačano staklo.")); return; }
  if (S.money < c) { msg(Tx`Treba ti ${c} $.`, true); SFX.err(); return; }
  S.money -= c; S.led.buy += c; L[kind] = true; if (kind === "glass") L.hp = Math.max(L.hp, LAMP_HP);
  SFX.buy(); burst(s.x, s.y, kind === "sensor" ? "#fff3c4" : "#9fd8ff", 14, 60); float(s.x, s.y - 14, kind === "sensor" ? Tx`Senzor −${c} $` : Tx`Staklo −${c} $`, "#ff9d8f");
  msg(kind === "sensor" ? Tx("Senzor ugrađen: lampa ne troši struju dok niko ne prođe, a huligane odmah plaši.") : Tx("Ojačano staklo: svetiljka sad trpi duplo više kamenica.")); save();
}
function fixList() {
  return slots.filter(s => s.lamp && !s.job && avail(s) && (s.lamp.state !== "ok" || wearLv(s.lamp) >= 2)).map(s => {
    const L = s.lamp, cost = fixCost(L);
    return {s, type:L.state === "broken" ? "repair" : "bulb", cost};
  });
}
function fixAll() {
  const list = fixList(); if (!list.length) { msg(Tx("Sve lampe su ispravne.")); return; }
  let n = 0, spent = 0;
  for (const f of list) {
    if (S.money < f.cost) break;
    S.money -= f.cost; S.led.buy += f.cost; spent += f.cost; n++;
    const j = {slot:f.s, type:f.type, m:f.type === "bulb" ? svcModel(f.s.lamp) : f.s.lamp.m, assigned:false, wb:f.type === "repair"}; f.s.job = j; jobs.push(j);
  }
  if (!n) { msg(Tx`Nemaš dovoljno novca ni za prvu popravku (${list[0].cost} $).`, true); SFX.err(); return; }
  SFX.buy(); msg(n < list.length ? Tx`Servis kreće na ${n} od ${list.length} lampi (−${spent} $). Za ostale fali novca.` : Tx`Servis kreće na sve lampe: ${n} (−${spent} $).`, n < list.length); save();
}
// ---------- Dawn report card ----------
function showDawn() {
  const D = S.dawn, el = document.getElementById("dawn"); if (!D || !el) return;
  const r = v => Math.round(v);
  const st = D.st, sg = v => (v >= 0 ? "+" : "−") + Math.abs(r(v)) + " $";
  el.querySelector(".dn-t").textContent = st ? Tx`Noć ${D.night} završena` : Tx`Svanulo! Noć ${D.night} je prošla`;
  // the night in numbers: stars for how well the quarter was lit, four tiles, the night's goal
  const nS = !st || st.lit == null ? -1 : st.lit >= 90 ? 3 : st.lit >= 70 ? 2 : st.lit >= 40 ? 1 : 0;
  el.querySelector(".dn-stars").innerHTML = nS < 0 ? "" : [0, 1, 2].map(i => `<span class="${i < nS ? "on" : ""}">★</span>`).join("");
  el.querySelector(".dn-st").innerHTML = !st ? "" : [["💡", Tx("Svetlo tokom noći"), st.lit == null ? "–" : st.lit + "%"], ["🏃", Tx("Oterani huligani"), st.scared], ["🕵", Tx("Uhvaćeni lopovi"), st.caught], ["💰", Tx("Zarada"), sg(D.net)]]
    .map(([i, k, v], j) => `<div class="dn-tile${j === 3 ? (D.net >= 0 ? " pos" : " neg") : ""}"><i>${i}</i><b>${v}</b><span>${k}</span></div>`).join("");
  const g = el.querySelector(".dn-goal"); g.hidden = !(st && st.mis);
  if (st && st.mis) { g.className = "dn-goal " + (st.mis.ok ? "ok" : "fail"); g.innerHTML = `<b>${st.mis.ok ? "✓" : "✗"} ${Tx("Cilj noći")}</b> ${esc(st.mis.goal)}${st.mis.ok ? ` <em>+${st.mis.reward} $</em>` : ` <em>${Tx("nije uspelo")}</em>`}`; }
  el.querySelector(".dn-rows").innerHTML = D.rows.map(([k, v]) => Tx`<div class="dn-r"><span>${k}</span><b class="${v >= 0 ? "pos" : "neg"}">${v >= 0 ? "+" : "−"}${Math.abs(r(v))} $</b></div>`).join("") +
    Tx`<div class="dn-r dn-sum"><span>Ukupno</span><b class="${D.net >= 0 ? "pos" : "neg"}">${D.net >= 0 ? "+" : "−"}${Math.abs(D.net)} $</b></div>`;
  el.querySelector(".dn-notes").innerHTML = [...D.notes, Tx`Danas stanari daju još oko ${D.day} $.`].map(t => Tx`<li>${t}</li>`).join("");
  el.hidden = false;
}

// ---------- Generator at 80%: once, early in the game, the game stops and explains what to do before the generator is full ----------
// Order of advice: buy a stronger generator; no money -> bank loan; loan too expensive -> saver bulbs, solar panels, substation, UPS.
// All power the quarter will draw once every lamp works and every ordered install is done (broken and burnt lamps come back on after repair).
function planPow() { let p = 0; for (const s of slots) { const j = s.job && s.job.type === "install" ? s.job : null; p += j ? j.m.power : s.lamp ? s.lamp.m.power : 0; } return p; }
// Before an install that would take the quarter over 100% of the generator: the game stops and says so, with the same choices as at 80%.
// Shown once per generator size (bigger generator, substation or solar arm it again); after that only the short red message.
let gwPend = null;
function overWarn(s, m, cost) {
  if (tut || !S.started) return false;
  const cap = genCap(), after = planPow() - (s.job && s.job.type === "install" ? s.job.m.power : s.lamp ? s.lamp.m.power : 0) + m.power;
  if (after <= cap || S.tips["over" + cap]) return false;
  S.tips["over" + cap] = 1; S.tips.gen80 = 1; gwPend = {s, m, cost};
  genWarn(after); return true;
}
function genWarn(after) {
  const over = after != null;
  if (!over && (!S.started || S.paused || tut || S.genLv >= GEN_COST.length || !$("dawn").hidden || !$("away").hidden)) return;
  S.tips.gen80 = 1;
  const el = $("genWarn"), top = S.genLv >= GEN_COST.length, c = top ? 0 : GEN_COST[S.genLv], m = Math.floor(S.money), pw = v => Number.isInteger(v) ? v : v.toFixed(1);
  const can = !top && m >= c, withLoan = !top && !can && S.loan <= 0 && m + LOAN_AMOUNT >= c;
  el.querySelector(".dn-t").textContent = over ? Tx("Ej, montiraš lampe preko jačine generatora!") : Tx`Generator je na ${Math.round(S.load * 100)}%!`;
  el.querySelector(".gw-sub").textContent = over ? Tx`Sa ovom lampom kvart bi trošio ${pw(after)} od ${genCap()} struje (${Math.round(after / genCap() * 100)}%).` : Tx`Lampe troše ${pw(S.used)} od ${genCap()} struje. Uskoro ti treba jači generator.`;
  $("gwGo").hidden = !over; $("gwOk").textContent = over ? Tx("Odustani") : Tx("Kasnije");
  gwBuy = can; $("gwShop").textContent = can ? Tx`Kupi jači generator (${c} $)` : Tx("Otvori prodavnicu");
  const notes = [
    over ? Tx("Preko 100% iskače osigurač i ceo kvart se gasi na nekoliko sekundi, a lopovi i banda to jedva čekaju. Preko 110% nova lampa uopšte ne svetli.")
      : Tx("Kad se generator napuni, nove lampe neće svetleti. Preko 100% iskače osigurač i nastaje mrak, a lopovi i banda to jedva čekaju."),
    top ? Tx("Generator je već najjači. Struju dodaju trafostanica i solarni paneli.") : can ? Tx`<b>Jači generator</b> je u Prodavnici: ${c} $, kapacitet ${GEN_CAP[S.genLv]} → ${GEN_CAP[S.genLv + 1]}. Imaš ${m} $, možeš odmah da ga kupiš.`
        : Tx`<b>Jači generator</b> košta ${c} $ (kapacitet ${GEN_CAP[S.genLv]} → ${GEN_CAP[S.genLv + 1]}), a imaš ${m} $.`,
    can || top ? "" : S.loan > 0 ? Tx`<b>Banka:</b> već otplaćuješ kredit (dug ${S.loan} $), pa novi ne možeš da uzmeš.`
        : Tx`<b>Nemaš dovoljno?</b> Banka daje kredit: ${LOAN_AMOUNT} $ odmah, a vraćaš ${LOAN_BACK} $ u ratama od ${LOAN_RATE} $ svake zore.` + (withLoan ? " " + Tx("Sa kreditom možeš odmah da kupiš generator.") : ""),
    can ? Tx("<b>Druga rešenja</b>, ako ti treba još struje:") : Tx("<b>Ako ti je kredit skup</b>, ima i drugih rešenja:"),
    Tx`<b>Štedljive i LED sijalice</b> troše upola manje struje od običnih (1 umesto 2). Štedljiva košta ${BULBS.st.cost} $, LED čip ${BULBS.led.cost} $.`,
    S.unlocked ? Tx`<b>Solarni paneli</b> (${SOLAR_COST} $): +${SOLAR_CAP} struje i 30% jeftinija struja.` : Tx`<b>Solarni paneli</b> (${SOLAR_COST} $): +${SOLAR_CAP} struje, otključavaju se kad kupiš stari kvart.`,
    Tx`<b>Trafostanica</b> (${TRAFO_COST[0]} $): +${TRAFO_CAP} struje, ali tek kad generator dođe do najjačeg nivoa.`,
    Tx`<b>UPS baterija</b> (${UPS_COST} $): ne daje više struje, ali drži svetla ${UPS_SEC} sekundi kad generator štucne ili iskoči osigurač.`].filter(Boolean);
  el.querySelector(".dn-notes").innerHTML = notes.map(t => `<li>${t}</li>`).join("");
  gwWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false; SFX.outage(); save();
}
let gwWas = false, gwBuy = false;
function genWarnClose(shop, go) {
  $("genWarn").hidden = true; S.paused = gwWas; setPauseLabel();
  const p = gwPend; gwPend = null;
  if (go && p && !p.s.job) order(p.s, "install", p.m, p.cost, true);
  if (!shop) return;
  if (mq.matches) setShop(true); else setSide(false);
  foldSet($("upGen").closest(".sec"), false); upGroup(true);
  const b = $(GEN_COST[S.genLv] != null ? "upGen" : "upTrafo"); setTimeout(() => { b.scrollIntoView({block:"center"}); b.classList.add("tut-hi"); setTimeout(() => b.classList.remove("tut-hi"), 5000); }, 300);
}

// ---------- "While you were away": a short report when the player comes back after 5+ minutes ----------
// Residents keep paying, but less than when you play (60% of one night's pay per hour away), and at most 8 hours count.
// Bulbs wear out a little, the gang breaks a few lamps, and auto-dispatch (if bought and on) fixes what it can afford.
const AWAY_MIN = 300, AWAY_MAX = 8 * 3600, AWAY_RATE = .6;
function awayReport(t0) {
  const secs = (Date.now() - (+t0 || 0)) / 1000;
  if (t0 && S.started) narAway(Math.min(secs, 8 * 3600));
  if (!t0 || !isFinite(secs) || secs < AWAY_MIN || !S.started) return;
  const sec = Math.min(secs, AWAY_MAX), hrs = sec / 3600, nights = Math.min(3, hrs);   // wear and the gang act as if up to 3 nights passed
  const lamps = slots.filter(s => s.lamp && avail(s)), ok0 = lamps.filter(s => s.lamp.state === "ok" && s.lamp.life > 0);
  // a lamp in a part with a foreman earns more while you are away (+10% per foreman level), so hiring and training them pays off
  const share = lamps.length ? ok0.reduce((a, s) => a + AWAY_RATE + .1 * mgrLvS(s), 0) / lamps.length : 0, noGen = S.genHp <= 0;
  const pay = noGen ? 0 : Math.round((S.lastPay || 0) * hrs * share);
  const auto = MAP ? Math.round(autoIncome() * .5 * hrs) : 0, firmAway = firmAwayPay(sec);
  S.money += pay + auto + firmAway;
  // wear (mgrPaid is taken below, with the repairs): lit lamps lose life as if they shone half of each night
  let burnt = 0, swapped = 0, mgrPaid = 0;
  for (const s of ok0) { const L = s.lamp; L.life = Math.max(0, L.life - nights * NIGHT_LEN * .5 / L.m.life);
    if (L.life <= .2 && mgrLvS(s)) { const c = Math.ceil(L.m.bulbCost * .5); if (S.money >= c + mgrPaid) { mgrPaid += c; L.life = 1; swapped++; continue; } }   // a foreman changes worn bulbs by day, before they burn out
    if (L.life <= 0) { L.state = "burnt"; burnt++; } }
  // the gang: a few lamps get smashed (never more than 6, armoured and glass-covered ones hold better)
  let smashed = 0;
  const G = S.gang || {};
  if (!G.gone && S.night >= 2) {
    const want = Math.min(6, Math.ceil(ok0.length * .15), Math.round(nights * (1 + .5 * (G.lv || 1)) * (.6 + Math.random() * .6)));
    const pool = ok0.filter(s => s.lamp.state === "ok").sort(() => Math.random() - .5);
    for (const s of pool) { if (smashed >= want) break; if (Math.random() < (s.lamp.glass ? .5 : 0) + (s.lamp.m.armor > 1 ? .3 : 0) + (mgrLvS(s) >= 3 ? .6 : 0)) continue; s.lamp.state = "broken"; s.lamp.hp = 0; smashed++; S.broken++; }
  }
  // auto-dispatch fixes what it can pay for (day prices), cheapest first
  let fixed = 0, fixCost = 0;
  if (S.dispatch && !S.dispOff || Object.keys(S.mgr || {}).length) {
    const todo = slots.filter(s => s.lamp && !s.job && avail(s) && (s.lamp.state === "broken" || s.lamp.state === "burnt") && (S.dispatch && !S.dispOff || mgrHas(s))).map(s => {
      const L = s.lamp, c = Math.ceil((L.state === "broken" ? L.m.repair + L.m.bulbCost : L.m.bulbCost) * .5); return {s, c}; }).sort((a, b) => a.c - b.c);
    for (const {s, c} of todo) { if (S.money < c) break; S.money -= c; fixCost += c; fixed++; const L = s.lamp; L.life = 1; L.state = "ok"; L.hp = LAMP_HP; }
  }
  const el = $("away"); if (!el) return;
  const h = Math.floor(secs / 3600), mi = Math.floor(secs % 3600 / 60);
  const dur = h >= 24 ? Tx`${Math.floor(h / 24)} d ${h % 24} h` : h ? Tx`${h} h ${mi} min` : Tx`${mi} min`;
  S.money -= mgrPaid;
  const rows = [[Tx("Stanari su platili"), pay], [Tx("Automatizovani kvartovi"), auto], [Tx("Firme (menadžeri)"), firmAway], [Tx("Majstori: nove sijalice"), -mgrPaid], [Tx("Auto-dispečing popravke"), -fixCost]].filter(r => r[1] !== 0);
  const net = pay + auto + firmAway - mgrPaid - fixCost, sg = v => (v >= 0 ? "+" : "−") + Math.abs(v).toLocaleString(LANG === "sr" ? "sr-RS" : "en-US") + " $";
  el.querySelector(".dn-t").textContent = Tx`Dok te nije bilo (${dur})`;
  el.querySelector(".dn-rows").innerHTML = rows.map(([k, v]) => `<div class="dn-r"><span>${k}</span><b class="${v >= 0 ? "pos" : "neg"}">${sg(v)}</b></div>`).join("") +
    `<div class="dn-r dn-sum"><span>${Tx("Ukupno")}</span><b class="${net >= 0 ? "pos" : "neg"}">${sg(net)}</b></div>`;
  const notes = [
    noGen ? Tx("Generator je bio pokvaren, pa stanari nisu ništa platili. Servisiraj ga u Prodavnici.") : !pay && !(S.lastPay > 0) ? Tx("Stanari plaćaju tek kad odigraš bar jednu celu noć.") : "",
    burnt ? Tx`Izgorelo je sijalica: ${burnt}.` : "",
    smashed ? Tx`Huligani su razbili lampi: ${smashed}.` : !G.gone && S.night >= 2 ? Tx("Huligani nisu uspeli ništa da razbiju.") : "",
    fixed ? Tx`Servis je sam popravio lampi: ${fixed}.` : "",
    swapped ? Tx`Majstori su na vreme zamenili sijalica: ${swapped}.` : "",
    !Object.keys(S.mgr || {}).length && lamps.length >= 10 ? Tx("Zaposli majstore u Prodavnici: dok nisi tu, njihov deo kvarta zarađuje više i ne gasi se.") : "",
    burnt + smashed - fixed > 0 ? Tx("Pokvarene lampe dodirni na mapi da ih popraviš.") : "",
    secs > AWAY_MAX ? Tx("Računa se najviše 8 sati odsustva.") : "",
    Tx("Dok nisi tu, zarada je manja nego kad igraš.")].filter(Boolean);
  el.querySelector(".dn-notes").innerHTML = notes.map(t => `<li>${t}</li>`).join("");
  $("dawn").hidden = true; el.hidden = false; coverKey = ""; SFX.coin(); save();
}

// ---------- Auto-dispatch: the crew goes out on its own to fix broken and burnt lamps ----------
function autoDispatch(dt) {
  if (!S.dispatch || S.dispOff) return;
  S.dispT -= dt; if (S.dispT > 0) return; S.dispT = 1.5;
  const s = slots.find(s => s.lamp && !s.job && avail(s) && (s.lamp.state === "broken" || s.lamp.state === "burnt"));
  if (!s) return;
  const L = s.lamp, cost = fixCost(L);
  if (S.money < cost + 20) return;   // keep a small reserve
  order(s, L.state === "broken" ? "repair" : "bulb", L.state === "broken" ? L.m : svcModel(L), cost);
  msg(Tx`Auto-dispečing: servis sam kreće na ${L.state === "broken" ? "popravku" : Tx("zamenu sijalice")} (${cost} $).`);
}


// ---------- Managers: a foreman looks after one part of the quarter by himself ----------
// He uses the same service vans (more vans = faster work). Auto-dispatch only reacts to broken and burnt lamps in the whole quarter;
// a foreman also changes worn bulbs in his part before they burn out, by day when it is half price (at night only the urgent ones, under 15%).
const MGR_COST = [150, 220, 300], MGR_WAGE = 15;
const MGR_AREAS = () => MAP ? [["w", Tx("Zapadni deo")], ["m", Tx("Srednji deo")], ["e", Tx("Istočni deo")]]
  : [["n", Tx("Gornji deo")], ["s", Tx("Donji deo")], ...(S.unlocked ? [["o", Tx("Stari kvart")]] : [])];
const mgrArea = s => MAP ? (s.x < W / 3 ? "w" : s.x < W * 2 / 3 ? "m" : "e") : s.y > LOCK_Y ? "o" : s.y < 340 ? "n" : "s";
const mgrName = a => (MGR_AREAS().find(x => x[0] === a) || [a, a])[1];
const mgrHas = s => !!(S.mgr && S.mgr[mgrArea(s)]);
let mgrT = 1, mgrMsgT = 0;
function mgrHire() {
  const n = Object.keys(S.mgr).length, free = MGR_AREAS().filter(([a]) => !S.mgr[a]);
  if (!free.length || n >= MGR_COST.length) { mgrUpgrade(); return; }
  const cost = MGR_COST[n]; if (S.money < cost) { msg(Tx`Majstor košta ${cost} $.`, true); SFX.err(); return; }
  const lampsIn = a => slots.filter(s => s.lamp && avail(s) && mgrArea(s) === a).length;
  const [a, name] = free.sort((x, y) => lampsIn(y[0]) - lampsIn(x[0]))[0];   // the part with the most lamps first
  S.money -= cost; S.led.buy += cost; S.mgr[a] = 1; SFX.win(); recSet(r => { r.mgrLv = Math.max(r.mgrLv || 0, 1); });
  banner(Tx`Majstor za ${name}`, Tx`Sam popravlja kvarove i menja istrošene sijalice u tom delu, danju upola cene. Plata ${MGR_WAGE} $ svake zore. Treba mu servisni kombi, pa je sa više kombija brže.`);
  save();
}
function mgrTick(dt) {
  if (!S.started || !S.mgr) return; mgrMsgT -= dt;
  mgrT -= dt; if (mgrT > 0) return; mgrT = 1.5;
  for (const a in S.mgr) {
    const lv = mgrLv(a);
    if (lv >= 3 && S.phase === "night") mgrGuard(a);
    const todo = slots.filter(s => s.lamp && !s.job && avail(s) && mgrArea(s) === a && (s.lamp.state !== "ok" || wearLv(s.lamp) >= (S.phase === "day" ? (lv >= 2 ? 1 : 2) : 3)));
    if (!todo.length) continue;
    todo.sort((x, y) => (y.lamp.state === "broken" ? 2 : y.lamp.state === "burnt" ? 1 : 0) - (x.lamp.state === "broken" ? 2 : x.lamp.state === "burnt" ? 1 : 0));
    const s = todo[0], L = s.lamp, cost = mgrCost(L, lv);
    if (S.money < cost + 20) continue;   // keeps a small reserve, like auto-dispatch
    order(s, L.state === "broken" ? "repair" : "bulb", L.state === "broken" ? L.m : svcModel(L), cost);
    if (mgrMsgT <= 0) { mgrMsgT = 6; msg(Tx`Majstor (${mgrName(a)}) šalje servis: ${L.state === "broken" ? Tx("popravka") : Tx("nova sijalica")} (${cost} $).`); }
  }
}
// Foreman levels (S.mgr[area] = 1..3): 2 = experienced (changes bulbs in the cheapest 40-20% window, 20% cheaper work),
// 3 = crew boss (also chases hooligans away from his part at night, and keeps it running while you are away).
const MGR_UP = [0, 200, 350], MGR_MAX = 3;
function mgrLv(a) { return S.mgr ? Math.min(MGR_MAX, +S.mgr[a] || 0) : 0; }
function mgrLvSum() { let n = 0; for (const a in S.mgr || {}) n += mgrLv(a) || 1; return n; }
const mgrLvS = s => mgrLv(mgrArea(s));
const mgrCost = (L, lv) => lv >= 2 ? Math.ceil(fixCost(L) * .8) : fixCost(L);
const mgrTitle = lv => lv >= 3 ? Tx("šef ekipe") : lv >= 2 ? Tx("iskusni majstor") : Tx("majstor");
function mgrNext() {   // the foreman to train next: the lowest level first
  const a = Object.keys(S.mgr || {}).filter(a => mgrLv(a) < MGR_MAX).sort((x, y) => mgrLv(x) - mgrLv(y))[0];
  return a ? {a, lv:mgrLv(a), cost:MGR_UP[mgrLv(a)]} : null;
}
function mgrUpgrade() {
  const u = mgrNext(); if (!u) { msg(Tx("Svi majstori su već šefovi ekipe.")); return; }
  if (S.money < u.cost) { msg(Tx`Obuka košta ${u.cost} $.`, true); SFX.err(); return; }
  S.money -= u.cost; S.led.buy += u.cost; S.mgr[u.a] = u.lv + 1; SFX.win(); recSet(r => { r.mgrLv = Math.max(r.mgrLv || 0, u.lv + 1); });
  banner(Tx`${mgrName(u.a)}: ${mgrTitle(u.lv + 1)}`, u.lv + 1 >= 3 ? Tx("Šef ekipe noću tera huligane od lampi u svom delu, a dok nisi u igri drži ceo deo ispravnim.") : Tx("Iskusni majstor menja sijalice kad je zamena najjeftinija (40–20% veka), a radovi u njegovom delu su 20% jeftiniji."));
  save();
}
let mgrGuardT = {};
function mgrGuard(a) {   // a crew boss chases off a hooligan near a lamp in his part, every few seconds
  if ((mgrGuardT[a] || 0) > S.t) return;
  const near = h => h.state !== "flee" && !h.boss && slots.some(s => s.lamp && avail(s) && mgrArea(s) === a && Math.hypot(s.x - h.x, s.y - h.y) < 55);
  const h = hoods.find(near); if (!h) return;
  mgrGuardT[a] = S.t + 7;
  if (scare(h)) float(h.x, h.y - 18, Tx("Šef ekipe ga je oterao!"), "#7ed39a");
}

// ---------- A growing quarter: well-lit houses draw new residents, so they pay more ----------
// Every dawn a house that was well lit and happy (satisfaction 75%+) grows one step (max 5, +10% each); a dark one loses a step.
const GR_MAX = 5, GR_TOP = 15, GR_K = .1;   // 5 steps at the start; "Nove zgrade" adds 2 more per level, up to 15
const grMax = () => GR_MAX + 2 * invLv("homes");
const grSum = () => houses.reduce((a, h) => a + (h.gr || 0), 0);
const grPct = () => houses.length ? Math.round(grSum() / houses.length * GR_K * 100) : 0;
function growDawn() {
  let up = 0, down = 0, shown = 0;
  for (const h of houses) {
    if (!hOn(h)) continue;
    const g = h.gr || 0;
    if (h.sat >= .75 && g < grMax()) { h.gr = g + 1; up++; if (shown++ < 6) float(h.cx, h.cy - 14, Tx("+ stanari"), "#7ed39a"); }
    else if (h.sat < .3 && g > 0) { h.gr = g - 1; down++; }
  }
  if (up) recSet(r => { r.grow = Math.max(r.grow || 0, grPct()); });
  return up || down ? Tx`Kvart raste: ${up ? Tx`u ${up} kuća doselili su se novi stanari` : ""}${up && down ? ", " : ""}${down ? Tx`iz ${down} mračnih kuća su se neki odselili` : ""}. Stanari ukupno plaćaju +${grPct()}%.` : "";
}

// ---------- Investments: bigger purchases that open new sources of money ----------
// Tycoon pacing: every investment has levels, and each level costs more than the one before (cost × grow^level).
const INV = {
  ads:{cost:350, grow:1.6, max:10, per:3, need:() => true},   // ads on lamp posts: 3, 9, 18, 30 … $ per working lamp at every dawn (3 × 1+2+…+level)
  market:{cost:900, grow:2, max:5, mult:.15, need:lv => grSum() >= 12 + 25 * lv},   // night market: residents pay +15% per level; needs a growing quarter
  contract:{cost:1800, grow:2, max:5, per:200, need:lv => S.rep >= Math.min(100, 60 + 8 * lv)},   // city maintenance contract: up to 200, 800, 1800 … $ every dawn (200 × level²), by how lit the quarter is
  homes:{cost:1500, grow:2.2, max:5, need:() => houses.filter(h => (h.gr || 0) >= grMax()).length >= 5},   // new buildings: houses can grow 2 more steps (+20% each) per level; needs 5 full houses
};
const invLv = k => Math.min(INV[k].max, +(S.inv || {})[k] || 0);   // old saves stored true = level 1
const invCost = k => Math.round(INV[k].cost * INV[k].grow ** invLv(k) / 10) * 10;
const invOk = k => invLv(k) < INV[k].max && INV[k].need(invLv(k));
const invPer = (k, lv = invLv(k)) => k === "ads" ? INV.ads.per * lv * (lv + 1) / 2 : k === "contract" ? INV.contract.per * lv * lv : 0;
const invTitle = k => ({ads:Tx("Reklame na stubovima"), market:Tx("Noćna pijaca"), contract:Tx("Ugovor sa gradom"), homes:Tx("Nove zgrade")})[k];
function invLock(k) {   // why the next level is not open yet
  const lv = invLv(k);
  if (k === "market") return Tx`Kad kvart poraste: novi stanari ${grSum()} od ${12 + 25 * lv}`;
  if (k === "contract") return Tx`Treba ugled ${Math.min(100, 60 + 8 * lv)} (sad ${S.rep})`;
  if (k === "homes") return Tx`Kad 5 kuća naraste do kraja (sad ${houses.filter(h => (h.gr || 0) >= grMax()).length})`;
  return "";
}
function invDesc(k) {   // what the investment does now and what the next level adds
  const I = INV[k], lv = invLv(k), nx = lv + 1;
  const now = !lv ? "" : k === "ads" ? Tx`Sad +${invPer(k)} $ po lampi` : k === "market" ? Tx`Sad stanari +${Math.round(I.mult * lv * 100)}%` : k === "contract" ? Tx`Sad do +${invPer(k)} $ po zori` : Tx`Sad kuće rastu do ${grMax()} koraka`;
  if (lv >= I.max) return now + " · " + Tx("najviši nivo");
  if (!I.need(lv)) return (now ? now + " · " : "") + invLock(k);
  const add = k === "ads" ? Tx`nivo ${nx}: +${invPer(k, nx)} $ po ispravnoj lampi svake zore` : k === "market" ? Tx`nivo ${nx}: stanari plaćaju +${Math.round(I.mult * nx * 100)}%` : k === "contract" ? Tx`nivo ${nx}: grad plaća do +${invPer(k, nx)} $ svake zore, po osvetljenosti` : Tx`nivo ${nx}: kuće mogu da porastu do ${GR_MAX + 2 * nx} koraka (+10% svaki)`;
  return (now ? now + " · " : "") + add;
}
function invBuy(k) {
  const I = INV[k], lv = invLv(k); if (lv >= I.max) { msg(Tx("Ovo ulaganje je na najvišem nivou.")); return; }
  if (!I.need(lv)) { msg(invLock(k), true); SFX.err(); return; }
  const cost = invCost(k);
  if (S.money < cost) { msg(Tx`Treba ti ${cost} $.`, true); SFX.err(); return; }
  S.money -= cost; S.led.buy += cost; S.inv[k] = lv + 1; SFX.win(); recSet(r => { r.inv = Math.max(r.inv || 0, Object.keys(S.inv).filter(x => S.inv[x]).length); r.invLv = Math.max(r.invLv || 0, Object.keys(INV).reduce((a, x) => a + invLv(x), 0)); });
  if (lv) banner(Tx`${invTitle(k)}: nivo ${lv + 1}`, invDesc(k).split(" · ")[0] + ".");
  else banner(k === "ads" ? Tx("Reklame na stubovima!") : k === "market" ? Tx("Noćna pijaca je otvorena!") : k === "contract" ? Tx("Ugovor sa gradom!") : Tx("Nove zgrade!"),
    k === "ads" ? Tx`Svaka ispravna lampa donosi +${I.per} $ svake zore.` : k === "market" ? Tx("Tezge pod lampama: stanari plaćaju 15% više.") : k === "contract" ? Tx`Grad plaća održavanje: do +${I.per} $ svake zore, koliko je kvart osvetljen.` : Tx`Kuće sad mogu da porastu do ${grMax()} koraka. Dobro osvetljene kuće dobijaju nove stanare.`);
  save();
}
function invDawn() {   // money from investments at dawn; returns the line for the dawn card
  let ads = 0, con = 0;
  if (invLv("ads")) ads = invPer("ads") * slots.filter(s => s.lamp && avail(s) && s.lamp.state === "ok").length;
  if (invLv("contract")) con = Math.round(invPer("contract") * Math.min(1, S.cover) / 5) * 5;
  const v = ads + con; if (!v) return "";
  S.money += v; S.led.inv += v;
  return Tx`Ulaganja: ${ads ? Tx`reklame +${ads} $` : ""}${ads && con ? ", " : ""}${con ? Tx`ugovor sa gradom +${con} $` : ""}.`;
}

// ---------- Big projects: long-term goals that cost a fortune and raise all residents' pay for this game ----------
const PROJ = [
  {id:"fest", cost:5000, k:.25}, {id:"fount", cost:15000, k:.25}, {id:"blvd", cost:40000, k:.3}, {id:"tower", cost:100000, k:.4}, {id:"capital", cost:250000, k:.6},
];
const projName = id => ({fest:Tx("Festival svetla"), fount:Tx("Svetleća fontana"), blvd:Tx("Osvetljeni bulevar"), tower:Tx("Toranj svetla"), capital:Tx("Prestonica svetla")})[id];
const projMult = () => 1 + PROJ.slice(0, Math.min(PROJ.length, S.proj | 0)).reduce((a, p) => a + p.k, 0);
const projNext = () => PROJ[S.proj | 0] || null;
function projBuy() {
  const P = projNext(); if (!P) { msg(Tx("Svi veliki projekti su završeni. Ti si legenda rasvete!")); return; }
  if (S.money < P.cost) { msg(Tx`Za projekat „${projName(P.id)}“ treba ${fmtK(P.cost)} $.`, true); SFX.err(); return; }
  S.money -= P.cost; S.led.buy += P.cost; S.proj = (S.proj | 0) + 1; SFX.win(); recSet(r => { r.proj = Math.max(r.proj || 0, S.proj); });
  const nx = projNext();
  banner(Tx`Veliki projekat: ${projName(P.id)}!`, Tx`Ceo kvart priča o tome: stanari plaćaju +${Math.round(P.k * 100)}% (ukupno +${Math.round((projMult() - 1) * 100)}%).` + " " + (nx ? Tx`Sledeći: ${projName(nx.id)} za ${fmtK(nx.cost)} $.` : Tx("Svi veliki projekti su završeni!")));
  save();
}

// ---------- Businesses (like AdVenture Capitalist): side businesses with their own income ----------
// Each one: buy more of it (every unit costs ×g more), it earns inc × count every t seconds. Without a manager you tap "Naplati"
// when the bar is full; a manager collects by himself (also while you are away). At 25, 50, 100, 200 … units its income doubles.
// They earn more when the quarter is lit (the business lives off your lamps): × (0.1 + 0.9 × light), and the prestige bonus counts too.
const FIRMS_BASE = [
  {id:"bulbs", cost:50, g:1.07, inc:2, t:6, mgr:300},
  {id:"svc", cost:600, g:1.08, inc:30, t:15, mgr:3000},
  {id:"power", cost:6000, g:1.09, inc:240, t:36, mgr:25000},
  {id:"fab", cost:60000, g:1.1, inc:1800, t:72, mgr:200000},
  {id:"show", cost:600000, g:1.11, inc:13500, t:144, mgr:1500000},
];
// The new world (Grad na moru) has its own businesses, dearer but they earn more (like the Moon in AdVenture Capitalist).
const FIRMS_SEA = [
  {id:"kiosk", cost:80, g:1.07, inc:4, t:6, mgr:500},
  {id:"boat", cost:1000, g:1.08, inc:55, t:15, mgr:5000},
  {id:"tower", cost:10000, g:1.09, inc:450, t:36, mgr:40000},
  {id:"port", cost:100000, g:1.1, inc:3400, t:72, mgr:320000},
  {id:"casino", cost:1000000, g:1.11, inc:26000, t:144, mgr:2400000},
];
const FIRMS = SEA ? FIRMS_SEA : FIRMS_BASE;
const firmOf = id => { const i = FIRMS_BASE.findIndex(F => F.id === id); return i >= 0 && FIRMS[i] ? FIRMS[i].id : id; };   // investors name a business of the first world; in the new world the one in the same place
const FIRM_MS = [25, 50, 100, 200, 300, 400, 500];
// Upgrades (like the cash upgrades in AdVenture Capitalist): each one makes one business earn ×3 for this game; the price climbs fast.
const FIRM_UP_K = [40, 1500, 60000];   // price = the business's first-unit price × this
const firmUpNames = id => ({bulbs:[Tx("Bolje police"), Tx("Prodaja preko interneta"), Tx("Lanac prodavnica")], svc:[Tx("Brži kombiji"), Tx("Noćna smena"), Tx("Ugovori sa opštinama")],
  power:[Tx("Pametna brojila"), Tx("Novi dalekovod"), Tx("Berza struje")], fab:[Tx("Nova proizvodna traka"), Tx("Roboti"), Tx("Izvoz u svet")], show:[Tx("Laseri"), Tx("Dronovi"), Tx("Svetska turneja")],
  kiosk:[Tx("Hladnjak za sladoled"), Tx("Suncobrani"), Tx("Lanac kioska")], boat:[Tx("Brži motori"), Tx("Ture pod zvezdama"), Tx("Flota brodića")],
  tower:[Tx("Nova sočiva"), Tx("Muzej u svetioniku"), Tx("Svetionik na razglednicama")], port:[Tx("Nove dizalice"), Tx("Kontejnerski brodovi"), Tx("Slobodna zona")], casino:[Tx("Neonska fasada"), Tx("Koncerti na terasi"), Tx("Kruzeri dolaze")]})[id];
const firmUpN = id => Math.min(FIRM_UP_K.length, (S.firmUp && S.firmUp[id]) | 0);
const firmUpCost = F => Math.round(F.cost * FIRM_UP_K[firmUpN(F.id)] / 10) * 10;
function firmUpBuy(id) {
  const F = FIRMS.find(F => F.id === id); if (!F || firmUpN(id) >= FIRM_UP_K.length || !firmS(id).n) return;
  const c = firmUpCost(F), nm = firmUpNames(id)[firmUpN(id)]; if (S.money < c) { msg(Tx`Treba ti ${fmtK(c)} $.`, true); SFX.err(); return; }
  S.money -= c; S.led.buy += c; S.firmUp[id] = firmUpN(id) + 1; SFX.win(); recSet(r => { r.firmUp = Math.max(r.firmUp || 0, Object.values(S.firmUp).reduce((a, v) => a + v, 0)); });
  banner(Tx`Unapređenje: ${nm}`, Tx`${firmName(id)} od sada zarađuje ×3.`); save();
}   // each milestone: that business earns ×2
const firmName = id => ({bulbs:Tx("Prodavnica sijalica"), svc:Tx("Servis za druge kvartove"), power:Tx("Prodaja struje"), fab:Tx("Fabrika lampi"), show:Tx("Svetlosni šou"),
  kiosk:Tx("Kiosk na plaži"), boat:Tx("Noćni brodići"), tower:Tx("Ture do svetionika"), port:Tx("Lučki dok"), casino:Tx("Kazino na obali")})[id];
const FIRM_ICO = {bulbs:"💡", svc:"🔧", power:"⚡", fab:"🏭", show:"🎆", kiosk:"🍦", boat:"⛵", tower:"🗼", port:"⚓", casino:"🎰"};
const firmShort = id => ({bulbs:Tx("SIJALICE"), svc:Tx("SERVIS"), power:Tx("STRUJA"), fab:Tx("FABRIKA"), show:Tx("ŠOU"), kiosk:Tx("KIOSK"), boat:Tx("BRODIĆI"), tower:Tx("SVETIONIK"), port:Tx("DOK"), casino:Tx("KAZINO")})[id];
const firmS = id => { S.firm = S.firm || {}; return S.firm[id] || (S.firm[id] = {n:0, p:0, m:false}); };
const firmMs = n => FIRM_MS.filter(v => n >= v).length;   // milestones reached
const firmNextMs = n => FIRM_MS.find(v => n < v) || null;
const firmK = () => PRES.mult * (.1 + .9 * Math.min(1, S.cover || 0));
const firmPay = F => { const f = firmS(F.id); return F.inc * f.n * 2 ** firmMs(f.n) * firmK() * dealFirmK(F.id) * 3 ** firmUpN(F.id) * rivalK() * rushK(); };
const firmOpen = i => i === 0 || firmS(FIRMS[i - 1].id).n > 0;
let firmMode = 1;   // buy ×1, ×10 or as many as you can (0)
function firmCost(F, k) { const n = firmS(F.id).n; return Math.ceil(F.cost * F.g ** n * (F.g ** k - 1) / (F.g - 1)); }
function firmMax(F) { const n = firmS(F.id).n, c0 = F.cost * F.g ** n; return Math.max(0, Math.floor(Math.log(S.money * (F.g - 1) / c0 + 1) / Math.log(F.g))); }
const firmBuyN = F => firmMode || Math.max(1, firmMax(F));
function firmBuy(id) {
  const i = FIRMS.findIndex(F => F.id === id), F = FIRMS[i]; if (!F || !firmOpen(i)) return;
  const k = firmBuyN(F), c = firmCost(F, k); if (S.money < c) { msg(Tx`Treba ti ${fmtK(c)} $.`, true); SFX.err(); return; }
  const f = firmS(id), ms0 = firmMs(f.n);
  S.money -= c; S.led.buy += c; f.n += k; SFX.buy(); firmHost(id);
  if (firmMs(f.n) > ms0) { SFX.win(); banner(Tx`${firmName(id)}: ${f.n} komada!`, Tx`Zarada ove firme se duplira (×${2 ** firmMs(f.n)}).` + (firmNextMs(f.n) ? " " + Tx`Sledeće duplo na ${firmNextMs(f.n)}.` : "")); }
  else if (f.n === k && !f.m) msg(Tx`${firmName(id)} radi! Radnja sa natpisom je sad u kvartu. Kad se traka napuni, dodirni Naplati. Menadžer naplaćuje sam.`);
  recSet(r => { r.firmN = Math.max(r.firmN || 0, f.n); r.firms = Math.max(r.firms || 0, FIRMS.filter(F => firmS(F.id).n > 0).length); });
  save();
}
function firmCollect(id) {
  const F = FIRMS.find(F => F.id === id), f = firmS(id); if (!F || f.p < 1) return;
  const rx = f.rx && rushK() === 1 ? RUSH_K : 1, v = firmPay(F) * rx; S.money += v; S.led.firm += v; f.p = 0; f.rx = 0; rushGot(v, rx > 1 ? RUSH_K : rushK()); SFX.buy(); msg(Tx`${firmName(id)}: +${fmtK(Math.round(v))} $`);
}
function firmHire(id) {
  const F = FIRMS.find(F => F.id === id), f = firmS(id); if (!F || f.m || !f.n) return;
  if (S.money < F.mgr) { msg(Tx`Menadžer košta ${fmtK(F.mgr)} $.`, true); SFX.err(); return; }
  S.money -= F.mgr; S.led.buy += F.mgr; f.m = true; SFX.win();
  banner(Tx`Menadžer za: ${firmName(id)}`, Tx("Od sada sam naplaćuje svaki krug, i dok nisi u igri. Ti samo kupuješ još."));
  recSet(r => { r.firmMgr = Math.max(r.firmMgr || 0, FIRMS.filter(F => firmS(F.id).m).length); });
  save();
}
function firmTick(dt) {
  for (const F of FIRMS) { const f = S.firm && S.firm[F.id]; if (!f || !f.n) continue;
    if (f.p < 1) f.p += dt / F.t;
    if (f.p >= 1) { if (f.m) { const k = Math.floor(f.p), v = firmPay(F) * k; S.money += v; S.led.firm += v; f.p -= k; rushGot(v, rushK()); } else { f.p = 1; if (rushK() > 1) f.rx = 1; } } }   // a bar that filled during an event keeps its ×5 until collected
}
const firmReady = () => FIRMS.some(F => { const f = S.firm && S.firm[F.id]; return f && f.n && !f.m && f.p >= 1; });
const FIRM_AWAY = .5;
function firmAwayPay(sec) {   // managers keep collecting while you are away, at half speed (max AWAY_MAX)
  let v = 0; for (const F of FIRMS) { const f = S.firm && S.firm[F.id]; if (f && f.n && f.m) v += firmPay(F) * FIRM_AWAY * Math.min(sec, AWAY_MAX) / F.t; }
  return Math.round(v);
}
const firmRate = () => FIRMS.reduce((a, F) => { const f = S.firm && S.firm[F.id]; return a + (f && f.n ? firmPay(F) / F.t : 0); }, 0);
function firmUI() {
  const box = $("firms"); if (!box) return;
  let h = "", locked = false;
  FIRMS.forEach((F, i) => {
    if (locked) return; const f = firmS(F.id), open = firmOpen(i);
    if (!open) { locked = true; h += `<div class="firm lock"><div class="firm-top"><b>${firmName(F.id)}</b></div><small>${Tx`Otvara se kad kupiš prvu: ${firmName(FIRMS[i - 1].id)}.`} ${Tx`Cena ${fmtK(F.cost)} $.`}</small></div>`; return; }
    const k = firmBuyN(F), c = firmCost(F, k), nx = firmNextMs(f.n), ready = f.n && !f.m && f.p >= 1;
    h += `<div class="firm${ready ? " ready" : ""}" data-f="${F.id}"><div class="firm-top"><b>${firmName(F.id)}</b><span class="firm-n">${f.n}</span></div>` +
      `<div class="firm-bar"><em data-p="${F.id}"></em><span>${f.n ? Tx`+${fmtK(Math.round(firmPay(F)))} $ za ${F.t} s` : Tx`+${fmtK(Math.round(F.inc * firmK()))} $ za ${F.t} s po komadu`}</span></div>` +
      `<small>${nx ? Tx`Na ${nx} komada zarada ×2 (sad ×${2 ** firmMs(f.n)})` : Tx`Sva dupliranja su tu (×${2 ** firmMs(f.n)})`}${f.m ? " · " + Tx("menadžer radi") : ""}${firmUpN(F.id) ? " · " + Tx`unapređenja ×${3 ** firmUpN(F.id)}` : ""}</small>` +
      `<div class="firm-btns"><button type="button" class="firm-buy${S.money < c ? " cant" : ""}" data-f="${F.id}">${Tx`Kupi ×${k}`}<em>${fmtK(c)} $</em></button>` +
      (ready ? `<button type="button" class="firm-col" data-f="${F.id}">${Tx("Naplati")}</button>` : "") +
      (f.n && firmUpN(F.id) < FIRM_UP_K.length ? `<button type="button" class="firm-upg${S.money < firmUpCost(F) ? " cant" : ""}" data-f="${F.id}">${firmUpNames(F.id)[firmUpN(F.id)]} ×3<em>${fmtK(firmUpCost(F))} $</em></button>` : "") +
      (f.n && !f.m ? `<button type="button" class="firm-mgr${S.money < F.mgr ? " cant" : ""}" data-f="${F.id}">${Tx("Menadžer")}<em>${fmtK(F.mgr)} $</em></button>` : "") + `</div></div>`;
  });
  setH(box, h);
  for (const e of box.querySelectorAll("[data-p]")) { const f = firmS(e.dataset.p); e.style.width = Math.round(Math.min(1, f.p) * 100) + "%"; }
  const m = $("firmMode"); if (m) m.textContent = firmMode ? "×" + firmMode : Tx("Max");
  const inf = $("firmInfo"); if (inf) inf.textContent = Tx`Firme zarađuju više kad kvart svetli (sad ×${firmK().toFixed(2)}).` + (firmRate() ? " " + Tx`Ukupno ${fmtK(Math.round(firmRate()))} $/s.` : "");
}
if ($("firms")) $("firms").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const id = b.dataset.f;
  if (b.classList.contains("firm-buy")) firmBuy(id); else if (b.classList.contains("firm-col")) firmCollect(id); else if (b.classList.contains("firm-mgr")) firmHire(id); else if (b.classList.contains("firm-upg")) firmUpBuy(id);
  updateUI();
});
if ($("firmMode")) $("firmMode").onclick = () => { firmMode = firmMode === 1 ? 10 : firmMode === 10 ? 0 : 1; SFX.click(); updateUI(); };

// ---------- Businesses on the map: every business you own gets a shop with a lit sign on one building ----------
// Only a sign over a building (like the investors' signs), the layout of the quarter does not change.
function hostPick(zone, big) {   // a free building for a sign; big = the largest free one, else a middle-sized one so the signs spread out
  const used = new Set([...(S.ads || []).map(a => a.h), ...(S.nar && S.nar.work || []).map(w => w.h), ...Object.values(S.deals || {}), ...Object.values(S.firmHouse || {}), ...Object.values(S.rivalHouse || {})]), z = zone && ZONES2[zone];
  const pool = houses.filter(h => hOn(h) && !used.has(h.id) && (!z || inRect(h.cx, h.cy, z.r))).sort((a, b) => b.w * b.h - a.w * a.h);
  const h = big ? pool[0] : pool[Math.floor(pool.length * (.15 + .5 * Math.random()))];
  return (h || pool[0] || houses.find(h => hOn(h)) || houses[0]).id;
}
function firmHost(id) { S.firmHouse = S.firmHouse || {}; if (S.firmHouse[id] == null && houses.length) S.firmHouse[id] = hostPick(null, false); }
function signAt(x, y, t, bg, line, col) {
  ctx.font = "700 11px Barlow Condensed, sans-serif"; ctx.textAlign = "center"; const tw = ctx.measureText(t).width + 10;
  uprightAt(ctx, x, y, () => { const zf = Math.max(1, 1.05 / pxPerU()); ctx.translate(x, y); ctx.scale(zf, zf); ctx.translate(-x, -y);
    if (S.phase === "night") { ctx.shadowColor = line; ctx.shadowBlur = 10; }
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 11, tw, 15, 4); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = line; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = col; ctx.fillText(t, x, y); });
}
// All the signs (businesses, investors, rivals, contracts) are laid out together on screen, so they never cover each other:
// a sign that would overlap one already placed moves up or down a step, and a thin line leads back to its building.
let signQ = null;
// A sign with a short form shows only that (icon and number); the whole name comes under the mouse, or for a few seconds after a tap.
function signAdd(x, y, t, bg, line, col, short) {
  if (short) { const at = S.hover || (S.tapAt && performance.now() - S.tapAt.t < 4500 ? S.tapAt : null), a = at && proj(at.x, at.y), b = proj(x, y), d = Math.max(26, 30 / pxPerU()); if (!a || Math.abs(a.x - b.x) > d || Math.abs(a.y - b.y + 8) > d) { if (pxPerU() < 1.15) return; t = short; } }   // seen from far away: no small signs at all
  if (signQ) signQ.push({x, y, t, bg, line, col}); else signAt(x, y, t, bg, line, col); }
function drawSigns() {
  signQ = []; drawFirms(); drawDealsQ(); drawCC(); drawNar(); drawGalaSigns(); const Q = signQ; signQ = null;
  const zf = Math.max(1, 1.05 / pxPerU()), hh = 17 * zf, done = [];
  ctx.font = "700 11px Barlow Condensed, sans-serif";
  for (const k in ZONES2) {   // zone names stay where they are: the signs keep away from them
    const z = ZONES2[k], own = S[z.key]; ctx.font = "700 12px Barlow Condensed, sans-serif";
    const t = k === "ind" ? (own ? Tx("INDUSTRIJA") : Tx`Industrija ${z.cost} $`) : own ? z.name.toUpperCase() : `${z.name} · ${z.cost} $`, tw = ctx.measureText(t).width + 8, [lx, ly] = zoneLabelAt(k, z.r, tw);
    const q = proj(lx, ly), zz = Math.max(1, 1.1 / pxPerU()), w = (tw + 6) * zz; done.push({x0:q.x - w / 2, x1:q.x + w / 2, y0:q.y - 12 * zz, y1:q.y + 5 * zz}); }
  ctx.font = "700 11px Barlow Condensed, sans-serif";
  for (const g of Q) {
    const q = proj(g.x, g.y - 10), w = (ctx.measureText(g.t).width + 14) * zf; let best = null;
    for (const k of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]) { const y = q.y + k * hh, r = {x0:q.x - w / 2, x1:q.x + w / 2, y0:y - 12 * zf, y1:y + 5 * zf, y};
      if (!done.some(o => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0)) { best = r; best.k = k; break; } }
    if (!best) best = {x0:q.x - w / 2, x1:q.x + w / 2, y0:q.y - 12 * zf, y1:q.y + 5 * zf, y:q.y, k:0};
    done.push(best);
    const p = unproj(q.x, best.y);
    if (best.k) { const a = proj(g.x, g.y); ctx.save(); ctx.strokeStyle = g.line; ctx.globalAlpha = .7; ctx.lineWidth = 1.2; ctx.beginPath(); const u = unproj(a.x, a.y), v = unproj(q.x, best.k < 0 ? best.y1 : best.y0); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); ctx.restore(); }
    signAt(p.x, p.y, g.t, g.bg, g.line, g.col);
  }
}
function drawFirms() {
  for (const F of FIRMS) { const f = S.firm && S.firm[F.id]; if (!f || !f.n) continue;
    if (!S.firmHouse || S.firmHouse[F.id] == null) firmHost(F.id);   // businesses bought before the signs existed
    const h = houses[S.firmHouse[F.id]]; if (!h || !hOn(h)) continue;
    signAdd(h.cx, h.cy, `${FIRM_ICO[F.id] || "🏪"} ${firmShort(F.id)} ${f.n}`, "rgba(6,18,34,.9)", "#6fc3ff", "#d6efff", `${FIRM_ICO[F.id] || "🏪"} ${f.n}`); }
  for (const R of RIVALS) { const st = S.rivals && S.rivals[R.id], id = S.rivalHouse && S.rivalHouse[R.id], h = id != null && houses[id];
    if (!h || !(S.rival && S.rival.id === R.id || st === "buy")) continue;
    if (st === "buy") signAdd(h.cx, h.cy, `${R.ico} ${rivalName(R.id).toUpperCase()} · ${Tx("TVOJE")}`, "rgba(30,20,6,.9)", "#ffd84a", "#ffe9a8", R.ico);
    else signAdd(h.cx, h.cy, `${R.ico} ${rivalName(R.id).toUpperCase()} −30%`, "rgba(40,8,8,.9)", "#ff6b5a", "#ffd0c8"); }
}

// ---------- Lit advertising: neon signs, billboards and LED screens the player hangs on buildings; advertisers pay rent every dawn ----------
// Bought one by one in the Shop, then placed by tapping a building (first tap = preview, second tap on the same building = buy).
// Rent counts only the part of the night the ad was on; on a dark building it earns AD_DARK of it, at the Promenade AD_CEN more.
// Ads run only on power the lamps leave over (never past 100%), so they cannot switch a lamp off or trip the breaker.
const ADS = [
  {id:"neon", cost:400, g:1.15, rent:60, pow:1, max:8, night:3, prev:0, w:36, h:13, ico:"🔆"},
  {id:"board", cost:2500, g:1.18, rent:350, pow:2, max:6, night:6, prev:2, w:42, h:22, ico:"🖼️"},
  {id:"led", cost:15000, g:1.2, rent:2000, pow:4, max:4, night:10, prev:2, w:48, h:28, ico:"📺"},
];
const AD_DARK = .4, AD_CEN = 1.5;
const AD_BR = [["☕", "CAFÉ", "#ff9d4a"], ["🍕", "PIZZA", "#ff5a4d"], ["🎬", "CINEMA", "#ffd84a"], ["🏨", "HOTEL", "#6fc3ff"], ["🎵", "CLUB", "#ff6fd8"], ["🚕", "TAXI", "#ffe14a"], ["🍔", "BURGER", "#ffb04a"], ["🎳", "BOWLING", "#7ef0c0"]];   // made-up shops, words that read the same in every language
const adName = id => ({neon:Tx("Neonski natpis"), board:Tx("Bilbord"), led:Tx("LED ekran")})[id];
const adOf = id => ADS.find(A => A.id === id), adN = id => (S.ads || []).filter(a => a.k === id).length;
const adCost = A => Math.round(A.cost * A.g ** adN(A.id) / 10) * 10;
const adRent = (A, h) => A.rent * PRES.mult * (h && zoneAt(h.cx, h.cy) === "cen" ? AD_CEN : 1);
const adOpen = A => { const i = ADS.indexOf(A); return adN(A.id) > 0 || S.night >= A.night && (!i || adN(ADS[i - 1].id) >= A.prev); };
let adSel = null;   // {k, h, br}: what is being placed; h = the building in the preview
const adUsedH = () => new Set([...(S.ads || []).map(a => a.h), ...Object.values(S.deals || {}), ...Object.values(S.firmHouse || {}), ...Object.values(S.rivalHouse || {})]);
const adFits = h => hOn(h) && !h.fac && h.w * h.h >= 150;
function adPick(id) {
  const A = adOf(id); if (!A || !adOpen(A) || adN(id) >= A.max) return;
  const c = adCost(A); if (S.money < c) { msg(Tx`Treba ti ${fmtK(c)} $.`, true); SFX.err(); return; }
  setTool("ad"); adSel = {k:id, h:null, br:(S.ads || []).length % AD_BR.length}; setShop(false);
  msg(Tx`${adName(id)}: dodirni zgradu. Najviše zarađuje u osvetljenoj ulici.`);
}
function adHouseAt(p) {   // the building under the finger: roof or wall, the front one wins; else the nearest roof
  let best = null, bk = -1e9; const q0 = proj(p.x, p.y);
  for (const h of houses) { if (!hOn(h)) continue; const z = BZ(h);
    for (const t of [0, .5, 1]) { const x = p.x - UPV.x * z * t, y = p.y - UPV.y * z * t; if (!(h.poly ? ptIn(x, y, h.poly) : inRect(x, y, [h.x, h.y, h.w, h.h]))) continue; const k = proj(h.x + h.w, h.y + h.h).y; if (k > bk) { bk = k; best = h; } } }
  if (best) return best; let bd = 30;
  for (const h of houses) { if (!hOn(h)) continue; const q = proj(h.cx, h.cy), d = Math.hypot(q.x - q0.x, q.y - BZ(h) - q0.y); if (d < bd) { bd = d; best = h; } }
  return best;
}
function adTap(p) {
  const A = adSel && adOf(adSel.k); if (!A || adN(A.id) >= A.max) { setTool(null); return; }
  const h = adHouseAt(p); if (!h || !adFits(h)) { msg(Tx("Tu ne može. Dodirni neku zgradu, žuti okvir pokazuje slobodne."), true); return; }
  if (adUsedH().has(h.id)) { msg(Tx("Ova zgrada već ima natpis. Izaberi drugu."), true); return; }
  const c = adCost(A);
  if (adSel.h !== h.id) { adSel.h = h.id; SFX.click(); msg(Tx`Dodirni istu zgradu opet da okačiš (${fmtK(c)} $). Donosi do +${fmtK(Math.round(adRent(A, h)))} $ po noći.`); return; }
  if (S.money < c) { msg(Tx`Treba ti ${fmtK(c)} $.`, true); SFX.err(); return; }
  S.money -= c; S.led.buy += c; S.ads = S.ads || []; S.ads.push({k:A.id, h:h.id, br:adSel.br, t:0}); setTool(null); adSel = null; SFX.win();
  const o = up(BZ(h)); burst(h.cx + o.x, h.cy + o.y, "#ffd84a", 14, 60); float(h.cx + o.x, h.cy + o.y - 14, `${adName(A.id)} −${fmtK(c)} $`, "#ffd84a", true);
  msg(Tx`${adName(A.id)} je okačen! Svetli noću, a oglašivač plaća svake zore.`); save();
}
function adPower(left) {   // the ads take what the lamps leave, the oldest first
  S.adUsed = 0; if (S.phase !== "night") { for (const a of S.ads || []) a.on = false; return; }
  for (const a of S.ads || []) { const A = adOf(a.k); a.on = S.adUsed + A.pow <= left; if (a.on) S.adUsed += A.pow; }
}
function adTick(dt) { if (S.phase === "night") for (const a of S.ads || []) if (a.on && houses[a.h]) a.t = (a.t || 0) + dt * (houses[a.h].lit ? 1 : AD_DARK); }
function adDawn() {
  let v = 0, dark = 0; const len = S.nLen || NIGHT_LEN;
  for (const a of S.ads || []) { const h = houses[a.h], p = Math.round(adRent(adOf(a.k), h) * Math.min(1, (a.t || 0) / len)); if ((a.t || 0) < len * .7) dark++; a.t = 0; v += p; if (h && p) float(h.cx, h.cy - 14, `+${fmtK(p)} $`, "#7ed39a"); }
  S.money += v; S.led.adv = (S.led.adv || 0) + v;
  let ln = (S.ads || []).length ? Tx`Svetleće reklame: +${fmtK(v)} $.` + (dark ? " " + Tx`Punu zaradu nije donelo: ${dark}. Treba im struja i svetla ulica.` : "") : "";
  for (const A of ADS) if (!adN(A.id) && !S.tips["ad_" + A.id] && adOpen(A)) { S.tips["ad_" + A.id] = 1; ln += (ln ? " " : "") + Tx`Novo u Prodavnici: ${adName(A.id)}!`; }
  return ln;
}
function adUI() {
  const box = $("adBox"); if (!box) return; let h = "";
  for (const A of ADS) {
    const n = adN(A.id), c = adCost(A), i = ADS.indexOf(A);
    if (!adOpen(A)) { h += `<div class="firm lock"><div class="firm-top"><b>${A.ico} ${adName(A.id)}</b></div><small>${i ? Tx`Otvara se od ${A.night}. noći, kad imaš ${A.prev} ovakva: ${adName(ADS[i - 1].id)}.` : Tx`Otvara se od ${A.night}. noći.`} ${Tx`Cena ${fmtK(A.cost)} $.`}</small></div>`; continue; }
    const off = S.phase === "night" ? (S.ads || []).filter(a => a.k === A.id && !a.on).length : 0;
    h += `<div class="firm"><div class="firm-top"><b>${A.ico} ${adName(A.id)}</b><span class="firm-n">${n}/${A.max}</span></div><small>${Tx`Donosi do +${fmtK(Math.round(adRent(A)))} $ po noći. Troši ${A.pow} struje.`}${off ? ` <span class="ad-off">${Tx`Bez struje: ${off}. Treba jači generator.`}</span>` : ""}</small>` +
      `<div class="firm-btns">` + (n >= A.max ? `<button type="button" disabled>${Tx("Sve su okačene")}</button>` : `<button type="button" class="ad-buy${S.money < c ? " cant" : ""}" data-k="${A.id}">${Tx("Kupi i okači")}<em>${fmtK(c)} $</em></button>`) + `</div></div>`;
  }
  setH(box, h);
}
if ($("adBox")) $("adBox").addEventListener("click", e => { const b = e.target.closest(".ad-buy"); if (b) { adPick(b.dataset.k); updateUI(); } });
function drawAd(h, A, br, on, ghost) {
  const o = up(BZ(h)), x = h.cx + o.x, y = h.cy + o.y, [ico, word, col] = AD_BR[br % AD_BR.length], t = performance.now(), W2 = A.w / 2, top = -7 - A.h;
  uprightAt(ctx, x, y, () => {
    const zf = Math.max(1.15, 1.35 / pxPerU()); ctx.translate(x, y); ctx.scale(zf, zf); if (ghost) ctx.globalAlpha = .6 + .25 * Math.sin(t / 200);
    ctx.fillStyle = "#4a505e"; for (const u of [-W2 * .6, W2 * .6]) ctx.fillRect(u - 1, -8, 2, 9);   // legs on the roof
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; const cy = top + A.h / 2;
    if (A.id === "neon") {   // a dark plate with a glowing tube around the word
      ctx.fillStyle = "#12131c"; ctx.beginPath(); ctx.roundRect(-W2, top, A.w, A.h, 4); ctx.fill();
      const lit = on && (t / 130 + br * 37 | 0) % 47 !== 0;   // a short flicker now and then
      if (lit) { ctx.shadowColor = col; ctx.shadowBlur = 12; } ctx.strokeStyle = ctx.fillStyle = lit ? col : "#6b6f7c"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-W2 + 1.8, top + 1.8, A.w - 3.6, A.h - 3.6, 3); ctx.stroke();
      ctx.font = "700 8px Barlow Condensed, sans-serif"; ctx.fillText(word, 0, cy + .5, A.w - 7);
    } else if (A.id === "board") {   // a paper poster in a frame, three small lamps above it
      ctx.fillStyle = "#2c3140"; ctx.fillRect(-W2, top, A.w, A.h); if (on) { ctx.shadowColor = "#fff0c8"; ctx.shadowBlur = 10; }
      ctx.fillStyle = on ? "#fff6df" : S.phase === "day" ? "#e9e2d0" : "#5b5a5e"; ctx.fillRect(-W2 + 1.5, top + 1.5, A.w - 3, A.h - 3); ctx.shadowBlur = 0;
      ctx.fillStyle = col; ctx.globalAlpha *= on || S.phase === "day" ? 1 : .4; ctx.fillRect(-W2 + 1.5, top + A.h - 9.5, A.w - 3, 8);
      ctx.fillStyle = "#1b1c22"; ctx.font = "9px sans-serif"; ctx.fillText(ico, 0, top + 7.5); ctx.font = "700 8px Barlow Condensed, sans-serif"; ctx.fillText(word, 0, top + A.h - 5, A.w - 6);
      for (const u of [-W2 * .6, 0, W2 * .6]) { ctx.fillStyle = "#4a505e"; ctx.fillRect(u - .5, top - 3, 1, 3); ctx.fillStyle = on ? "#ffe9a8" : "#7a7f8c"; ctx.fillRect(u - 1.8, top - 3.6, 3.6, 1.6); }
    } else {   // a video wall: the picture changes every few seconds
      ctx.fillStyle = "#0a0b10"; ctx.beginPath(); ctx.roundRect(-W2, top, A.w, A.h, 2); ctx.fill();
      if (on) { const s = t / 3500 + br, [i2, w2, c2] = AD_BR[(s | 0) % AD_BR.length], f = s % 1; ctx.shadowColor = c2; ctx.shadowBlur = 16; ctx.fillStyle = c2; ctx.fillRect(-W2 + 2, top + 2, A.w - 4, A.h - 4); ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(-W2 + 2 + (A.w - 10) * f, top + 2, 6, A.h - 4);
        ctx.fillStyle = "#12131c"; ctx.font = "11px sans-serif"; ctx.fillText(i2, 0, top + 9); ctx.font = "800 10px Barlow Condensed, sans-serif"; ctx.fillText(w2, 0, top + 20.5, A.w - 8); }
      else { ctx.fillStyle = "#232733"; ctx.fillRect(-W2 + 2, top + 2, A.w - 4, A.h - 4); ctx.fillStyle = "#7d8496"; ctx.font = "700 9px Barlow Condensed, sans-serif"; ctx.fillText(word, 0, cy, A.w - 8); }
    }
    ctx.textBaseline = "alphabetic";
  });
}
function drawAds() {   // after the buildings, back to front
  if (S.tool === "ad" && adSel) { const used = adUsedH(); ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,216,74,.8)";
    for (const h of houses) { if (!adFits(h) || used.has(h.id)) continue; const o = up(BZ(h)); ctx.save(); ctx.translate(o.x, o.y); ctx.beginPath(); if (h.poly) polyPath(ctx, h.poly); else ctx.rect(h.x, h.y, h.w, h.h); ctx.stroke(); ctx.restore(); } ctx.restore(); }
  const L = (S.ads || []).filter(a => houses[a.h] && hOn(houses[a.h])).map(a => [houses[a.h], adOf(a.k), a.br, a.on, false]);
  if (S.tool === "ad" && adSel && adSel.h != null) L.push([houses[adSel.h], adOf(adSel.k), adSel.br, true, true]);
  L.sort((a, b) => proj(a[0].cx, a[0].cy).y - proj(b[0].cx, b[0].cy).y); for (const a of L) drawAd(...a);
}

// ---------- My property: where everything you bought is on the map ----------
// City contract districts lie outside this map: a sign with an arrow stands at the edge, on the side where that district is.
const CC_SIDE = {river:"r", towers:"t", harbor:"b", airport:"l"};
function mapBox() {   // the part of the map with buildings in it
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const h of houses) if (hOn(h)) { x0 = Math.min(x0, h.cx); y0 = Math.min(y0, h.cy); x1 = Math.max(x1, h.cx); y1 = Math.max(y1, h.cy); }
  return x0 > x1 ? {x0:20, y0:20, x1:W - 20, y1:boundY() - 20} : {x0, y0, x1, y1};
}
function ccPos(id) {
  let b = mapBox();   // the real edge of the map: the whole invented quarter, or the border of this quarter
  if (!MAP) b = {x0:0, y0:0, x1:W, y1:boundY()};
  else if (MAP.border && MAP.border.length >= 6) { const xs = MAP.border.filter((v, i) => i % 2 === 0), ys = MAP.border.filter((v, i) => i % 2); b = {x0:Math.min(...xs), y0:Math.min(...ys), x1:Math.max(...xs), y1:Math.max(...ys)}; }
  const s = CC_SIDE[id] || "r", mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  return s === "r" ? {x:b.x1 - 75, y:my - 120, a:"→"} : s === "l" ? {x:b.x0 + 75, y:my + 120, a:"←"} : s === "t" ? {x:mx + 60, y:b.y0 + 18, a:"↑"} : {x:mx - 60, y:b.y1 - 4, a:"↓"};
}
function drawCC() {
  for (const C of CC) { const c = S.cc && S.cc[C.id]; if (!c) continue; const p = ccPos(C.id);
    const t = p.a === "←" ? `${p.a} 🏙️ ${ccName(C.id).toUpperCase()} ${c.lv}★` : `🏙️ ${ccName(C.id).toUpperCase()} ${c.lv}★ ${p.a}`;
    signAdd(p.x, p.y + 10, t, "rgba(14,16,40,.92)", "#8f9cff", "#dfe3ff", p.a === "←" ? `← 🏙️ ${c.lv}★` : `🏙️ ${c.lv}★ ${p.a}`); }
}
let ping = null;   // a pulsing ring where "Pokaži" pointed
function drawPing() {
  if (!ping) return; const k = (performance.now() - ping.t0) / 1000; if (k > 4) { ping = null; return; }
  const r = 18 + 22 * (k * 1.2 % 1);
  ctx.save(); ctx.strokeStyle = `rgba(255,216,74,${1 - k * 1.2 % 1})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ping.x, ping.y, r, 0, 6.29); ctx.stroke(); ctx.restore();
}
function showAt(x, y) {   // move the camera there and mark the spot
  setShop(false); const q = proj(x, y), z = Math.max(VZ, zMin() * 1.6);
  setView(z, q.x - pbox().w / z / 2, q.y - VSH() / z / 2); ping = {x, y, t0:performance.now()}; SFX.click();
}
function propList() {   // [icon + name, x, y]
  const L = [], hs = id => houses[id];
  for (const F of FIRMS) { const f = S.firm && S.firm[F.id], h = f && f.n && S.firmHouse && hs(S.firmHouse[F.id]); if (h) L.push([`${FIRM_ICO[F.id]} ${firmName(F.id)} (${f.n})`, h.cx, h.cy]); }
  for (const D of DEALS) { const h = S.deals && S.deals[D.id] != null && hs(S.deals[D.id]); if (h) L.push([`${D.ico} ${dealName(D.id)}`, h.cx, h.cy]); }
  for (const R of RIVALS) { const h = S.rivals && S.rivals[R.id] === "buy" && S.rivalHouse && hs(S.rivalHouse[R.id]); if (h) L.push([`${R.ico} ${rivalName(R.id)}`, h.cx, h.cy]); }
  for (const a of S.ads || []) { const h = hs(a.h); if (h) L.push([`${adOf(a.k).ico} ${adName(a.k)} (${AD_BR[a.br % AD_BR.length][1]})`, h.cx, h.cy]); }
  for (const k in ZONES2) { const z = ZONES2[k]; if (S[z.key]) L.push([`${k === "ind" ? "🏭" : "⛲"} ${z.name}`, z.r[0] + z.r[2] / 2, z.r[1] + z.r[3] / 2]); }
  for (const C of CC) if (S.cc && S.cc[C.id]) { const p = ccPos(C.id); L.push([`🏙️ ${ccName(C.id)} (${Tx("ugovor, van mape")})`, p.x, p.y]); }
  return L;
}
function propUI() {
  const box = $("propBox"); if (!box) return; const L = propList();
  const h = L.length ? `<div class="firm prop"><div class="firm-top"><b>${Tx("Moja imovina")}</b><span class="firm-n">${L.length}</span></div><small>${Tx("Dodirni Pokaži i mapa ti pokaže gde je.")}</small>` +
    L.map((p, i) => `<div class="prop-row"><span>${esc(p[0])}</span><button type="button" class="prop-go" data-i="${i}">${Tx("Pokaži")}</button></div>`).join("") + `</div>` : "";
  setH(box, h); box.hidden = !h;
}
if ($("propBox")) $("propBox").addEventListener("click", e => { const b = e.target.closest(".prop-go"); if (!b) return; const p = propList()[+b.dataset.i]; if (p) showAt(p[1], p[2]); });

// ---------- "This quarter is done, what next?": a button on the map once the quarter's goal is reached ----------
// Invented quarter: all of it lit (goal 3) → Levels (next quarters, the new world, prestige). Quarters 2–4: 90% lit → Levels.
// Real quarters (Borča, your town): solved → automate it in the Shop; automated → pick the next quarter.
function nextQState() {
  if (!S.started || tut) return null;
  if (!MAP) return S.goal >= 3 ? [Tx("✓ Kvart je završen! Dalje: novi kvart ili prestiž ▸"), "lv"] : null;
  if (IZM) return S.goal >= 1 ? [Tx("✓ Kvart je rešen! Dalje: sledeći kvart ili prestiž ▸"), "lv"] : null;
  if (S.goal < 1) return null;
  return S.auto ? [Tx("✓ Kvart radi sam. Izaberi sledeći kvart ▸"), "pick"] : [Tx("✓ Kvart je rešen! Automatizuj ga u Prodavnici ▸"), "shop"];
}
// The first time the quarter is done a window asks: stay here or go on. Staying keeps the button on the map, so you can go on any time.
let qDoneWas = false;
function nextQUI() {
  const b = $("btnNextQ"); if (!b) return; const st = nextQState(); b.hidden = !st; if (st) setH(b, st[0]);
  const d = $("qDone");
  if (st && d && d.hidden && !S.tips.qDone && !S.paused && ov.hidden && [$("dawn"), $("orders"), $("narUp"), $("gala"), $("away"), $("deal"), $("genWarn")].every(e => !e || e.hidden)) {
    d.querySelector(".gw-sub").textContent = st[1] === "shop" ? Tx("Možeš da nastaviš da igraš ovde koliko hoćeš, ili da ga automatizuješ i pređeš u sledeći kvart. Dugme dole levo na mapi ostaje, pa možeš da kreneš dalje kad god hoćeš.") : Tx("Možeš da nastaviš da igraš ovde koliko hoćeš (firme, investitori, ugovori), ili da kreneš dalje: novi kvart, Borča ili prestiž. Dugme dole levo na mapi ostaje, pa možeš da kreneš dalje kad god hoćeš.");
    qDoneWas = S.paused; S.paused = true; setPauseLabel(); d.hidden = false; SFX.win();
  }
}
function nextQGo() { const st = nextQState(); if (!st) return; SFX.click(); if (st[1] === "lv") goalsOpen("lv"); else if (st[1] === "pick") openPicker(); else setShop(true); }
function qDoneClose(go) { const d = $("qDone"); d.hidden = true; S.tips.qDone = 1; S.paused = qDoneWas; setPauseLabel(); save(); if (go) nextQGo(); else msg(Tx("Igraš dalje ovde. Kad poželiš da ideš dalje, dodirni zeleno dugme dole levo na mapi.")); }
if ($("btnNextQ")) $("btnNextQ").onclick = nextQGo;
if ($("qDoneGo")) { $("qDoneGo").onclick = () => qDoneClose(true); $("qDoneStay").onclick = () => qDoneClose(false); }

// ---------- Rival company: a competitor opens a shop in your quarter and sells cheaper lamps ----------
// While he is here your businesses earn 30% less and residents pay 10% less. Two ways out:
// outshine him (keep the quarter lit and the residents happy for N nights in a row: he closes and you get a reward),
// or buy him out (his shop becomes yours: all your businesses earn +25% until prestige). One rival at a time.
const RIVALS = [
  {id:"cheap", ico:"🏪", from:6, need:3, lit:80, sat:.6, min:3000, k:300},
  {id:"mega", ico:"🏢", from:14, need:3, lit:90, sat:.75, min:40000, k:500},
];
const RIVAL_FIRM = .7, RIVAL_PAY = .9, RIVAL_BUY = .25, RIVAL_CHANCE = .5;
const rivalName = id => ({cheap:Tx("Jeftina svetla"), mega:Tx("MegaLux")})[id];
const rivalK = () => (S.rival ? RIVAL_FIRM : 1) * (1 + RIVAL_BUY * RIVALS.filter(R => S.rivals && S.rivals[R.id] === "buy").length);
const rivalPayK = () => S.rival ? RIVAL_PAY : 1;
const rivalCost = R => Math.round(Math.max(R.min, firmRateRaw() * R.k) / 100) * 100;
const firmRateRaw = () => FIRMS.reduce((a, F) => { const f = S.firm && S.firm[F.id]; return a + (f && f.n ? F.inc * f.n * 2 ** firmMs(f.n) * firmK() * dealFirmK(F.id) * 3 ** firmUpN(F.id) / F.t : 0); }, 0);   // without the rival and event factors
const rivalCond = R => Tx`Nadmaši ga: ${R.need} noći zaredom bar ${R.lit}% svetla i bar ${Math.round(R.sat * 100)}% zadovoljnih stanara.`;
function rivalDawn() {   // at every dawn: a rival may come, or the fight goes on
  S.rivals = S.rivals || {}; S.rivalHouse = S.rivalHouse || {};
  const A = S.rival, R = A && RIVALS.find(r => r.id === A.id);
  if (R) {
    if (nightLit() >= R.lit && S.sat >= R.sat) A.ok++; else A.ok = 0;
    if (A.ok >= R.need) {
      const b = Math.round(Math.max(500, rivalCost(R) * .3) / 10) * 10; S.money += b; S.led.bounty += b; S.rep = Math.min(100, S.rep + 5);
      S.rivals[R.id] = "won"; S.rival = null; SFX.win(); recSet(r => { r.rivals = (r.rivals || 0) + 1; });
      const t = Tx`${rivalName(R.id)} je zatvorio radnju: stanari hoće tvoje svetlo! Nagrada +${fmtK(b)} $, ugled +5.`;
      setTimeout(() => banner(Tx("Pobedio si konkurenta!"), t), 900); return t;
    }
    return Tx`Konkurent ${rivalName(R.id)}: ${A.ok} od ${R.need} noći zaredom (treba ${R.lit}% svetla i ${Math.round(R.sat * 100)}% zadovoljnih).`;
  }
  const n = RIVALS.find(r => !S.rivals[r.id]);
  if (!n || S.night < n.from || !FIRMS.some(F => firmS(F.id).n > 0) || Math.random() > RIVAL_CHANCE) return "";
  S.rival = {id:n.id, ok:0}; S.rivalHouse[n.id] = hostPick(null, false); SFX.alarm();
  setTimeout(() => banner(Tx`${n.ico} Konkurent: ${rivalName(n.id)}`, Tx`Otvorio je radnju u tvom kvartu i prodaje jeftinije lampe. Dok je tu, firme zarađuju 30% manje, a stanari plaćaju 10% manje.` + " " + rivalCond(n) + " " + Tx`Ili ga kupi u Prodavnici, pod Firmama (${fmtK(rivalCost(n))} $).`), 900);
  return Tx`Stigao je konkurent: ${rivalName(n.id)}.`;
}
function rivalBuy() {
  const R = S.rival && RIVALS.find(r => r.id === S.rival.id); if (!R) return;
  const c = rivalCost(R); if (S.money < c) { msg(Tx`Treba ti ${fmtK(c)} $.`, true); SFX.err(); return; }
  S.money -= c; S.led.buy += c; S.rivals[R.id] = "buy"; S.rival = null; SFX.win(); recSet(r => { r.rivals = (r.rivals || 0) + 1; });
  banner(Tx`Kupio si: ${rivalName(R.id)}`, Tx("Njegova radnja je sad tvoja. Sve firme zarađuju +25% do prestiža.")); save();
}
function rivalUI() {
  const box = $("rivalBox"); if (!box) return;
  const R = S.rival && RIVALS.find(r => r.id === S.rival.id), own = RIVALS.filter(r => S.rivals && S.rivals[r.id] === "buy");
  let h = "";
  if (R) { const c = rivalCost(R);
    h += `<div class="firm rival"><div class="firm-top"><b>${R.ico} ${Tx("Konkurent")}: ${rivalName(R.id)}</b><span class="firm-n">${S.rival.ok}/${R.need}</span></div>` +
      `<small>${Tx("Prodaje jeftinije lampe: firme −30%, stanari −10%.")} ${rivalCond(R)}</small>` +
      `<div class="firm-btns"><button type="button" class="rival-buy${S.money < c ? " cant" : ""}">${Tx("Kupi konkurenta")}<em>${fmtK(c)} $</em></button></div></div>`; }
  if (own.length) h += `<p class="inv-grow">${Tx`Tvoje bivše konkurentske radnje: ${own.map(r => r.ico + " " + rivalName(r.id)).join(", ")} (firme +${Math.round(RIVAL_BUY * 100 * own.length)}%).`}</p>`;
  setH(box, h); box.hidden = !h;
}
if ($("rivalBox")) $("rivalBox").addEventListener("click", e => { if (e.target.closest(".rival-buy")) { rivalBuy(); updateUI(); } });

// ---------- Short events (a match, a city holiday, a concert): about 2 minutes of ×5 money if the quarter is well lit ----------
// From night 3, every 7 to 12 minutes of play. While it runs, residents and businesses pay ×5, but only while at least
// 70% of the quarter is lit; with less light it pays as usual. A business bar that filled during it keeps its ×5 until you collect.
const RUSH = [{id:"match", ico:"⚽"}, {id:"fest", ico:"🎉"}, {id:"concert", ico:"🎸"}];
const RUSH_LEN = 120, RUSH_K = 5, RUSH_LIT = .7, RUSH_FROM = 3;
const rushName = id => ({match:Tx("Utakmica"), fest:Tx("Praznik u gradu"), concert:Tx("Koncert na trgu")})[id];
const rushK = () => rush && S.cover >= RUSH_LIT ? RUSH_K : 1;
let rush = null;   // not saved: an event ends when you leave the game
function rushGot(v, k) { if (rush && k > 1) rush.got += v * (1 - 1 / k); }
function rushTick(dt) {
  if (S.night < RUSH_FROM) return;
  if (rush) { rush.t -= dt; if (rush.t <= 0) { const g = Math.round(rush.got), R = RUSH.find(r => r.id === rush.id); rush = null; recSet(r => { r.rush = (r.rush || 0) + 1; });
      banner(R.ico + " " + ({match:Tx("Utakmica je gotova"), fest:Tx("Praznik u gradu je gotov"), concert:Tx("Koncert je gotov")})[R.id], g > 0 ? Tx`Zaradio si +${fmtK(g)} $ više nego inače.` : Tx("Kvart nije bio dovoljno osvetljen, pa nije bilo dodatne zarade.")); if (g > 0) SFX.win(); } return; }
  if (S.rushT == null) S.rushT = rnd(240, 420);
  S.rushT -= dt; if (S.rushT > 0 || S.gala && S.gala.ok && S.night >= S.gala.at || S.big || S.banner || S.spic || S.dealOffer) return;
  const R = RUSH[Math.random() * RUSH.length | 0]; rush = {id:R.id, t:RUSH_LEN, got:0}; S.rushT = rnd(420, 720); SFX.alarm();
  banner(Tx`${R.ico} ${rushName(R.id)}!`, Tx`Dve minute svi su napolju: stanari i firme plaćaju ×5, ali samo dok je bar ${Math.round(RUSH_LIT * 100)}% kvarta osvetljeno (sad ${Math.floor(S.cover * 100)}%).`);
}
const rushLabel = () => { if (!rush) return ""; const R = RUSH.find(r => r.id === rush.id), t = Math.ceil(rush.t);
  return rushK() > 1 ? Tx`${R.ico} ${rushName(R.id)}: ×5 još ${t} s` : Tx`${R.ico} ${rushName(R.id)}: treba ${Math.round(RUSH_LIT * 100)}% svetla (sad ${Math.floor(S.cover * 100)}%)`; };

// ---------- Orders ("Narudžbine"): customers with a wish and a budget, you pick the lamp and the bulb ----------
// A customer calls with 1–3 wishes, a number of lamps and a budget. Parts are paid from the budget, the rest is your profit.
// Better parts → a better rating → more recommendations → a higher firm level → bigger customers, new parts, more orders at once.
// Offers and work in progress belong to this game (S.nar). The firm level (NAR_KEY) is kept for all quarters, prestige and new games.
const NAR_KEY = "lightThemUp.firma";
const NAR_F = [   // lamps for orders; lv = firm level that unlocks the part, tags = the wishes it satisfies
  {id:"fe", lv:1, cost:20, tags:["warm", "garden"], css:"var(--fen)", name:Tx("Fenjer")},
  {id:"ul", lv:1, cost:25, tags:["cold", "modern", "high"], css:"var(--pro)", name:Tx("Ulična LED")},
  {id:"kl", lv:1, cost:25, tags:["warm", "classic", "high"], css:"var(--sodium)", name:Tx("Klasični stub")},
  {id:"re", lv:1, cost:30, tags:["warm", "classic", "retro"], css:"#e8b86a", name:Tx("Retro ulična")},
  {id:"fl", lv:2, cost:45, tags:["cold", "flood", "high"], css:"#e6f2ff", name:Tx("Reflektor")},
  {id:"ne", lv:3, cost:40, tags:["cold", "deco", "modern"], css:"#ff5fc8", name:Tx("Neonska cev")},
  {id:"gi", lv:4, cost:40, tags:["warm", "deco", "garden", "retro"], css:"#ffd84a", name:Tx("Girlanda")},
  {id:"pa", lv:6, cost:70, tags:["warm", "cold", "modern", "high", "smart"], css:"#7ee0c8", name:Tx("Pametna lampa")},
];
const NAR_B = [   // q = how much a good bulb adds to the rating
  {id:"ob", lv:1, cost:12, q:0, tags:[], name:Tx("Obična")},
  {id:"ja", lv:1, cost:16, q:.4, tags:["bright"], name:Tx("Jaka")},
  {id:"st", lv:1, cost:22, q:.4, tags:["save"], name:Tx("Štedljiva")},
  {id:"led", lv:1, cost:32, q:1, tags:["bright", "save", "long"], name:Tx("LED čip")},
  {id:"so", lv:5, cost:50, q:1, tags:["save", "long", "solar"], name:Tx("Solarna")},
  {id:"la", lv:8, cost:65, q:1, tags:["bright", "long", "show"], name:Tx("Laserska")},
];
const NAR_WISH = {warm:Tx("toplo svetlo"), cold:Tx("hladno, belo svetlo"), garden:Tx("niska lampa za baštu"), high:Tx("visok stub"), classic:Tx("klasičan izgled"), retro:Tx("retro izgled"), modern:Tx("moderan izgled"),
  bright:Tx("jako svetlo"), save:Tx("mala potrošnja"), long:Tx("da dugo traje"), flood:Tx("svetlo kao na terenu"), deco:Tx("ukrasno svetlo"), solar:Tx("da radi na sunce"), smart:Tx("pametno upravljanje"), show:Tx("svetlosni šou")};
const NAR_C = [   // customers; t = the firm level from which they call, w = what they may wish for
  {id:"yard", t:1, ico:"🏡", name:Tx("Komšijino dvorište"), w:["warm", "garden", "save"]},
  {id:"cafe", t:1, ico:"☕", name:Tx("Bašta kafića"), w:["warm", "retro", "garden", "classic"]},
  {id:"bakery", t:1, ico:"🥐", name:Tx("Pekara na uglu"), w:["bright", "warm", "cold", "high"]},
  {id:"school", t:2, ico:"🏫", name:Tx("Školsko dvorište"), w:["high", "bright", "save", "flood"]},
  {id:"court", t:2, ico:"🏀", name:Tx("Teren za basket"), w:["flood", "bright", "long", "cold"]},
  {id:"inn", t:3, ico:"🛎️", name:Tx("Mali hotel"), w:["warm", "classic", "retro", "long", "save"]},
  {id:"market", t:3, ico:"🛍️", name:Tx("Noćna pijaca"), w:["deco", "bright", "save", "cold"]},
  {id:"park", t:4, ico:"🌳", name:Tx("Gradski park"), w:["garden", "warm", "deco", "long"]},
  {id:"clinic", t:4, ico:"🏥", name:Tx("Bolnica"), w:["cold", "modern", "high", "long", "save"]},
  {id:"stadium", t:5, ico:"🏟️", name:Tx("Stadion"), w:["flood", "bright", "long", "high"]},
  {id:"eco", t:5, ico:"🌱", name:Tx("Eko-naselje"), w:["solar", "garden", "warm", "modern"]},
  {id:"bridge", t:6, ico:"🌉", name:Tx("Veliki most"), w:["high", "smart", "long", "bright"]},
  {id:"tech", t:6, ico:"💻", name:Tx("Tehnološki park"), w:["smart", "solar", "modern", "save"]},
  {id:"airport", t:7, ico:"✈️", name:Tx("Aerodrom"), w:["flood", "solar", "cold", "long"]},
  {id:"harbour", t:7, ico:"⚓", name:Tx("Velika luka"), w:["high", "bright", "cold", "smart"]},
  {id:"festival", t:8, ico:"🎆", name:Tx("Festival svetla"), w:["show", "deco", "warm", "modern"]},
  {id:"fun", t:8, ico:"🎡", name:Tx("Zabavni park"), w:["deco", "show", "retro", "bright"]},
  {id:"road", t:9, ico:"🛣️", name:Tx("Autoput"), w:["high", "smart", "solar", "long"]},
  {id:"oldtown", t:9, ico:"🏰", name:Tx("Tvrđava i stari grad"), w:["classic", "warm", "show", "long"]},
  {id:"city", t:10, ico:"🌆", name:Tx("Ceo susedni grad"), w:["smart", "solar", "high", "long", "modern"]},
  {id:"capital", t:10, ico:"👑", name:Tx("Prestonica"), w:["show", "smart", "classic", "high", "bright"]},
];
const NAR_LV = [0, 10, 30, 65, 120, 200, 310, 460, 660, 920], NAR_LV_MORE = 300;   // recommendations needed for level 1, 2, 3 …; after level 10 every 300
const NAR_N = [3, 6, 11, 20, 36, 65, 115, 200, 350, 600];   // lamps in an order, by the customer's level
const NAR_REC = [0, 0, 0, 1, 3, 5], NAR_PAY = [0, .4, .6, .85, 1, 1.1];   // by rating 1..5: recommendations, and the share of the budget that is paid (5★ adds a tip)
const NAR_BOARD = 3, NAR_KEEP = 2, NAR_LOCAL = 3;   // offers waiting at once, nights an offer waits, customers up to this level have a building in your quarter
// In a new game the service van does the orders too: it drives to the customer, and the repairs wait until it is back (or the
// other way round, if the player says "repairs first"). Vans for orders are bought later; from then on they do all the orders.
const NAR_VAN = [{cost:300, lv:2}, {cost:1500, lv:5}, {cost:8000, lv:8}];
const narTime = t => 20 + 10 * t;   // seconds at the customer's
const narCrew = () => Math.max(1, S.nar.vans);   // orders at once
function narVanBuy() {
  const V = NAR_VAN[S.nar.vans]; if (!V || narLv() < V.lv || S.money < V.cost) return false;
  S.money -= V.cost; S.led.buy += V.cost; S.nar.vans++; S.nar.fix = 0; narVans(); SFX.buy();
  msg(S.nar.vans === 1 ? Tx("Kupljen kombi za narudžbine! Servisni kombi sada samo popravlja.") : Tx`Još jedan kombi za narudžbine: ${S.nar.vans} posla odjednom.`); save(); return true;
}
function narVans() {   // the order vans as real vans: they get the free bays from the far end; with the lot full they stand in the garage, out of sight
  const own = vans.filter(v => v.nar), free = 4 - svcN();
  while (own.length < S.nar.vans) { const v = {nar:own.length + 1, path:[], state:"home", job:null, t:0, sharp:true, x:0, y:0}; own.push(v); vans.push(v); }
  own.forEach((v, n) => { v.gar = n >= free; v.home = {x:DEPR.x + 31, y:DEPR.y + (v.gar ? 14 : 35 + (3 - n) * 22)}; v.homeAng = vanGate(v).x < v.home.x ? Math.PI : 0;
    if (v.state === "home") { v.x = v.home.x; v.y = v.home.y; v.ang = v.homeAng; v.al = v.gar ? 0 : 1; } else if (v.state === "return") v.path = vanBack(v); });
}
function narSpot(w) {   // where the van stands while it works: in front of the customer's building, or at the edge of the map for a customer outside the quarter (from there it drives on, out of sight)
  const h = w.h != null && houses[w.h]; if (h && hOn(h)) { const p = {x:h.cx, y:h.cy}, q = MAP ? mproj(p) : onStreet(p); if (q) return {x:q.x, y:q.y}; }
  const by = boundY(), L = MAP ? XS.filter(x => MOK[x.inN]).map(x => MN[x.inN]) : [...VS.map(x => ({x, y:-28})), ...hs().map(y => ({x:-28, y})), ...(S.unlocked ? VS.map(x => ({x, y:by + 28})) : [])];
  const p = L.length ? L[w.id % L.length] : MAP ? mproj({x:W / 2, y:H / 2}) : {x:VS[0], y:-28}; return {x:p.x, y:p.y, far:true};
}
function narVanGo(v) {   // a free van takes the next order, if that is its job now
  const N = S.nar, on = vans.filter(o => o.job && o.job.nar), w = N.work.find(w => w.p < w.t && !on.some(o => o.job.nar === w));
  if (!w || (v.nar ? false : N.vans || on.length || N.fix && jobs.some(j => !j.assigned))) return false;
  const q = narSpot(w); v.job = {nar:w, far:q.far}; v.path = vanRoute(v, q); v.state = "drive"; return true;
}
function narVanTick(v, dt) {
  const j = v.job && v.job.nar && v.job, N = S.nar;
  const hide = j && j.far && v.state === "work" || v.gar && v.state === "home"; v.al = clamp((v.al ?? 1) + (hide ? -dt : dt) * 2, 0, 1);
  if (!j) return;
  if (v.state === "work") { j.nar.p = Math.min(j.nar.t, j.nar.p + dt); if (!j.far && Math.random() < dt * 3) burst(v.x, v.y - 8, "#7ed39a", 2, 45); }
  const swap = !v.nar && (N.vans || N.fix && jobs.some(x => !x.assigned) && !vans.some(o => o !== v && !o.nar && !o.job));   // an order van was bought, or the player wants the repairs first: what is done stays done
  if (j.nar.p >= j.nar.t || !N.work.includes(j.nar) || swap) { v.job = null; if (v.state === "work") v.state = "drive"; v.path = []; }   // the next job, or back to the lot, is chosen right away
}
const narVanOf = w => vans.find(v => v.job && v.job.nar === w);
const narNeed = lv => lv <= NAR_LV.length ? NAR_LV[lv - 1] : NAR_LV[NAR_LV.length - 1] + NAR_LV_MORE * (lv - NAR_LV.length);
const narF = (() => { let d = null; try { d = JSON.parse(localStorage.getItem(NAR_KEY) || "null"); } catch (e) {} const n = k => d && +d[k] > 0 ? Math.floor(+d[k]) : 0; return {rec:n("rec"), done:n("done"), five:n("five"), lic:n("lic")}; })();
const narFSave = () => { try { localStorage.setItem(NAR_KEY, JSON.stringify(narF)); } catch (e) {} };
const narLv = () => { let l = 1; while (narF.rec >= narNeed(l + 1)) l++; return l; };
const narTop = () => Math.min(narLv(), Math.max(1, S.night));   // in a new quarter people hear about you first: the biggest jobs come one level per night
const narC = id => NAR_C.find(c => c.id === id);
const narHas = (f, b, w) => f.tags.includes(w) || b.tags.includes(w);
const narWarmCold = w => w.includes("warm") && w.includes("cold");
function narCalc(o, f, b) {   // what this choice brings: rating, parts, pay, profit, recommendations
  const ok = o.w.filter(w => narHas(f, b, w)).length, st = Math.max(1, Math.min(5, Math.round(1 + 3 * ok / o.w.length + b.q)));
  const parts = o.n * (f.cost + b.cost), pay = Math.round(o.b * NAR_PAY[st]);
  return {st, parts, pay, profit:pay - parts, rec:NAR_REC[st]};
}
function narMake() {   // a new customer; the wishes can always be met with parts you already have
  const top = narTop(), lv = narLv(), r = Math.random(), t = r < .6 ? top : r < .85 ? Math.max(1, top - 1) : 1 + Math.floor(Math.random() * top);
  const N = S.nar, busy = new Set([...N.offers, ...N.work].map(o => o.c));
  let pool = NAR_C.filter(c => c.t === Math.min(t, 10) && !busy.has(c.id)); if (!pool.length) pool = NAR_C.filter(c => c.t <= top && !busy.has(c.id)); if (!pool.length) return null;
  const c = pool[Math.random() * pool.length | 0], F = NAR_F.filter(f => f.lv <= lv), P = NAR_B.filter(b => b.lv <= lv);
  let w = null, best = 0;
  for (let i = 0; i < 40 && !best; i++) {
    const k = i > 30 ? 1 : c.t === 1 ? 1 + (Math.random() < .7) : 2 + (Math.random() < .5);
    w = c.w.slice().sort(() => Math.random() - .5).slice(0, k); if (narWarmCold(w)) continue;
    for (const f of F) for (const b of P) if (b.q >= 1 && w.every(x => narHas(f, b, x))) best = best ? Math.min(best, f.cost + b.cost) : f.cost + b.cost;   // the cheapest way to 5★
  }
  if (!best) return null;
  const n = Math.max(2, Math.round(NAR_N[c.t - 1] * rnd(.8, 1.3) * (c.t === 10 ? 1.12 ** Math.max(0, lv - 10) : 1)));
  return {id:N.id++, c:c.id, w, n, b:Math.round(n * best * rnd(1.2, 1.45) / 5) * 5, until:S.night + NAR_KEEP};
}
const narOpen = () => S.started && !tut && (narF.done > 0 || S.night > 1 || S.t > 40);
let hqNew = 0;   // the building just grew: show it after the "new level" window
let narGap = 0, narNews = null;   // narNews: the level reached, shown in a window as soon as nothing else is open
function narTick(dt) {
  if (!narOpen()) return; const N = S.nar;
  narGap -= dt;
  if (narGap <= 0) { const w = N.work.find(w => w.p >= w.t); if (w) { narDone(w); narGap = 3; } }
  const n0 = N.offers.length; N.offers = N.offers.filter(o => o.until >= S.night || narSel && narSel.o === o.id); if (N.offers.length < n0) N.t = Math.min(N.t, 10);
  if (N.offers.length >= NAR_BOARD) return;
  N.t -= dt; if (N.t > 0) return;
  N.t = N.offers.length ? rnd(45, 75) : rnd(15, 25);
  const o = narMake(); if (!o) return;
  N.offers.push(o); N.fresh = 1; const c = narC(o.c);
  if (!onceTip("nar", Tx("📋 Prva mušterija!"), Tx`${c.name} traži svetlo i daje ${o.b} $. Dodirni „Narudžbine“ dole levo na mapi.`) && S.msgT <= 0) msg(Tx`Nova narudžbina: ${c.name}, ${fmtK(o.b)} $.`);
}
function narAway(sec) {   // the crew keeps working while you are away, and new customers call
  if (!S.nar || !(sec > 0)) return; let left = sec * narCrew(); for (const w of S.nar.work) { const d = Math.min(w.t - w.p, sec, left); w.p += d; left -= d; } S.nar.t -= sec;
}
function narStart(id, fid, bid) {
  const N = S.nar, i = N.offers.findIndex(o => o.id === id), o = N.offers[i], f = NAR_F.find(f => f.id === fid), b = NAR_B.find(b => b.id === bid), lv = narLv();
  if (!o || !f || !b || f.lv > lv || b.lv > lv || N.work.length >= narCrew()) return false;
  const r = narCalc(o, f, b), c = narC(o.c); if (r.profit < 0) return false;
  N.offers.splice(i, 1);
  N.work.push({id:o.id, c:o.c, n:o.n, f:fid, b:bid, st:r.st, profit:r.profit, p:0, t:narTime(c.t), h:c.t <= NAR_LOCAL && houses.length ? hostPick(null, false) : null});
  SFX.buy(); msg(N.vans ? Tx`Kombi kreće: ${c.name}. Posao traje ${narTime(c.t)} s.` : svcN() > 1 ? Tx`Jedan servisni kombi ide na posao: ${c.name}. Ostali popravljaju.` : Tx`Tvoj kombi ide na posao: ${c.name}. Popravke čekaju dok se ne vrati.`); save(); return true;
}
function narDone(w) {
  const N = S.nar, c = narC(w.c), rec = NAR_REC[w.st]; N.work = N.work.filter(x => x !== w);
  S.money += w.profit; S.led.nar = (S.led.nar || 0) + w.profit;
  narF.done++; if (w.st === 5) { narF.five++; ugInc("five"); } const lv = narRec(rec); recSet(r => { r.nar = narF.done; r.nar5 = narF.five; r.narLv = lv; }); dailyInc("order");
  SFX.coin(); const h = w.h != null && houses[w.h]; if (h) float(h.cx, h.cy - 20, `+${fmtK(w.profit)} $`, "#7ed39a", true);
  banner(`${c.ico} ${c.name}: ${starStr(w.st)}`, (w.st === 5 ? Tx("Oduševljeni su, hvale te svima!") : w.st === 4 ? Tx("Zadovoljni su poslom.") : w.st === 3 ? Tx("Može, ali nije baš ono što su tražili.") : Tx("Nisu zadovoljni, neće te preporučiti.")) + " " + Tx`Zarada +${fmtK(w.profit)} $, preporuke +${rec}.`);
  save();
}
function narRec(rec) {   // recommendations, from an order or a big event; returns the firm level
  const lv0 = narLv(); narF.rec += rec; narFSave(); const lv = narLv(); recSet(r => { r.narLv = lv; });
  if (lv > lv0) { narNews = lv; if (hqOn() && hqAt(lv) > hqAt(lv0)) { hqNew = 1; drawBg(); } }
  return lv;
}
const narUnlocks = lv => {   // everything that opens at this firm level
  const L = NAR_C.filter(c => c.t === lv).map(c => `${c.ico} ${c.name}`);
  for (const f of NAR_F) if (f.lv === lv && lv > 1) L.push("💡 " + Tx`Nova lampa: ${f.name}`);
  for (const b of NAR_B) if (b.lv === lv && lv > 1) L.push("🔆 " + Tx`Nova sijalica: ${b.name}`);
  for (const k of GALA) if (k.lv === lv) L.push("🏟️ " + Tx`Veliki događaj: ${k.name}`);
  { const i = NAR_VAN.findIndex(V => V.lv === lv); if (i >= 0) L.push("🚐 " + (i ? Tx("Možeš da kupiš još jedan kombi za narudžbine") : Tx("Možeš da kupiš kombi za narudžbine"))); }
  if (lv > 1 && hqOn() && hqAt(lv) > hqAt(lv - 1)) L.push("🏢 " + Tx`Tvoja zgrada raste: ${hqNames()[hqAt(lv)]}`);
  if (lv > 10) L.push("📈 " + Tx("Najveći poslovi još 12% veći"));
  return L;
};
// the panel
let narSel = null, narWas = false, narUpWas = false;   // narSel: the offer being put together {o, f, b}
function narShow() { if (!$("orders").hidden) return; narWas = S.paused; S.paused = true; setPauseLabel(); S.nar.fresh = 0; narSel = null; $("orders").hidden = false; $("narBody").scrollTop = 0; narDraw(); SFX.click(); }
function narHide() { narSel = null; $("orders").hidden = true; S.paused = narWas; setPauseLabel(); }
const narStars = n => `<span class="nar-st">${starStr(n)}</span>`;
function narPick(o) {   // choose the lamp and the bulb; everything it brings is shown before you agree
  const lv = narLv(), f = NAR_F.find(x => x.id === narSel.f), b = NAR_B.find(x => x.id === narSel.b), r = narCalc(o, f, b), full = S.nar.work.length >= narCrew();
  const row = (L, k, on) => `<div class="nar-parts">` + L.filter(x => x.lv <= lv + 1).map(x => { const lock = x.lv > lv, hit = o.w.filter(w => x.tags.includes(w)).length;
    return `<button type="button" class="nar-p${x.id === on ? " on" : ""}" data-k="${k}" data-v="${x.id}" aria-pressed="${x.id === on}"${lock ? " disabled" : ""}><b>${lock ? "🔒 " : k === "f" ? `<i style="background:${x.css}"></i>` : ""}${x.name}</b><small>${lock ? Tx`Nivo firme ${x.lv}` : `${x.cost} $` + (hit ? ` · ${"✓".repeat(hit)}` : "")}</small></button>`; }).join("") + `</div>`;
  return `<b class="nar-h">${Tx("Lampa")}</b>${row(NAR_F, "f", f.id)}<b class="nar-h">${Tx("Sijalica")}</b>${row(NAR_B, "b", b.id)}` +
    `<div class="nar-foot"><div class="nar-sum"><div><small>${Tx("Ocena")}</small>${narStars(r.st)}</div><div><small>${Tx("Delovi")}</small><b>−${fmtK(r.parts)} $</b></div><div><small>${Tx("Zarada")}</small><b class="${r.profit >= 0 ? "pos" : "neg"}">${r.profit >= 0 ? "+" : "−"}${fmtK(Math.abs(r.profit))} $</b></div><div><small>${Tx("Preporuke")}</small><b>+${r.rec}</b></div></div>` +
    `<button type="button" class="big nar-go"${full || r.profit < 0 ? " disabled" : ""}>${full ? Tx("Kombi je zauzet") : r.profit < 0 ? Tx("Preskupo, radiš sa gubitkom") : Tx("Kreni na posao")}</button></div>`;
}
function narWhere(w) {
  const v = narVanOf(w); return w.p >= w.t ? Tx("Gotovo") : !v ? Tx("Čeka da se kombi oslobodi") : v.state === "drive" ? Tx("Kombi vozi ka mušteriji") : Tx`Još ${Math.max(1, Math.ceil(w.t - w.p))} s kad se igra nastavi`;
}
function narDraw() {
  const N = S.nar, lv = narLv(), a = narNeed(lv), z = narNeed(lv + 1), k = narCrew(), V = NAR_VAN[N.vans];
  let h = `<div class="gl-gift nar-lv"><span>${Tx`Nivo firme ${lv}`}</span><small>${Tx`Preporuke: ${narF.rec} od ${z}`}</small></div><div class="gl-bar"><em style="width:${Math.round((narF.rec - a) / (z - a) * 100)}%"></em></div>` +
    `<p class="gl-note">${Tx("Mušterija plaća, ti biraš delove. Jeftinije ti ostavlja više novca, a bolje donosi preporuke, pa zovu veći poslovi.")}</p>`;
  if (N.work.length) h += `<b class="nar-h">${Tx`U toku: ${N.work.length} od ${k}`}</b>` + N.work.map(w => { const c = narC(w.c);
    return `<div class="gl-task"><div class="gl-tt"><span>${c.ico} ${c.name}</span><b>+${fmtK(w.profit)} $</b></div><div class="gl-bar"><em style="width:${Math.round(w.p / w.t * 100)}%"></em></div><small>${narWhere(w)}</small></div>`; }).join("");
  if (N.work.length && !N.vans) h += `<div class="nar-b"><button type="button" class="ghost nar-fix">${N.fix ? "📋 " + Tx("Prvo narudžbina") : "🔧 " + Tx("Prvo popravke")}</button></div><p class="gl-note">${N.fix ? Tx("Kombi prvo popravlja lampe, pa se vraća mušteriji. Urađeno ostaje urađeno.") : Tx("Isti kombi vozi i popravke i narudžbine, pa lampe čekaju dok radi kod mušterije.")}</p>`;
  if (V && lv >= V.lv) h += `<button type="button" class="big nar-van"${S.money < V.cost ? " disabled" : ""}>🚐 ${Tx`Kupi kombi za narudžbine · ${V.cost} $`}</button>`;
  else if (!N.vans) h += `<p class="gl-note">🚐 ${Tx`Na nivou firme ${V.lv} možeš da kupiš poseban kombi za narudžbine.`}</p>`;
  h += `<b class="nar-h">${Tx("Mušterije čekaju")}</b>`;
  if (!N.offers.length) h += `<p class="gl-note">${Tx("Trenutno nema novih. Zatvori prozor i igraj, uskoro se neko javlja.")}</p>`;
  for (const o of N.offers) { const c = narC(o.c), on = narSel && narSel.o === o.id, f = on && NAR_F.find(x => x.id === narSel.f), b = on && NAR_B.find(x => x.id === narSel.b), left = o.until - S.night;
    h += `<div class="gl-task nar-o${on ? " on" : ""}" data-o="${o.id}"><div class="gl-tt"><span>${c.ico} <strong>${c.name}</strong></span><b>${fmtK(o.b)} $</b></div>` +
      `<div class="nar-w">${o.w.map(w => { const ok = on && narHas(f, b, w); return `<span class="${on ? ok ? "ok" : "no" : ""}">${on ? ok ? "✓ " : "✗ " : ""}${NAR_WISH[w]}</span>`; }).join("")}</div>` +
      `<small>${Tx`Broj lampi: ${o.n}`} · ${left > 0 ? Tx`čeka još noći: ${left}` : Tx("čeka samo do sledeće noći")}</small>` +
      (on ? narPick(o) : `<div class="nar-b"><button type="button" class="ghost nar-open">${Tx("Izaberi lampu")}</button><button type="button" class="ghost nar-no">${Tx("Odbij")}</button></div>`) + `</div>`; }
  const top = Math.max(10, lv + 1);
  h += galaCard();
  h += `<b class="nar-h">${Tx("Šta otključavaš")}</b>` + (narTop() < Math.min(lv, 10) ? `<p class="gl-note">${Tx("U ovom kvartu te tek upoznaju: veći poslovi stižu iz noći u noć.")}</p>` : "");
  for (let i = Math.min(lv, top); i <= top; i++) h += `<div class="nar-un${i <= lv ? " got" : ""}"><em>${i <= lv ? "✓" : "🔒"} ${i}</em><span>${narUnlocks(i).join("<br>")}</span>${i > lv ? `<small>${narNeed(i)}</small>` : ""}</div>`;
  const y = $("narBody").scrollTop; $("narBody").innerHTML = h; $("narBody").scrollTop = y;
}
function narUI() {   // the button on the map, and the "new level" window
  const b = $("btnNar"); if (!b) return; const on = narOpen(), N = S.nar; b.hidden = !on; document.body.classList.toggle("nar-on", on); if (!on) return;
  const w = N.work[0], n = N.offers.length;
  setH(b, `<span>📋 ${Tx("Narudžbine")}</span>${n ? `<i>${n}</i>` : ""}${w ? `<em style="width:${Math.round(w.p / w.t * 20) * 5}%"></em>` : ""}`); b.classList.toggle("fresh", !!N.fresh && n > 0);
  if (narNews && ov.hidden && !S.paused && !S.banner && [$("dawn"), $("away"), $("deal"), $("genWarn"), $("qDone"), $("goals"), $("orders"), $("gala")].every(e => !e || e.hidden)) {
    const d = $("narUp"); d.querySelector(".dn-t").textContent = Tx`Nivo firme ${narNews}!`; d.querySelector(".dn-notes").innerHTML = narUnlocks(narNews).map(t => `<li>${t}</li>`).join(""); narNews = null;
    narUpWas = S.paused; S.paused = true; setPauseLabel(); d.hidden = false; SFX.win();
  }
}
$("btnNar").onclick = narShow; $("narClose").onclick = narHide;
$("orders").addEventListener("click", e => { if (e.target === $("orders")) narHide(); });
$("narUpOk").onclick = () => { $("narUp").hidden = true; S.paused = narUpWas; setPauseLabel(); if (hqNew) { hqNew = 0; showAt(DEPR.x + 33, DEPR.y + 20); } };
$("narBody").addEventListener("click", e => {
  const b = e.target.closest("button"), box = e.target.closest("[data-o]"); if (!b || b.disabled) return;
  if (b.classList.contains("nar-van")) { narVanBuy(); narDraw(); return; }
  if (b.classList.contains("nar-fix")) { S.nar.fix = S.nar.fix ? 0 : 1; SFX.click(); save(); narDraw(); return; }
  if (!box) return; const id = +box.dataset.o;
  if (b.classList.contains("nar-open")) narSel = {o:id, f:"fe", b:"ob"};
  else if (b.classList.contains("nar-p")) narSel[b.dataset.k] = b.dataset.v;
  else if (b.classList.contains("nar-no")) { S.nar.offers = S.nar.offers.filter(o => o.id !== id); save(); }
  else if (b.classList.contains("nar-go")) { if (narStart(id, narSel.f, narSel.b)) { narHide(); return; } }
  SFX.click(); narDraw();
  if (b.classList.contains("nar-open")) { const c = $("narBody").querySelector(".nar-o.on"); if (c) c.scrollIntoView({block:"start"}); }
});
function drawNar() {   // while the crew works at a customer in your quarter, a sign over the building shows how far they are
  for (const w of S.nar.work) { const h = w.h != null && houses[w.h]; if (h && hOn(h)) signAdd(h.cx, h.cy, `🔧 ${narC(w.c).name.toUpperCase()} ${Math.floor(w.p / w.t * 100)}%`, "rgba(6,28,20,.92)", "#7ed39a", "#d8f5e1", `🔧 ${Math.floor(w.p / w.t * 100)}%`); }
}
function narLoad(d) {   // a save from before orders, or a damaged one, starts with an empty board
  const n = DEFAULTS().nar, o = d && typeof d === "object" ? d : {}, num = v => typeof v === "number" && isFinite(v);
  const good = x => x && narC(x.c) && num(x.id);
  return {...n, id:num(o.id) ? o.id : 1, t:num(o.t) ? o.t : n.t, fresh:o.fresh ? 1 : 0, fix:o.fix ? 1 : 0,
    vans:num(o.vans) ? clamp(Math.floor(o.vans), 0, NAR_VAN.length) : d && S.night >= 4 ? (narLv() >= 3) + (narLv() >= 6) + (narLv() >= 9) : 0,   // before the vans were bought, crews came with the level: an older game keeps them
    offers:(Array.isArray(o.offers) ? o.offers : []).filter(x => good(x) && Array.isArray(x.w) && x.w.length && x.w.every(w => NAR_WISH[w]) && num(x.n) && num(x.b) && num(x.until)),
    work:(Array.isArray(o.work) ? o.work : []).filter(x => good(x) && num(x.p) && x.t > 0 && num(x.profit) && NAR_REC[x.st] != null)};
}

// ---------- Big events ("Veliki događaji"): guests travel through your quarter and need light all the way ----------
// Bought once with a licence (narF.lic, kept for every quarter like the firm level). Then every few nights the city announces an event:
// buses take the guests from the airport or the station (a street at the edge of the map) to a hotel and on to the stadium (another edge).
// You see the route on the map, green where it is lit and pink where it is dark, and you have until that night to light it.
// On the night the buses drive it; every stretch they pass in the dark costs you stars. Nothing in the layout of the quarter changes.
const GALA_COST = 1500, GALA_LV = 3, GALA_GAP = 2;   // price of the licence, firm level that opens it, nights between two events
const GALA = [   // lv = firm level from which it is offered, len = length of the route it looks for
  {id:"match", lv:3, ico:"⚽", buses:2, len:700, pay:500, rec:4, from:"airport", to:"stadium", name:Tx("Utakmica")},
  {id:"show", lv:5, ico:"🎸", buses:3, len:950, pay:1500, rec:6, from:"station", to:"hall", name:Tx("Veliki koncert")},
  {id:"film", lv:7, ico:"🎬", buses:4, len:1200, pay:4500, rec:9, from:"airport", to:"palace", name:Tx("Filmski festival")},
  {id:"final", lv:9, ico:"🏆", buses:5, len:1500, pay:12000, rec:14, from:"airport", to:"stadium", name:Tx("Finale prvenstva")},
];
const GALA_STOP = {airport:["✈️", Tx("Aerodrom")], station:["🚉", Tx("Stanica")], hotel:["🏨", Tx("Hotel")], stadium:["🏟️", Tx("Stadion")], hall:["🎤", Tx("Koncertna hala")], palace:["🎞️", Tx("Festivalska palata")]};
const GALA_PAY = [0, 0, .3, .6, 1, 1.25], GALA_REC = [0, 0, 0, .5, 1, 1.5], GALA_REP = [0, -4, -2, 0, 2, 4];   // by stars 1..5
const GALA_BUS = ["#d8433b", "#2f6fd6", "#e6b422", "#2e9e5b", "#8e5cd6"];
const galaK = g => GALA.find(k => k.id === g.k);
const galaStars = v => { const p = Math.round(v * 100) / 100; return p >= .97 ? 5 : p >= .88 ? 4 : p >= .75 ? 3 : p >= .55 ? 2 : 1; };
const galaLitAt = (x, y) => litAt(x, y, LIGHT_K, true) || S.phase === "night" && litAt(x, y, LIGHT_K, false);   // a sensor lamp wakes up for a bus; a reflector or the patrol helps too
let galaMap = null, galaParty = null, galaLine = "";   // galaMap: the route cut into short pieces, lit or not (refreshed a few times a second)
const onWay = (a, b) => { if (!MAP) return Math.abs(a[0] - b[0]) < 1 || Math.abs(a[1] - b[1]) < 1; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 30 || onRoad(x, y, 4) && onRoad((a[0] + x) / 2, (a[1] + y) / 2, 4) && onRoad((b[0] + x) / 2, (b[1] + y) / 2, 4); };
function galaRoute(want) {   // edge of the map → a street by the hotel → another edge
  const by = boundY(), ends = MAP ? XS.filter(x => MOK[x.inN]).map(x => ({x:x.x, y:x.y, out:x.out, in:MN[x.inN]})) :   // in = the first crossing inside: the piece from the edge to it is not in the vans' network
    [...VS.flatMap(x => [{x, y:0, out:{x, y:-28}}, ...(S.unlocked ? [{x, y:by, out:{x, y:by + 28}}] : [])]), ...hs().flatMap(y => [{x:0, y, out:{x:-28, y}}, {x:W, y, out:{x:W + 28, y}}])];
  const pool = houses.filter(h => hOn(h) && !h.fac); if (ends.length < 2 || !pool.length) return null;
  let best = null;
  for (let n = MAP ? 14 : 60; n--;) {
    const A = ends[Math.random() * ends.length | 0], C = ends[Math.random() * ends.length | 0], own = S.deals && S.deals.hotel != null && houses[S.deals.hotel], h = own || pool[Math.random() * pool.length | 0];
    if (A === C) continue; const m = MAP ? mproj({x:h.cx, y:h.cy}) : onStreet({x:h.cx, y:h.cy}); if (!m) continue; const M = {x:m.x, y:m.y};
    const pts = [[A.x, A.y]], add = L => { for (const p of L) { const q = pts[pts.length - 1]; if (Math.hypot(p.x - q[0], p.y - q[1]) > 1) pts.push([Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]); } };
    if (A.in) add([A.in]); add(route(A.in || A, M)); const hi = pts.length - 1; add(route(M, C.in || C)); add([C]); if (hi < 1 || pts.length - 1 <= hi) continue;
    if (pts.some((q, i) => i && !onWay(q, pts[i - 1]))) continue;   // no way through: never over grass or houses
    const P = galaCut(pts), seen = new Set(P.map(p => Math.round(p.x / 24) + ":" + Math.round(p.y / 24))), len = P.length * 12;
    const bad = Math.abs(len - want) / want + 2.5 * Math.max(0, 1 - seen.size / (len / 24)) + (Math.hypot(A.x - C.x, A.y - C.y) < 200 ? 1 : 0) + (Math.hypot(m.x - h.cx, m.y - h.cy) > 70 ? 1 : 0);
    if (!best || bad < best.bad) best = {bad, pts, hi, h:h.id, a:[A.out.x, A.out.y], c:[C.out.x, C.out.y]};
  }
  return best;
}
function galaCut(pts) {   // a point every 12 units along the route
  const out = []; let left = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1; let t = left; for (; t < l; t += 12) out.push({x:ax + (bx - ax) * t / l, y:ay + (by - ay) * t / l}); left = t - l; }
  return out;
}
function galaCheck(force) {   // which parts of the route are lit now
  const g = S.gala; if (!g) return galaMap = null; const now = performance.now();
  if (galaMap && galaMap.g === g && !force && now - galaMap.t0 < 300) return galaMap;
  const P = galaMap && galaMap.g === g ? galaMap.P : galaCut(g.pts); let n = 0, runs = 0, cur = [], top = [];
  for (const p of P) { p.l = galaLitAt(p.x, p.y); if (p.l) { n++; cur = []; } else { if (!cur.length) runs++; cur.push(p); if (cur.length > top.length) top = cur; } }
  return galaMap = {g, P, t0:now, pct:P.length ? n / P.length : 0, runs, mid:top.length ? top[top.length >> 1] : null};
}
const galaPct = v => v >= 1 ? 100 : Math.min(99, Math.round(v * 100));
function galaMake() {
  const top = narTop(), can = GALA.filter(k => k.lv <= top); if (!can.length) return false;
  const K = Math.random() < .6 ? can[can.length - 1] : can[Math.random() * can.length | 0], r = galaRoute(K.len); if (!r) return false;
  let at = S.night + (S.phase === "night" ? 1 : 2); if (at % 5 === 0) at++;   // never on a Big Night
  S.gala = {k:K.id, at, pay:Math.round(Math.max(K.pay, 1.5 * (S.lastPay || 0)) / 50) * 50, pts:r.pts, hi:r.hi, h:r.h, a:r.a, c:r.c, ok:0, guard:0, run:0, t:0, sent:0, came:0, L:0, G:0};
  if (S.nextEv && at === S.night + 1) S.nextEv = ""; galaMap = null; SFX.coin(); save(); return true;
}
const galaTime = g => { const se = SEASON(), n = g.at - S.night - 1; return Math.max(0, S.phaseT + (S.phase === "night" ? se.day : 0) + n * (se.night + se.day)); };   // seconds until that night falls
function galaTick(dt) {   // part of step(): stands still when the game does
  if (galaParty) { const p = galaParty; p.t -= dt; p.n -= dt; if (p.n <= 0) { p.n = .35; burst(p.x + rnd(-45, 45), p.y + rnd(-45, 45), GALA_BUS[Math.random() * 5 | 0], 26, 130); } if (p.t <= 0) galaParty = null; }
  const g = S.gala;
  if (!g) { if (narF.lic && S.started && !tut && S.night >= (S.galaCd || 0) && (S.phase === "day" || S.phaseT > 30) && !galaMake()) S.galaCd = S.night + 1; return; }
  if (S.phase !== "night" || S.night < g.at) return;
  if (!g.ok) { S.gala = null; S.galaCd = S.night + GALA_GAP; return; }   // never answered
  if (!g.t) S.boAt = S.outAt = -1;   // no random blackout or hiccup on the guests' night: the stars depend on the player (a saboteur can still come)
  const K = galaK(g); g.t += dt; if (g.t < 7) return;
  if (!g.run) { g.run = 1; SFX.alarm();
    banner(`${K.ico} ${K.name}!`, g.guard || S.gang.gone ? Tx("Autobusi sa gostima kreću. Neka im svetli ceo put!") : Tx("Autobusi sa gostima kreću, a huligani gađaju lampe uz rutu. Čuvaj svetlo!"));
    if (!g.guard && !S.gang.gone) for (let i = 0; i <= GALA.indexOf(K); i++) { const h = spawnHood(false); if (h) h.gala = 1; } }
  if (g.sent < K.buses && g.t >= 7 + g.sent * 4.5) {
    const path = [...g.pts.map(([x, y]) => ({x, y})), {x:g.c[0], y:g.c[1]}];
    const c = {type:"bus", gala:g, col:GALA_BUS[g.sent % 5], sp:78, honked:new Set(), lit:0, n:0, path, i:0, bx:g.a[0], by:g.a[1], ang:0, lane:LANE_()}; movePath(c, 0); traffic.push(c); g.sent++;
  }
  for (const c of traffic) if (c.gala === g && !c.fin) {
    const d = c.px == null ? 0 : Math.hypot(c.bx - c.px, c.by - c.py); c.px = c.bx; c.py = c.by; c.hold = Math.max(0, (c.hold || 0) - dt);
    if (c.i < 1) continue;
    if (c.i >= g.pts.length) { c.fin = 1; g.came++; float(c.x, c.y - 16, Tx("Gosti su stigli!"), "#7ed39a", true); SFX.coin(); continue; }
    const l = galaLitAt(c.bx, c.by); g.L += d; if (l) { g.G += d; c.dk = 0; } else { const was = c.dk || 0; c.dk = was + d; if (was < 14 && c.dk >= 14) { float(c.x, c.y - 16, Tx("Mrak! 😟"), "#ff8ad0", true); SFX.err(); } }
    if (c.i > g.hi && !c.hot) { c.hot = 1; c.hold = 1.6; float(c.x, c.y - 16, "🏨 👋", "#ffe9a8", true); }
  }
  if (g.came >= K.buses) galaEnd(g.L ? g.G / g.L : 0);
}
function galaEnd(p) {
  const g = S.gala, K = galaK(g), st = galaStars(p), pay = Math.round(g.pay * GALA_PAY[st]), rec = Math.round(K.rec * GALA_REC[st]);
  S.gala = null; galaMap = null; S.galaCd = S.night + GALA_GAP; S.money += pay; S.led.bounty += pay; S.rep = Math.max(0, Math.min(100, S.rep + GALA_REP[st])); narRec(rec);
  recSet(r => { r.gala = (r.gala || 0) + 1; if (st === 5) r.gala5 = (r.gala5 || 0) + 1; });
  galaLine = Tx`${K.ico} ${K.name}: ${starStr(st)}, gosti su imali svetlo na ${galaPct(p)}% puta. Nagrada +${fmtK(pay)} $, preporuke +${rec}.`;
  galaRes = {t:`${K.ico} ${K.name}: ${starStr(st)}`, s:(st === 5 ? Tx("Savršeno, ceo grad priča o tebi!") : st === 4 ? Tx("Gosti su zadovoljni.") : st === 3 ? Tx("Prošlo je, ali bilo je mraka na putu.") : Tx("Gosti su išli kroz mrak, grad je ljut.")) + " " + Tx`Svetlo na ${galaPct(p)}% puta. Nagrada +${fmtK(pay)} $, preporuke +${rec}.`, at:performance.now() + (st >= 4 ? 2200 : 600)};   // shown in its own window, after a moment of fireworks
  if (st >= 4) { SFX.win(); const e = g.pts[g.pts.length - 1], q = g.pts[g.pts.length - 2], l = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1, k = Math.min(60, l) / l; galaParty = {x:e[0] + (q[0] - e[0]) * k, y:e[1] + (q[1] - e[1]) * k, t:7, n:0}; } else SFX.fail();
  save();
}
function galaDawn() {   // at dawn, before the next night's surprise is picked: a line for the report
  const g = S.gala; if (g && S.night >= g.at) { if (g.ok) { const L = g.L > 150; galaEnd(L ? g.G / g.L : galaCheck(true).pct); } else { S.gala = null; S.galaCd = S.night + GALA_GAP; } }   // the night was too short for all the buses: what they have seen counts
  const n = S.gala, l = galaLine; galaLine = "";
  return n && n.ok && n.at === S.night + 1 ? Tx`Sledeće noći: ${galaK(n).name}! Ruta svetli ${galaPct(galaCheck(true).pct)}%.` : l;
}
function galaLoad(d) {   // a damaged or half-played event: the night starts over for it, or it is dropped
  const num = v => typeof v === "number" && isFinite(v), pt = p => Array.isArray(p) && num(p[0]) && num(p[1]);
  if (!d || typeof d !== "object" || !GALA.some(k => k.id === d.k) || !num(d.at) || !num(d.pay) || !Array.isArray(d.pts) || d.pts.length < 3 || !d.pts.every(pt) || !pt(d.a) || !pt(d.c) || !houses[d.h] || !(d.hi > 0 && d.hi < d.pts.length - 1)) return null;
  return {...d, run:0, t:0, sent:0, came:0, L:0, G:0};
}
// on the map
function drawGala() {
  const g = S.gala; if (!g || !g.ok) return; const M = galaCheck(), k = Math.max(1, 1 / pxPerU()), pu = .65 + .35 * Math.sin(performance.now() / 260), P = M.P;
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const l of [true, false]) { ctx.strokeStyle = l ? "rgba(126,235,164,.75)" : `rgba(255,110,200,${pu})`; ctx.lineWidth = (l ? 3 : 4.5) * k; ctx.setLineDash(l ? [] : [2, 8 * k]); ctx.beginPath();
    for (let i = 1; i < P.length; i++) if (P[i].l === l) { ctx.moveTo(P[i - 1].x, P[i - 1].y); ctx.lineTo(P[i].x, P[i].y); } ctx.stroke(); }
  ctx.setLineDash([]); ctx.lineWidth = 2.5 * k; for (const p of [g.pts[0], g.pts[g.hi], g.pts[g.pts.length - 1]]) { ctx.fillStyle = "rgba(8,10,20,.85)"; ctx.strokeStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(p[0], p[1], 7 * k, 0, 6.29); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawGalaSigns() {
  const g = S.gala; if (!g || !g.ok) return; const K = galaK(g), n = g.pts.length, put = (s, x, y) => signAdd(x, y, `${GALA_STOP[s][0]} ${GALA_STOP[s][1].toUpperCase()}`, "rgba(34,8,30,.94)", "#ff8ad0", "#ffe3f4");
  const inn = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(34, l) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };   // a little inside, so the name is not cut off
  put(K.from, ...inn(g.pts[0], g.pts[1])); put(K.to, ...inn(g.pts[n - 1], g.pts[n - 2])); if (!(S.deals && S.deals.hotel === g.h)) put("hotel", houses[g.h].cx, houses[g.h].cy);
}
// the window, the button on the map and the licence in "Narudžbine"
let galaWas = false, galaRes = null;   // galaRes: the result of the last event, waiting to be shown
const galaGuardCost = g => Math.max(50, Math.round(g.pay * .15 / 10) * 10);
function galaShow() {
  const g = S.gala, el = $("gala"); if (!g || !el) return; const K = galaK(g), M = galaCheck(true), s = k => `${GALA_STOP[k][0]} ${GALA_STOP[k][1]}`, live = S.phase === "night" && S.night >= g.at;
  el.querySelector(".dn-t").textContent = `${K.ico} ${K.name}`;
  el.querySelector(".gw-sub").textContent = g.ok ? Tx`Ruta svetli ${galaPct(M.pct)}%` + (M.runs ? " · " + Tx`mračnih delova: ${M.runs}` : "") : Tx("Grad te zove: stižu gosti! Neka im svetli ceo put kroz tvoj kvart.");
  el.querySelector(".dn-notes").innerHTML = [`<b>${Tx("Ruta:")}</b> ${s(K.from)} → ${s("hotel")} → ${s(K.to)}`,
    live ? Tx("Autobusi su na putu!") : Tx`<b>Počinje:</b> noć ${g.at}, za ${fmtT(galaTime(g))}.`,
    g.ok ? "" : Tx`<b>Sada svetli:</b> ${galaPct(M.pct)}% rute. Mračni delovi su na mapi rozi.`,
    Tx`<b>Nagrada:</b> do ${fmtK(Math.round(g.pay * GALA_PAY[5]))} $ i ${Math.round(K.rec * GALA_REC[5])} preporuka. Kroz mrak gubiš zvezdice i ugled.`,
    S.gang.gone ? "" : g.guard ? Tx("Redari čuvaju lampe uz rutu.") : Tx("Te noći huligani gađaju lampe uz rutu. Redari ih drže podalje.")].filter(Boolean).map(t => `<li>${t}</li>`).join("");
  $("galaYes").textContent = !g.ok ? Tx("Prihvati") : M.mid ? Tx("Pokaži gde je mrak") : Tx("U redu");
  $("galaNo").hidden = g.ok && !M.mid; $("galaNo").textContent = g.ok ? Tx("Zatvori") : Tx("Ne ovaj put");
  const c = galaGuardCost(g), b = $("galaGuard"); b.hidden = !g.ok || !!g.guard || S.gang.gone || live; b.textContent = Tx`Redari ${fmtK(c)} $`.replace(/ \$$/, "\u00a0$"); b.disabled = S.money < c;
  if (el.hidden) { galaWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false; SFX.coin(); }
}
function galaResShow() {
  const el = $("gala"); el.querySelector(".dn-t").textContent = galaRes.t; el.querySelector(".gw-sub").textContent = galaRes.s; el.querySelector(".dn-notes").innerHTML = "";
  $("galaYes").textContent = Tx("U redu"); $("galaNo").hidden = $("galaGuard").hidden = true; galaRes = null; galaSeen = true;
  galaWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false;
}
let galaSeen = false;   // the window shows a result, not the event itself
function galaHide() { $("gala").hidden = true; S.paused = galaWas; setPauseLabel(); }
$("galaYes").onclick = () => { const g = S.gala, res = galaSeen; galaSeen = false; galaHide(); if (!g || res) return;
  if (!g.ok) { g.ok = 1; $("zFit").click(); galaCam = {P:galaCheck(true).P, t0:performance.now()}; banner(Tx`Dogovoreno: ${galaK(g).name}`, Tx("Osvetli rozi deo puta pre nego što gosti krenu.")); save(); return; }
  const m = galaCheck(true).mid; if (m) showAt(m.x, m.y); };
$("galaNo").onclick = () => { const g = S.gala; galaHide(); if (g && !g.ok) { S.gala = null; S.galaCd = S.night + GALA_GAP; msg(Tx("Odbio si događaj. Grad se javlja opet za koju noć.")); save(); } };
$("galaGuard").onclick = () => { const g = S.gala, c = g && galaGuardCost(g); if (!g || g.guard || S.money < c) return; S.money -= c; S.led.buy += c; g.guard = 1; SFX.buy(); save(); galaShow(); };
$("btnGala").onclick = () => { const g = S.gala; if (g && g.run) { galaCam = {bus:1}; msg(Tx("Kamera prati autobus. Dodirni mapu da je zaustaviš.")); SFX.click(); } else galaShow(); };
let galaCam = null;   // the camera drives along the new route once, or follows a bus; a touch on the map stops it (a phone cannot show the whole route at once)
for (const e of ["pointerdown", "wheel"]) $("stage").addEventListener(e, () => { galaCam = null; }, {capture:true, passive:true});
function galaCamMove() {
  const c = galaCam, g = S.gala; if (!c) return; if (!g || S.paused && !c.P) { galaCam = null; return; }
  let p = null; const now = performance.now();
  if (c.P) { const k = (now - c.t0 - 700) / 4200; if (k > 1.1) { galaCam = null; return; } p = c.P[Math.round(clamp(k, 0, 1) * (c.P.length - 1))]; }
  else p = traffic.find(o => o.gala === g && !o.fin); if (!p) return;
  const q = proj(p.x, p.y); if (c.x == null) { c.x = q.x; c.y = q.y; } c.x += (q.x - c.x) * .12; c.y += (q.y - c.y) * .12;
  const z = Math.max(VZ, zMin()); setView(z, c.x - pbox().w / z / 2, c.y - VSH() / z / 2);
}
function galaUI() {
  const b = $("btnGala"), g = S.gala, on = !!(g && g.ok && S.started && !tut); b.hidden = !on; document.body.classList.toggle("gala-on", on);
  if (on) { const p = galaPct(galaCheck().pct); setH(b, `<span>${galaK(g).ico} ${p}%</span><i class="${p >= 97 ? "ok" : ""}">${S.phase === "night" && S.night >= g.at ? Tx("Sada!") : fmtT(galaTime(g))}</i>`); }
  if (!S.started || tut || !ov.hidden || S.paused || S.banner && !galaRes || ["dawn", "away", "deal", "genWarn", "qDone", "goals", "orders", "narUp", "gala"].some(k => $(k) && !$(k).hidden)) return;
  if (galaRes) { if (performance.now() > galaRes.at) galaResShow(); return; }
  if (g && !g.ok) galaShow();
  else if (!narF.lic && narLv() >= GALA_LV && S.money >= GALA_COST) onceTip("galaLic", Tx("🏟️ Veliki događaji"), Tx("Firma je dovoljno poznata za utakmice i koncerte. Dozvolu kupuješ u „Narudžbine“."));
}
function galaCard() {   // in the orders window
  const lv = narLv(), g = S.gala; let t, b = "";
  if (narF.lic) { t = !g ? Tx("Imaš dozvolu. Grad se javlja čim bude novi događaj.") : g.ok ? Tx`${galaK(g).name}: noć ${g.at}, ruta svetli ${galaPct(galaCheck(true).pct)}%.` : Tx`${galaK(g).name}: poziv te čeka na mapi.`; }
  else { t = Tx("Osvetli put gostima od aerodroma do hotela i stadiona. Velika nagrada i mnogo preporuka. Dozvola važi zauvek, u svim kvartovima.");
    b = `<button type="button" class="ghost gala-buy"${lv < GALA_LV || S.money < GALA_COST ? " disabled" : ""}>${lv < GALA_LV ? "🔒 " + Tx`Nivo firme ${GALA_LV}` : Tx`Kupi dozvolu: ${GALA_COST} $`}</button>`; }
  return `<b class="nar-h">${Tx("🏟️ Veliki događaji")}</b><div class="gl-task gala-card"><small>${t}</small>${b}</div>`;
}
$("narBody").addEventListener("click", e => { const b = e.target.closest(".gala-buy"); if (!b || b.disabled || narF.lic || S.money < GALA_COST || narLv() < GALA_LV) return;
  S.money -= GALA_COST; S.led.buy += GALA_COST; narF.lic = 1; narFSave(); S.galaCd = 0; SFX.buy(); save(); narHide(); msg(Tx("Dozvola je tvoja! Grad uskoro javlja prvi događaj.")); });

// ---------- The company building: the service garage grows with the firm level (Narudžbine) ----------
// It only grows upward: the lot, the bays and the gate stay as they are, so it can never reach a street or a park.
// HQ.inv: also in the main invented quarter (Borko agreed on 2026-12-30).
const HQ = {inv:true};
const HQ_ST = [   // lv = firm level, h = height of the garage part, up = floors above it, col = walls
  {lv:1, h:14, up:0, col:"#5d6a7a"}, {lv:2, h:15, up:0, col:"#b5733a"}, {lv:3, h:15, up:1, col:"#b5733a"}, {lv:5, h:15, up:3, col:"#a8845c"},
  {lv:7, h:16, up:5, col:"#5f7f9c"}, {lv:9, h:16, up:7, col:"#4f7396"}, {lv:10, h:16, up:9, col:"#3f6790"}];
const HQ_FL = 6.5;   // height of one floor
const hqNames = () => [Tx("Garaža"), Tx("Radionica"), Tx("Servisni centar"), Tx("Kancelarije"), Tx("Poslovna zgrada"), Tx("Visoka zgrada"), Tx("Centrala firme")];
const hqAt = lv => HQ_ST.reduce((a, s, i) => lv >= s.lv ? i : a, 0);
const hqOn = () => !!MAP || HQ.inv;
const hqStage = () => hqOn() ? hqAt(narLv()) : 0;
function drawHQ(c, lit) {   // in the coordinates of the invented quarter's lot; lit = only what shines at night
  const i = hqStage(), T = HQ_ST[i], k = ISO ? 1.5 : 1, X0 = 548, Y0 = 104, w = 66, h = 20, Y1 = Y0 + h, z = T.h * k, o = up(z);
  const wall = (x0, x1, y, b, t0, t1) => { const p = up(b + t0), q = up(b + t1); c.beginPath(); c.moveTo(x0 + p.x, y + p.y); c.lineTo(x1 + p.x, y + p.y); c.lineTo(x1 + q.x, y + q.y); c.lineTo(x0 + q.x, y + q.y); c.closePath(); c.fill(); };
  const side = (x, y0, y1, b, t0, t1) => { const p = up(b + t0), q = up(b + t1); c.beginPath(); c.moveTo(x + p.x, y0 + p.y); c.lineTo(x + p.x, y1 + p.y); c.lineTo(x + q.x, y1 + q.y); c.lineTo(x + q.x, y0 + q.y); c.closePath(); c.fill(); };
  if (!lit) {
    box3(c, X0, Y0, w, h, z, T.col);
    for (let d = 0; d < 3; d++) { const x0 = 552 + d * 21, x1 = x0 + 16; c.fillStyle = i ? "#e6e9ee" : "#3b4350"; wall(x0, x1, Y1, 0, 0, z * .75);   // roller doors
      c.strokeStyle = i ? "rgba(0,0,0,.18)" : "rgba(0,0,0,.35)"; c.lineWidth = .6; for (let t = .15; t < .75; t += .12) { c.beginPath(); c.moveTo(x0 + o.x * t, Y1 + o.y * t); c.lineTo(x1 + o.x * t, Y1 + o.y * t); c.stroke(); } }
    if (i) { c.fillStyle = "#ffa848"; wall(X0, X0 + w, Y1, 0, z * .82, z * .95); side(X0 + w, Y0, Y1, 0, z * .82, z * .95); }   // the firm's orange stripe
  }
  let top = z, x0 = X0, x1 = X0 + w;
  if (T.up) {   // offices on top of the garage, set back a little
    x0 = X0 + 5; x1 = X0 + w - 5; const y0 = Y0 + 1, y1 = Y1 - 2, H = T.up * HQ_FL * k, glass = i >= 4;
    if (!lit) { c.save(); c.translate(o.x, o.y); box3(c, x0, y0, x1 - x0, y1 - y0, H, T.col); c.restore(); }
    for (let f = 0; f < T.up; f++) { const a = (f + .28) * HQ_FL * k, b = (f + .82) * HQ_FL * k;
      for (let n = 0; n < 7; n++) { const u = x0 + 2.5 + n * 7.4; if (lit) { if ((f * 5 + n * 3) % 7 > 4) continue; c.fillStyle = "rgba(255,214,130,.9)"; } else c.fillStyle = glass ? "rgba(168,208,236,.85)" : "rgba(38,46,60,.85)"; wall(u, u + (glass ? 6.4 : 4.6), y1, z, a, b); }
      for (let n = 0; n < 2; n++) { const v = y0 + 2 + n * 7.5; if (lit) { if ((f * 3 + n) % 4 > 2) continue; c.fillStyle = "rgba(255,200,115,.75)"; } else c.fillStyle = glass ? "rgba(120,160,192,.85)" : "rgba(28,34,46,.85)"; side(x1, v, v + 5.5, z, a, b); } }
    top = z + H;
  }
  const q = up(top), cx = (x0 + x1) / 2, cy = Y0 + 10;
  if (i === HQ_ST.length - 1) {   // the headquarters carries a big lamp on the roof
    const m = up(top + 13 * k), bx = x1 - 7; if (!lit) { c.strokeStyle = "#cfd5df"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx + q.x, cy + q.y); c.lineTo(bx + m.x, cy + m.y); c.stroke(); }
    if (lit) { const g = c.createRadialGradient(bx + m.x, cy + m.y, 0, bx + m.x, cy + m.y, 26); g.addColorStop(0, "rgba(255,214,120,.75)"); g.addColorStop(1, "rgba(255,214,120,0)"); c.fillStyle = g; c.beginPath(); c.arc(bx + m.x, cy + m.y, 26, 0, 6.29); c.fill(); }
    c.fillStyle = lit ? "#fff1c4" : "#ffe2a0"; c.beginPath(); c.arc(bx + m.x, cy + m.y, 3.6, 0, 6.29); c.fill();
  }
  if (!lit || i) { c.fillStyle = lit ? "#ffc46b" : i ? "#fff" : "#cfd5df"; c.font = "700 11px Barlow Condensed, sans-serif"; c.textAlign = "center"; c.fillText(Tx("SERVIS"), cx + q.x, cy + 4 + q.y); }
}
function hqNight() { if (S.phase !== "night" || !hqStage()) return; ctx.save(); ctx.translate(DEPR.x - 548, DEPR.y - 104); drawHQ(ctx, true); ctx.restore(); }
function hqBehind(fn) {   // people and cars passing behind the tower are hidden by it, not drawn over its windows
  const T = HQ_ST[hqStage()]; if (!T.up) { fn(); return; }
  const k = ISO ? 1.5 : 1, a = up(T.h * k), b = up((T.h + T.up * HQ_FL) * k), x0 = DEPR.x + 5, x1 = DEPR.x + 61, y0 = DEPR.y + 1, y1 = DEPR.y + 18;
  ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 9000);
  [[x0 + a.x, y1 + a.y], [x1 + a.x, y1 + a.y], [x1 + a.x, y0 + a.y], [x1 + b.x, y0 + b.y], [x0 + b.x, y0 + b.y], [x0 + b.x, y1 + b.y]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.clip("evenodd"); fn(); ctx.restore();
}
const NAR_CAR = ["#2f9e8f", "#ffa848", "#d9574a"];   // the order vans have their own colours
const inLot = v => v.state === "home" || Math.abs(v.x - DEPR.x - 33) < 50 && v.y > DEPR.y + 20 && v.y < DEPR.y + 124;
const LOT_K = .86;   // parked vans are a bit smaller, so there is a gap between the bays
function lotScale(o, k) {   // vans drawn bigger when zoomed out shrink to the parked size as they come to their bay
  return o && o.home ? LOT_K + (k - LOT_K) * (o.state === "home" ? 0 : clamp((Math.hypot(o.x - o.home.x, o.y - o.home.y) - 10) / 70, 0, 1)) : k;
}
function drawLot() {   // everything standing in the lot, far bays first, so a nearer van covers the one behind it and never the other way round
  const L = vans.filter(inLot).map(v => ({y:v.y, f:() => drawVan(v)}));
  L.sort((a, b) => a.y - b.y).forEach(o => o.f());
}

// ---------- Quarter tasks and the quarter level: always three tasks, the first one aims at whatever holds you back most ----------
// Tasks never run out: a finished one pays and a new one takes its place. Finished tasks + light raise the quarter level (1–5), and
// every level gives something that lasts as long as this quarter does. All of it is under the trophy, nothing new on the map.
const UG_LV = [{n:3, c:.5, pay:150}, {n:8, c:.65, pay:400}, {n:15, c:.8, pay:1000}, {n:25, c:.9, pay:2500}];   // what level 2, 3, 4, 5 needs: tasks done in all, share of the quarter lit
const ugPerk = lv => ["", "", Tx("kablovi za nove lampe 30% jeftiniji"), Tx("mreža daje 10% više struje"), Tx("sijalice traju 25% duže"), Tx("stanari plaćaju 20% više")][lv];
const ugBad = () => slots.filter(s => s.lamp && avail(s) && (s.lamp.state === "broken" || s.lamp.state === "burnt")).length;
const ugUp5 = (v, top) => Math.min(top, Math.ceil(v / 5) * 5);
const ugCapNext = () => S.genLv < 3 ? Math.round(genCap() + GEN_CAP[S.genLv + 1] - GEN_CAP[S.genLv]) : (S.trafo || 0) < TRAFO_COST.length ? genCap() + TRAFO_CAP : 0;
// kind: t = text, r = reward weight, now = progress read from the quarter (otherwise it is counted), make = [target, how much it holds you back] or null
const UG_T = {
  light:{r:1.2, t:n => Tx`Osvetli ${n}% kvarta`, now:() => Math.floor(S.cover * 100), pc:true, make:() => { const c = S.cover * 100, n = ugUp5(c + 10, MAP ? 95 : 100); return n - c >= 3 ? [n, c < 60 ? 3 : 1.5] : null; }},
  cap:  {r:1.6, t:n => Tx`Pojačaj mrežu na ${n} struje`, now:() => genCap(), make:() => { const n = ugCapNext(); return n && S.load > .75 ? [n, 4] : null; }},
  happy:{r:1.3, t:n => Tx`Podigni zadovoljstvo stanara na ${n}%`, now:() => Math.floor(S.sat * 100), pc:true, make:() => { const c = S.sat * 100, n = ugUp5(c + 12, 75); return S.night >= 2 && n - c >= 5 ? [n, c < 45 ? 2.5 : 1] : null; }},
  fix:  {r:1,   t:n => Tx`Popravi ili zameni sijalicu na lampama: ${n}`, make:() => [Math.min(15, 3 + Math.floor(S.night / 2)), ugBad() >= 3 ? 3.5 : .8]},
  clean:{r:1.3, t:n => Tx`Dočekaj zoru bez pokvarene lampe: ${n} puta`, make:() => S.night >= 2 && slots.filter(s => s.lamp).length >= 5 ? [2, 1] : null},
  safe: {r:1.1, t:n => Tx`Noći bez krađe: ${n}`, make:() => S.night >= 2 ? [2, 1] : null},
  scare:{r:1,   t:n => Tx`Oteraj huligane: ${n}`, make:() => S.night >= GANG_N && !S.gang.gone ? [4 + Math.min(8, Math.floor(S.night / 3)), 1] : null, off:() => S.gang.gone},
  thief:{r:1.1, t:n => Tx`Uhvati lopove: ${n}`, make:() => S.night >= 2 ? [2 + Math.min(4, Math.floor(S.night / 5)), 1] : null},
  order:{r:1,   t:n => Tx`Završi narudžbine: ${n}`, make:() => narOpen() ? [2, 1.2] : null},
  five: {r:1.3, t:n => Tx`Završi narudžbine sa 5★: ${n}`, make:() => narOpen() && narF.done >= 2 ? [2, 1] : null},
  pay:  {r:1,   t:n => Tx`Naplati od stanara ${fmtK(n)} $`, make:() => S.lastPay > 20 ? [Math.ceil(S.lastPay * 2.5 / 50) * 50, 1] : null},
  night:{r:.7,  t:n => Tx`Dočekaj zoru: ${n} puta`, make:() => [2, .3]},
};
const ugNow = q => Math.min(q.n, UG_T[q.k].now ? UG_T[q.k].now() : q.p);
function ugMake(skip) {
  const U = S.ug, L = [];
  for (const k in UG_T) { if (k === skip || U.q.some(q => q.k === k)) continue; const m = UG_T[k].make(); if (m) L.push({k, n:m[0], w:m[1]}); }
  if (!L.length) return null; L.sort((a, b) => b.w - a.w);
  const hot = L[0].w >= 2.5 && !U.q.some(q => q.hot); let c = L[0];
  if (!hot) { let r = Math.random() * L.reduce((a, x) => a + x.w, 0); c = L.find(x => (r -= x.w) <= 0) || L[0]; }
  const r = Math.max(40 + 12 * S.night, .18 * (S.lastPay || 0)) * UG_T[c.k].r * (hot ? 1.5 : 1);
  return {k:c.k, n:c.n, p:0, r:Math.round(r / 10) * 10, hot:hot ? 1 : 0};
}
function ugInc(k, amt = 1) { for (const q of S.ug.q) if (q.k === k && !UG_T[k].now) q.p = Math.min(q.n, q.p + amt); }
function ugDawn() {   // called at dawn, before the night's numbers are cleared
  if (!ugBad()) ugInc("clean"); if (!S.nightTheft) ugInc("safe"); ugInc("pay", Math.round(S.led.pay || 0));
}
let ugT = 3;   // the light and power are counted first
function ugTick(dt) {
  ugT -= dt; if (ugT > 0) return; ugT = .5; const U = S.ug;
  U.q = U.q.filter(q => !(UG_T[q.k].off && UG_T[q.k].off()));
  while (U.q.length < 3) { const q = ugMake(U.last); if (!q) break; if (q.hot) U.q.unshift(q); else U.q.push(q); }
  if (S.banner) return;   // one card at a time
  const N = UG_LV[U.lv - 1];
  if (N && U.done >= N.n && S.cover >= N.c) {
    U.lv++; S.money += N.pay; S.led.bounty += N.pay; SFX.win();
    for (let i = 0; i < 5; i++) burst(rnd(.2, .8) * W, rnd(.2, .8) * boundY(), ["#ffd84a", "#7ed39a", "#9cc8ee"][i % 3], 24, 130);
    banner(Tx`Nivo kvarta ${U.lv}!`, Tx`Nagrada +${fmtK(N.pay)} $, a od sada ${ugPerk(U.lv)}.`); ugSeen(); save(); return;
  }
  const i = U.q.findIndex(q => ugNow(q) >= q.n); if (i < 0) return;
  const q = U.q.splice(i, 1)[0]; U.done++; U.last = q.k; S.money += q.r; S.led.bounty += q.r; SFX.win();
  banner(Tx("Zadatak kvarta ispunjen!"), Tx`${UG_T[q.k].t(q.n)} · +${fmtK(q.r)} $.` + (U.done === 1 ? " " + Tx("Novi te već čeka pod dugmetom sa peharom.") : "")); ugSeen(); save();
}
function ugSeen() { const d = dailyGet(); d.seen = false; dailySet(d); goalsDot(); }
function drawUg() {
  const U = S.ug, N = UG_LV[U.lv - 1], c = Math.floor(S.cover * 100);
  const card = q => { const T = UG_T[q.k], v = ugNow(q), u = T.pc ? "%" : "", m = q.hot && T.make(), hot = m && m[1] >= 2.5; return `<div class="gl-task${hot ? " hot" : ""}"><div class="gl-tt"><span>${T.t(q.n)}</span><b>+${fmtK(q.r)} $</b></div><div class="gl-bar"><em style="width:${Math.round(v / q.n * 100)}%"></em></div><small>${fmtK(v)}${u} / ${fmtK(q.n)}${u}${hot ? " · " + Tx("ovo te sada najviše koči, pa vredi više") : ""}</small></div>`; };
  return `<div class="gl-gift"><span>${Tx`Nivo kvarta ${U.lv}`}</span><small>${Tx`od ${UG_LV.length + 1}`}</small></div>` +
    (N ? `<div class="gl-task"><div class="gl-tt"><span>${Tx`Na nivou ${U.lv + 1}: ${ugPerk(U.lv + 1)}`}</span><b>+${fmtK(N.pay)} $</b></div><div class="gl-bar"><em style="width:${Math.round((Math.min(1, U.done / N.n) + Math.min(1, S.cover / N.c)) * 50)}%"></em></div><small>${Tx`Zadaci kvarta ${Math.min(U.done, N.n)} / ${N.n} · svetlo ${c}% / ${Math.round(N.c * 100)}%`}</small></div>`
      : `<p class="gl-note">${Tx("Ovo je najviši nivo kvarta. Zadaci i dalje donose novac.")}</p>`) +
    `<b class="nar-h">${Tx("Zadaci kvarta")}</b>` + U.q.map(card).join("") +
    (U.q.length ? U.sw === S.night ? "" : `<button type="button" class="ghost ug-sw">${Tx("Zameni poslednji zadatak (jednom za noć)")}</button>` : `<p class="gl-note">${Tx("Zadaci stižu čim igra krene.")}</p>`);
}
function ugLoad(d) {
  const o = d && typeof d === "object" ? d : null, num = v => typeof v === "number" && isFinite(v) && v >= 0;
  if (!o) { const done = Math.min(15, Math.floor(S.night * .8)); return {q:[], done, lv:1 + UG_LV.filter(l => done >= l.n).length, sw:0, last:""}; }   // an older game: the nights played count
  return {q:(Array.isArray(o.q) ? o.q : []).filter(q => q && UG_T[q.k] && num(q.n) && q.n > 0 && num(q.p) && num(q.r)).slice(0, 3), done:num(o.done) ? o.done : 0, lv:num(o.lv) ? clamp(Math.floor(o.lv), 1, UG_LV.length + 1) : 1, sw:num(o.sw) ? o.sw : 0, last:String(o.last || "")};
}
$("glBody").addEventListener("click", e => { if (!e.target.closest(".ug-sw")) return; const U = S.ug, o = U.q.pop(); U.sw = S.night; const q = ugMake(o.k); U.q.push(q || o); SFX.click(); save(); goalsDraw(); });

// ---------- Evening peak ("Večernji špic"): everybody cooks and watches TV at once; you may take the bet that the grid holds ----------
// Offered by day, so there is time to get more power. That night the homes take extra power for SPIC.len seconds.
// Holds: good money and reputation. More than SPIC.bad seconds of lamps without power or a blown fuse: a penalty.
const SPIC = {from:3, chance:.35, start:10, len:40, bad:5};
let spicX = 0;
const spicOn = () => !!S.spic && S.phase === "night" && S.night >= S.spic.at && (S.nLen || NIGHT_LEN) - S.phaseT >= SPIC.start;
const spicFree = () => Math.max(0, Math.round(genCap() - planPow()));
function spicTick(dt) {
  const P = S.spic;
  if (!P) {
    if (S.phase !== "day" || S.night < SPIC.from - 1 || S.spicCd >= S.night || S.dealOffer || S.phaseT > SEASON().day * .8) return;
    S.spicCd = S.night;   // one chance a day
    if (S.nextEv || (S.night + 1) % 5 === 0 || S.gala && S.gala.ok && S.gala.at <= S.night + 1 || Math.random() > SPIC.chance) return;
    S.dealOffer = "spic"; return;
  }
  if (S.phase === "day") { if (S.night >= P.at) spicEnd(true); return; }
  S.outAt = S.boAt = -1;   // that night only your own grid can let you down
  if (!spicOn()) return;
  if (!P.on) { P.on = 1; SFX.alarm(); banner(Tx("⚡ Večernji špic!"), Tx`Kuće troše još ${P.x} struje. Izdrži ${SPIC.len} s bez mraka.`); }
  P.t -= dt; if (S.trip > 0 && !S.upsOn || S.overload || S.genHp <= 0) P.bad += dt;
  if (P.bad > SPIC.bad) spicEnd(false); else if (P.t <= 0) spicEnd(true);
}
function spicEnd(ok) {
  const P = S.spic; S.spic = null; S.spicCd = S.night + 1;   // at least a day without it
  if (ok) { S.money += P.pay; S.led.bounty += P.pay; S.rep = Math.min(100, S.rep + 4); SFX.win(); banner(Tx("⚡ Mreža je izdržala!"), Tx`Nagrada +${fmtK(P.pay)} $ i ugled +4.`); }
  else { const pen = Math.min(Math.floor(S.money), P.pen); S.money -= pen; S.led.mis = (S.led.mis || 0) + pen; S.rep = Math.max(0, S.rep - 4); SFX.fail(); banner(Tx("⚡ Mreža je popustila"), Tx`Penal −${fmtK(pen)} $ i ugled −4. Za sledeći špic pripremi više slobodne struje.`); }
  save();
}
const spicDeal = () => { const pay = Math.round(Math.max(150 + 20 * S.night, .5 * (S.lastPay || 0)) / 10) * 10; return {at:S.night + 1, x:Math.max(4, Math.round(genCap() * .25)), pay, pen:Math.round(pay * .4 / 10) * 10, t:SPIC.len, bad:0, on:0}; };
function spicShow() {
  const el = $("deal"), P = spicDeal(), f = spicFree(); if (!el) { S.dealOffer = null; return; }
  el.querySelector(".dn-t").textContent = Tx("⚡ Večernji špic");
  el.querySelector(".gw-sub").textContent = Tx("Večeras svi kuvaju i gledaju utakmicu. Hoćeš da garantuješ da će mreža izdržati?");
  el.querySelector(".dn-notes").innerHTML = [Tx`<b>Uslov:</b> kuće ${SPIC.len} s troše još ${P.x} struje, a lampe ne smeju da ostanu bez nje duže od ${SPIC.bad} s.`,
    f >= P.x ? Tx`<b>Sada imaš:</b> ${f} slobodne struje, dovoljno je.` : Tx`<b>Sada imaš:</b> samo ${f} slobodne struje. Do noći kupi jači generator ili stavi štedljive sijalice.`,
    Tx`<b>Ako izdrži:</b> +${fmtK(P.pay)} $. <b>Ako pukne:</b> penal −${fmtK(P.pen)} $.`].map(t => `<li>${t}</li>`).join("");
  $("dealYes").textContent = Tx("Prihvati");
  dealWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false; SFX.coin();
}
function spicClose(yes) {
  $("deal").hidden = true; S.paused = dealWas; setPauseLabel(); S.dealOffer = null;
  if (yes) { S.spic = spicDeal(); if (S.phase === "night") S.spic.at = S.night + 1; msg(Tx`Dogovoreno. Noćas kuće troše još ${S.spic.x} struje.`); } else msg(Tx("Odbio si špic, ništa ne gubiš."));
  save();
}
const spicLabel = () => spicOn() ? Tx`⚡ Špic još ${Math.ceil(S.spic.t)} s: ${Math.round(S.load * 100)}% struje` : "";
function spicLoad(d) { const num = v => typeof v === "number" && isFinite(v); return d && ["at", "x", "pay", "pen", "t", "bad"].every(k => num(d[k])) ? d : null; }

// ---------- Investor offers: "keep the quarter lit like this and I will open my business here" ----------
// From night 4 an investor sometimes offers a deal (only one at a time). Accept it, then meet the condition for N nights IN A ROW
// before the deadline: a lit sign appears on a building, residents' pay brings a bit more every dawn, and one business earns ×2.
// Fail or decline: the offer lapses and another one comes after a couple of nights.
const DEALS = [
  {id:"cafe", ico:"☕", need:3, pct:.1, firm:"bulbs", ok:() => nightLit() >= 80},
  {id:"shop", ico:"🛒", need:2, pct:.12, firm:"svc", ok:() => !S.dealTh && nightLit() >= 60},
  {id:"factory", ico:"🏭", need:2, pct:.15, firm:"power", zone:"ind", ok:() => S.zInd && S.genLv >= 2 && nightLit() >= 70},
  {id:"hotel", ico:"🏨", need:2, pct:.15, firm:"show", zone:"cen", ok:() => S.zCen && S.rep >= 75 && nightLit() >= 75},
  {id:"mall", ico:"🏬", need:3, pct:.2, firm:"fab", ok:() => S.sat >= .8 && nightLit() >= 85},
];
const DEAL_FROM = 4, DEAL_CHANCE = .4, DEAL_EXTRA = 3;   // first offer from night 4, 40% chance per dawn, deadline = need + 3 nights
const dealName = id => ({cafe:Tx("Kafić „Lampica“"), shop:Tx("Supermarket"), factory:Tx("Fabrika"), hotel:Tx("Hotel"), mall:Tx("Tržni centar")})[id];
const dealWho = id => ({cafe:Tx("Vlasnica kafića"), shop:Tx("Trgovački lanac"), factory:Tx("Industrijalac"), hotel:Tx("Hotelijer"), mall:Tx("Veliki investitor")})[id];
const dealCond = D => ({cafe:Tx`Drži kvart osvetljen iznad 80% (prosek noći) ${D.need} noći zaredom.`, shop:Tx`${D.need} noći zaredom bez ijedne krađe, sa bar 60% svetla.`,
  factory:Tx`Daj mu Industrijsku zonu i struju: treba ti Industrijska zona, generator bar nivo 3 i 70% svetla, ${D.need} noći zaredom.`,
  hotel:Tx`Treba mu Centar sa šetalištem, ugled bar 75 i 75% svetla, ${D.need} noći zaredom.`, mall:Tx`Stanari moraju biti zadovoljni bar 80%, uz 85% svetla, ${D.need} noći zaredom.`})[D.id];
const dealFirmK = id => DEALS.some(D => firmOf(D.firm) === id && S.deals && S.deals[D.id] != null) ? 2 : 1;
const dealPct = () => DEALS.reduce((a, D) => a + (S.deals && S.deals[D.id] != null ? D.pct : 0), 0);
function dealHost(D) {   // the building that gets the sign
  const used = new Set([...(S.ads || []).map(a => a.h), ...(S.nar && S.nar.work || []).map(w => w.h), ...Object.values(S.deals || {}), ...Object.values(S.firmHouse || {}), ...Object.values(S.rivalHouse || {})]), z = D.zone && ZONES2[D.zone];
  const ok = h => hOn(h) && !used.has(h.id) && (!z || inRect(h.cx, h.cy, z.r));
  const pool = houses.filter(ok).sort((a, b) => b.w * b.h - a.w * a.h);
  return (pool[0] || houses.find(h => hOn(h) && !used.has(h.id)) || houses[0]).id;
}
function dealDawn() {   // called at every dawn: progress of the accepted deal, or a new offer
  let line = "";
  const A = S.deal, D = A && DEALS.find(d => d.id === A.id);
  if (D) {
    if (D.ok()) A.ok++; else A.ok = 0;
    if (A.ok >= D.need) {
      S.deals[D.id] = dealHost(D); S.deal = null; S.dealCd = S.night + 2; SFX.win(); recSet(r => { r.deals = Math.max(r.deals || 0, Object.keys(S.deals).length); });
      line = Tx`${D.ico} ${dealName(D.id)} je otvoren! Stanari plaćaju +${Math.round(D.pct * 100)}% preko investitora, a ${firmName(firmOf(D.firm))} zarađuje ×2.`;
      setTimeout(() => banner(Tx`${D.ico} ${dealName(D.id)} je otvoren!`, line), 600);
    } else if (S.night >= A.until) { S.deal = null; S.dealCd = S.night + 2; line = Tx`Investitor je odustao: ${dealName(D.id)} se neće otvoriti. Stiže nova ponuda za koju noć.`; }
    else line = Tx`Investitor (${dealName(D.id)}): ${A.ok} od ${D.need} noći zaredom, rok noć ${A.until}.`;
  } else if (!S.dealOffer && S.night >= DEAL_FROM && S.night >= (S.dealCd || 0) && Math.random() < DEAL_CHANCE) {
    const nx = DEALS.find(d => S.deals[d.id] == null), nc = CC.find(c => !S.cc[c.id] && S.night >= c.from);
    if (nc && (!nx || Math.random() < .5)) { S.dealOffer = "c:" + nc.id; line = Tx`Grad ti nudi ugovor: ${ccName(nc.id)}.`; }
    else if (nx) { S.dealOffer = nx.id; line = Tx`Investitor ti nudi posao: ${dealName(nx.id)}.`; }
  }
  S.dealTh = 0;
  { const c = ccDawn(); if (c) line = (line ? line + " " : "") + c; }
  { const c = rivalDawn(); if (c) line = (line ? line + " " : "") + c; }
  const pct = dealPct(); if (pct && S.led.pay > 0) { const v = Math.round(S.led.pay * pct); S.money += v; S.led.inv += v; line = (line ? line + " " : "") + Tx`Investitori +${v} $.`; }
  return line;
}
let dealWas = false;
function dealShow() {
  if (S.dealOffer === "spic") return spicShow();
  if (String(S.dealOffer).startsWith("c:")) return ccShow();
  const D = DEALS.find(d => d.id === S.dealOffer), el = $("deal"); if (!D || !el) { S.dealOffer = null; return; }
  el.querySelector(".dn-t").textContent = `${D.ico} ${dealWho(D.id)}: ${dealName(D.id)}`;
  el.querySelector(".gw-sub").textContent = Tx`„Ako ispuniš uslov, otvaram ${dealName(D.id)} u tvom kvartu.“`;
  el.querySelector(".dn-notes").innerHTML = [Tx`<b>Uslov:</b> ${dealCond(D)}`, Tx`<b>Rok:</b> ${D.need + DEAL_EXTRA} noći od prihvatanja.`,
    Tx`<b>Nagrada:</b> zgrada na mapi, stanari plaćaju +${Math.round(D.pct * 100)}% svake zore i ${firmName(firmOf(D.firm))} zarađuje ×2 (važi do prestiža).`].map(t => `<li>${t}</li>`).join("");
  $("dealYes").textContent = Tx("Prihvati");
  dealWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false; SFX.coin();
}
function dealClose(yes) {
  if (S.dealOffer === "spic") return spicClose(yes);
  if (String(S.dealOffer).startsWith("c:")) return ccClose(yes);
  const D = DEALS.find(d => d.id === S.dealOffer); $("deal").hidden = true; S.paused = dealWas; setPauseLabel();
  if (D && yes) { S.deal = {id:D.id, ok:0, until:S.night + D.need + DEAL_EXTRA}; banner(Tx`Dogovoreno: ${dealName(D.id)}`, dealCond(D)); }
  else if (D) { S.dealCd = S.night + 2; msg(Tx("Odbio si ponudu. Investitori se javljaju opet za koju noć.")); }
  S.dealOffer = null; save();
}
if ($("dealYes")) { $("dealYes").onclick = () => dealClose(true); $("dealNo").onclick = () => dealClose(false); }
function dealUI() {
  if (S.dealOffer && S.started && !tut && ov.hidden && $("deal") && $("deal").hidden && $("dawn").hidden && $("away").hidden && $("genWarn").hidden && $("orders").hidden && $("narUp").hidden && $("gala").hidden) dealShow();
  const e = $("dealInfo"); if (!e) return;
  const A = S.deal, D = A && DEALS.find(d => d.id === A.id), done = DEALS.filter(d => S.deals[d.id] != null);
  e.textContent = (D ? Tx`Investitor: ${dealName(D.id)} · ${A.ok} od ${D.need} noći zaredom · rok noć ${A.until}. ${dealCond(D)}` : "") +
    (done.length ? (D ? " " : "") + Tx`Otvoreno: ${done.map(d => d.ico + " " + dealName(d.id)).join(", ")} (+${Math.round(dealPct() * 100)}%).` : "");
  e.hidden = !e.textContent;
}
function drawDealsQ() {   // a lit sign on every building an investor opened
  if (!S.deals) return;
  for (const D of DEALS) { const id = S.deals[D.id]; const h = id != null && houses[id]; if (h) signAdd(h.cx, h.cy, `${D.ico} ${dealName(D.id).toUpperCase()}`, "rgba(30,20,6,.9)", "#ffd84a", "#ffe9a8", D.ico); }
}
function drawDeals() {
  if (!S.deals) return;
  for (const D of DEALS) { const id = S.deals[D.id]; const h = id != null && houses[id]; if (!h) continue;
    const t = `${D.ico} ${dealName(D.id).toUpperCase()}`, x = h.cx, y = h.cy - 10; ctx.font = "700 11px Barlow Condensed, sans-serif"; ctx.textAlign = "center"; const tw = ctx.measureText(t).width + 10;
    uprightAt(ctx, x, y, () => { const zf = Math.max(1, 1.05 / pxPerU()); ctx.translate(x, y); ctx.scale(zf, zf); ctx.translate(-x, -y);
      if (S.phase === "night") { ctx.shadowColor = "#ffd84a"; ctx.shadowBlur = 10; }
      ctx.fillStyle = "rgba(30,20,6,.9)"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 11, tw, 15, 4); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = "#ffe9a8"; ctx.fillText(t, x, y); });
  }
}

// ---------- City contracts: the city offers you another district to look after ("lots of gang there") ----------
// Pay the takeover fee once; from then on the district pays every dawn, minus what the gang wrecks that night.
// A stronger crew (levels, each costs ×1.8 more) earns +50% and keeps the gang down. If you also light that invented district
// yourself to 90% (Nivoi, quarters 2 and 3), its contract pays ×2.
const CC = [
  {id:"river", fee:1500, base:220, gang:.45, iz:900, from:5},
  {id:"towers", fee:6000, base:800, gang:.35, iz:901, from:7},
  {id:"harbor", fee:25000, base:3000, gang:.5, from:10},
  {id:"airport", fee:120000, base:13000, gang:.4, from:14},
];
const CC_MAX = 10, CC_GROW = 1.8;
const ccName = id => ({river:Tx("Kvart uz reku"), towers:Tx("Soliteri na bulevaru"), harbor:Tx("Lučki kvart"), airport:Tx("Kvart kod aerodroma")})[id];
const ccGang = (C, lv) => Math.max(.05, C.gang - .06 * (lv - 1));
const ccBonus = C => C.iz && (lvGet().iz || {})[C.iz] ? 2 : 1;
const ccRate = (C, lv) => C.base * (1 + .5 * (lv - 1)) * PRES.mult * ccBonus(C);
const ccUpCost = (C, lv) => Math.round(C.fee * .6 * CC_GROW ** (lv - 1) / 10) * 10;
function ccDawn() {
  let sum = 0, lost = 0;
  for (const C of CC) { const c = S.cc[C.id]; if (!c) continue;
    const full = ccRate(C, c.lv), hit = Math.random() < .8 ? ccGang(C, c.lv) * (.3 + .7 * Math.random()) : 0, got = Math.round(full * (1 - Math.min(.9, hit)));
    c.last = got; c.hit = Math.round(Math.min(.9, hit) * 100); sum += got; lost += full - got; }
  if (!sum) return "";
  S.money += sum; S.led.inv += sum; recSet(r => { r.ccMax = Math.max(r.ccMax || 0, sum); });
  return Tx`Ugovorni kvartovi +${sum} $` + (lost > 1 ? Tx` (banda je upropastila ${Math.round(lost)} $)` : "") + ".";
}
function ccShow() {
  const C = CC.find(c => "c:" + c.id === S.dealOffer), el = $("deal"); if (!C || !el) { S.dealOffer = null; return; }
  el.querySelector(".dn-t").textContent = Tx`🏙️ Grad: ${ccName(C.id)}`;
  el.querySelector(".gw-sub").textContent = Tx("„Tamo je mrak i puno bande. Preuzmi održavanje, a mi plaćamo svake zore.“");
  el.querySelector(".dn-notes").innerHTML = [Tx`<b>Preuzimanje:</b> ${fmtK(C.fee)} $ jednom (ekipa, kombiji, sijalice).`,
    Tx`<b>Zarada:</b> do ${fmtK(Math.round(ccRate(C, 1)))} $ svake zore, manje kad banda nešto upropasti (sad do ${Math.round(C.gang * 100)}%).`,
    Tx`<b>Kasnije:</b> u Prodavnici, pod Firmama, jačaš ekipu: više para i manje bande.` + (C.iz ? " " + Tx("Ako taj kvart sam osvetliš do 90% (Nivoi), ugovor plaća duplo.") : "")].map(t => `<li>${t}</li>`).join("");
  $("dealYes").textContent = Tx`Preuzmi (${fmtK(C.fee)} $)`;
  dealWas = S.paused; S.paused = true; setPauseLabel(); el.hidden = false; SFX.coin();
}
function ccClose(yes) {
  const C = CC.find(c => "c:" + c.id === S.dealOffer);
  if (C && yes && S.money < C.fee) { msg(Tx`Treba ti ${fmtK(C.fee)} $. Ponuda ostaje dok ne odlučiš.`, true); SFX.err(); return; }
  $("deal").hidden = true; S.paused = dealWas; setPauseLabel();
  if (C && yes) { S.money -= C.fee; S.led.buy += C.fee; S.cc[C.id] = {lv:1, last:0, hit:0}; SFX.win(); recSet(r => { r.cc = Math.max(r.cc || 0, Object.keys(S.cc).length); });
    S.dealCd = S.night + 2; banner(Tx`Preuzeo si: ${ccName(C.id)}`, Tx`Od sledeće zore grad plaća do ${fmtK(Math.round(ccRate(C, 1)))} $. Jačaj ekipu u Prodavnici, pod Firmama.`); }
  else if (C) { S.dealCd = S.night + 2; msg(Tx("Odbio si ponudu. Grad će se javiti opet.")); }
  S.dealOffer = null; save();
}
function ccUp(id) {
  const C = CC.find(c => c.id === id), c = S.cc[id]; if (!C || !c || c.lv >= CC_MAX) return;
  const cost = ccUpCost(C, c.lv); if (S.money < cost) { msg(Tx`Treba ti ${fmtK(cost)} $.`, true); SFX.err(); return; }
  S.money -= cost; S.led.buy += cost; c.lv++; SFX.buy(); msg(Tx`${ccName(id)}: ekipa nivo ${c.lv}. Do ${fmtK(Math.round(ccRate(C, c.lv)))} $ po zori, banda do ${Math.round(ccGang(C, c.lv) * 100)}%.`); save();
}
function ccUI() {
  const box = $("ccBox"); if (!box) return;
  const own = CC.filter(C => S.cc[C.id]);
  setH(box, own.map(C => { const c = S.cc[C.id], max = c.lv >= CC_MAX, cost = max ? 0 : ccUpCost(C, c.lv);
    return `<div class="firm cc"><div class="firm-top"><b>🏙️ ${ccName(C.id)}</b><span class="firm-n">${c.lv}★</span></div>` +
      `<small>${Tx`Do ${fmtK(Math.round(ccRate(C, c.lv)))} $ svake zore · banda odnese do ${Math.round(ccGang(C, c.lv) * 100)}%`}${c.last ? " · " + Tx`prošle zore +${fmtK(c.last)} $` : ""}${ccBonus(C) > 1 ? " · ×2" : ""}</small>` +
      `<div class="firm-btns"><button type="button" class="cc-show" data-c="${C.id}">${Tx("Pokaži")}</button>${max ? `<button type="button" disabled>${Tx("Najjača ekipa")}</button>` : `<button type="button" class="cc-up${S.money < cost ? " cant" : ""}" data-c="${C.id}">${Tx("Jača ekipa")}<em>${fmtK(cost)} $</em></button>`}</div></div>`; }).join(""));
  box.hidden = !own.length;
}
if ($("ccBox")) $("ccBox").addEventListener("click", e => { const v = e.target.closest(".cc-show"); if (v) { const p = ccPos(v.dataset.c); showAt(p.x, p.y); return; } const b = e.target.closest(".cc-up"); if (b) { ccUp(b.dataset.c); updateUI(); } });

// ---------- Prestige: when the quarter is done, start it again with a lasting bonus ----------
// Like the angel investors of a real tycoon game: the more you earned in this game, the more prestige stars you get when you start over.
// Stars = √(money earned in this game / PRES_DIV); every star makes residents pay +2% for ever (every map and town). +50 $ per prestige at the start.
// Medals, records, collection, levels and the bank are kept; only this quarter's game starts over.
const PRES_KEY = "lightThemUp.prestige", PRES_K = .02, PRES_DIV = 250;
const presGet = () => { try { const d = JSON.parse(localStorage.getItem(PRES_KEY) || "null"), n = Math.max(0, (d && d.n) | 0); return {n, pts:d && d.pts != null ? Math.max(0, d.pts | 0) : n * 5}; } catch (e) { return {n:0, pts:0}; } };   // old prestiges (+10% each) = 5 stars each
const PRES = {n:0, pts:0, mult:1}; function presLoad() { const d = presGet(); PRES.n = d.n; PRES.pts = d.pts; PRES.mult = 1 + PRES_K * PRES.pts; } presLoad();
const presPct = (pts = PRES.pts) => Math.round(PRES_K * pts * 100);
const presGain = () => Math.floor(Math.sqrt(Math.max(0, S.earn || 0) / PRES_DIV));
const presNextAt = () => (presGain() + 1) ** 2 * PRES_DIV;   // earnings that give one more star
const presReady = () => S.started && !tut && (MAP ? S.goal >= 1 && !S.auto : S.goal >= 3) && presGain() >= 1;
function presDo() {
  if (!presReady()) { msg(MAP ? Tx("Prvo osvetli 90% ulica u ovom kvartu.") : Tx("Prvo osvetli ceo izmišljeni kvart, i stari kvart, do 100%."), true); SFX.err(); return; }
  const n = PRES.n + 1, g = presGain(), pts = PRES.pts + g;
  if (!confirm(Tx`Krenuti ovaj kvart ispočetka? Dobijaš ${g} zvezda prestiža: stanari zauvek plaćaju +${presPct(pts)}% (sad +${presPct()}%), a imaš +${n * 50} $ na početku. Medalje, kolekcija i rekordi ostaju.`)) return;
  try { localStorage.setItem(PRES_KEY, JSON.stringify({n, pts, at:Date.now()})); } catch (e) {}
  presLoad(); recSet(r => { r.pres = Math.max(r.pres || 0, n); r.presPts = Math.max(r.presPts || 0, pts); });
  goalsClose(); clearSave(); saved = null; resetGame(); begin();
  S.money += 50 * n; S.tips.pres = 1; S.tips.gen80 = 0;
  SFX.win(); banner(Tx`Prestiž ${n}!`, Tx`Novi početak: stanari zauvek plaćaju +${presPct()}%, a imaš +${50 * n} $ za start.` + (n === 1 && IZ.some(q => q.style === "sea") ? " " + Tx("Otključan je i novi svet: Grad na moru, pod peharom u Nivoima.") : "")); save();
}
let presHintT = 0;
function presHint(dt) {   // once per game: tell the player that the quarter can be started again with a bonus
  if (S.tips.pres || !presReady() || S.paused) return;
  presHintT += dt; if (presHintT < 8) return;
  S.tips.pres = 1; SFX.win(); banner(Tx("Prestiž je otključan!"), Tx`Kvart je sređen. Pod peharom, u delu Nivoi, možeš da kreneš ispočetka i dobiješ ${presGain()} zvezda prestiža. Što duže igraš pre toga, više zvezda.`); goalsDot(); save();
}

// ---------- City tenders: multi-day goals with a big payout ----------
function newTender() {
  const parkSlots = slots.filter(s => s.zone === "park");
  const opts = [
    {type:"park", text:Tx("Osvetli ceo park fenjerima"), n:parkSlots.length},
    {type:"led", text:Tx("Postavi 6 lampi sa LED čip sijalicom"), n:6},
    {type:"cover", text:Tx("Dve noći završi sa 90% osvetljenog kvarta"), n:2},
    {type:"safe", text:Tx("Dve noći bez ijedne krađe"), n:2},
  ];
  const o2 = opts.filter(o => o.n > 0), t = o2[Math.random() * o2.length | 0];
  const reward = Math.round((300 + 25 * S.night) * (1 + S.rep / 100) * (stars() >= 3 ? 1.15 : 1) / 10) * 10;
  return Object.assign(t, {prog:0, until:S.night + 3, reward, adv:Math.round(reward * .3 / 10) * 10, pen:Math.round(reward * .8 / 10) * 10});
}
function tenderProgress() {
  const T = S.tender; if (!T) return 0;
  if (T.type === "park") return slots.filter(s => s.zone === "park" && s.lamp && s.lamp.state === "ok" && s.lamp.m.f.id === "fe").length;
  if (T.type === "led") return slots.filter(s => s.lamp && s.lamp.state === "ok" && s.lamp.m.b.id === "led").length;
  return T.prog;
}
function tenderText(T) { return T ? Tx`${T.text} (${Math.min(tenderProgress(), T.n)}/${T.n}) do noći ${T.until} · +${T.reward} $${T.pen ? Tx` · penal −${T.pen} $` : ""}` : ""; }
function checkTender() {
  const T = S.tender; if (!T) return;
  if (tenderProgress() >= T.n) {
    S.money += T.reward; S.led.bounty += T.reward; S.rep = Math.min(100, S.rep + 8); S.tender = null; S.tenderCd = 2;
    SFX.win(); banner(Tx("Tender ispunjen!"), Tx`Grad isplaćuje +${T.reward} $. Reputacija firme raste.`);
  }
}

// ---------- Reputation: grows with good nights, falls with thefts and failures ----------
function repStep(cover) {
  let d = 0;
  if (cover > .8) d += 4; else if (cover < .5) d -= 3;
  d += S.nightTheft ? -2 * S.nightTheft : 2;
  if (S.mission) d += S.mission.done ? 3 : S.mission.fail ? -4 : 0;
  S.rep = Math.max(0, Math.min(100, S.rep + d)); S.nightTheft = 0;
  return d;
}
const repDiscount = () => S.rep / 500;   // up to 20% cheaper power

// ---------- Night missions: one goal per night, big reward, penalty on failure ----------
// share of the placed lamps that shine right now (null = no lamps yet), and the average over this night in %
function litShare() { let n = 0, l = 0; for (const s of slots) if (s.lamp && avail(s)) { n++; if (isLit(s)) l++; } return n ? l / n : null; }
const nightLit = () => S.nst && S.nst.t > 0 ? Math.round(100 * S.nst.lit / S.nst.t) : 0;
function misReward() { return Math.round(Math.max(50 + 10 * S.night, .35 * (S.lastPay || 0)) / 10) * 10; }
function newMission() {
  if (S.night < GANG_N) return null;
  const types = ["thief", "house", "nobreak"];
  if (!S.gang.gone) types.push("scare", "scare");
  if (S.load > .7 && S.load <= .86) types.push("load", "load");
  if (slots.filter(s => s.lamp && avail(s)).length >= 4) types.push("lit", "lit");
  const type = types[Math.random() * types.length | 0], m = {type, prog:0, n:0, over:0, done:false, fail:false, reward:misReward()};
  if (type === "thief") m.n = 2 + Math.floor(S.night / 5);
  if (type === "lit") m.n = S.night < 6 ? 80 : S.night < 12 ? 85 : 90;
  if (type === "scare") m.n = 4 + Math.floor(S.night / 3);
  if (type === "house") {
    const hs = houses.filter(h => hOn(h) && !h.fac && h.y > 120), dark = hs.filter(h => !litAt(h.cx, h.y + h.h + 5, LIGHT_K));
    const pick = (dark.length ? dark : hs); m.house = pick[Math.random() * pick.length | 0].id;
  }
  return m;
}
function misGoal(m) {
  return m.type === "lit" ? Tx`drži bar ${m.n}% lampi upaljeno do zore` : misText(m, true); }
function misText(m, bare) {
  if (!m) return "";
  if (m.type === "lit" && !bare && !m.done && !m.fail) return Tx`Misija: ${misGoal(m)} (sada ${S.nst && S.nst.t > 0 ? nightLit() : "–"}%) · +${m.reward} $`;
  const t = m.type === "thief" ? Tx`uhvati ${m.n} lopova (${m.prog}/${m.n})` : m.type === "scare" ? Tx`oteraj ${m.n} huligana (${m.prog}/${m.n})`
    : m.type === "house" ? Tx("čuvaj kuću ČUVAJ do zore") : m.type === "nobreak" ? Tx("nijedna razbijena lampa") : Tx`generator ispod 86% (${Math.round(m.over)}/3 s)`;
  if (bare) return t;
  return m.done ? Tx`Misija uspela! +${m.reward} $` : m.fail ? Tx("Misija propala.") : Tx`Misija: ${t} · +${m.reward} $`;
}
function misWin() {
  const m = S.mission; if (!m || m.done || m.fail) return;
  m.done = true; S.money += m.reward; SFX.win(); S.led.bounty += m.reward;
  burst(W / 2, 120, "#7ed39a", 30, 140); banner(Tx("Misija uspela!"), Tx`+${m.reward} $ nagrade.`); dailyInc("mission");
}
function misFail(why) {
  const m = S.mission; if (!m || m.done || m.fail) return;
  m.fail = true; SFX.fail(); const pen = Math.min(Math.floor(S.money), Math.round(m.reward * .4)); S.money -= pen; S.led.mis = (S.led.mis || 0) + pen;
  banner(Tx("Misija propala!"), Tx`${why} Kazna −${pen} $.`);
}
function misProg(type) { const m = S.mission; if (!m || m.done || m.fail || m.type !== type) return; m.prog++; if (m.prog >= m.n) misWin(); }
function misHint() {
  if (S.msgT <= 0 && S.phase === "day" && S.tender) { const el = $("msg"), t = Tx("Tender: ") + tenderText(S.tender); if (el.textContent !== t) { el.textContent = t; el.classList.remove("hot"); } return; } const el = $("msg"); if (S.msgT <= 0 && S.phase === "night" && S.mission) { const t = misText(S.mission); if (el.textContent !== t) { el.textContent = t; el.classList.toggle("hot", !S.mission.done && !S.mission.fail); } } }

// ---------- Thieves: they rob dark houses and cars, light catches them ----------
function edgeFor(t) { const by = boundY(), o = [{x:-20, y:t.y, d:t.x}, {x:W + 20, y:t.y, d:W - t.x}, {x:t.x, y:-20, d:t.y}, {x:t.x, y:by + 20, d:by - t.y}]; return o.sort((a, b) => a.d - b.d)[0]; }
function spawnThief() {
  const targets = [...houses.filter(hOn).map(h => ({kind:"house", ref:h, x:h.cx, y:h.y + h.h + 5})), ...CARS.filter(c => !c.gone).map(c => ({kind:"car", ref:c, x:c.x + (c.v ? 14 : 0), y:c.y + (c.v ? 0 : 12)}))];
  for (const o of SPOTS) for (let k = 0; k < 3; k++) targets.push({kind:"spot", ref:o, x:o.x, y:o.y + 10});   // three times as likely
  const dark = targets.filter(g => !litAt(g.x, g.y, LIGHT_K));
  if(!dark.length && Math.random() > 0.4) return;
  const list = dark.length ? dark : targets; 
  const mh = S.mission && S.mission.type === "house" && !S.mission.fail ? targets.find(g => g.kind === "house" && g.ref.id === S.mission.house) : null;
  const g = mh && Math.random() < .5 ? mh : list[Math.random() * list.length | 0], by = boundY(), side = Math.random() * 4 | 0;
  const p = side === 0 ? {x:-12, y:rnd(30, by - 30)} : side === 1 ? {x:W + 12, y:rnd(30, by - 30)} : side === 2 ? {x:rnd(30, W - 30), y:-12} : {x:rnd(30, W - 30), y:by + 12};
  const th = {x:p.x, y:p.y, g, state:"go", work:0, seen:0, sp:rnd(44, 54), bob:0, loot:0, rep:0}; thieves.push(th);
  if (subsidy()) { th.rep = 5; msg(Tx`Stanari javljaju: lopov ulazi u kvart sa ${["zapada", "istoka", "severa", "juga"][side]}!`, true); }
  if (tut) return;
  if (!HINTS.thief) {   // the first thief on this device: a one-sentence tip (it used to be in the long intro)
    HINTS.thief = 1; S.tips.thief = 1; try { localStorage.setItem(HINT_KEY, JSON.stringify(HINTS)); } catch (e) {}
    banner(Tx("Lopov u kvartu!"), Tx`Lopov (žute oči) obija mračne kuće i krade kola: uhvatiš ga svetlom ili dodirom i dobiješ +${THIEF.reward} $.`); S.msgT = 15; SFX.honk();   // the first time the explanation stays in the message line longer than the card
    float(clamp(p.x, 30, W - 30), clamp(p.y, 30, by - 30), Tx("Lopov!"), "#ffd24a", true);
  } else {   // every thief gets a short warning, like the hooligans: a card, a sound and a sign where he comes in
    const from = ["zapada", "istoka", "severa", "juga"][side];
    if (!S.banner || performance.now() - S.banner.t0 > 3000) banner(Tx("Lopov u kvartu!"), Tx`Ulazi sa ${from}. Osvetli mu put ili ga dodirni za +${THIEF.reward} $.`);
    else msg(Tx`Lopov ulazi u kvart sa ${from}!`, true);
    SFX.honk(); float(clamp(p.x, 30, W - 30), clamp(p.y, 30, by - 30), Tx("Lopov!"), "#ffd24a", true);
  }
}
function firstThiefDone() {   // after the first thief (caught or gone): no more name tags, and one short tip about the helpers
  if (S.tips.thiefTag) return; S.tips.thiefTag = 1;
  setTimeout(() => { tip("helpers", Tx("Pomoć protiv lopova i huligana"), Tx`Patrola (u Prodavnici, ${PATROL.cost} $) obiđe kvart i tera lopove i huligane. Reflektor (dugme dole, ${REF.cost} $) osvetli jedno mračno mesto: lopova u tom svetlu uhvatiš, a huligani beže.`); S.msgT = 12; }, 2500);   // after the catch message, not over it
}
// ---------- Harder nights: gang boss and saboteur ----------
function onceTip(k, title, sub) {   // a short tip the first time on this device; false if it was already shown
  if (HINTS[k]) return false; HINTS[k] = 1; S.tips[k] = 1; try { localStorage.setItem(HINT_KEY, JSON.stringify(HINTS)); } catch (e) {}
  banner(title, sub); S.msgT = 12; return true;
}
function planHard() {   // at nightfall: will a boss, a saboteur or a blackout come tonight?
  S.bossAt = S.sabAt = -1; const hl = hardLv(); if (!hl || tut) return;
  if (!S.gang.gone && (S.big || !HINTS.boss || Math.random() < Math.min(.75, .3 + .1 * hl))) S.bossAt = S.nLen * rnd(.5, .8);
  if (S.night > HARD_FROM && (!HINTS.sab || Math.random() < Math.min(.6, .25 + .08 * hl))) S.sabAt = S.nLen * rnd(.3, .7);
  if (!BL && S.night > HARD_FROM + 1 && S.boAt < 0 && Math.random() < Math.min(.3, .1 + .04 * hl)) S.boAt = rnd(20, S.nLen - 30);
  if (!S.tips.hard) { S.tips.hard = 1; S.banner.sub += " " + Tx("Od sad su noći teže: dolaze šefovi bande i diverzanti."); }
}
function spawnBoss() {
  const h = spawnHood(false); if (!h) return;
  Object.assign(h, {boss:true, hp:BOSS.hp, sp:h.sp * .8, maxAtt:4});
  spawnHood(false); spawnHood(false);   // he never walks alone
  SFX.alarm();
  if (!onceTip("boss", Tx("Šef bande!"), Tx`Krupni u crnoj jakni se ne boji svetla: dodirni ga ${BOSS.hp} puta da ga oteraš (+${BOSS.reward} $).`)) banner(Tx("Šef bande je u kvartu!"), Tx`Dodirni ga ${BOSS.hp} puta. Njegov kamen razbija jače.`);
}
function bossDown(h) {
  S.money += BOSS.reward; S.led.bounty += BOSS.reward; recInc("bosses"); S.gang.presence = Math.max(0, S.gang.presence - 6); SFX.win();
  burst(h.x, h.y, "#f1c453", 22, 100); float(h.x, h.y - 30, Tx`Šef bande oteran! +${BOSS.reward} $`, "#f1c453", true);
  setTimeout(() => colGive("flags"), 1800);
}
function spawnSab() {
  const by = boundY(), g = {kind:"gen", ...genSpot()}, top = Math.random() < .5;
  const p = {x:clamp(g.x + rnd(150, 380), 30, W - 30), y:top ? -12 : by + 12};
  thieves.push({x:p.x, y:p.y, g, state:"go", work:0, seen:0, sp:rnd(40, 48), bob:0, loot:0, rep:0, sab:true});
  SFX.honk(); float(p.x, clamp(p.y, 30, by - 30), Tx("Diverzant!"), "#ff9d3a", true);
  if (!onceTip("sab", Tx("Diverzant ide na generator!"), Tx`Ako stigne do generatora, kvart ostaje u mraku. Dodirni ga ili ga drži na svetlu (+${SAB.reward} $).`)) banner(Tx("Diverzant ide na generator!"), Tx("Zaustavi ga pre nego što stigne."));
}
function sabCaught(t, how) {
  t.gone = true; recInc("sabs"); S.money += SAB.reward; S.led.bounty += SAB.reward; if (S.nst) S.nst.caught++;
  burst(t.x, t.y, "#ff9d3a", 18, 90); float(t.x, t.y - 14, Tx`Diverzant uhvaćen! +${SAB.reward} $`, "#7ed39a", true);
  msg(how === "guard" ? Tx`Čuvar je uhvatio diverzanta kod generatora! +${SAB.reward} $` : how === "patrol" ? Tx`Patrola je uhvatila diverzanta! +${SAB.reward} $` : Tx`Uhvatio si diverzanta! +${SAB.reward} $`);
  setTimeout(() => colGive("crown"), 1800);
}
function sabDone(t) {   // he got there: the generator stops for a while and wears
  SFX.outage(); S.trip = Math.max(S.trip, SAB.trip); S.genHp = Math.max(0, S.genHp - SAB.hurt); S.thiefT = Math.min(S.thiefT, 3);
  float(t.x, t.y - 14, Tx("Generator isključen!"), "#ff6b5b", true);
  banner(Tx("Diverzant je isključio generator!"), Tx`Mrak ${SAB.trip} sekundi.` + (S.ups ? "" : " " + Tx("UPS baterija bi držala svetla.")) + " " + Tx`Čuvar generatora (Prodavnica, ${GUARD_COST} $) ga hvata na ogradi.`);
  t.state = "flee"; t.exit = edgeFor(t);
}
function catchThief(t, how) {
  SFX.catch();
  if (t.sab) return sabCaught(t, how);
  t.gone = true; firstThiefDone(); recInc("thieves"); dailyInc("thief"); const prize = THIEF.reward + t.loot;
  S.money += prize; S.led.bounty += THIEF.reward; if (S.nst) S.nst.caught++; misProg("thief"); if (t.loot) S.led.theft = Math.max(0, S.led.theft - t.loot);
  burst(t.x, t.y, "#f1c453", 16, 80); float(t.x, t.y - 14, Tx`Lopov uhvaćen! +${prize} $`, "#7ed39a", true);
  msg(how === "tap" ? Tx`Uhvatio si lopova! +${prize} $` : how === "cop" ? Tx`Policija je uhvatila lopova! +${prize} $` : how === "patrol" ? Tx`Patrola je uhvatila lopova! +${prize} $` : Tx`Svetlo je otkrilo lopova, uhvaćen je! +${prize} $`);
}
function updateThief(t, dt) {
  t.bob += dt * 10;
  if (t.rep > 0) t.rep -= dt;
  if (litAt(t.x, t.y, LIGHT_K)) { t.seen += dt; if (t.seen > (S.weather === "fog" ? 1.8 : 1.1) * (t.sab ? 1.8 : 1)) { catchThief(t); return; } } else t.seen = Math.max(0, t.seen - dt);
  if (t.state === "go") {
    if (t.g.kind === "car" && t.g.ref.gone) { t.state = "flee"; t.exit = edgeFor(t); return; }
    if (t.dodge > 0) { t.dodge -= dt; moveTo(t, t.dx, t.dy, t.sp * 1.7, dt); return; }   // caught in a lamp's light: he jumps back into the dark
    if (t.seen > 0) { const s = slots.filter(isLit).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]; if (s) { const d = Math.hypot(t.x - s.x, t.y - s.y) || 1, R = lr(s) * LIGHT_K + 12; t.dx = s.x + (t.x - s.x) / d * R; t.dy = s.y + (t.y - s.y) / d * R; t.dodge = .9; return; } }
    if (moveTo(t, t.g.x, t.g.y, t.sp * .85, dt)) t.state = "work";   // sneaking
  } else if (t.state === "work" && t.sab) {
    t.work += dt;
    if (S.guard && t.work > 1.5) { catchThief(t, "guard"); return; }   // the guard and his dog catch him at the fence
    if (t.work >= SAB.work) sabDone(t);
  } else if (t.state === "work") {
    t.work += dt;
    if (t.work >= THIEF.work) {
      SFX.alarm(); S.nightTheft++; S.dealTh = (S.dealTh || 0) + 1; S.tenderTheft = (S.tenderTheft || 0) + 1; const loot = Math.min(Math.floor(S.money), THIEF.steal); S.money -= loot; S.led.theft += loot; t.loot = loot;
      if (t.g.kind === "house") { t.g.ref.sat = Math.max(0, t.g.ref.sat - .3); float(t.x, t.y - 14, Tx`Obijen stan! −${loot} $`, "#ff6b5b", true); msg(Tx`Lopov je obio stan u mraku! −${loot} $. Osvetli tu kuću.`, true); if (S.mission && S.mission.type === "house" && S.mission.house === t.g.ref.id) misFail(Tx("Lopov je obio kuću koju si čuvao.")); }
      else if (t.g.kind === "spot") { float(t.x, t.y - 14, Tx`Opljačkana ${t.g.ref.name.toLowerCase()}! −${loot} $`, "#ff6b5b", true); msg(Tx`Lopov je opljačkao: ${t.g.ref.name}. Osvetli je noću!`, true); }
      else { t.g.ref.gone = true; float(t.x, t.y - 14, Tx`Ukradena kola! −${loot} $`, "#ff6b5b", true); msg(Tx`Lopov je ukrao kola iz mraka! −${loot} $`, true); }
      t.state = "flee"; t.exit = edgeFor(t);
    }
  } else if (t.state === "flee") {
    moveTo(t, t.exit.x, t.exit.y, t.sp * 1.5, dt);
    if (t.x < -10 || t.x > W + 10 || t.y < -10 || t.y > boundY() + 10) { t.gone = true; firstThiefDone(); }
  }
}
function spawnHood(rev) {
  let list = routesNow().filter(routeOpen);
  if (!list.length) {
    if (!rev) { S.gang.presence = Math.max(0, S.gang.presence - 1); msg(Tx("Huligani nemaju kuda da prođu. Banda slabi.")); checkGone(); return null; }
    list = routesNow();
  }
  const r = list[Math.random() * list.length | 0];
  const h = {x:BASE.x, y:r.pts[0][1] + rnd(-6, 6), path:r.pts.map(([x, y]) => ({x, y})), i:1, route:r.id, sp:rnd(34, 46) * (rev ? 1.25 : 1) * (1 + .1 * (S.gang.lv - 1)) * (1 + .04 * hardLv()), fear:0, state:"walk",
    target:null, sx:0, sy:0, throwT:0, look:.5, attacks:0, maxAtt:rev ? 3 : 2, rev:!!rev, bob:Math.random() * 6};
  hoods.push(h); return h;
}
function pickTarget(h) {
  let best = null, bs = 1e9, spot = null;
  for (const s of slots) {
    if (!isLit(s) || Math.hypot(s.x - h.x, s.y - h.y) > 190) continue;
    const R = lr(s) * LIGHT_K + 10 + 25 * (S.gang.lv - 1);   // stronger gangs throw from farther away
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * 6.283, x = s.x + Math.cos(a) * R, y = s.y + Math.sin(a) * R;
      if (x < 6 || x > W - 6 || y < 6 || y > boundY() - 6 || litAt(x, y, LIGHT_K) || inZone(x, y)) continue;
      const sc2 = Math.hypot(x - h.x, y - h.y) + Math.random() * 80 - (SPOTS.some(o => Math.hypot(o.x - s.x, o.y - s.y) < 110) ? 70 : 0) - (h.gala && galaMap && galaMap.P.some(p => Math.hypot(p.x - s.x, p.y - s.y) < 45) ? 120 : 0);   // on the night of a big event they go for the guests' route
      if (sc2 < bs) { bs = sc2; best = s; spot = {x, y}; }
    }
  }
  if (best) { h.target = best; h.state = "seek"; h.sx = spot.x; h.sy = spot.y; }
}
function moveTo(h, x, y, sp, dt) { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d < 2) return true; const st = Math.min(d, sp * dt); h.x += dx / d * st; h.y += dy / d * st; h.bob += dt * 10; return false; }
function updateHood(h, dt) {
  if (h.state !== "flee") {
    if (litAt(h.x, h.y, LIGHT_K)) h.fear += dt * (h.rev ? .7 : 1) * (h.boss ? .3 : 1); else h.fear = Math.max(0, h.fear - dt * .6);
    if (h.fear > Math.min(1.6, .75 + .3 * (S.gang.lv - 1)) && scare(h)) { S.money += 3; SFX.coin(); S.led.bounty += 3; recInc("hoods"); float(h.x, h.y - 14, Tx("Svetlo ga oteralo! +3 $"), "#7ed39a", true); msg(Tx("Svetlo je oteralo huligana. +3 $ Tuda više ne prolaze.")); return; }
  }
  if (h.stun > 0) { h.stun -= dt; return; }   // the boss after a flashlight hit: blinded for a moment
  if (h.state === "walk") {
    const q = h.path[h.i];
    if (!q) { h.gone = true; return; }
    if (moveTo(h, q.x, q.y, h.sp, dt) && ++h.i >= h.path.length) { h.gone = true; return; }
    h.look -= dt;
    if (h.look <= 0 && h.attacks < h.maxAtt && h.x > 0) { h.look = .6; pickTarget(h); }
  } else if (h.state === "seek") {
    if (!isLit(h.target)) { h.state = "walk"; return; }
    if (moveTo(h, h.sx, h.sy, h.sp, dt)) { h.state = "throw"; h.throwT = .5; }
  } else if (h.state === "throw") {
    if (!isLit(h.target)) { h.attacks++; h.state = "walk"; h.look = 1.5; return; }
    h.throwT -= dt;
    if (h.throwT <= 0) { h.throwT = 1.5 * (1 - S.gang.rage / 250) * (h.rev ? .75 : 1); rocks.push({x:h.x, y:h.y, tx:h.target.x, ty:h.target.y, t:0, dur:.35, slot:h.target, big:!!h.boss}); }
  } else if (h.state === "flee") {
    moveTo(h, BASE.x - 10, h.fy, h.sp * 1.9, dt);
    if (h.x < -12) h.gone = true;
  }
}

// ---------- Render ----------
function drawBoss(h, b, k) {   // the gang boss: bigger, black leather jacket, gold chain, flat cap; dots above him = taps still needed
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(k * 1.35, k * 1.35);
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.beginPath(); ctx.ellipse(1.5, 4, 8, 3, 0, 0, 6.28); ctx.fill();
  if (S.phase === "night") { ctx.fillStyle = "rgba(241,196,83,.16)"; ctx.beginPath(); ctx.arc(0, -7 + b, 13, 0, 6.28); ctx.fill(); }
  ctx.lineWidth = .8; ctx.strokeStyle = "rgba(255,225,170,.85)";
  ctx.fillStyle = "#1c1d24"; ctx.beginPath(); ctx.roundRect(-4, -3 + b, 3.4, 7, 1.2); ctx.roundRect(.6, -3 + b, 3.4, 7, 1.2); ctx.fill();
  ctx.fillStyle = "#15161b"; ctx.beginPath(); ctx.roundRect(-6.5, -12 + b, 13, 11, 3.5); ctx.fill(); ctx.stroke();   // jacket
  ctx.strokeStyle = "#f1c453"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(0, -11 + b, 3.4, .3, Math.PI - .3); ctx.stroke();   // gold chain
  ctx.fillStyle = "#d9a679"; ctx.beginPath(); ctx.arc(0, -15 + b, 4.4, 0, 6.28); ctx.fill();
  ctx.fillStyle = "#1b1c22"; ctx.fillRect(-2.6, -15.6 + b, 1.6, 1.2); ctx.fillRect(1, -15.6 + b, 1.6, 1.2);
  ctx.fillStyle = "#3a2f28"; ctx.beginPath(); ctx.ellipse(.6, -18.4 + b, 5.6, 2, 0, 0, 6.28); ctx.fill(); ctx.fillRect(-4, -20.4 + b, 8, 2.4);   // flat cap
  if (h.state !== "flee") for (let i = 0; i < BOSS.hp; i++) { ctx.fillStyle = i < h.hp ? "#ff4a3a" : "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc((i - (BOSS.hp - 1) / 2) * 4, -25 + b, 1.5, 0, 6.28); ctx.fill(); }
  ctx.restore();
}
function drawSab(t, b, k) {   // the saboteur: dark green work jacket, black balaclava, a red bag of tools, orange glowing eyes
  ctx.save(); ctx.translate(t.x, t.y); ctx.scale(k, k); ctx.strokeStyle = "rgba(255,190,120,.85)"; ctx.lineWidth = .8;
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(1.5, 4, 8, 2.6, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = "#1c1d24"; ctx.beginPath(); ctx.roundRect(-3.6, -3 + b, 3, 7, 1.2); ctx.roundRect(.6, -3 + b, 3, 7, 1.2); ctx.fill();
  ctx.fillStyle = "#c0392b"; ctx.fillRect(4.2, -6 + b, 6, 4.4); ctx.strokeRect(4.2, -6 + b, 6, 4.4); ctx.fillStyle = "#f1c453"; ctx.fillRect(6.4, -7.4 + b, 1.6, 1.4);   // tool bag
  ctx.fillStyle = "#2f4a35"; ctx.beginPath(); ctx.roundRect(-5.5, -11 + b, 11, 10, 3.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#14151a"; ctx.beginPath(); ctx.arc(0, -14.5 + b, 4.5, 0, 6.28); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ff9d3a"; ctx.shadowColor = "#ff9d3a"; ctx.shadowBlur = 5; ctx.fillRect(-2.6, -15.2 + b, 1.6, 1.2); ctx.fillRect(1, -15.2 + b, 1.6, 1.2); ctx.shadowBlur = 0;
  ctx.restore();
}
function face(x, y, mood) {
  ctx.fillStyle = mood > 0 ? "#7ed39a" : mood < 0 ? "#ff6b5b" : "#c9cfdb";
  ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.28); ctx.fill();
  ctx.fillStyle = "#10131c"; ctx.fillRect(x - 3, y - 2.5, 1.6, 1.6); ctx.fillRect(x + 1.4, y - 2.5, 1.6, 1.6);
  ctx.strokeStyle = "#10131c"; ctx.lineWidth = 1.2; ctx.beginPath();
  if (mood > 0) ctx.arc(x, y + .5, 2.6, .2, Math.PI - .2); else if (mood < 0) ctx.arc(x, y + 4, 2.6, Math.PI + .3, -.3); else { ctx.moveTo(x - 2.5, y + 2); ctx.lineTo(x + 2.5, y + 2); }
  ctx.stroke();
}
const LPH = s => s.lamp && s.lamp.m.f.id === "fe" ? 6.5 : 11;   // how high the lamp head sits above its foot (map units, screen-up)
function lampHead(s, col, lit) { uprightAt(ctx, s.x, s.y, () => { ctx.translate(0, -LPH(s)); lampHead0(s, col, lit); if (COLL_ON) drawDeco(s); }); }
function lampHead0(s, col, lit) {
  if (s.lamp.m.style === "moderna" && s.lamp.m.kind !== "park") {
    ctx.fillStyle = lit ? col : "#6b6f7a"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s.x - 6, s.y - 2.5, 12, 5, 2) : ctx.rect(s.x - 6, s.y - 2.5, 12, 5); ctx.fill(); if (LOOK.cap) { ctx.fillStyle = LOOK.cap; ctx.fillRect(s.x - 6, s.y - 4.5, 12, 2); }
  } else if (s.lamp.m.style === "retro") {   // a bell-shaped shade hanging from the swan neck
    const x = s.x, y = s.y; ctx.fillStyle = lit ? col : "#6b6f7a"; ctx.beginPath(); ctx.arc(x, y + 1.2, lit ? 3.4 : 3, 0, 6.28); ctx.fill();
    ctx.fillStyle = LOOK.cap || "#2f3a33"; ctx.beginPath(); ctx.moveTo(x - 5.2, y + 1); ctx.quadraticCurveTo(x - 4, y - 4.5, x, y - 4.5); ctx.quadraticCurveTo(x + 4, y - 4.5, x + 5.2, y + 1); ctx.closePath(); ctx.fill();
  } else if (s.lamp.m.style === "klasična" && s.lamp.m.kind !== "park") {
    ctx.fillStyle = lit ? col : "#6b6f7a"; ctx.beginPath(); ctx.arc(s.x, s.y, lit ? 4.5 : 4, 0, 6.28); ctx.fill();
    ctx.fillStyle = LOOK.cap || "#2a2d35"; ctx.beginPath(); ctx.moveTo(s.x - 6, s.y - 3); ctx.lineTo(s.x + 6, s.y - 3); ctx.lineTo(s.x, s.y - 7); ctx.closePath(); ctx.fill();
  } else if (s.lamp.m.kind === "park") {   // a lantern: a glass box in a dark frame, a pointed cap with a knob on top
    const x = s.x, y = s.y, fr = LOOK.cap || "#24282f";
    ctx.fillStyle = fr; ctx.fillRect(x - 4.2, y - 4.6, 8.4, 9); ctx.fillRect(x - 3, y + 4.2, 6, 1.4);
    ctx.fillStyle = lit ? col : "#56606e"; ctx.fillRect(x - 3.2, y - 3.6, 2.8, 7.2); ctx.fillRect(x + .4, y - 3.6, 2.8, 7.2);   // two glass panes
    ctx.fillStyle = fr; ctx.beginPath(); ctx.moveTo(x - 5.6, y - 4.4); ctx.lineTo(x + 5.6, y - 4.4); ctx.lineTo(x, y - 9); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 9.4, 1.2, 0, 6.28); ctx.fill();
  } else { ctx.fillStyle = lit ? col : "#6b6f7a"; ctx.beginPath(); ctx.arc(s.x, s.y, lit ? 4.5 : 4, 0, 6.28); ctx.fill(); }
}
function tenderLamp(s) {
  const T = S.tender; if (!T || !s.lamp || s.lamp.state !== "ok") return false;
  return T.type === "park" ? s.zone === "park" && s.lamp.m.f.id === "fe" : T.type === "led" ? s.lamp.m.b.id === "led" : false;
}
function drawSpots() {
  const night = S.phase === "night";
  for (const o of SPOTS) {
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-9, -5, 20, 14);
    if (o.id === "kiosk") {
      ctx.fillStyle = "#3d6fc9"; ctx.fillRect(-7, -6, 14, 12);
      ctx.fillStyle = o.lit || !night ? "#fff1b8" : "#3a3f4f"; ctx.fillRect(-5, -2, 10, 5);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#f4f4f4" : "#e04848"; ctx.fillRect(-8 + i * 4, -9, 4, 4); }
    } else {
      ctx.fillStyle = "#58607a"; ctx.fillRect(-12, -4, 24, 7);
      ctx.fillStyle = o.lit || !night ? "rgba(190,225,255,.85)" : "rgba(70,90,120,.8)"; ctx.fillRect(-10, -3, 20, 3);
      ctx.fillStyle = "#8d96a6"; ctx.fillRect(14.6, -4, .8, 6); ctx.fillStyle = "#2f80ed"; ctx.fillRect(12, -11, 6, 7); ctx.fillStyle = "#fff"; ctx.fillRect(13, -10, 4, 3.6); ctx.fillStyle = "#2f80ed"; ctx.fillRect(13.6, -9.4, 1.2, 1.4); ctx.fillRect(15.2, -9.4, 1.2, 1.4); ctx.fillStyle = "#fff"; ctx.fillRect(13.4, -6.2, .9, .9); ctx.fillRect(15.7, -6.2, .9, .9);   // bus stop sign on a pole: a little bus
    }
    ctx.restore();
    if (night) { ctx.font = "700 10px Barlow, sans-serif"; ctx.textAlign = "center"; const t = o.lit ? "$" : "?", c = o.lit ? "#7ed39a" : "#ff9d8f";
      ctx.fillStyle = "rgba(8,10,20,.8)"; ctx.beginPath(); ctx.arc(o.x - 14, o.y - 12, 6, 0, 6.28); ctx.fill(); ctx.fillStyle = c; ctx.fillText(t, o.x - 14, o.y - 8.5); }
  }
}
const FOG = Array.from({length:7}, (_, i) => ({x:Math.random() * 620, y:Math.random() * 1000, r:140 + Math.random() * 120, v:6 + Math.random() * 8}));
const RAIN = Array.from({length:70}, () => ({x:Math.random() * 620, y:Math.random() * 1000, v:520 + Math.random() * 200}));
const FLAKES = Array.from({length:130}, (_, i) => ({x:Math.random(), y:Math.random(), r:1 + (i % 3) * .6, v:38 + (i % 3) * 20, p:Math.random() * 6.3}));
let wxT = performance.now();
function drawWeather() {
  const now = performance.now(), dt = Math.min(.05, (now - wxT) / 1000); wxT = now;
  const wx = S.phase === "night" ? S.weather : snowing() ? "snow" : "";   // a snowfall goes on by day too
  if (!wx) return;
  const by = boundY();
  if (wx === "fog") {
    for (const f of FOG) {
      f.x += f.v * dt; if (f.x - f.r > W) f.x = -f.r;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, "rgba(170,180,200,.22)"); g.addColorStop(1, "rgba(170,180,200,0)");
      ctx.fillStyle = g; ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
  } else if (wx === "snow") {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = S.phase === "night" ? "rgba(240,246,255,.75)" : "rgba(255,255,255,.95)";   // straight down the screen, round flakes of three sizes
    const u = cv.width / cssW, w = cv.width + 40 * u; ctx.beginPath();
    for (const d of FLAKES) { d.y += d.v * dt / cssH; if (d.y > 1.02) { d.y = -.02; d.x = Math.random(); } const x = d.x * w - 20 * u + Math.sin(now / 900 + d.p) * 12 * u, y = d.y * cv.height; ctx.moveTo(x + d.r * u, y); ctx.arc(x, y, d.r * u, 0, 6.3); }
    ctx.fill(); ctx.restore();
  } else {
    ctx.strokeStyle = wx === "rain" ? "rgba(170,200,255,.25)" : "rgba(170,200,255,.35)"; ctx.lineWidth = 1; ctx.beginPath();
    for (const d of RAIN) { d.y += d.v * dt; d.x -= d.v * .2 * dt; if (d.y > by) { d.y = -10; d.x = Math.random() * (W + 100); } ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 12); }
    ctx.stroke();
    if (S.lightning > 0) { ctx.fillStyle = `rgba(220,230,255,${S.lightning * 1.2})`; ctx.fillRect(0, 0, W, by); }
  }
}
function drawGen() { if (!MAP) return drawGen0(); ctx.save(); ctx.translate(GOFF.x, GOFF.y); drawGen0(); ctx.restore(); }
function drawGen0() {
  const n = S.genLv + 1;
  for (let i = 0; i < n; i++) vBox(14.5 + i * 9.5, 170, 1, 0, -3.5, 3.5, 3.5, 0, 8 * (ISO ? 1.5 : 1), "#6b7590", {});   // one engine block per generator level
  if (S.solar) { const a = up(2), b = up(8); ctx.fillStyle = "#2b2f36"; ctx.fillRect(8, 108, 1.5, 2); ctx.fillRect(48, 108, 1.5, 2);   // solar panels on a tilted frame, the back edge higher
    ctx.fillStyle = "#1f3f78"; ctx.beginPath(); ctx.moveTo(6 + a.x, 110 + a.y); ctx.lineTo(52 + a.x, 110 + a.y); ctx.lineTo(52 + b.x, 100 + b.y); ctx.lineTo(6 + b.x, 100 + b.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#7fa6e8"; ctx.lineWidth = .8; for (let x = 6; x <= 52; x += 11.5) { ctx.beginPath(); ctx.moveTo(x + a.x, 110 + a.y); ctx.lineTo(x + b.x, 100 + b.y); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(6 + (a.x + b.x) / 2, 105 + (a.y + b.y) / 2); ctx.lineTo(52 + (a.x + b.x) / 2, 105 + (a.y + b.y) / 2); ctx.stroke(); }
  for (let i = 0; i < (S.trafo || 0); i++) { const x = 8 + i * 15, y = 197; ctx.fillStyle = "#4d5566"; ctx.fillRect(x, y, 13, 13); ctx.fillStyle = "#f1c453"; ctx.beginPath(); ctx.moveTo(x + 7.5, y + 2); ctx.lineTo(x + 3.5, y + 7.5); ctx.lineTo(x + 6.5, y + 7.5); ctx.lineTo(x + 5.5, y + 11.5); ctx.lineTo(x + 9.5, y + 6); ctx.lineTo(x + 6.5, y + 6); ctx.closePath(); ctx.fill(); }
  if (S.guard) {   // fence round the generator and a guard with a torch
    ctx.strokeStyle = "#8b95a8"; ctx.lineWidth = .9; ctx.setLineDash([2, 2]); ctx.strokeRect(3, 97, 58, 118); ctx.setLineDash([]);
    ctx.fillStyle = "#8b95a8"; for (let y = 97; y <= 215; y += 14) { ctx.fillRect(2, y - 1, 2, 2); ctx.fillRect(60, y - 1, 2, 2); }
    uprightAt(ctx, 58, 150, () => { ctx.fillStyle = "#2b3f6b"; ctx.fillRect(56.5, 141, 3.4, 6); ctx.fillStyle = "#e0b48a"; ctx.beginPath(); ctx.arc(58.2, 139, 1.9, 0, 6.28); ctx.fill(); ctx.fillStyle = "#1b2440"; ctx.fillRect(56.2, 136.6, 4, 1.4);
      if (S.phase === "night") { ctx.fillStyle = "rgba(255,240,190,.22)"; ctx.beginPath(); ctx.moveTo(60, 143); ctx.lineTo(74, 138); ctx.lineTo(74, 150); ctx.closePath(); ctx.fill(); } });
  }
  if (S.ups) { const k = S.upsCharge / UPS_SEC; ctx.fillStyle = "#222"; ctx.fillRect(40, 122, 9, 15); ctx.fillStyle = k > .3 ? "#7ed39a" : "#ff6b5b"; ctx.fillRect(41, 136 - 13 * k, 7, 13 * k); }
  const L = S.load, t = performance.now();
  const col = S.trip > 0 || S.genHp <= 0 ? "#ff3b30" : L > 1 ? ((t / 120 | 0) % 2 ? "#ff3b30" : "#5a1410") : L > .85 ? ((t / 400 | 0) % 2 ? "#ffb02e" : "#5a3a10") : "#58d68d";
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(16, 127, 4, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
  if (S.phase === "night" && (L > 1 || S.trip > 0) && Math.random() < .25) burst(rnd(12, 46) + GOFF.x, rnd(120, 160) + GOFF.y, "#ffd37a", 2, 60);
}
let calm = false;   // the eye button: only the town, without badges, signs, notes and the side panel
$("zEye").onclick = () => { calm = !calm; document.body.classList.toggle("calm", calm); $("zEye").setAttribute("aria-pressed", String(calm)); SFX.click(); };
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#05070f"; ctx.fillRect(0, 0, cv.width, cv.height);
  { const k = VZ / bgV.z, ox = (bgV.x - VX) * sc * VZ - cv.width * BGM * k, oy = (bgV.y - VY) * sc * VZ - cv.height * BGM * k;   // copy only the part of the map picture that is on the screen
    const sx = Math.max(0, -ox / k), sy = Math.max(0, -oy / k), sw = Math.min(bg.width - sx, cv.width / k + 1), sh = Math.min(bg.height - sy, cv.height / k + 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (sw > 0 && sh > 0) ctx.drawImage(bg, sx, sy, sw, sh, ox + sx * k, oy + sy * k, sw * k, sh * k); }   // stretched for a moment while zooming, redrawn sharp right after
  VT(ctx); drawSnowGround(); drawLitWindows(ctx);   // only in the walls, the roofs stay clean: the happier the house, the more of them; exact numbers are on the satisfaction map (H)
  for (const s of slots) {
    if (!avail(s)) continue;
    if (!s.lamp) { ctx.strokeStyle = s.zone === "park" ? "rgba(255,200,130,.5)" : "rgba(200,210,230,.28)"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); continue; }
    // three different posts: Ulična LED = tall grey pole with an arm over the street, Klasični = tall dark ornate pole, Fenjer = short park post with a plinth
    const fid = s.lamp.m.f.id, ph = LPH(s), pb = {x:s.x, y:s.y};   // the foot of the post stands on the slot (on the sidewalk); the head is up on the post
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(pb.x, pb.y); ctx.lineTo(pb.x + SHV.x * ph * 1.3, pb.y + SHV.y * ph * 1.3); ctx.stroke();   // post shadow on the ground
    uprightAt(ctx, s.x, s.y, () => { ctx.translate(0, -ph); const x = s.x, y = s.y; ctx.lineCap = "round";
      if (fid === "ul") { ctx.strokeStyle = "#8a919e"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - 5, y + ph); ctx.lineTo(x - 5, y - 1.5); ctx.quadraticCurveTo(x - 5, y - 3.5, x - 2.5, y - 3); ctx.stroke(); ctx.fillStyle = "#6b7280"; ctx.fillRect(x - 6.5, y + ph - 1.5, 3, 1.5); }   // pole and arm
      else if (fid === "re") { ctx.strokeStyle = "#2f3a33"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y + ph); ctx.lineTo(x - 4, y - 2); ctx.bezierCurveTo(x - 4, y - 6.5, x, y - 6.5, x, y - 3); ctx.stroke(); ctx.fillStyle = "#2f3a33"; ctx.fillRect(x - 5.8, y + ph - 2, 3.6, 2); ctx.beginPath(); ctx.arc(x - 4, y + ph * .5, 1.3, 0, 6.28); ctx.fill(); }   // dark green swan-neck post
      else if (fid === "kl") { ctx.strokeStyle = "#46574f"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x, y + ph); ctx.lineTo(x, y + 2); ctx.stroke(); ctx.fillStyle = "#46574f"; ctx.fillRect(x - 2, y + ph - 2, 4, 2); ctx.fillRect(x - 1.8, y + ph * .45, 3.6, 1.2); }   // dark pole with a base and a ring
      else { ctx.fillStyle = "#24282f"; ctx.fillRect(x - 1.3, y + 2, 2.6, ph - 2); ctx.fillRect(x - 2.6, y + ph - 1.8, 5.2, 1.8); ctx.fillRect(x - 2, y + 3, 4, 1); }   // short thick lantern post on a plinth
      ctx.lineCap = "butt"; });
    if (fid !== "fe") uprightAt(ctx, s.x, s.y, () => { ctx.translate(0, -ph); ctx.fillStyle = "#4a4f5c"; ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, 6.28); ctx.fill(); });
  }
  drawPbox();
  for (const r of refls) { // tripod
    ctx.strokeStyle = "#7a8496"; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 6, r.y + 7); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + 6, r.y + 7); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + 8); ctx.stroke();
  }
  for (const h of hoods) uprightAt(ctx, h.x, h.y, () => {   // hooligans: a standing figure in a red hoodie with a light outline, never smaller than about 22 px
    const b = Math.sin(h.bob) * 1.2, k = Math.max(1.5, 22 / (20 * pxPerU())), x = h.x, y = h.y;
    if (h.boss) return drawBoss(h, b, k);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(1.5, 4, 7, 2.6, 0, 0, 6.28); ctx.fill();   // shadow
    if (S.phase === "night") { ctx.fillStyle = "rgba(255,70,60,.18)"; ctx.beginPath(); ctx.arc(0, -6 + b, 12, 0, 6.28); ctx.fill(); }
    ctx.lineWidth = .8; ctx.strokeStyle = "rgba(255,225,215,.8)";
    ctx.fillStyle = "#1c1d24"; ctx.beginPath(); ctx.roundRect(-3.6, -3 + b, 3, 7, 1.2); ctx.roundRect(.6, -3 + b, 3, 7, 1.2); ctx.fill();   // legs
    ctx.fillStyle = "#e0343e"; ctx.beginPath(); ctx.roundRect(-5.5, -11 + b, 11, 10, 3.5); ctx.fill(); ctx.stroke();   // hoodie
    ctx.fillStyle = "#b8242d"; ctx.beginPath(); ctx.arc(0, -14 + b, 4.6, 0, 6.28); ctx.fill(); ctx.stroke();   // hood
    ctx.fillStyle = "#1b1c22"; ctx.beginPath(); ctx.arc(.8, -13.4 + b, 2.6, 0, 6.28); ctx.fill();   // dark face
    ctx.restore();
  });
  if (!CARS.curbed) { CARS.curbed = true; CARS.forEach(curbCar); }   // once: move the parked cars to the kerb
  for (const c of CARS) {
    if (c.gone || (c.y > boundY())) continue;
    drawVehicle(null, c.x, c.y, c.ang != null ? c.ang : c.v ? Math.PI / 2 : 0, "car", c.col, "off");   // parked cars
  }
  for (const t of thieves) uprightAt(ctx, t.x, t.y, () => {   // the thief from the title picture: striped shirt, black beanie and mask, a sack of loot
    const b = Math.sin(t.bob) * 1.1, k = Math.max(1.5, 22 / (20 * pxPerU()));
    if (t.sab) return drawSab(t, b, k);
    ctx.save(); ctx.translate(t.x, t.y); ctx.scale(k, k); ctx.strokeStyle = "rgba(255,240,200,.8)"; ctx.lineWidth = .8;
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(1.5, 4, 8, 2.6, 0, 0, 6.28); ctx.fill();   // shadow
    ctx.fillStyle = "#1c1d24"; ctx.beginPath(); ctx.roundRect(-3.6, -3 + b, 3, 7, 1.2); ctx.roundRect(.6, -3 + b, 3, 7, 1.2); ctx.fill();   // legs
    ctx.fillStyle = "#8a6a3c"; ctx.beginPath(); ctx.arc(6.5, -4 + b, 4.2, 0, 6.28); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#6b5030"; ctx.fillRect(5.6, -9.2 + b, 1.8, 2);   // sack on his back
    ctx.save(); ctx.beginPath(); ctx.roundRect(-5.5, -11 + b, 11, 10, 3.5); ctx.clip(); ctx.fillStyle = "#f1f1ee"; ctx.fillRect(-6, -12 + b, 12, 12);   // striped shirt
    ctx.fillStyle = "#1b1c22"; for (let y = -10; y < 0; y += 3) ctx.fillRect(-6, y + b, 12, 1.5); ctx.restore();
    ctx.beginPath(); ctx.roundRect(-5.5, -11 + b, 11, 10, 3.5); ctx.stroke();
    ctx.fillStyle = "#f3c9a4"; ctx.beginPath(); ctx.arc(0, -14.5 + b, 4.4, 0, 6.28); ctx.fill(); ctx.stroke();   // face
    ctx.fillStyle = "#1b1c22"; ctx.fillRect(-4.4, -15.6 + b, 8.8, 2.4);   // black eye mask
    ctx.fillStyle = "#fff"; ctx.fillRect(-2.6, -15 + b, 1.4, 1.1); ctx.fillRect(1.2, -15 + b, 1.4, 1.1);
    ctx.fillStyle = "#24252d"; ctx.beginPath(); ctx.arc(0, -16.4 + b, 4.6, Math.PI, 0); ctx.fill(); ctx.fillRect(-4.8, -16.8 + b, 9.6, 1.6);   // beanie
    ctx.restore();
  });
  drawSpots();
  for (const k in ZONES2) { const z = ZONES2[k], r = z.r, own = S[z.key];
    if (own && k === "ind" && S.phase === "day") for (const h of houses) if (h.fac) { const t = performance.now() / 900 + h.id; for (let i = 0; i < 3; i++) { const k2 = (t + i / 3) % 1; ctx.fillStyle = `rgba(200,205,215,${.35 * (1 - k2)})`; ctx.beginPath(); ctx.arc(h.x + h.w - 6 + k2 * 6, h.y + 3 - k2 * 18, 2.5 + k2 * 4, 0, 6.28); ctx.fill(); } }
    if (!own) { ctx.strokeStyle = "rgba(241,196,83,.28)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.strokeRect(r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4); ctx.setLineDash([]); }
  }
  for (const r of rocks) { const k = r.t / r.dur; ctx.fillStyle = "#bbb"; ctx.beginPath(); ctx.arc(r.x + (r.tx - r.x) * k, r.y + (r.ty - r.y) * k - Math.sin(k * Math.PI) * 14, 2.2, 0, 6.28); ctx.fill(); }

  // darkness (strong at night, a light dusk tint by day)
  dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.globalCompositeOperation = "source-over"; dctx.clearRect(0, 0, dark.width, dark.height);
  dctx.fillStyle = `rgba(3,5,16,${S.dark.toFixed(3)})`; dctx.fillRect(0, 0, dark.width, dark.height);
  VT(dctx); { const m = dctx.getTransform(); dctx.setTransform(m.a * DKS, m.b * DKS, m.c * DKS, m.d * DKS, m.e * DKS, m.f * DKS); } dctx.globalCompositeOperation = "destination-out";
  const lit = slots.filter(isLit);
  drawLitWindows(dctx);
  const hole = (x, y, r, a) => { const g = dctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${.8 * a})`); g.addColorStop(1, "rgba(0,0,0,0)"); dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, 6.28); dctx.fill(); };
  for (const s of lit) { const a = lampAlpha(s.lamp); s.lamp.fa = a; hole(s.x, s.y, lr(s), a); }
  if (S.phase === "night") for (const r of refls) hole(r.x, r.y, REF.r, .9);
  if (S.patrol) hole(S.patrol.x, S.patrol.y, PATROL.r, .85);
  if (copCar) hole(copCar.x, copCar.y, 34, .7);
  if (plow) hole(plow.x, plow.y, 40, .75);
  for (const v of [...vans, ...cops(), ...(plow ? [plow] : [])]) if (v.state === "drive" || v.state === "return" || v.siren != null || v === plow) {
    const fx = v.x + Math.cos(v.ang) * 12, fy = v.y + Math.sin(v.ang) * 12;
    const g = dctx.createRadialGradient(fx, fy, 0, fx, fy, 75);
    g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)");
    dctx.fillStyle = g; dctx.beginPath(); dctx.moveTo(fx, fy); dctx.arc(fx, fy, 75, v.ang - .45, v.ang + .45); dctx.closePath(); dctx.fill();
  }
  for (const p of peds) {   // people in the dark carry a small torch; inside a lamp's light they switch it off
    p.torch = S.phase === "night" && !litAt(p.x, p.y, LIGHT_K); if (!p.torch) continue;
    const ca = Math.cos(p.ang || 0), sa = Math.sin(p.ang || 0), fx = p.x + ca * 2, fy = p.y + sa * 2, g = dctx.createRadialGradient(fx, fy, 0, fx, fy, 42);
    g.addColorStop(0, "rgba(0,0,0,.9)"); g.addColorStop(.5, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); dctx.fillStyle = g; dctx.beginPath(); dctx.moveTo(fx, fy); dctx.arc(fx, fy, 42, p.ang - .45, p.ang + .45); dctx.closePath(); dctx.fill();
    dctx.beginPath(); dctx.arc(p.x, p.y, 6, 0, 6.28); dctx.fillStyle = "rgba(0,0,0,.35)"; dctx.fill();   // a little light on the person
  }
  for (const f of flashes) {
    const g = dctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 55), a = 1 - f.t / .5;
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); dctx.fillStyle = g; dctx.fillRect(f.x - 60, f.y - 60, 120, 120);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dark, 0, 0, cv.width, cv.height); VT(ctx);
  ctx.globalCompositeOperation = "lighter";
  const glow = (x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${.32 * a})`); g.addColorStop(.35, `rgba(${c},${.12 * a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill(); };
  for (const s of lit) glow(s.x, s.y, lr(s), lampCol(s), s.lamp.fa);
  if (S.phase === "night") for (const r of refls) glow(r.x, r.y, REF.r, REF.col, .9);
  for (const c of traffic) if (S.phase === "night") { const a = c.path ? c.ang : c.vert ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI), hw = c.type === "moto" ? 0 : 4, px = -Math.sin(a) * hw, py = Math.cos(a) * hw, d = c.dark ? 36 : 18, r = c.dark ? 44 : 16, k = c.dark ? .95 : .35;   // high beams in the dark, dipped in a lit street
    glow(c.x + Math.cos(a) * d + px, c.y + Math.sin(a) * d + py, r, [255,236,180], k); glow(c.x + Math.cos(a) * d - px, c.y + Math.sin(a) * d - py, r, [255,236,180], k); }
  for (const a of S.ads || []) if (a.on && houses[a.h]) { const h = houses[a.h], o = up(BZ(h) + 14), c = AD_BR[a.br % AD_BR.length][2]; glow(h.cx + o.x, h.cy + o.y, 40 + 9 * adOf(a.k).pow, [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), .8); }
  ctx.globalCompositeOperation = "source-over";
  drawWeather();
  if (S.heat) { ctx.font = "700 10px Barlow, sans-serif"; ctx.textAlign = "center";
    for (const h of houses) { if (!hOn(h)) continue; const v = h.sat;
      const o = up(BZ(h)); ctx.fillStyle = `hsla(${Math.round(v * 120)},85%,50%,.62)`; ctx.save(); ctx.translate(o.x, o.y); if (h.poly) { polyPath(ctx, h.poly); ctx.fill(); } else ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.fillStyle = "#0b1120"; ctx.fillText(Math.round(v * 100) + "%", h.cx, h.cy + 3.5); ctx.restore(); } }

  if (MAP) drawLandmarks();
  drawGen();
  drawGang();
  hqNight();
  if (xmasOn && S.phase === "night") { const tq = performance.now() / 400 | 0;   // New Year lights along the roof edges
    for (const h of houses) if (hOn(h) && h.lit && !h.fac) roofBulbs(h, BZ(h)).forEach((p, j) => { const k = h.id + j; if (p.hid || (k + tq) % 5 === 0) return; ctx.fillStyle = XMAS_C[k % 4]; ctx.fillRect(p.x - 1.1, p.y - 1.1, 2.2, 2.2); }); }
  for (const s of slots) {
    if (!s.lamp || !avail(s)) continue;
    const L = s.lamp;
    if (isLit(s)) { const lc = lampCol(s); ctx.shadowColor = `rgb(${lc})`; ctx.shadowBlur = 12; lampHead(s, `rgba(${lc},${L.fa})`, true); ctx.shadowBlur = 0; }
    else if (L.state === "broken") { ctx.strokeStyle = "#ff6b5b"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(s.x - 4, s.y - 4); ctx.lineTo(s.x + 4, s.y + 4); ctx.moveTo(s.x + 4, s.y - 4); ctx.lineTo(s.x - 4, s.y + 4); ctx.stroke(); }
    else lampHead(s, "", false);
    if (L.glass) { ctx.strokeStyle = "rgba(159,216,255,.85)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(s.x, s.y, 7.5, 0, 6.28); ctx.stroke(); }
    if (L.sensor) { ctx.fillStyle = L.wake > 0 ? "#58d68d" : "#ff4d4d"; ctx.beginPath(); ctx.arc(s.x + 6, s.y + 5, 2, 0, 6.28); ctx.fill(); }
    if (tenderLamp(s)) { const pu = .55 + .3 * Math.sin(performance.now() / 300); ctx.strokeStyle = `rgba(251,191,36,${pu})`; ctx.lineWidth = 2; ctx.strokeRect(s.x - 10, s.y - 10, 20, 20); }
  }
  if (S.phase === "night") for (const r of refls) { ctx.fillStyle = "#eaf7ff"; ctx.shadowColor = "#d6f0ff"; ctx.shadowBlur = 10; ctx.fillRect(r.x - 4, r.y - 3, 8, 5); ctx.shadowBlur = 0; }
  for (const h of hoods) {
    const b = Math.sin(h.bob) * 1.2;
    const nq = h.path && h.path[h.i] || BASE, tg = h.state === "flee" ? {x:BASE.x, y:h.fy} : (h.state === "seek" || h.state === "throw") && h.target ? h.target : nq, tx = tg.x, ty = tg.y;
    const ang = Math.atan2(ty - h.y, tx - h.x);
    const ex = Math.cos(ang) * 2.2, ey = Math.sin(ang) * 2.2 - 3 + b, px = -Math.sin(ang) * 1.8, py = Math.cos(ang) * 1.8;
    if (h.rev && h.state !== "flee") { ctx.strokeStyle = "rgba(255,120,40,.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(h.x, h.y + b, 10, 0, 6.28); ctx.stroke(); }
    ctx.fillStyle = h.state === "flee" ? "rgba(255,90,70,.45)" : "#ff4a3a"; ctx.shadowColor = "#ff2a1a"; ctx.shadowBlur = 6;
    ctx.fillRect(h.x + ex + px - 1, h.y + ey + py - 1, 2, 2); ctx.fillRect(h.x + ex - px - 1, h.y + ey - py - 1, 2, 2); ctx.shadowBlur = 0;
    if (h.fear > .15 && h.state !== "flee") { ctx.fillStyle = "#f1c453"; ctx.font = "700 13px Barlow Condensed, sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", h.x, h.y - 13); }
  }
  for (const t of thieves) {
    const b = Math.sin(t.bob) * 1.1;
    if (t.sab) continue;
    ctx.fillStyle = "#ffd84a"; ctx.shadowColor = "#ffd84a"; ctx.shadowBlur = 6; ctx.fillRect(t.x - 2.5, t.y - 4 + b, 2, 2); ctx.fillRect(t.x + .5, t.y - 4 + b, 2, 2); ctx.shadowBlur = 0;
  }
  drawGala();
  hqBehind(() => { drawSeats(); drawPeds(); drawStrays(); drawMoths(); drawTraffic(); });
  shiftV(1);   // draw vans and the patrol where they steer aside, then put them back on their route
  hqBehind(() => { for (const v of vans) if (!inLot(v)) drawVan(v); }); drawLot();
  for (const P of cops()) { P.sharp = true; drawVehicle(P, P.x, P.y, P.ang + (P.yaw || 0), "police", "#eef1f6", S.phase === "night" ? "on" : "off"); }
  if (plow) drawVehicle(plow, plow.x, plow.y, plow.ang + (plow.yaw || 0), "plow", "#f0801e", S.phase === "night" ? "on" : "off");
  for (const c of traffic) if (c.type === "police") roofLights(c, 55); else if (c.type === "ambulance" || c.type === "fire") roofLights(c, 60, "80,140,255");
  for (const P of cops()) roofLights(P, P.cop ? 75 : PATROL.r);
  shiftV(-1);
  for (const p of parts) { ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.sz, p.sz); }
  ctx.globalAlpha = 1;

  drawAds();   // signs on the roofs hide what is behind them, the lamp badges stay on top
  // labels: life % and mood face
  ctx.textAlign = "center"; ctx.font = "600 11px Barlow, sans-serif";
  // Badges never overlap: problem lamps first, then the weakest. Zoomed far out, only lamps that need you get a badge.
  // Otherwise too, a healthy lamp is quiet (Borko: too much information): its badge comes under the mouse, after a tap, with the
  // bulb tool in hand for every worn lamp. With only a few lamps (the intro) all of them keep their badges.
  const far = pxPerU() < 1.15, keep = S.sel || S.pending, cand = [], hovL = S.hover && slotAt(S.hover, hitR()), nL = slots.reduce((a, s) => a + (s.lamp && avail(s) ? 1 : 0), 0);
  const few = nL <= 6, noPow = nL > 8 && slots.reduce((a, s) => a + (s.lamp && avail(s) && s.lamp.state === "ok" && !s.lamp.powered ? 1 : 0), 0) > nL / 2;   // noPow: a power cut, one look at the map says it, no need for 50 labels
  for (const s of slots) {
    if (!avail(s)) continue;
    if (s.job) { const pulse = 7 + Math.sin(performance.now() / 160) * 2; ctx.strokeStyle = "#f1c453"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.x, s.y, pulse + 3, 0, 6.28); ctx.stroke(); }
    if (!s.lamp) continue;
    const L = s.lamp, pct = Math.ceil(L.life * 100);
    let txt, col;
    if (L.state === "broken") { txt = Tx("razbijena"); col = "#ff6b5b"; }
    else if (L.state === "burnt") { txt = Tx("izgorela"); col = "#ff6b5b"; }   // a word, not "0%": the bulb is used up (a broken lamp says "razbijena")
    else if (!L.powered) { txt = Tx("bez struje"); col = "#8f98ae"; }
    else { const lv = wearLv(L); txt = pct + "%" + (lv >= 3 ? "!" : ""); col = WEAR_COL[lv]; }
    { const sw = swapTag(s); if (sw) txt += " · " + sw; }   // the price of a new bulb, surcharge included, shown before the tap
    const sel = s === keep || s === hovL;
    if (L.state === "ok" && L.powered && (sel || few || wearLv(L) > 0)) { ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(s.x - 9, s.y + 7, 18, 2.5); ctx.fillStyle = col; ctx.fillRect(s.x - 9, s.y + 7, 18 * L.life, 2.5); }
    const mood = L.mood ?? moodOf(s, L.m)[0], bad = L.state !== "ok" || !L.powered || pct <= 20 || mood < 0;
    if (calm) continue;
    if (!sel && !few && (L.state === "ok" && !L.powered ? noPow : !bad && !(S.tool === "bulb" && wearLv(L) > 0))) continue;
    if (far && !sel) { if (!bad || !L.powered) continue;   // far out: no power is already on the top bar
      if (L.state === "broken") txt = "✕"; }   // and short badges
    cand.push({s, txt, col, mood:mood >= 0 && !sel && (far || !few) ? null : mood, pr:(sel ? -1e3 : 0) + (bad ? 0 : 500) + pct});
  }
  cand.sort((a, b) => a.pr - b.pr); const placed = [];
  for (const {s, txt, col, mood} of cand) {
    const lift = vans.some(v => Math.abs(v.x - s.x) < 40 && Math.abs(v.y - s.y) < 40) ? (ISO ? 26 : 20) : 0, ty = s.y - 11 - lift - LPH(s), fw = mood == null ? 0 : 7, tw = ctx.measureText(txt).width + 8 - (fw ? 0 : 6);   // a van at the lamp stays visible under the badge
    const p = proj(s.x, s.y), r = {x0:p.x - tw / 2 - 2 - fw, x1:p.x + tw / 2 + 6 + fw, y0:p.y - 23 - lift - LPH(s), y1:p.y - 6 - lift - LPH(s)};
    if (placed.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) continue; placed.push(r);
    uprightAt(ctx, s.x, s.y, () => { ctx.fillStyle = "rgba(8,10,20,.78)"; ctx.beginPath(); ctx.roundRect(s.x - tw / 2 - fw, ty - 10, tw + 2 * fw, 13, 6.5); ctx.fill();
      ctx.fillStyle = col; ctx.fillText(txt, s.x - fw, ty);
      if (mood != null) face(s.x + tw / 2, ty - 3.5, mood); });
  }
  if (!calm) for (const k in ZONES2) { const z = ZONES2[k], r = z.r, own = S[z.key];   // zone names, above the houses and the badges, readable when zoomed out
    ctx.font = "700 12px Barlow Condensed, sans-serif"; ctx.textAlign = "center"; const t = k === "ind" ? (own ? Tx("INDUSTRIJA") : Tx`Industrija ${z.cost} $`) : own ? z.name.toUpperCase() : `${z.name} · ${z.cost} $`, tw = ctx.measureText(t).width + 8, [lx, ly] = zoneLabelAt(k, r, tw);
    uprightAt(ctx, lx, ly, () => { const zf = Math.max(1, 1.1 / pxPerU()); ctx.translate(lx, ly); ctx.scale(zf, zf); ctx.translate(-lx, -ly); if (!own) { ctx.fillStyle = "rgba(8,10,20,.78)"; ctx.beginPath(); ctx.roundRect(lx - tw / 2 - 2, ly - 11, tw + 4, 15, 7.5); ctx.fill(); } ctx.fillStyle = own ? "rgba(207,213,223,.6)" : "#f1c453"; ctx.fillText(t, lx, ly); }); }   // your own zone: plain quiet text like PARK, an offer stands out
  if (!calm && !(S.pending && !S.pending.lamp)) drawSigns(); drawPing();   // while you choose a spot for a lamp, the signs step aside
  if (!S.tips.thiefTag) for (const t of thieves) if (!t.gone && !t.sab) {   // only the very first thief gets a name tag (drawn with the badges, above the dark), so the player discovers him; later thieves sneak in the dark
    const lb = Tx`LOPOV · dodirni ga +${THIEF.reward} $`, h = 22 * Math.max(1.5, 22 / (20 * pxPerU())) + 6;
    ctx.font = "700 11px Barlow, sans-serif"; ctx.textAlign = "center"; const tw = ctx.measureText(lb).width + 12, ty = t.y + UPV.y * h, tx = t.x + UPV.x * h;
    uprightAt(ctx, tx, ty, () => { ctx.fillStyle = "rgba(10,10,16,.88)"; ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - 12, tw, 16, 8); ctx.fill(); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#ffd24a"; ctx.fillText(lb, tx, ty); });
  }
  ctx.font = "600 11px Barlow, sans-serif";
  { // Why are the residents unhappy? A bubble over a sad lamp: under the mouse, or for a few seconds after a tap (phones have no hover).
    const ws = (S.hover && slotAt(S.hover, hitR())) || (S.whyAt && performance.now() - S.whyAt < 4500 ? S.sel : null), L = ws && ws.lamp;
    if (L && avail(ws) && (L.mood ?? moodOf(ws, L.m)[0]) < 0) {
      const why = moodOf(ws, L.m)[1] || Tx("Stanarima se ova lampa ne sviđa."); ctx.font = "500 10px Barlow, sans-serif"; ctx.textAlign = "left";
      const lines = []; let ln = ""; for (const w of why.split(" ")) { const t = ln ? ln + " " + w : w; if (ctx.measureText(t).width > 150 && ln) { lines.push(ln); ln = w; } else ln = t; } if (ln) lines.push(ln);
      const head = Tx("Zašto su stanari tužni?"), bw = Math.max(...lines.map(l => ctx.measureText(l).width), ctx.measureText(head).width + 4) + 14, bh = 18 + lines.length * 12, top = ws.y - 30 - LPH(ws) - bh;
      uprightAt(ctx, ws.x, ws.y, () => { const zf = Math.max(1, 1.1 / pxPerU()); ctx.translate(ws.x, ws.y); ctx.scale(zf, zf); ctx.translate(-ws.x, -ws.y);
        const x0 = ws.x - bw / 2; ctx.fillStyle = "rgba(14,16,28,.94)"; ctx.strokeStyle = "#ff8a7a"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x0, top, bw, bh, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ws.x - 5, top + bh); ctx.lineTo(ws.x, top + bh + 6); ctx.lineTo(ws.x + 5, top + bh); ctx.fill();
        ctx.fillStyle = "#ff8a7a"; ctx.font = "700 10px Barlow, sans-serif"; ctx.fillText(head, x0 + 7, top + 12);
        ctx.fillStyle = "#eef0f6"; ctx.font = "500 10px Barlow, sans-serif"; lines.forEach((l, i) => ctx.fillText(l, x0 + 7, top + 25 + i * 12)); });
      ctx.textAlign = "center"; ctx.font = "600 11px Barlow, sans-serif";
    }
  }
  // radar preview
  const hov = S.hover && slotAt(S.hover, hitR());
  const target = S.tool ? S.pending || hov : hov || S.sel;
  const lampTool = toolModel();
  if (lampTool && target && !target.lamp) for (const s of slots) if (isOn(s) && s !== target && Math.hypot(s.x - target.x, s.y - target.y) < (lr(s) + lampTool.r) * LIGHT_K) { ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, lr(s) * LIGHT_K, 0, 6.28); ctx.stroke(); }
  if (target && avail(target) && S.tool !== "ref") {
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(target.x, target.y, 11, 0, 6.28); ctx.stroke();
    if (lampTool && !target.job && (!target.lamp || target.lamp.m.f !== lampTool.f)) drawRadar(target, lampTool);
  }
  if (S.tool === "ref" && S.hover && S.phase === "night") { ctx.strokeStyle = "rgba(214,240,255,.7)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(S.hover.x, S.hover.y, REF.r * LIGHT_K, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); }
  // locked old quarter
  if (!S.unlocked) {
    ctx.fillStyle = "rgba(6,8,16,.78)"; ctx.fillRect(0, LOCK_Y, W, H - LOCK_Y);
    ctx.strokeStyle = "rgba(241,196,83,.14)"; ctx.lineWidth = 6;
    for (let x = -300; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 285, LOCK_Y); ctx.stroke(); }
    ctx.strokeStyle = "#8a7a4a"; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(0, LOCK_Y); ctx.lineTo(W, LOCK_Y); ctx.stroke(); ctx.setLineDash([]);
if (!calm) uprightAt(ctx, W / 2, LOCK_Y + 34, () => {   // a small card: name, what it likes, price
      const x = W / 2, y = LOCK_Y + 34, a = Tx("STARI KVART"), b = Tx("Voli klasično svetlo"), c = `${PLOT_COST} $`, F1 = "700 17px Barlow Condensed, sans-serif", F2 = "500 11px Barlow, sans-serif", F3 = "700 13px Barlow Condensed, sans-serif";
      ctx.font = F1; const wa = ctx.measureText(a).width; ctx.font = F2; const wb = ctx.measureText(b).width; ctx.font = F3; const wc = ctx.measureText(c).width + 14, wl = Math.max(wa, wb), w = wl + wc + 34, x0 = x - w / 2;
      ctx.fillStyle = "rgba(8,10,20,.55)"; ctx.beginPath(); ctx.roundRect(x0, y - 20, w, 40, 10); ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#ece6d6"; ctx.font = F1; ctx.fillText(a, x0 + 12, y - 2); ctx.fillStyle = "rgba(255,200,130,.85)"; ctx.font = F2; ctx.fillText(b, x0 + 12, y + 13);
      ctx.fillStyle = "rgba(241,196,83,.16)"; ctx.beginPath(); ctx.roundRect(x0 + w - wc - 10, y - 10, wc, 20, 10); ctx.fill(); ctx.textAlign = "center"; ctx.font = F3; ctx.fillStyle = "#f1c453"; ctx.fillText(c, x0 + w - wc / 2 - 10, y + 4.5); });
  }
  ctx.textAlign = "center";
  for (const f of floats) {
    const money = /\$|^\+\d/.test(f.text), sz = f.big ? 21 : money ? 18 : 14, k = f.t / 1.4, pop = f.t < .12 ? .7 + f.t / .12 * .3 : 1, y = f.y - f.t * 26;
    ctx.font = `800 ${Math.round(sz * pop)}px Barlow Condensed, sans-serif`; ctx.globalAlpha = 1 - k * k;
    ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(5,8,16,.85)"; ctx.lineJoin = "round"; ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = money && f.col === "#7ed39a" ? "#ffd84a" : f.col; ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
  // badges (faded while choosing a lamp, so the top of the map stays clear)
  ctx = octx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ocv.width, ocv.height);   // flat overlay: not leaned back
  const osc = ocv.width / W, UK = badgeK(), UW = W / UK; ctx.setTransform(osc * UK, 0, 0, osc * UK, 0, 0);
  const compact = UW < 520;
  ctx.globalAlpha = calm ? 0 : !S.tool ? 1 : MAP ? .85 : ISO && !compact ? 1 : 0;   // computer, isometric: the corners are empty anyway; elsewhere the notes step aside completely, half-visible text was only noise
  ctx.font = "600 13px Barlow, sans-serif"; ctx.textAlign = "left";   // phone: one thin row of small chips, so the map stays free
  const toneLine = d => { const t = districtTone(d); return t.tones.size === 0 ? null : t.tone ? [Tx`${d === "novi" ? Tx("Kvart") : Tx("Stari kvart")}: sve ${t.tone} svetlo +25%`, "#7ed39a"] : [Tx`${d === "novi" ? Tx("Kvart") : Tx("Stari kvart")}: mešano svetlo, bez bonusa`, "#f1c453"]; };
  const sp = Math.round(S.sat * 100);
  const gl = MAP && S.goal >= 1 ? (S.auto ? Tx("Kvart radi sam") : Tx("Cilj: automatizuj kvart")) : S.goal === 0 ? Tx`Cilj: osvetli ceo kvart (${Math.floor(S.cover * 100)}%)` : S.goal === 1 ? Tx("Cilj: kupi stari kvart") : S.goal === 2 ? Tx`Cilj: osvetli i stari kvart (${Math.floor(S.cover * 100)}%)` : "";
  const wl0 = S.phase === "night" && S.tariff > 1 ? Tx("Skupa struja +40%") : "";
  const wl = spicLabel() || rushLabel() || evLabel() || (S.phase === "night" ? WX_LABEL() : "");
  const hl = S.phase === "day" ? Tx("Dan: popravke −50%") : S.patrol ? Tx("Patrola obilazi kvart…") : S.calm > 0 ? Tx`Mirno još ${fmtT(S.calm)}` : S.night < GANG_N ? Tx("Huligani dolaze od 2. noći") : BL && S.night === 1 && S.phase === "night" ? (MAP && (isMy(MAP) || IZM) ? Tx`Težina ${BL + 1}: banda te već zna` : Tx`Težina Borče ${BL + 1}: banda te već zna`) : "";
  let ly;
  if (compact) {
    ctx.font = "600 12px Barlow, sans-serif"; const chips = [];
    const sc2 = sp > 60 ? "#7ed39a" : sp > 30 ? "#f1c453" : "#ff9d8f";
    chips.push({w:ctx.measureText(sp + "%").width + 30, draw:(x, y) => { face(x + 12, y + 10, sp > 60 ? 1 : sp > 30 ? 0 : -1); ctx.fillStyle = sc2; ctx.fillText(sp + "%", x + 22, y + 15); }});   // satisfaction
    const tones = [MAP ? DIST0 : "novi", S.unlocked && !MAP ? "stari" : null].filter(Boolean).map(d => districtTone(d)).filter(t => t.tones.size);
    for (const t of tones) { const ok = !!t.tone, tx = ok ? "+25%" : "0%"; chips.push({w:ctx.measureText(tx).width + 26, draw:(x, y) => { ctx.fillStyle = ok ? "#7ed39a" : "#f1c453"; ctx.beginPath(); ctx.arc(x + 10, y + 10, 3.5, 0, 6.28); ctx.fill(); ctx.fillText(tx, x + 18, y + 15); }}); }   // same light colour bonus
    if (TOWN) { const t = `${cityName().slice(0, 14)} ${cityPctT()}%`; chips.push({w:ctx.measureText(t).width + 14, draw:(x, y) => { ctx.fillStyle = "#f1c453"; ctx.fillText(t, x + 7, y + 15); }}); }   // how much of the whole town is lit
    if (gl && S.goal !== 0 && S.goal !== 2) { const t = gl; chips.push({w:ctx.measureText(t).width + 14, draw:(x, y) => { ctx.fillStyle = "#f1c453"; ctx.fillText(t, x + 7, y + 15); }}); }
    if (raceLabel()) { const t = raceLabel(); chips.push({w:ctx.measureText(t).width + 14, draw:(x, y) => { ctx.fillStyle = "#9cc8ee"; ctx.fillText(t, x + 7, y + 15); }}); }
    const alert = [reqLabel(), wl, wl0, S.heat ? Tx("Toplotna mapa: crveno = nezadovoljni") : "", hl].find(Boolean);
    if (alert) chips.push({w:ctx.measureText(alert).width + 14, draw:(x, y) => { ctx.fillStyle = "#c9cfdb"; ctx.fillText(alert, x + 7, y + 15); }});
    let x = 6, y = 6;
    for (const c of chips) { if (x + c.w > UW - 6 && x > 6) { x = 6; y += 24; } ctx.fillStyle = "rgba(8,10,20,.78)"; ctx.beginPath(); ctx.roundRect(x, y, c.w, 20, 10); ctx.fill(); c.draw(x, y); x += c.w + 5; }
    ly = y + 22; S.hudB = (y + 24) * UK;
  } else {
  const mixed = l => l && l[1] !== "#7ed39a" ? l : null;   // the light colour bonus is mentioned only while it is missing
  const left = [mixed(toneLine(MAP ? DIST0 : "novi")), S.unlocked && !MAP ? mixed(toneLine("stari")) : null, [S.moodSad ? Tx`Zadovoljstvo ${sp}% · nesrećni uz ${S.moodSad} lamp${S.moodSad === 1 ? "u" : "i"}` : Tx`Zadovoljstvo ${sp}%`, sp > 60 ? "#7ed39a" : sp > 30 ? "#f1c453" : "#ff9d8f", true], TOWN ? [Tx`${cityName()}: osvetlio si ${cityPctT()}% grada`, "#f1c453"] : null].filter(Boolean);
  left.forEach(([t, c, f], i) => { const w2 = ctx.measureText(t).width + 16 + (f ? 16 : 0); ctx.fillStyle = "rgba(8,10,20,.8)"; ctx.fillRect(8, 8 + i * 26, w2, 22); if (f) face(22, 19 + i * 26, sp > 60 ? 1 : sp > 30 ? 0 : -1); ctx.fillStyle = c; ctx.fillText(t, f ? 32 : 16, 24 + i * 26); });
  ly = 8 + left.length * 26;
  ctx.textAlign = "right";
  const rl = [gl, raceLabel(), reqLabel(), hl, wl, wl0, S.heat ? Tx("Toplotna mapa: crveno = nezadovoljni") : ""].filter(Boolean);
  const lw = left.map(([t, c, f]) => ctx.measureText(t).width + 16 + (f ? 16 : 0));   // on a narrow screen the right badges go under the left ones instead of over them
  const ro = rl.some((t, i) => ctx.measureText(t).width + 16 + (i < lw.length ? lw[i] : i === lw.length ? 160 : 0) + 24 > UW) ? ly + 14 - 8 : 0;
  S.hudB = Math.max(ly + 14, rl.length ? ro + 8 + rl.length * 26 : 0) * UK;   // where the top badges end (map width units), the banner goes under them
  rl.forEach((t, i) => { const w2 = ctx.measureText(t).width + 16; ctx.fillStyle = "rgba(8,10,20,.8)"; ctx.fillRect(UW - 8 - w2, ro + 8 + i * 26, w2, 22); ctx.fillStyle = t === gl ? "#f1c453" : "#c9cfdb"; ctx.fillText(t, UW - 16, ro + 24 + i * 26); });
  }
  // the gang meter lives under the map (#gang), where it stays readable on any screen
  ctx.textAlign = "left";
  if (S.flashCd > 0) { ctx.fillStyle = "rgba(8,10,20,.8)"; ctx.fillRect(8, ly + 14, 130, 20); ctx.fillStyle = "#8f98ae"; ctx.font = "500 12px Barlow, sans-serif"; ctx.fillText(Tx("Baterija se puni…"), 16, ly + 28); }
  ctx = ctx0; VT(ctx);
  ctx.globalAlpha = 1;
  drawReq();
  if (S.mission && S.mission.type === "house" && S.phase === "night") { const h = houses[S.mission.house];
    if (h) { const ok = !S.mission.fail, pu = .6 + .4 * Math.sin(performance.now() / 250);
      ctx.strokeStyle = ok ? `rgba(126,211,154,${pu})` : "rgba(255,107,91,.8)"; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); { const o = up(BZ(h)); ctx.strokeRect(h.x - 4 + o.x, h.y - 4 + o.y, h.w + 8, h.h + 8); } ctx.setLineDash([]);
      ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; const tx = ok ? Tx("ČUVAJ") : "OBIJENA"; const w = ctx.measureText(tx).width + 10, o = up(BZ(h)), ax = h.cx + o.x, ay = h.y + o.y;
      uprightAt(ctx, ax, ay, () => { ctx.fillStyle = "rgba(8,10,20,.85)"; ctx.fillRect(ax - w / 2, ay - 22, w, 16); ctx.fillStyle = ok ? "#7ed39a" : "#ff6b5b"; ctx.fillText(tx, ax, ay - 10); }); } }
  for (const t of thieves) if (t.rep > 0) {   // residents reported this thief
    const pu = (performance.now() / 200 | 0) % 2, by = boundY(), tq = proj(t.x, t.y), eq = unproj(clamp(tq.x, VX + 16 / VZ, VX + (pbox().w - 16) / VZ), clamp(tq.y, VY + 16 / VZ, VY + (VSH() - 16) / VZ)), ex = eq.x, ey = eq.y; void by;
    ctx.strokeStyle = pu ? "#ff6b5b" : "#ffd84a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(t.x, t.y, 13, 0, 6.28); ctx.stroke();
    ctx.fillStyle = "#ffd84a"; ctx.strokeStyle = "#0b1120"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ey - 11); ctx.lineTo(ex + 11, ey + 8); ctx.lineTo(ex - 11, ey + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0b1120"; ctx.font = "800 13px Barlow, sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", ex, ey + 6);
  }
  for (const t of thieves) if (t.state === "work") {   // break-in alert, drawn above the badges so it is never hidden
    const k = t.work / (t.sab ? SAB.work : THIEF.work), pulse = (performance.now() / 250 | 0) % 2;
    ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(t.x, t.y, 15, 0, 6.28); ctx.stroke();
    ctx.strokeStyle = pulse ? "#ff6b5b" : "#f1c453"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, 15, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke();
    const lbl = t.sab ? Tx("GASI GENERATOR!") : t.g.kind === "car" ? Tx("KRADE KOLA!") : t.g.kind === "spot" ? Tx("PLJAČKA!") : Tx("OBIJA STAN!"); ctx.font = "700 14px Barlow Condensed, sans-serif"; ctx.textAlign = "center";
    const ly2 = t.y < 40 ? t.y + 32 : t.y - 20, tw = ctx.measureText(lbl).width + 8;
    uprightAt(ctx, t.x, t.y, () => { ctx.fillStyle = "rgba(8,10,20,.85)"; ctx.fillRect(t.x - tw / 2, ly2 - 12, tw, 16); ctx.fillStyle = "#ffd84a"; ctx.fillText(lbl, t.x, ly2); });
  }
  ctx = octx;
  { const k = Math.min(1, 640 / osW), wk = W / k, hk = W * osH / osW / k; ctx.setTransform(osc * k, 0, 0, osc * k, 0, 0);   // attribution stays on the screen, not on the map
  if (MAP && !IZM) { ctx.font = "600 11px Barlow, sans-serif"; ctx.textAlign = "right"; ctx.fillStyle = "rgba(8,10,20,.7)"; ctx.fillRect(wk - 166, hk - 20, 160, 16); ctx.fillStyle = "#c9cfdb"; ctx.fillText(Tx("© OpenStreetMap saradnici"), wk - 10, hk - 8); ctx.textAlign = "left"; }
  ctx.setTransform(osc * k, 0, 0, osc * k, (ocv.width - W * osc * k) / 2, 0); }   // banners: a box in the middle of the screen, never wider than a phone screen
  if (S.banner) {
    const b = S.banner, k = Math.min(1, 640 / osW), t = (performance.now() - b.t0) / 1000;
    if (b.dur == null) b.dur = clamp(2.2 + (b.title.length + b.sub.length) / 45, 2.5, 4.5);
    const a = Math.min(1, t * 4, (b.dur - t) * 3);
    if (t > b.dur) { S.banner = null; S.bannerR = null; } else {
      const bw = Math.min(W - 32, 520), x0 = (W - bw) / 2, y0 = Math.round((S.hudB || 70) / k + 8);
      ctx.font = "500 14px Barlow, sans-serif"; const lines = wrapLines(b.sub, bw - 28), h = 44 + lines.length * 18;
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = "rgba(8,10,20,.9)"; ctx.beginPath(); ctx.roundRect(x0, y0, bw, h, 12); ctx.fill();
      ctx.strokeStyle = "#f1c453"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#f1c453"; ctx.font = "700 24px Barlow Condensed, sans-serif"; ctx.fillText(b.title, W / 2, y0 + 30);
      ctx.fillStyle = "#ece6d6"; ctx.font = "500 14px Barlow, sans-serif"; lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + 50 + i * 18));
      ctx.globalAlpha = 1; ctx.textAlign = "left";
      const dpr = ocv.width / osW, m = ctx.getTransform(); S.bannerR = {x:(m.e + x0 * m.a) / dpr, y:(m.f + y0 * m.d) / dpr, w:bw * m.a / dpr, h:h * m.d / dpr};   // css px inside the stage, for tap to close
    }
  }
  ctx = ctx0;
}
function drawGang() {
  const G = S.gang, now = performance.now();
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  // zones the gang avoids
  const zLab = [];
  for (const z of zones) {
    if (z.y > boundY()) continue;
    const quiet = S.phase === "day" && !(S.hover && Math.hypot(S.hover.x - z.x, S.hover.y - z.y) < z.r);   // by day nobody comes: only a faint ring, the rest at night or under the mouse
    if (quiet) { ctx.strokeStyle = "rgba(126,211,154,.2)"; ctx.lineWidth = 1.2; ctx.setLineDash(z.perm ? [] : [5, 6]); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); continue; }
    ctx.fillStyle = z.perm ? "rgba(126,211,154,.10)" : "rgba(126,211,154,.06)"; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fill();
    ctx.strokeStyle = z.perm ? "rgba(126,211,154,.6)" : "rgba(126,211,154,.5)"; ctx.lineWidth = 1.5; ctx.setLineDash(z.perm ? [] : [5, 6]);
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = "600 11px Barlow, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(8,10,20,.7)";
    const n = Math.max(1, z.until - S.night + (S.phase === "day" ? 0 : 1)), hv = S.hover && Math.hypot(S.hover.x - z.x, S.hover.y - z.y) < z.r;   // the full sentence only under the mouse; otherwise a short tag, and only one per spot
    if (!hv && zLab.some(q => Math.hypot(q.x - z.x, q.y - z.y) < 60)) continue; zLab.push(z);
    const t = z.perm ? (hv ? Tx("banda se iselila") : "🛡") : hv ? Tx`zatvoreno za bandu · ${n} n.` : `🛡 ${n} n.`, tw = ctx.measureText(t).width + 8;
    { const fs = ctx.fillStyle; uprightAt(ctx, z.x, z.y + z.r, () => { ctx.fillStyle = fs; ctx.fillRect(z.x - tw / 2, z.y + z.r - 16, tw, 14); ctx.fillStyle = "#9fe0b3"; ctx.fillText(t, z.x, z.y + z.r - 5); }); }
  }
  if (!G.gone) {
    // routes: open ones red and moving, closed ones grey
    const rs = routesNow(), open = rs.map(routeOpen);
    rs.forEach((r, i) => {
      ctx.strokeStyle = open[i] ? "rgba(255,80,70,.24)" : "rgba(150,160,180,.14)"; ctx.lineWidth = open[i] ? 1.6 : 1.2;   // quiet, so the hooligans stand out more than their paths
      ctx.setLineDash(open[i] ? [4, 11] : [3, 10]); ctx.lineDashOffset = open[i] ? -now / 50 : 0;
      ctx.beginPath(); r.pts.forEach(([x, y], k) => { const o = (i - 2) * 2.2; k ? ctx.lineTo(x + o, y + o) : ctx.moveTo(x + o, y + o); }); ctx.stroke();
    });
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }
  // the gang's quarter past the left edge: a red strip with three street exits
  ctx.fillStyle = G.gone ? "rgba(90,96,110,.6)" : "rgba(170,30,30,.65)"; ctx.fillRect(0, GANG_Y[0], 5, GANG_Y[1] - GANG_Y[0]);
  for (const e of ENTRIES) { ctx.fillStyle = G.gone ? "#6b7280" : "#ff4a3a"; ctx.beginPath(); ctx.moveTo(0, e - 9); ctx.lineTo(9, e); ctx.lineTo(0, e + 9); ctx.closePath(); ctx.fill(); }
  ctx.save(); ctx.translate(14, GANG_Y[2]); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = G.gone ? "rgba(60,66,80,.9)" : "rgba(120,20,20,.92)"; ctx.fillRect(-34, -10, 68, 20);
  ctx.fillStyle = G.gone ? "#aab" : "#ffd0c8"; ctx.font = "700 14px Barlow Condensed, sans-serif"; ctx.textAlign = "center"; ctx.fillText(G.gone ? Tx("ISELILI SE") : Tx("BANDA"), 0, 5);
  ctx.restore();
  ctx.restore(); ctx.textAlign = "left";
}
function wrapLines(t, maxW) { const out = []; let line = ""; for (const w of t.split(" ")) { const test = line ? line + " " + w : w; if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; } if (line) out.push(line); return out; }
function wrapText(t, x, y, maxW, lh) {
  const words = t.split(" "); let line = "";
  for (const w of words) { const test = line ? line + " " + w : w; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = test; }
  if (line) ctx.fillText(line, x, y);
}
function drawVan(v) {
  const al = v.al ?? 1; if (al < .03) return; if (al < 1) { ctx.save(); ctx.globalAlpha = al; drawVan1(v); ctx.restore(); } else drawVan1(v);
}
function drawVan1(v) {
  const home = v.state === "home", now = performance.now();
  if ((v.state === "drive" || v.state === "return") && S.phase === "night") {   // two headlight beams on the road ahead
    ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.va != null ? v.va : v.ang); const g = ctx.createLinearGradient(14, 0, 56, 0); g.addColorStop(0, "rgba(255,244,210,.45)"); g.addColorStop(1, "rgba(255,244,210,0)"); ctx.fillStyle = g;
    for (const sy of [-4, 4]) { ctx.beginPath(); ctx.moveTo(12, sy - 1.2); ctx.lineTo(52, sy * 2.6 - 7); ctx.lineTo(52, sy * 2.6 + 7); ctx.lineTo(12, sy + 1.2); ctx.closePath(); ctx.fill(); }
    ctx.restore(); }
  const busy = v.state === "drive" || v.state === "return" || v.state === "work";
  drawVehicle(v, v.x, v.y, v.ang + (v.yaw || 0), "van", v.nar ? NAR_CAR[v.nar - 1] : LOOK.van || (S.armor ? "#8b939e" : "#f1efe6"), S.phase === "night" && busy ? "on" : "off", (P, z, L, Wd, k, box) => {   // on the roof: ladder, folded crane, beacon
    const line = (a0, b0, a1, b1) => { const p = P(a0, b0, z), q = P(a1, b1, z); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); };
    if (S.armor) { ctx.fillStyle = "#5d6470"; for (const a of [-.7, -.2, .3]) for (const b of [-.7, .7]) { const p = P(L * a, Wd * b, z); ctx.fillRect(p.x - .8, p.y - .8, 1.6, 1.6); } }
    if (!S.crane) { ctx.strokeStyle = "#8d96a6"; ctx.lineWidth = 1.2 * k; ctx.beginPath(); line(-L * .9, -Wd * .4, L * .35, -Wd * .4); line(-L * .9, Wd * .4, L * .35, Wd * .4);
      for (let a = -.85; a <= .3; a += .17) line(L * a, -Wd * .4, L * a, Wd * .4); ctx.stroke(); }
    else {   // the crane upgrade: a yellow turret at the back, a folded boom over the cab and a work basket at its tip
      box(-L * .85, -L * .45, Wd * .55, z, z + 2.2 * k, "#e0a800");
      const p0 = P(-L * .62, 0, z + 2.2 * k), p1 = P(L * .5, 0, z + 3.4 * k);
      ctx.lineCap = "round"; ctx.strokeStyle = "#7a5c00"; ctx.lineWidth = 3.2 * k; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.2 * k; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); ctx.lineCap = "butt";
      box(L * .42, L * .78, Wd * .45, z + 1.6 * k, z + 4.6 * k, "#f2b705", {face:(i, pts) => fillQ(quadAt(pts, .15, .85, .55, .85), "rgba(0,0,0,.25)")});   // basket
    }
    const b = P(L * .55, 0, z + 1.5 * k);
    if (busy) uprightAt(ctx, b.x, b.y, () => { const on = (now / 200 | 0) % 2; ctx.fillStyle = "#3a3f4a"; ctx.fillRect(b.x - 3.2 * k, b.y, 6.4 * k, 1.6 * k);
      ctx.fillStyle = ctx.shadowColor = on ? "#ff8a1f" : "#ffd24a"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(b.x, b.y - .4 * k, 2.4 * k, Math.PI, 0); ctx.fill(); ctx.shadowBlur = 0; });
  });
  if (v.state === "work" && v.job && v.job.slot) {   // ladder (or the crane basket) raised to the lamp
    const s = v.job.slot; ctx.strokeStyle = S.crane ? "#facc15" : "#c9cfd8"; ctx.lineWidth = 1.4; const dx = s.x - v.x, dy = s.y - v.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 2.5, ny = dx / l * 2.5;
    ctx.beginPath(); ctx.moveTo(v.x + nx, v.y + ny); ctx.lineTo(s.x + nx, s.y + ny); ctx.moveTo(v.x - nx, v.y - ny); ctx.lineTo(s.x - nx, s.y - ny);
    for (let k = .15; k < 1; k += .15) { ctx.moveTo(v.x + dx * k + nx, v.y + dy * k + ny); ctx.lineTo(v.x + dx * k - nx, v.y + dy * k - ny); } ctx.stroke();
  }
}
let gainCache = {key:"", v:0, at:0};
function drawRadar(s, m) {
  const rr = m.r * LIGHT_K, now = performance.now();
  ctx.save(); ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, 6.28); ctx.clip();
  ctx.fillStyle = `rgba(${m.col},.14)`; ctx.fillRect(s.x - rr, s.y - rr, rr * 2, rr * 2);
  ctx.fillStyle = "rgba(255,107,91,.22)";
  for (const o of slots) if (isOn(o) && o !== s) { ctx.beginPath(); ctx.arc(o.x, o.y, lr(o) * LIGHT_K, 0, 6.28); ctx.fill(); }
  const a = now / 700 % 6.283, g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr);
  g.addColorStop(0, `rgba(${m.col},.45)`); g.addColorStop(1, `rgba(${m.col},.05)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, rr, a - .5, a); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = `rgba(${m.col},.9)`; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, 6.28); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = `rgba(${m.col},.25)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, rr * .5, 0, 6.28); ctx.stroke();
  const key = s.id + m.id + Math.round(s.x) + "," + Math.round(s.y);
  if (gainCache.key !== key || now - gainCache.at > 400) gainCache = {key, v:coverGain(s, m), at:now};
  const [mood, why] = moodOf(s, m);
  const before = districtTone(s.district), after = districtTone(s.district, {slot:s, m});
  const toneTxt = after.bonus > before.bonus ? Tx("Ista boja svetla: +25% prihoda") : after.bonus < before.bonus ? Tx("Kvari bonus za istu boju svetla") : null;
  const lines = [[Tx`+${gainCache.v}% svetla` + (!s.lamp && brushOn() ? ` · ${instCost(m, s)} $` : ""), gainCache.v < 2 ? "#ff9d8f" : "#7ed39a", "700 18px Barlow Condensed, sans-serif"],
    [why, mood > 0 ? "#7ed39a" : mood < 0 ? "#ff9d8f" : "#c9cfdb", "500 12px Barlow, sans-serif"]];
  if (toneTxt) lines.push([toneTxt, after.bonus > before.bonus ? "#7ed39a" : "#f1c453", "500 12px Barlow, sans-serif"]);
  const stop = !s.lamp && S.pending === s && brushOn() && !drag ? brushStop(s, m) : "";   // why the brush did not put this one up by itself
  if (stop && stop !== why) lines.push([stop, "#ff9d8f", "600 12px Barlow, sans-serif"]);
  else if (!s.lamp && m.power > genCap() * OVER_MAX - S.used) lines.push([Tx("Generator je pun: neće svetleti. Uzmi štedljivu ili jači generator."), "#ff9d8f", "600 12px Barlow, sans-serif"]);
  ctx.textAlign = "center";
  let bw = 0; for (const [t, , f] of lines) { ctx.font = f; bw = Math.max(bw, ctx.measureText(t).width); }
  bw += 34; const bh = 10 + lines.length * 17;
  // the card stands up above the ring (in ISO it lay flat on the ground before), kept inside the screen
  const p0 = proj(0, 0), px1 = proj(1, 0), py1 = proj(0, 1), ry = rr * Math.hypot(px1.y - p0.y, py1.y - p0.y);   // ring's half height on screen
  uprightAt(ctx, s.x, s.y, () => {
    const m = ctx.getTransform(), cw = ctx.canvas.width, ch = ctx.canvas.height, sx = v => m.a * v + m.e, sy = v => m.d * v + m.f, ux = q => (q - m.e) / m.a, uy = q => (q - m.f) / m.d;
    const bx = Math.min(ux(cw) - 6 - bw / 2, Math.max(ux(0) + 6 + bw / 2, s.x)), top = uy(ch * .09);
    let by = s.y - ry - bh - 6; if (by < top) by = s.y + ry + 6; if (sy(by + bh) > ch - 4) by = Math.max(top, s.y - bh / 2);
    ctx.fillStyle = "rgba(8,10,20,.9)"; ctx.beginPath(); ctx.roundRect(bx - bw / 2, by, bw, bh, 6); ctx.fill();
    face(bx - bw / 2 + 12, by + 15, mood);
    lines.forEach(([t, c, f], i) => { ctx.font = f; ctx.fillStyle = c; ctx.fillText(t, bx + 8, by + 20 + i * 17 - (i ? 2 : 0)); });
  });
  ctx.textAlign = "left";
}

// ---------- Phone layout: fit the map, shop sheet ----------
const mq = matchMedia("(max-width:899px)"), wrapEl = $("stageWrap"), stageEl = $("stage");
let lastVH = 0;
// The map takes all the free space: on a phone the full width, on a computer the whole window next to the shop.
// When the screen is smaller than the map you scroll it with a finger or the mouse; zoomed out, the town's outskirts show around it.
function fitStage() {
  if (mq.matches && document.body.classList.contains("shop-open")) return;   // phone: the shop is a sheet over the map; the bar under the map leaves the layout, but the map keeps its size (a resize rebuilt every canvas and lagged each shop tap)
  let aw = wrapEl.clientWidth, ah;
  if (mq.matches) { wrapEl.style.height = ""; ah = wrapEl.getBoundingClientRect().height; }
  else { wrapEl.style.height = ""; ah = wrapEl.getBoundingClientRect().height; }
  aw = Math.max(120, aw); ah = Math.max(120, ah);
  const w = mq.matches ? Math.floor(Math.min(aw, Math.max(ah * W / VH(), ah * 1.5))) : Math.floor(aw), h = mq.matches && !ISO ? Math.floor(Math.min(ah, w * VH() / W)) : Math.floor(ah);   // isometric: the map always takes all the free height (it zooms and pans)   // computer: the whole free area
  stageEl.style.width = w + "px"; stageEl.style.height = h + "px"; stageEl.style.aspectRatio = ""; layoutTilt();
  lastVH = VH();
}
new ResizeObserver(fitStage).observe(wrapEl); mq.addEventListener("change", fitStage); addEventListener("resize", fitStage); fitStage();
let shopPaused = false;
function setShop(open) {
  document.body.classList.toggle("shop-open", open);
  if (open) { shopPaused = S.started && !S.paused; if (shopPaused) S.paused = true; }
  else if (shopPaused) { S.paused = false; shopPaused = false; }
  if (!open) fitStage();   // the screen may have turned while the shop was open
  setPauseLabel();
}
const setSide = off => { document.body.classList.toggle("side-off", off); try { localStorage.setItem("lightThemUp.sideOff", off ? "1" : ""); } catch (e) {} };
try { if (localStorage.getItem("lightThemUp.sideOff")) document.body.classList.add("side-off"); } catch (e) {}
$("btnShop").onclick = () => setShop(true); $("btnShop2").onclick = () => mq.matches ? setShop(true) : setSide(!document.body.classList.contains("side-off"));
$("btnShopClose").onclick = () => setShop(false);
$("scrim").onclick = () => setShop(false);
for (const id of ["upPlot", "upPatrol", "upCop", "upPlow"]) $(id).addEventListener("click", () => { if (mq.matches) setTimeout(() => setShop(false), 250); });   // these show something new on the map; a generator, van or speed buy keeps the shop open (Borko: maybe I need something else too)
setInterval(() => { if (S.started && !S.paused) save(); }, 4000);
window.__game = {freeSpot, yardOk, PARKS, MSEG, XS, get MAP() { return MAP; }, spawnThief, CARS, get thieves() { return thieves; }, S, slots, houses, FIXTURES, BULBS, ROUTES, combo, computeCover, moodOf, districtTone, step, routeOpen, spawnHood, scare, tapSlot, save, readSave, load,
  view: () => ({VZ, VX, VY, VSH:VSH(), VH:VH(), W, cssW, PW:pbox().w, ISO}), proj, toWorld, cv2scr, scr2cv, setView: (z, x, y) => setView(z, x, y),
  get hoods() { return hoods; }, get zones() { return zones; }, get jobs() { return jobs; }, get traffic() { return traffic; }, get peds() { return peds; }, get vans() { return vans; }, get strays() { return strays; }, walkers, vDim, vOff, addVan, spawnCar, startPatrol, buyCop, buyPlow, snowAt, snowClean, snowCells, get plow() { return plow; }, get copCar() { return copCar; }, spawnBoss, spawnSab, colGive, planHard, hardLv, genWarn, izDone, drawBg, narMake, narTick, narStart, narDone, narCalc, narF, narLv, narShow, NAR_F, NAR_B, NAR_C, narVanBuy, ugMake, ugTick, spicTick, spicDeal, ugPerk, UG_T, UG_LV, genCap, goalsOpen, narAway, galaMake, galaTick, galaCheck, galaRoute, galaShow, GALA, HQ, showAt, DEPR, setPhase:p => { S.phase = p; S.dark = p === "night" ? .78 : .12; }};


// ---------- Map zoom (every map): two fingers pinch and move, one finger or the mouse moves the map, mouse wheel, + − and ⤢ ----------
const ZKEY = (MAP ? "lightThemUp.zoom4" : "lightThemUp.zoomQ4") + (ISO ? "i" : "");
function setView(z, x, y) {
  VZ = z; VX = x; VY = y; fixView(); bgLater();
  try { localStorage.setItem(ZKEY, VZ.toFixed(2)); } catch (e) {}
}
let bgT = null, bgLast = 0;
function bgLater() {   // moving: redraw only when the margin runs out; zooming: stretch the old picture, redraw sharp when the fingers stop
  const zoomed = Math.abs(VZ / bgV.z - 1) > .002, dx = (VX - bgV.x) * sc * VZ, dy = (VY - bgV.y) * sc * VZ;
  const out = Math.abs(dx) > cv.width * BGM * .92 || Math.abs(dy) > cv.height * BGM * .92;
  clearTimeout(bgT);
  if (!zoomed && !out) return;
  if (out && !zoomed) { bgLast = performance.now(); drawBg(); return; }
  bgT = setTimeout(() => { bgLast = performance.now(); drawBg(); }, 140);
}
function zoomAt(z, ux, uy) { const wx = ux / VZ + VX, wy = uy / VZ + VY, nz = clamp(z, zMin(), ZMAX); setView(nz, wx - ux / nz, wy - uy / nz); }
{
  $("zoomBox").hidden = false;
  resize();
  let z0 = ISO ? (mq.matches ? 2.2 : 1.2) * (MAP ? 1.3 : 1) : (mq.matches ? 1 : Math.max(zMin(), Math.min(1, 1.6 * W / cssW))) * (MAP ? (mq.matches ? 1.4 : 1.15) : 1); try { const v = parseFloat(localStorage.getItem(ZKEY)); if (v > 0) z0 = v; } catch (e) {}
  { const P = pbox(); VZ = z0; fixView(); VX = P.x0 + (P.w - P.w / VZ) / 2; VY = MAP || ISO ? P.y0 + (P.h - VSH() / VZ) / 2 : P.y0; fixView(); drawBg(); }   // the invented quarter starts at the top, where the gang and the generator are
  const zc = z => { const c = scrCenterU(); zoomAt(z, c.x, c.y); };
  $("zIn").onclick = () => zc(VZ * 1.35);
  $("zOut").onclick = () => zc(VZ / 1.35);
  $("zFit").onclick = () => { const z = zMin(), C = ISO ? contentBox() : pbox(); setView(z, C.x0 + C.w / 2 - pbox().w / z / 2, C.y0 + C.h / 2 - VSH() / z / 2); try { localStorage.setItem(ZKEY, z); } catch (e) {} };   // whole quarter, centred
  $("zIso").classList.toggle("on", ISO);   // try the isometric view: the page reloads in the other view, the game is saved
  $("zIso").onclick = () => { try { save(); localStorage.setItem("lightThemUp.view", ISO ? "flat" : "iso"); } catch (e) {} const u = new URL(location.href); u.searchParams.delete("iso"); location.replace(u.href); };
  const stage = $("stage"), pts = new Map(); let pinch = null, pan = null, defer = null, replay = false;
  // In Borča a touch is held back until the finger lifts: a short tap acts like before, any drag only moves the map.
  // Only a touch right on the lamp you are placing goes through at once, so that lamp can still be dragged.
  const nearPending = e => { const pd = S.pending; if (!pd || pd.lamp || pd.job) return false; const p = toWorld(e); return Math.hypot(pd.x - p.x, pd.y - p.y) < hitR() * 1.6; };
  const onFigure = e => !S.paused && !!figAt(toWorld(e), e.pointerType !== "mouse");   // a thief or hooligan under the finger: catch him at once, he will not wait for the finger to lift
  const fire = (type, d) => { replay = true; try { cv.dispatchEvent(new PointerEvent(type, {clientX:d.x, clientY:d.y, pointerId:d.id, pointerType:d.type, isPrimary:true, bubbles:true, cancelable:true})); } finally { replay = false; } };
  const unit = e => { const c = scr2cv(e.clientX, e.clientY), pw = pbox().w; return {x:c.u / cssW * pw, y:c.v / cssW * pw}; };
  stage.addEventListener("pointerdown", e => {   // a tap on the banner closes it (and does nothing else); any other tap also closes it
    if (!S.banner) return; const r = S.bannerR, q = scr2cv(e.clientX, e.clientY); S.banner = null; S.bannerR = null;
    if (r && q.u >= r.x && q.u <= r.x + r.w && q.v >= r.y && q.v <= r.y + r.h) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  stage.addEventListener("pointerdown", e => {
    if (e.target !== cv || replay || e.button > 0) return;
    pts.set(e.pointerId, unit(e));
    if (pts.size === 1 && (e.pointerType !== "mouse" || canPan()) && (MAP || canPan()) && !nearPending(e) && !onFigure(e)) { defer = {x:e.clientX, y:e.clientY, id:e.pointerId, type:e.pointerType}; e.stopPropagation(); e.preventDefault(); }
    if (pts.size === 2) {   // second finger: stop whatever the first one started and zoom instead
      cv.dispatchEvent(new Event("pointercancel")); defer = null;
      const [a, b] = [...pts.values()]; pinch = {d:Math.hypot(a.x - b.x, a.y - b.y) || 1, z:VZ, wx:(a.x + b.x) / 2 / VZ + VX, wy:(a.y + b.y) / 2 / VZ + VY}; pan = null;
      e.stopPropagation(); e.preventDefault(); return;
    }
    if (pts.size === 1) pan = {u:unit(e), x:VX, y:VY, on:false};
  }, true);
  stage.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    const u = unit(e); pts.set(e.pointerId, u);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], z = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 1, ZMAX), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      setView(z, pinch.wx - mx / z, pinch.wy - my / z); e.stopPropagation(); return;
    }
    if (pan && !drag && canPan()) {   // one finger on the map with no lamp in hand moves the view
      if (!pan.on && Math.hypot(u.x - pan.u.x, u.y - pan.u.y) > 14) pan.on = true;
      if (pan.on) { setView(VZ, pan.x - (u.x - pan.u.x) / VZ, pan.y - (u.y - pan.u.y) / VZ); e.stopPropagation(); }
    }
    if (defer) { if (Math.hypot(e.clientX - defer.x, e.clientY - defer.y) > 10) defer.moved = true; e.stopPropagation(); }
  }, true);
  const up = e => {
    if (replay || !pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if (defer && defer.id === e.pointerId) { const d = defer; defer = null; pan = null; e.stopPropagation();
      if (!d.moved && e.type === "pointerup") { fire("pointerdown", d); fire("pointerup", d); }   // a real tap: do what a tap always did
      return; } if (pinch) { e.stopPropagation(); if (pts.size < 2) { pinch = null; pan = null; } } else if (pan && pan.on) { e.stopPropagation(); pan = null; } if (!pts.size) pan = null; };
  stage.addEventListener("pointerup", up, true); stage.addEventListener("pointercancel", up, true);
  stage.addEventListener("wheel", e => { e.preventDefault(); zoomAt(VZ * (e.deltaY < 0 ? 1.15 : 1 / 1.15), unit(e).x, unit(e).y); }, {passive:false});
}
// ---------- Loop ----------

// ---------- Neighbours ask for light: "light the spot in front of my house by 23h", a reward when it is done ----------
const REQ_WHO = [[Tx("Komšinica"), "Mira"], [Tx("Čika"), "Žika"], [Tx("Baba"), "Ljilja"], [Tx("Komšija"), "Dragan"], [Tx("Teta"), "Vesna"], [Tx("Deda"), "Steva"]];
const REQ_WHERE = {house:Tx("ispred moje kuće"), kiosk:Tx("kod trafike"), bus:Tx("na stajalištu")};
const reqWho = R => REQ_WHO[R.who][0] + " " + REQ_WHO[R.who][1];
const reqHH = R => String(R.H % 24).padStart(2, "0") + ":00";
const reqLit = R => R.hid != null ? !!(houses[R.hid] && houses[R.hid].lit) : litAt(R.x, R.y, LIGHT_K);
const reqText = R => R.all ? Tx`${reqWho(R)}: „Upali svetlo ${REQ_WHERE[R.w]} do ${reqHH(R)} i neka svetli do zore." Nagrada ${R.r} $.` : Tx`${reqWho(R)}: „Upali svetlo ${REQ_WHERE[R.w]} do ${reqHH(R)}." Nagrada ${R.r} $.`;
function reqNew() {
  const C = [];
  for (const h of houses) if (hOn(h) && h.cy < boundY() && !h.lit && !h.fac) C.push({x:h.cx, y:h.cy, w:"house", hid:h.id});
  if (!MAP) for (const sp of SPOTS) if (!litAt(sp.x, sp.y, LIGHT_K)) C.push({x:sp.x, y:sp.y, w:sp.id});
  if (!C.length) return null;
  const c = C[Math.random() * C.length | 0], H = [23, 24, 25][Math.random() * 3 | 0], all = Math.random() < .35;
  return {x:c.x, y:c.y, w:c.w, hid:c.hid, who:Math.random() * REQ_WHO.length | 0, H, all, r:Math.round((20 + Math.min(40, 3 * S.night)) * (all ? 1.6 : 1)), at:S.nLen * (1 - (H - 20) / 10), ok:false, dark:0, done:false};
}
function reqWin(R) { R.done = true; R.win = true; S.money += R.r; S.led.bounty += R.r; S.rep = Math.min(100, S.rep + 2); SFX.coin(); float(R.x, R.y - 30, Tx`Hvala! +${R.r} $`, "#7ed39a", true); msg(Tx`${reqWho(R)} kaže hvala! Nagrada +${R.r} $, ugled +2.`); recInc("reqs"); }
function reqFail(R, why) { R.done = true; S.rep = Math.max(0, S.rep - 1); SFX.err(); float(R.x, R.y - 30, Tx("Ostalo je mračno"), "#ff6b5b"); msg(why || Tx`${reqWho(R)} i dalje sedi u mraku. Ugled −1.`, true); }
function reqTick(dt) {
  if (!S.started || tut || S.phase !== "night" || dt <= 0) return;
  const R = S.req;
  if (!R) { if (S.reqAt > 0 && S.phaseT < S.reqAt) { S.reqAt = -1; const n = reqNew(); if (n) { S.req = n; banner(Tx("Komšija moli za svetlo"), reqText(n)); SFX.click(); } } return; }
  if (R.done) return;
  const lit = reqLit(R);
  if (!R.ok) { if (lit) { R.ok = true; if (!R.all) reqWin(R); else float(R.x, R.y - 30, Tx("Svetli! Neka gori do zore."), "#7ed39a"); } else if (S.phaseT < R.at) reqFail(R); }
  else if (R.all && !lit) { R.dark += dt; if (R.dark > 4) reqFail(R, Tx`Lampa kod komšije (${reqWho(R)}) se ugasila pre zore. Ugled −1.`); }
}
function reqDawn() {   // the "until dawn" requests are paid at dawn
  const R = S.req; S.reqLine = ""; S.req = null; S.reqAt = -1; if (!R) return;
  if (!R.done && R.ok && R.all) reqWin(R);
  S.reqLine = R.win ? Tx`Komšija zadovoljan: +${R.r} $.` : R.done || !R.ok ? Tx("Zahtev komšije nije ispunjen.") : "";
}
const reqLabel = () => { const R = S.req; if (!R || R.done || S.phase !== "night") return ""; return R.ok ? Tx`${reqWho(R)}: drži svetlo do zore` : Tx`${reqWho(R)}: svetlo do ${reqHH(R)} (${fmtT(Math.max(0, S.phaseT - R.at))})`; };
function drawReq() {
  const R = S.req; if (!R || R.done || S.phase !== "night") return;
  const pu = .55 + .45 * Math.sin(performance.now() / 220), col = R.ok ? "126,211,154" : "255,176,46";
  ctx.save(); ctx.strokeStyle = `rgba(${col},${pu})`; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.arc(R.x, R.y, 24 + 6 * pu, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
  const t = R.ok ? Tx("do zore") : reqHH(R); ctx.font = "700 12px Barlow, sans-serif"; ctx.textAlign = "center"; const w = ctx.measureText(t).width + 30;
  uprightAt(ctx, R.x, R.y, () => { ctx.fillStyle = "rgba(8,10,20,.85)"; ctx.beginPath(); ctx.roundRect(R.x - w / 2, R.y - 52, w, 20, 10); ctx.fill(); ctx.fillStyle = `rgb(${col})`; ctx.fillText("🏠 " + t, R.x, R.y - 37.5); });
  ctx.restore();
}
// ---------- Tips when they are needed: one sentence, the first time the player meets something, once per device ----------
const HINT_KEY = "lightThemUp.hints";
const HINTS = (() => { try { return JSON.parse(localStorage.getItem(HINT_KEY) || "{}") || {}; } catch (e) { return {}; } })();
const tonesMixed = () => [MAP ? DIST0 : "novi", S.unlocked && !MAP ? "stari" : null].filter(Boolean).some(d => districtTone(d).tones.size > 1);
const HINT_LIST = [   // [key, when, sentence]; the first one whose moment has come is shown
  ["broken", () => slots.some(s => s.lamp && s.lamp.state === "broken" && !s.job), Tx("Razbijenu lampu (crveni X) dodirni i servis kreće da je popravi.")],
  ["mood", () => S.moodSad > 0, Tx("Tužno lice iznad lampe znači da stanarima ta svetiljka ne odgovara: park voli fenjer, a stari kvart toplo svetlo.")],
  ["power", () => S.load > .8, Tx("Generator napaja ograničen broj lampi, pa kad se Struja napuni, kupi jači generator u Prodavnici.")],
  ["tone", () => tonesMixed(), Tx("Kad su sve lampe u kvartu iste boje, sve tople ili sve hladne, stanari plaćaju 25% više.")],
  ["day", () => S.phase === "day", Tx("Danju se ne zarađuje, ali su sve popravke upola jeftinije.")],
  ["cover", () => S.cover >= .45, Tx("Što je veći deo kvarta osvetljen, stanari više plaćaju, a cilj je 100%.")],
  ["shop", () => S.money >= 220, Tx("Imaš para za Prodavnicu: tamo su jači generator, još kombija i nove zone.")],
  ["zones", () => !MAP && S.night >= 3 && S.money >= 350, Tx("Šetalište voli toplo svetlo, a Industrija belu LED, i obe plaćaju više: kupuješ ih u Prodavnici.")],
  ["gang", () => S.phase === "night" && S.night >= GANG_N && !S.gang.gone && hoods.some(h => h.state !== "flee"), Tx("Traka „Banda“ pokazuje koliko je banda jaka u kvartu, a „Bes“ raste svaki put kad nekog oteraš. Kad snaga bande padne skoro do nule, banda se seli i dobijaš bonus."), Tx("Banda i bes")],
  ["zone", () => zones.length > 0, Tx("Gde oteraš huligana, taj deo je dve noći zatvoren za bandu. Oteraj ih tri puta na istom mestu i tuda više nikad ne prolaze."), Tx("Zatvoreno za bandu")],
  ["sat", () => S.night >= 2 && houses.some(h => hOn(h) && h.sat >= .7), Tx("Što su stanari zadovoljniji, to noću više prozora svetli. Zadovoljstvo raste svake noći dok im ispred kuće svetli, a zadovoljni stanari plaćaju više."), Tx("Zadovoljstvo stanara")],
  ["spots", () => !MAP && S.phase === "night" && (S.night >= 2 || SPOTS.some(o => o.lit)), Tx("Trafika i stajalište plaćaju bonus dok su noću osvetljeni. U mraku tu najradije svraćaju lopovi."), Tx("Trafika i stajalište")],
  ["landmark", () => MAP && LMK.length > 0 && S.phase === "night", Tx("Posebna mesta sa žutim natpisom (škola, crkva, pijaca…) traže svoje svetlo. Osvetli ih onako kako piše i plaćaju bonus cele noći."), Tx("Posebna mesta")],
  ["mission", () => S.mission && !S.mission.done && !S.mission.fail, Tx("Misija noći piše u traci za poruke. Ispuni je do zore za nagradu, a ako propadne, plaćaš malu kaznu."), Tx("Misija noći")],
  ["tender", () => !!S.tender, Tx("Gradski tender traje nekoliko noći: avans dobiješ odmah, nagradu kad ga ispuniš, a penal ako ne stigneš do roka. Napredak vidiš u Prodavnici."), Tx("Gradski tender")],
  ["cop", () => !S.cop && !S.gang.gone && S.night >= 3 && S.money >= COP.cost, Tx("Dosadili su ti huligani i lopovi? U Prodavnici uzmi lokalnu policiju: kola stalno obilaze kvart."), Tx("Lokalna policija")],
  ["plow", () => !S.plow && S.snow.lv > .3, Tx("Ulice su pod snegom i vozila su sve sporija. U Prodavnici uzmi čistač snega: gde on prođe, vozi se brže."), Tx("Čistač snega")],
  ["rep", () => S.phase === "day" && S.night >= 3, Tx("Reputacija firme (zvezdice u jutarnjem izveštaju) raste posle dobro osvetljenih noći, a pada od krađa i propalih misija. Svaka nova zvezdica donosi nagradu."), Tx("Reputacija")],
  ["mgr", () => !Object.keys(S.mgr || {}).length && slots.filter(s => s.lamp).length >= 14 && S.money >= MGR_COST[0], Tx("Mnogo lampi za održavanje? U Prodavnici zaposli majstora: sam popravlja i menja sijalice u jednom delu kvarta."), Tx("Majstor")],
];
let hintT = 3;
function hintTick(dt) {
  if (!S.started || S.paused || tut || !ov.hidden || !$("dawn").hidden) return;
  hintT -= dt; if (hintT > 0) return; hintT = 1;
  if (S.banner && performance.now() - S.banner.t0 < 6000) return;   // one card at a time
  for (const [k, when, text, title] of HINT_LIST) {
    if (HINTS[k]) continue; let go = false; try { go = when(); } catch (e) {}
    if (!go) continue;
    HINTS[k] = 1; try { localStorage.setItem(HINT_KEY, JSON.stringify(HINTS)); } catch (e) {}
    banner(title || Tx("Savet"), text); hintT = 20; return;
  }
}
// ---------- First-minute tutorial: only once, only for a new game ----------
const TUT_KEY = "lightThemUp.tutDone3";   // new guided tutorial: shown once more to everyone
const tutCount = () => slots.filter(s => s.lamp).length + jobs.filter(j => j.type === "install").length;
function tutFree(m) {   // the best free spot; on a real map the fixed spots run out, so then look for any dark sidewalk
  const b = bestSpot(m); if (b) return {x:b.x, y:b.y};
  let best = null, bs = -1; const ls = slots.filter(s => s.lamp || s.job);
  for (let x = 20; x < W; x += 24) for (let y = 20; y < boundY(); y += 24) { const c = freeSpot({x, y}); if (!c || litAt(c.x, c.y, LIGHT_K)) continue;
    const d = Math.min(400, ...ls.map(s => Math.hypot(s.x - c.x, s.y - c.y))); if (d > bs) { bs = d; best = {x:c.x, y:c.y}; } }
  return best;
}
const tutLamp = (t, s, fx, fakeOnly) => ({el:"cv", t, s, act:true, enter:() => { if (fakeOnly === !!MAP) return false; tut.n0 = tutCount(); S.money = Math.max(S.money, 60); if (S.tool !== fx) setTool(fx); },
  spot:() => { if (S.pending) return {x:S.pending.x, y:S.pending.y}; if (!tut.spot) { const m = toolModel(); tut.spot = m && tutFree(m); } return tut.spot; }, done:() => tutCount() > tut.n0});
const TUT = [   // one thing at a time; the bulb row and the reflector stay hidden until the end
  {el:"cv", t:Tx("Dobrodošao"), s:Tx("Igra stoji dok ti pokazujem osnove. Vreme kreće kad završiš uputstvo ili ga preskočiš."), intro:true},
  {el:"tool-kl", t:Tx("Izaberi svetiljku"), s:Tx("Dodirni Klasični stub u donjoj traci. Ruka pokazuje gde."), act:true, done:() => !!FIXTURES[S.tool]},
  {el:"cv", t:Tx("Postavi lampu"), s:Tx("Dodirni mesto koje pokazuje ruka."), act:true, spot:() => { const m = toolModel(); if (!m) return null; if (!tut.spot) { const b = bestSpot(m); tut.spot = b ? {x:b.x, y:b.y} : null; } return tut.spot; }, done:() => !!S.pending || jobs.some(j => j.type === "install")},
  {el:"cv", t:Tx("Pogledaj krug"), s:Tx("Krug pokazuje dokle će lampa svetleti. Izaberi sijalicu, pa dodirni dugme Postavi."), act:true, spot:() => S.pending ? {x:S.pending.x, y:S.pending.y} : tut.spot, done:() => jobs.some(j => j.type === "install")},
  {el:"cv", t:Tx("Servis radi"), s:Tx("Servisni kombi vozi do lampi i montira ih. Sačekaj da stigne."), act:true, run:true, spot:() => { const j = jobs.find(j => j.type === "install"); return j && j.slot ? {x:j.slot.x, y:j.slot.y} : null; }, done:() => tut.t > 60 || !jobs.some(j => j.type === "install")},
  {el:"cv", t:Tx("Zameni sijalicu"), s:() => Tx("Ova lampa je izgorela: sijalica se potrošila i lampa je siva. Dodirni je i servis stavlja novu sijalicu, bez novog stuba.") + " " + wearTable(), act:true,
    enter:() => { const s0 = slots.find(s => s !== tut.br && s.lamp && s.lamp.state === "ok" && !s.job && avail(s)); if (!s0) return false; if (S.tool) setTool(null); s0.lamp.life = 0; s0.lamp.state = "burnt"; tut.bu = s0; S.money = Math.max(S.money, 60); },
    spot:() => tut.bu ? {x:tut.bu.x, y:tut.bu.y} : null, done:() => !!tut.bu.job},
  {el:"cv", t:Tx("Servis radi"), s:() => { const j = tut.bu && tut.bu.job; return Tx("Kombi ide da zameni sijalicu. Sačekaj da lampa opet zasvetli.") + (j && j.note ? " " + Tx`Zamena ${j.cost} $ = ${j.note}. Menjaj sijalice na vreme i plaćaćeš manje.` : ""); }, act:true, run:true,   // the surcharge is explained here, on the card that stays
    enter:() => { if (!tut.bu || !tut.bu.job) return false; },
    spot:() => tut.bu ? {x:tut.bu.x, y:tut.bu.y} : null, done:() => tut.t > 60 || !tut.bu.job},
  {el:"cv", t:Tx("Dolazi huligan"), s:Tx("Gledaj levu ivicu: odatle iz bande dolazi huligan (crvene oči). Ide crvenim isprekidanim putevima i traži lampe da ih razbije kamenom."), run:true, hand:"watch",
    enter:() => { for (const o of hoods) if (o.state !== "flee") scare(o, true); const h = spawnHood(); if (!h) return false; tut.h = h; S.flashCd = 0; },
    spot:() => tut.h && tut.h.state !== "flee" && hoods.includes(tut.h) ? {x:Math.max(12, tut.h.x), y:tut.h.y} : null, done:() => tut.t > 6 || tut.h.state === "flee" || !hoods.includes(tut.h)},
  {el:"cv", t:Tx("Oteraj huligana"), s:() => Tx("Sad ga dodirni: baterijom ga oteraš i dobiješ 5 $. Tuda neko vreme neće prolaziti.") + " " + Tx`Razbijenu lampu servis popravlja: stub ${FIXTURES.kl.repair} $ + nova sijalica ${BULBS.ob.cost} $ = ${FIXTURES.kl.repair + BULBS.ob.cost} $. Zato ih teraj na vreme!`, act:true, hand:"char",   // stays until he is chased off, so there is time to read it
    enter:() => { const h = tut.h; if (!h || h.state === "flee" || !hoods.includes(h)) return false; S.flashCd = 0;
      if (h.x < 30 || h.x > W - 30 || h.y < 30 || h.y > boundY() - 30) { const k = h.path.findIndex((q, i) => i >= h.i && q.x > 40 && q.x < W - 40 && q.y > 40 && q.y < boundY() - 40); if (k >= 0) { h.i = k; h.x = h.path[k].x; h.y = h.path[k].y; } } },
    spot:() => tut.h && tut.h.state !== "flee" ? {x:tut.h.x, y:tut.h.y} : null, done:() => tut.h.state === "flee" || !hoods.includes(tut.h)},
  {el:"cv", t:Tx("Prva noć je tvoja"), s:Tx("To je sve! Ostalo učiš usput: kad nešto novo zatreba, iskoči kratak savet."), last:true},
];
let tut = null;
function tutStart(force) { try { if (!force && localStorage.getItem(TUT_KEY)) return; } catch (e) { return; } tut = {i:0, t:0}; document.body.classList.add("tut-on"); tutShow(); }
function tutEnd() { tut = null; S.spawnT = Math.max(S.spawnT || 0, 8); $("tut").hidden = true; $("tutHand").hidden = true; $("tutNext").hidden = false; document.body.classList.remove("tut-on"); document.querySelectorAll(".tut-hi").forEach(e => e.classList.remove("tut-hi")); try { localStorage.setItem(TUT_KEY, "1"); } catch (e) {} }
function tutShow() {
  let st = TUT[tut.i]; while (st.enter && st.enter() === false && !st.last) { tut.i++; st = TUT[tut.i]; } document.querySelectorAll(".tut-hi").forEach(e => e.classList.remove("tut-hi"));
  const el0 = $(st.el), el = el0 && (el0.closest(".chip") || el0); if (el && st.el !== "cv") el.classList.add("tut-hi");
  $("tut").hidden = false; $("tutT").textContent = st.intro ? `⏸ ${st.t}` : `${tut.i}/${TUT.length - 1} · ${st.t}` + (st.wait || st.run ? "" : " · ⏸"); $("tutS").textContent = typeof st.s === "function" ? st.s() : st.s; $("tutNext").textContent = st.last ? Tx("Kreni") : st.intro ? Tx("Pokaži mi") : Tx("Dalje"); $("tutSkip").textContent = st.intro ? Tx("Igram sam") : Tx("Preskoči"); tut.t = 0; tut.spot = null; tutPos();
}
function tutHand() {   // the pointing hand: on the target button, or on the map spot to tap
  const st = TUT[tut.i], h = $("tutHand"); let x = null, y = null; h.className = "tut-hand" + (st.hand ? " " + st.hand : "");
  const sp = st.spot && st.spot(), sc0 = st.scr && st.scr();
  const spScr = sp => { const q = proj(sp.x, sp.y), f = VZ * cssW / pbox().w; return cv2scr((q.x - VX) * f, (q.y - VY) * f); };
  if (sc0) { const r = stRect(); x = r.left + sc0.x * osW / W; y = r.top + sc0.y * osW / W; } else
  if (sp && !inStage(spScr(sp), 40)) { const c = scrCenterU(), q = proj(sp.x, sp.y); setView(VZ, q.x - c.x / VZ, q.y - c.y / VZ); }   // bring the spot into view (the view works in projected units, so ISO needs proj)
  if (sp) { const q = spScr(sp); x = q.x; y = q.y; if (!inStage(q)) x = null; }
  else if (st.el !== "cv") { const e0 = $(st.el), e = e0 && (e0.closest(".chip") || e0); if (e && e.offsetParent) { const r = e.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } }
  h.hidden = x === null; if (x !== null) { h.style.left = x + "px"; h.style.top = y + "px"; }
  const needs = (st.act || (st.actIf && sp)) && (x !== null || st.el !== "cv"); $("tutNext").hidden = !!needs && !st.last;   // a map step whose spot cannot be shown gets a Next button, so the tutorial can never get stuck
}
function tutPos() {
  if (!tut) return; tutHand(); const id = TUT[tut.i].el, el0 = $(id), el = el0 && (el0.closest(".chip") || el0), box = $("tut"); if (!el) return;
  const r = el.getBoundingClientRect(), bh = box.offsetHeight, bw = box.offsetWidth;
  let top = id === "cv" ? (TUT[tut.i].spot && !$("tutHand").hidden && parseFloat($("tutHand").style.top) > r.top + r.height / 2 ? r.top + 12 : r.bottom - bh - 12) : r.top - bh - 12; if (top < 8) top = r.bottom + 12;
  if (id === "cv" && !$("bulbPick").hidden) { const b = $("bulbPick").getBoundingClientRect(); top = $("bulbPick").classList.contains("bp-up") ? Math.max(top, b.bottom + 8) : Math.min(top, b.top - bh - 8); }   // next to the bulb question, not over it
  box.style.top = Math.max(8, Math.min(innerHeight - bh - 8, top)) + "px"; box.style.left = Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - bw / 2)) + "px";
}
function tutTick(dt) { if (!tut) return; const vis = ov.hidden ? "" : "hidden"; $("tut").style.visibility = vis; $("tutHand").style.visibility = vis; if (S.paused || !ov.hidden) return; const st = TUT[tut.i]; tut.t += dt; if ((st.done && st.done()) || (st.wait && tut.t > st.wait)) tutNext(); else tutPos(); }
function tutNext() { if (!tut) return; if (TUT[tut.i].last) { tutEnd(); return; } tut.i++; tutShow(); }
$("tutNext").onclick = tutNext; $("tutSkip").onclick = tutEnd;
$("btnTut").onclick = () => { $("btnTut").hidden = true; $("btnStart").click(); setTimeout(() => tutStart(true), 300); };
const CHIP_HELP = {hMoney:Tx("Novac: od njega kupuješ lampe, popravke i stvari u Prodavnici."), hInc:Tx("Prihod: koliko zarađuješ u sekundi. Stanari plaćaju noću, dok im lampe svetle."), hCover:Tx("Svetlo: koliki deo kvarta je osvetljen. Cilj je da sve svetli."), hPow:Tx("Struja: koliko lampi troši i koliko generator može da da. Kad se napuni, kupi jači generator."), hPhase:Tx("Vreme do zore ili do noći. Noću se zarađuje, a danju su popravke jeftinije.")};
for (const id in CHIP_HELP) { const b = $(id), c = b && b.closest(".chip"); if (c) { c.style.cursor = "help"; c.addEventListener("click", () => msg(CHIP_HELP[id])); } }
let last = performance.now(), uiT = 0, autoT = 15, ambT = .2;
function frame(now) {
  const dt = Math.min(.15, (now - last) / 1000); last = now;   // a slow frame no longer slows the game down: it runs in steps of at most 50 ms
  const hold = S.paused || (tut && !TUT[tut.i].wait && !TUT[tut.i].run);   // the game stands still while the tutorial explains
  if (hold) step(0); else for (let r = dt; r > 1e-6; r -= .05) step(Math.min(.05, r));
  tutTick(dt); hintTick(dt); dailyTick(dt); achTick(dt); presHint(dt); if (S.started && !tut && (!S.paused || shopPaused)) { firmTick(dt); rushTick(dt); narTick(dt); if (!S.paused) { ugTick(dt); spicTick(dt); } } if (!hold) { mgrTick(dt); reqTick(dt); }
  ambT -= dt; if (ambT <= 0) { AMB.update(.2 - ambT); ambT = .2; }
  autoT -= dt; if (autoT <= 0) { autoT = 15; if (S.started && !hold) save(); }   // autosave every 15 s of play
  galaCamMove(); render();
  uiT -= dt; if (uiT <= 0) { uiT = .12; updateUI(); }
  requestAnimationFrame(frame);
}
resize(); step(0); updateUI(); requestAnimationFrame(frame);
})();
