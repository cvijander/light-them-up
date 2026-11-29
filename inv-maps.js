// Invented quarters 2 and 3 (after the first invented quarter is done). They are built here in the same shape as the real
// Borča quarters in borca-map.js, so game.js plays them with its real-map code. Data only, no game rules.
//   900 Industrijska zona uz reku: warehouses and dark streets by a river, a stronger gang, residents pay less
//   901 Novo naselje: tall apartment towers on wide boulevards, more residents, more thieves
const IQ = (() => {
  function grid(H, V, extra) {   // straight streets: H = [{y, x0, x1, cl, n}], V = [{x, y0, y1, cl, n}]; nodes are shared where they cross
    const nodes = [], idx = {}, roads = [];
    const node = (x, y) => { const k = x + "," + y; if (idx[k] == null) { idx[k] = nodes.length / 2; nodes.push(x, y); } return idx[k]; };
    const lines = [...H.map(h => ({h:1, c:h.y, a:h.x0, b:h.x1, cl:h.cl, n:h.n})), ...V.map(v => ({h:0, c:v.x, a:v.y0, b:v.y1, cl:v.cl, n:v.n})), ...(extra || [])];
    for (const L of lines) {
      const cut = [L.a, L.b];
      for (const M of lines) if (M.h !== L.h && M.c > L.a && M.c < L.b && L.c >= M.a && L.c <= M.b) cut.push(M.c);
      const pts = [...new Set(cut)].sort((p, q) => p - q).map(t => L.h ? node(t, L.c) : node(L.c, t));
      roads.push([L.cl, L.n, pts]);
    }
    return {nodes, roads};
  }
  const rect = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];
  const hit = (r, ex) => ex.some(e => r[0] < e[2] && r[2] > e[0] && r[1] < e[3] && r[3] > e[1]);
  function rng(s) { return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  // ---------- 2: Industrijska zona uz reku ----------
  const ind = (() => {
    const r = rng(17);
    const H = [{y:100, x0:-60, x1:490, cl:1, n:"Fabrička"}, {y:360, x0:-60, x1:490, cl:2, n:"Livnička"}, {y:640, x0:-60, x1:490, cl:2, n:"Ložionička"}, {y:900, x0:-60, x1:490, cl:1, n:"Magacinska"}];
    const V = [{x:90, y0:-60, y1:1060, cl:1, n:"Kovačka"}, {x:300, y0:-60, y1:1060, cl:1, n:"Šinska"}, {x:490, y0:-60, y1:1060, cl:2, n:"Rečni kej"}];
    const g = grid(H, V, [{h:1, c:500, a:490, b:700, cl:1, n:"Stari most"}]);
    const gen = [122, 140, 50, 112], depot = [384, 140, 66, 112], park = [330, 672, 462, 872];
    const ex = [[gen[0] - 8, gen[1] - 8, gen[0] + gen[2] + 8, gen[1] + gen[3] + 8], [depot[0] - 8, depot[1] - 8, depot[0] + depot[2] + 8, depot[1] + depot[3] + 8], park, [180, 370, 230, 400], [440, 612, 480, 640]];
    const bldg = [], xs = [[8, 62], [120, 270], [330, 460]], ys = [[8, 72], [130, 330], [390, 610], [670, 870], [930, 994]];
    for (const [x0, x1] of xs) for (const [y0, y1] of ys) {
      const small = x1 - x0 < 80 || y1 - y0 < 80;
      if (small) {   // a row of small workers' houses on the edge strips
        const along = x1 - x0 >= y1 - y0, len = along ? x1 - x0 : y1 - y0;
        for (let t = 4; t + 30 <= len; t += 42) { const b = along ? [x0 + t, y0 + 6, x0 + t + 30, y1 - 6] : [x0 + 6, y0 + t, x1 - 6, y0 + t + 30]; if (!hit(b, ex)) bldg.push([1, rect(...b)]); }
        continue;
      }
      // big warehouses: one or two per block, split across the block with a lane between them
      const two = r() < .6, cut = y0 + (y1 - y0) * (.4 + r() * .2);
      const parts = two ? [[x0, y0, x1, cut - 8], [x0, cut + 8, x1, y1]] : [[x0, y0, x1, y1]];
      for (const p of parts) {
        let b = [p[0] + 4, p[1] + 4, p[2] - 4, p[3] - 4];
        for (const e of ex) if (hit(b, [e])) { if (e[0] - 10 - b[0] > 50) b = [b[0], b[1], e[0] - 10, b[3]]; else if (b[2] - e[2] - 10 > 50) b = [e[2] + 10, b[1], b[2], b[3]]; else b = null; if (!b) break; }
        if (b && !hit(b, ex)) bldg.push([r() < .18 ? 2 : 1, rect(...b)]);
      }
    }
    const river = [], bank = y => 548 + 14 * Math.sin(y / 150);
    for (let y = -120; y <= 1120; y += 40) river.push(bank(y), y);
    for (let y = 1120; y >= -120; y -= 40) river.push(Math.max(640, bank(y) + 90), y);
    return {id:900, gx:0, gy:0, part:"iz", num:2, style:"ind", dist:"novi", name:"Industrijska zona", lm:[], streets:["Livnička", "Rečni kej"], ...g, bldg,
      green:[[0, rect(...park)]], water:[], river, foot:[[505, -60, 505, 1060]], border:rect(0, 0, 620, 1000), depot, gen, depotPt:[490, 196], depotAng:Math.PI,
      spots:[[205, 384], [466, 626]], cars:[[78, 240, 1.571, "#7a7f88"], [312, 520, 1.571, "#8a2f2f"], [200, 112, 0, "#4a4f58"], [420, 652, 0, "#2f4a78"], [478, 820, 1.571, "#8c8f94"]],
      zones:{ind:[330, 390, 130, 220], cen:[120, 670, 150, 200]}};
  })();

  // ---------- 3: Novo naselje sa soliterima ----------
  const tow = (() => {
    const r = rng(29);
    const H = [{y:120, x0:-60, x1:680, cl:1, n:"Sunčana"}, {y:480, x0:-60, x1:680, cl:3, n:"Bulevar mladosti"}, {y:860, x0:-60, x1:680, cl:1, n:"Nova"}];
    const V = [{x:110, y0:-60, y1:1060, cl:1, n:"Lipova"}, {x:330, y0:-60, y1:1060, cl:3, n:"Bulevar Evrope"}, {x:540, y0:-60, y1:1060, cl:1, n:"Javorova"}];
    const g = grid(H, V);
    const gen = [150, 168, 50, 112], depot = [432, 168, 66, 112], park = [362, 650, 508, 830], play = [140, 700, 300, 830];
    const ex = [[gen[0] - 8, gen[1] - 8, gen[0] + gen[2] + 8, gen[1] + gen[3] + 8], [depot[0] - 8, depot[1] - 8, depot[0] + depot[2] + 8, depot[1] + depot[3] + 8], park, play, [350, 486, 400, 520], [140, 494, 190, 520]];
    const bldg = [], green = [[0, rect(...park)], [0, rect(...play)]], xs = [[8, 82], [140, 302], [360, 510], [570, 614]], ys = [[8, 92], [150, 452], [510, 832], [890, 994]];
    for (const [x0, x1] of xs) for (const [y0, y1] of ys) {
      if (x1 - x0 > 100 && y1 - y0 > 200) green.push([1, rect(x0, y0, x1, y1)]);   // lawns between the towers
      const sz = x1 - x0 < 90 || y1 - y0 < 90 ? 34 : 54, gap = sz < 40 ? 20 : 34;
      for (let y = y0 + 8; y + sz <= y1 - 4; y += sz + gap) for (let x = x0 + 6; x + sz <= x1 - 4; x += sz + gap) {
        const j = (r() - .5) * 8, b = [x + j, y, x + j + sz, y + sz + (r() < .3 ? 30 : 0)];
        if (b[3] <= y1 - 4 && !hit(b, ex)) bldg.push([2, rect(...b)]);
      }
    }
    return {id:901, gx:0, gy:0, part:"iz", num:3, style:"tow", dist:"novi", name:"Novo naselje", streets:["Bulevar mladosti", "Bulevar Evrope"], ...g, bldg, green, water:[], foot:[[140, 765, 300, 765], [435, 650, 435, 830]],
      lm:[["skola", "OŠ Nova zora", 420, 560, []], ["vrtic", "Vrtić Leptirić", 220, 590, []]], border:rect(0, 0, 620, 1000), depot, gen, depotPt:[540, 224], depotAng:Math.PI,
      spots:[[372, 506], [160, 506]], cars:[[96, 300, 1.571, "#b8bec7"], [352, 300, 1.571, "#2f4a78"], [470, 880, 0, "#4a4f58"], [520, 640, 1.571, "#8c8f94"], [200, 500, 0, "#5a3d7a"]],
      zones:{ind:[570, 150, 44, 300], cen:[140, 150, 160, 300]}};
  })();
  // ---------- New world (after the first prestige): Grad na moru ----------
  // A small seaside town: stone houses in narrow blocks, hotels on the quay, a harbour pier and the sea on the right.
  // Played like quarters 2 and 3, but it has its own businesses (game.js FIRMS_SEA) and the strongest gang.
  const sea = (() => {
    const r = rng(41);
    const H = [{y:110, x0:-60, x1:500, cl:1, n:"Primorska"}, {y:380, x0:-60, x1:500, cl:2, n:"Kapetanska"}, {y:650, x0:-60, x1:500, cl:2, n:"Ribarska"}, {y:900, x0:-60, x1:500, cl:1, n:"Lučka"}];
    const V = [{x:90, y0:-60, y1:1060, cl:1, n:"Maslinova"}, {x:300, y0:-60, y1:1060, cl:1, n:"Kamena"}, {x:500, y0:-60, y1:1060, cl:3, n:"Obala"}];
    const g = grid(H, V, [{h:1, c:520, a:500, b:640, cl:1, n:"Mol"}]);
    const gen = [122, 150, 50, 112], depot = [384, 150, 66, 112], park = [120, 690, 270, 870];
    const ex = [[gen[0] - 8, gen[1] - 8, gen[0] + gen[2] + 8, gen[1] + gen[3] + 8], [depot[0] - 8, depot[1] - 8, depot[0] + depot[2] + 8, depot[1] + depot[3] + 8], park, [190, 392, 240, 420], [440, 620, 480, 648]];
    const bldg = [], xs = [[8, 72], [116, 278], [322, 478]], ys = [[8, 88], [134, 356], [404, 626], [674, 876], [924, 994]];
    for (const [x0, x1] of xs) for (const [y0, y1] of ys) {
      const quay = x0 > 300;   // the blocks by the sea: bigger hotels
      for (let y = y0 + 4; y + 30 <= y1 - 2;) {
        const hh = quay && r() < .5 ? 60 + (r() * 30 | 0) : 30 + (r() * 14 | 0);
        if (y + hh > y1 - 2) break;
        for (let x = x0 + 4; x + 28 <= x1 - 2;) {
          const ww = quay && hh > 50 ? 56 + (r() * 20 | 0) : 28 + (r() * 14 | 0);
          if (x + ww > x1 - 2) break;
          const b = [x, y, x + ww, y + hh];
          if (!hit(b, ex) && r() < .9) bldg.push([hh > 50 ? 2 : 1, rect(...b)]);
          x += ww + 8 + (r() * 6 | 0);
        }
        y += hh + 10;
      }
    }
    const river = [], bank = y => 538 + 10 * Math.sin(y / 120);   // the sea: everything right of the quay
    for (let y = -120; y <= 1120; y += 40) river.push(bank(y), y);
    river.push(900, 1120, 900, -120);
    return {id:902, gx:0, gy:0, part:"iz", num:4, style:"sea", dist:"novi", name:"Grad na moru", streets:["Obala", "Kapetanska"], ...g, bldg,
      green:[[0, rect(...park)]], water:[], river, foot:[[515, -60, 515, 1060]],
      lm:[["crkva", "Crkva Sv. Nikole", 200, 300, []], ["pijaca", "Riblja pijaca", 400, 760, []]], border:rect(0, 0, 620, 1000), depot, gen, depotPt:[500, 206], depotAng:Math.PI,
      spots:[[560, 520], [312, 656]], cars:[[78, 250, 1.571, "#d8d2c4"], [312, 520, 1.571, "#2f6a78"], [200, 122, 0, "#a8452f"], [420, 662, 0, "#2f4a78"], [488, 820, 1.571, "#e0e0e0"]],
      zones:{ind:[330, 924, 150, 70], cen:[330, 404, 150, 220]}};
  })();
  return [ind, tow, sea];
})();
