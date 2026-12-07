// Dibujo exacto del diseño sobre la foto de una pared (sin IA): se tocan las 4 esquinas de donde va el mueble
// y los módulos se dibujan en perspectiva con sus medidas, puertas, cajones y huecos. Las esquinas se guardan
// en el cotizador (accion guardar_puntos) y la web usa las mismas (contexto_extra.superposicion).
import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Polygon, Polyline, Circle, Defs, ClipPath, Image as SvgImage } from 'react-native-svg';
import { cotizador } from '@/lib/supabase';
import { formas, layoutPared, contornos, type ModDibujo, type Pt } from '@/lib/dibujo';
import { T, Boton, Segmentado, Aviso, Cargando } from '@/components/ui';
import { radius, useTema } from '@/lib/theme';

const ESQUINAS = ['abajo a la izquierda (a la altura del piso, aunque lo tape la mesada)', 'abajo a la derecha (a la altura del piso)', 'arriba a la derecha', 'arriba a la izquierda'];

export default function DibujoSobreFoto({ sid, url, mods, n, puntosIni, fotoIni }: { sid: string | null; url: string; mods: ModDibujo[]; n: number; puntosIni?: Pt[] | null; fotoIni?: string | null }) {
  const { c } = useTema();
  const [tam, setTam] = useState<Pt | null>(null);
  const [ancho, setAncho] = useState(0);
  const [pts, setPts] = useState<Pt[]>(puntosIni?.length === 4 ? puntosIni : []);
  // v14: render fotorrealista desde este dibujo; se muestra recortado a la silueta del mueble sobre la foto original
  const [foto, setFoto] = useState<string | null>(fotoIni ?? null);
  const [ver, setVer] = useState<'dibujo' | 'foto'>(fotoIni ? 'foto' : 'dibujo');
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { RNImage.getSize(url, (w, h) => setTam([w, h]), () => setTam(null)); }, [url]);
  const { W, H } = useMemo(() => layoutPared(mods), [mods]);
  const dibujo = useMemo(() => (tam && pts.length === 4 ? formas(pts, mods, tam[0]).formas : []), [tam, pts, mods]);
  const silueta = useMemo(() => (pts.length === 4 ? contornos(pts, mods) : []), [pts, mods]);
  const conFoto = ver === 'foto' && !!foto && pts.length === 4;
  const fotorrealista = async () => {
    setGenerando(true); setError(null);
    try { const d = await cotizador<{ render: string | null }>({ accion: 'fotorrealista', sesion_id: sid, url }); if (d.render) { setFoto(d.render); setVer('foto'); } }
    catch (e) { setError((e as Error).message); }
    finally { setGenerando(false); }
  };
  const guardar = (p: Pt[] | null) => { cotizador({ accion: 'guardar_puntos', sesion_id: sid, url, puntos: p }).catch(() => undefined); };
  const tocar = (x: number, y: number) => {
    if (!tam || !ancho || pts.length >= 4) return;
    const k = tam[0] / ancho, nuevo: Pt[] = [...pts, [x * k, y * k]];
    setPts(nuevo);
    if (nuevo.length === 4) guardar(nuevo);
  };
  const r = tam ? Math.max(6, tam[0] / 120) : 6;
  return (
    <View style={{ gap: 6 }}>
      <T v="chico">
        Pared {n}: {(W / 1000).toLocaleString('es-AR')} m × {(H / 1000).toLocaleString('es-AR')} m.{' '}
        {pts.length < 4 ? `Tocá en la foto la esquina ${ESQUINAS[pts.length]} de donde va el mueble (punto ${pts.length + 1} de 4).` : 'Dibujo con las medidas exactas del diseño.'}
      </T>
      <Pressable onLayout={(e) => setAncho(e.nativeEvent.layout.width)} onPress={(e) => tocar(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityLabel={`Foto de la pared ${n}`} accessibilityHint={pts.length < 4 ? 'Tocá las esquinas del mueble' : undefined}>
        {tam && ancho > 0 && <View style={{ width: ancho, height: ancho * tam[1] / tam[0], borderRadius: radius.sm, overflow: 'hidden' }}>
          <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="fill" />
          <Svg viewBox={`0 0 ${tam[0]} ${tam[1]}`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} pointerEvents="none">
            {conFoto && <Defs><ClipPath id={`mueble${n}`}>{silueta.map((p, i) => <Polygon key={i} points={p} />)}</ClipPath></Defs>}
            {conFoto && <SvgImage href={foto} x={0} y={0} width={tam[0]} height={tam[1]} preserveAspectRatio="none" clipPath={`url(#mueble${n})`} />}
            {!conFoto && dibujo.map((f, i) => f.tipo === 'polygon'
              ? <Polygon key={i} points={f.points} fill={f.fill} fillOpacity={f.op ?? 1} stroke={f.stroke} strokeWidth={f.sw ?? 0} />
              : <Polyline key={i} points={f.points} stroke={f.stroke} strokeWidth={f.sw} strokeLinecap="round" fill="none" />)}
            {pts.length < 4 && pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={c.primario} stroke={c.sobrePrimario} strokeWidth={r / 3} />)}
          </Svg>
        </View>}
      </Pressable>
      {foto && pts.length === 4 && <Segmentado valor={ver} onChange={setVer} opciones={[['dibujo', 'Dibujo exacto'], ['foto', 'Fotorrealista']]} />}
      {pts.length === 4 && (generando ? <Cargando texto="Generando el render fotorrealista (hasta 1 minuto)…" />
        : <Boton chico tipo="secundario" icono="image-auto-adjust" texto={foto ? 'Rehacer render fotorrealista' : 'Render fotorrealista'} onPress={fotorrealista} />)}
      {error && <Aviso tono="error" texto={error} />}
      {pts.length > 0 && <Boton chico tipo="quiet" icono="refresh" texto="Volver a marcar las esquinas" onPress={() => { setPts([]); setFoto(null); setVer('dibujo'); guardar(null); }} />}
    </View>
  );
}
