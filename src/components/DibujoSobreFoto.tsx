// Dibujo exacto del diseño sobre la foto de una pared (sin IA). v15: aparece solo, con una posición automática
// (mueble apoyado en el piso, centrado, escala de techo ~2,5 m); si no calza, un toque mueve la esquina más cercana.
// Las esquinas se guardan en el cotizador (accion guardar_puntos) y la web usa las mismas (contexto_extra.superposicion).
// El render fotorrealista ya viene compuesto del servidor (foto original + mueble), se muestra como imagen común.
import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Polygon, Polyline, Circle } from 'react-native-svg';
import { cotizador } from '@/lib/supabase';
import { formas, layoutPared, type ModDibujo, type Pt } from '@/lib/dibujo';
import { T, Boton, Segmentado, Aviso, Cargando } from '@/components/ui';
import { radius, useTema } from '@/lib/theme';

// ponytail: posición inicial por heurística (techo ~2,5 m, foto encuadrada de piso a techo); se ajusta con un toque.
function automatico(iw: number, ih: number, W: number, H: number): Pt[] {
  let s = ih / Math.max(H * 1.15, 2500);
  if (W * s > iw * 0.94) s = (iw * 0.94) / W;
  const w = W * s, h = H * s, x0 = (iw - w) / 2, y0 = ih * 0.96;
  return [[x0, y0], [x0 + w, y0], [x0 + w, y0 - h], [x0, y0 - h]];
}

export default function DibujoSobreFoto({ sid, url, mods, n, puntosIni, fotoIni }: { sid: string | null; url: string; mods: ModDibujo[]; n: number; puntosIni?: Pt[] | null; fotoIni?: string | null }) {
  const { c } = useTema();
  const [tam, setTam] = useState<Pt | null>(null);
  const [ancho, setAncho] = useState(0);
  const [pts, setPts] = useState<Pt[]>(puntosIni?.length === 4 ? puntosIni : []);
  // v14: render fotorrealista desde este dibujo; se muestra recortado a la silueta del mueble sobre la foto original
  const [foto, setFoto] = useState<string | null>(fotoIni ?? null);
  const [ver, setVer] = useState<'dibujo' | 'foto'>(fotoIni && puntosIni?.length === 4 ? 'foto' : 'dibujo');
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { RNImage.getSize(url, (w, h) => setTam([w, h]), () => setTam(null)); }, [url]);
  const { W, H } = useMemo(() => layoutPared(mods), [mods]);
  const dibujo = useMemo(() => (tam && pts.length === 4 ? formas(pts, mods, tam[0]).formas : []), [tam, pts, mods]);
  const conFoto = ver === 'foto' && !!foto && pts.length === 4;
  const fotorrealista = async () => {
    setGenerando(true); setError(null);
    try { const d = await cotizador<{ render: string | null }>({ accion: 'fotorrealista', sesion_id: sid, url }); if (d.render) { setFoto(d.render); setVer('foto'); } }
    catch (e) { setError((e as Error).message); }
    finally { setGenerando(false); }
  };
  const guardar = (p: Pt[] | null) => { cotizador({ accion: 'guardar_puntos', sesion_id: sid, url, puntos: p }).catch(() => undefined); };
  const poner = (p: Pt[]) => { setPts(p); setFoto(null); setVer('dibujo'); guardar(p); };
  useEffect(() => { if (tam && pts.length !== 4) poner(automatico(tam[0], tam[1], W, H)); }, [tam, W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  // Un toque mueve la esquina más cercana a ese punto.
  const tocar = (x: number, y: number) => {
    if (!tam || !ancho || pts.length !== 4 || conFoto) return;
    const k = tam[0] / ancho, q: Pt = [x * k, y * k];
    const i = pts.reduce((b, p, j) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(pts[b][0] - q[0], pts[b][1] - q[1]) ? j : b), 0);
    poner(pts.map((p, j) => (j === i ? q : p)));
  };
  const r = tam ? Math.max(6, tam[0] / 120) : 6;
  return (
    <View style={{ gap: 6 }}>
      <T v="chico">
        Pared {n}: {(W / 1000).toLocaleString('es-AR')} m × {(H / 1000).toLocaleString('es-AR')} m.{' '}
        {conFoto ? 'Render fotorrealista sobre la foto.' : 'Dibujo con las medidas exactas. Si no calza, tocá donde va una esquina y se mueve la más cercana.'}
      </T>
      <Pressable onLayout={(e) => setAncho(e.nativeEvent.layout.width)} onPress={(e) => tocar(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityLabel={`Foto de la pared ${n}`} accessibilityHint="Tocá para mover la esquina más cercana del mueble">
        {tam && ancho > 0 && <View style={{ width: ancho, height: ancho * tam[1] / tam[0], borderRadius: radius.sm, overflow: 'hidden' }}>
          <Image source={{ uri: conFoto ? foto! : url }} style={{ width: '100%', height: '100%' }} contentFit="fill" />
          {!conFoto && <Svg viewBox={`0 0 ${tam[0]} ${tam[1]}`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} pointerEvents="none">
            {dibujo.map((f, i) => f.tipo === 'polygon'
              ? <Polygon key={i} points={f.points} fill={f.fill} fillOpacity={f.op ?? 1} stroke={f.stroke} strokeWidth={f.sw ?? 0} />
              : <Polyline key={i} points={f.points} stroke={f.stroke} strokeWidth={f.sw} strokeLinecap="round" fill="none" />)}
            {pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={c.primario} stroke={c.sobrePrimario} strokeWidth={r / 3} />)}
          </Svg>}
        </View>}
      </Pressable>
      {foto && pts.length === 4 && <Segmentado valor={ver} onChange={setVer} opciones={[['dibujo', 'Dibujo exacto'], ['foto', 'Fotorrealista']]} />}
      {pts.length === 4 && (generando ? <Cargando texto="Generando el render fotorrealista (hasta 1 minuto)…" />
        : <Boton chico tipo="secundario" icono="image-auto-adjust" texto={foto ? 'Rehacer render fotorrealista' : 'Render fotorrealista'} onPress={fotorrealista} />)}
      {error && <Aviso tono="error" texto={error} />}
      {tam && !conFoto && <Boton chico tipo="quiet" icono="refresh" texto="Posición automática" onPress={() => poner(automatico(tam[0], tam[1], W, H))} />}
    </View>
  );
}
