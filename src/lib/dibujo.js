// Dibujo exacto del diseño sobre la foto del lugar (sin IA). Copia de zebrano-web/supabase/functions/zebrano-cotizador/dibujo.ts
// (layoutPared, homografia, seccionesDe, frentes): misma ubicación que el plano técnico. Tipos en dibujo.d.ts.

export function layoutPared(mods) {
  const esAlac = (m) => Number(m.alto_mm) < 1500 && /alacena|a[eé]reo/i.test(`${m.familia ?? ""} ${m.nombre ?? ""}`); // v16: "Torre ... + alacena" es columna
  const colTop = Math.max(0, ...mods.filter((m) => !esAlac(m) && Number(m.alto_mm) >= 1500).map((m) => Number(m.alto_mm)));
  let xA = 0, xB = 0;
  const cajas = [];
  for (const m of mods.flatMap((m) => Array.from({ length: Math.max(1, Number(m.cantidad) || 1) }, () => m))) {
    const w = Number(m.ancho_mm) || 0, h = Number(m.alto_mm) || 0;
    if (esAlac(m)) { const y = /heladera/i.test(m.nombre ?? "") ? 1800 : colTop && colTop - h >= 1300 ? colTop - h : 1450; cajas.push({ m, x: xA, y, w, h, alac: true }); xA += w; }
    else if (h >= 1500) { const x = Math.max(xA, xB); cajas.push({ m, x, y: 0, w, h }); xA = xB = x + w; }
    else { cajas.push({ m, x: xB, y: 0, w, h }); xB += w; }
  }
  return { cajas, W: Math.max(1, ...cajas.map((c) => c.x + c.w)), H: Math.max(1, ...cajas.map((c) => c.y + c.h)) };
}

// Cuadrado unidad -> cuadrilátero (Heckbert). Puntos: [abajo-izq, abajo-der, arriba-der, arriba-izq].
export function homografia([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = den ? (dx3 * dy2 - dx2 * dy3) / den : 0, h = den ? (dx1 * dy3 - dx3 * dy1) / den : 0;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (u, v) => { const z = g * u + h * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
}

// Secciones de abajo hacia arriba: [{tipo:"cajon"|"puertas"|"hueco"|"abierto", alto_mm, puertas}].
// Sin secciones: cajones abajo (franjas iguales en la mitad de abajo si también hay puertas) y puertas en el resto.
export function seccionesDe(m, h) {
  const s = Array.isArray(m.secciones) ? m.secciones.filter((x) => Number(x.alto_mm) > 0) : [];
  if (!s.length) {
    const pu = Number(m.puertas) || 0, cj = Number(m.cajones) || 0;
    if (cj) for (let i = 0; i < cj; i++) s.push({ tipo: "cajon", alto_mm: (pu ? h / 2 : h) / cj });
    if (pu || !cj) s.push({ tipo: pu ? "puertas" : "abierto", alto_mm: cj ? h / 2 : h, puertas: pu });
  }
  const tot = s.reduce((a, x) => a + Number(x.alto_mm), 0) || 1;
  return s.map((x) => ({ ...x, alto_mm: Number(x.alto_mm) * h / tot })); // se ajusta al alto real del módulo
}

// Frentes (rectángulos en mm de la pared, y hacia arriba) de un módulo ya ubicado.
export function frentes(c) {
  const out = [], G = 3, z = Number(c.m.zocalo_mm) || 0; // G: luz entre frentes
  if (z) out.push({ t: "zocalo", x: c.x, y: c.y, w: c.w, h: z });
  let y = c.y + z;
  for (const s of seccionesDe(c.m, c.h - z)) {
    const n = s.tipo === "puertas" ? Math.max(1, Number(s.puertas) || 1) : 1;
    for (let k = 0; k < n; k++) out.push({ t: s.tipo, x: c.x + c.w * k / n + G, y: y + G, w: c.w / n - 2 * G, h: s.alto_mm - 2 * G, k, n, alac: c.alac });
    y += s.alto_mm;
  }
  return out;
}

// Figuras a dibujar sobre la foto (en px de la foto). pts: 4 esquinas del mueble [abajo-izq, abajo-der, arriba-der, arriba-izq].
// Mismos colores que el dibujo del cotizador: frentes blancos, luz de 3 mm, tiradores, hueco oscuro.
export function formas(pts, mods, iw) {
  const { cajas, W, H } = layoutPared(mods);
  const P = homografia(pts), q = (x, y) => P(x / W, y / H).map((v) => v.toFixed(1)).join(",");
  const rect = (x, y, w, h) => [q(x, y), q(x + w, y), q(x + w, y + h), q(x, y + h)].join(" ");
  const sw = Math.max(1.2, iw / 900), out = [];
  const pol = (points, fill, extra = {}) => out.push({ tipo: "polygon", points, fill, ...extra });
  const lin = (a, b) => out.push({ tipo: "polyline", points: `${a} ${b}`, stroke: "#6b6b66", sw: sw * 2.2 });
  for (const c of cajas) {
    pol(rect(c.x, c.y - 15, c.w + 25, c.h), "#000000", { op: 0.16 }); // sombra
    pol(rect(c.x, c.y, c.w, c.h), "#dcdcd8", { stroke: "#8d8d88", sw }); // casco
    for (const f of frentes(c)) {
      if (f.t === "zocalo") { pol(rect(f.x, f.y, f.w, f.h), "#bdbdb8"); continue; }
      if (f.t === "hueco") { pol(rect(f.x, f.y, f.w, f.h), "#3a3a3a", { stroke: "#8d8d88", sw }); pol(rect(f.x + 25, f.y + 18, f.w - 50, f.h - 36), "#1b1b1b"); continue; }
      pol(rect(f.x, f.y, f.w, f.h), f.t === "abierto" ? "#cfcfca" : "#f6f6f3", { stroke: "#9c9c97", sw });
      pol(rect(f.x, f.y + f.h * 0.6, f.w, f.h * 0.4), "#ffffff", { op: 0.35 }); // brillo arriba
      if (f.t === "cajon") lin(q(f.x + f.w * 0.35, f.y + f.h - 25), q(f.x + f.w * 0.65, f.y + f.h - 25));
      if (f.t === "puertas") { // tirador del lado que abre: en un par se encuentran en el medio
        const der = f.n === 1 || f.k % 2 === 0, L = Math.min(160, f.h * 0.3);
        const tx = der ? f.x + f.w - 30 : f.x + 30, ty = f.alac ? f.y + 40 : f.y + f.h - 40 - L;
        lin(q(tx, ty), q(tx, ty + L));
      }
    }
  }
  return { formas: out, W, H };
}

// Silueta del mueble (un polígono por módulo, en px de la foto): recorte del render fotorrealista sobre la foto original.
export function contornos(pts, mods) {
  const { cajas, W, H } = layoutPared(mods);
  const P = homografia(pts), q = (x, y) => P(x / W, y / H).map((v) => v.toFixed(1)).join(",");
  return cajas.map((c) => [q(c.x, c.y), q(c.x + c.w, c.y), q(c.x + c.w, c.y + c.h), q(c.x, c.y + c.h)].join(" "));
}

// v17: rectángulo que el usuario marca sobre la foto (solo los muebles, en píxeles) -> 4 esquinas del dibujo completo
// (0..W, piso..H). Si son alacenas colgadas, el piso se extrapola con la misma escala.
export function desdeCaja(x0, y0, x1, y1, mods) {
  const { cajas, H } = layoutPared(mods);
  const lo = Math.min(...cajas.map((c) => c.y)), hi = Math.max(...cajas.map((c) => c.y + c.h));
  const X0 = Math.min(x0, x1), X1 = Math.max(x0, x1), Y0 = Math.min(y0, y1), Y1 = Math.max(y0, y1), sy = (Y1 - Y0) / Math.max(1, hi - lo);
  const piso = Y1 + lo * sy, techo = Y0 - (H - hi) * sy;
  return [[X0, piso], [X1, piso], [X1, techo], [X0, techo]];
}
