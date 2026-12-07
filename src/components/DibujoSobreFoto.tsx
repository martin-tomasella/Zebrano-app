// Dibujo exacto del diseño sobre la foto de una pared (sin IA): se tocan las 4 esquinas de donde va el mueble
// y los módulos se dibujan en perspectiva con sus medidas, puertas, cajones y huecos. Las esquinas se guardan
// en el cotizador (accion guardar_puntos) y la web usa las mismas (contexto_extra.superposicion).
import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Polygon, Polyline, Circle } from 'react-native-svg';
import { cotizador } from '@/lib/supabase';
import { formas, layoutPared, type ModDibujo, type Pt } from '@/lib/dibujo';
import { T, Boton } from '@/components/ui';
import { radius, useTema } from '@/lib/theme';

const ESQUINAS = ['abajo a la izquierda (a la altura del piso, aunque lo tape la mesada)', 'abajo a la derecha (a la altura del piso)', 'arriba a la derecha', 'arriba a la izquierda'];

export default function DibujoSobreFoto({ sid, url, mods, n, puntosIni }: { sid: string | null; url: string; mods: ModDibujo[]; n: number; puntosIni?: Pt[] | null }) {
  const { c } = useTema();
  const [tam, setTam] = useState<Pt | null>(null);
  const [ancho, setAncho] = useState(0);
  const [pts, setPts] = useState<Pt[]>(puntosIni?.length === 4 ? puntosIni : []);
  useEffect(() => { RNImage.getSize(url, (w, h) => setTam([w, h]), () => setTam(null)); }, [url]);
  const { W, H } = useMemo(() => layoutPared(mods), [mods]);
  const dibujo = useMemo(() => (tam && pts.length === 4 ? formas(pts, mods, tam[0]).formas : []), [tam, pts, mods]);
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
            {dibujo.map((f, i) => f.tipo === 'polygon'
              ? <Polygon key={i} points={f.points} fill={f.fill} fillOpacity={f.op ?? 1} stroke={f.stroke} strokeWidth={f.sw ?? 0} />
              : <Polyline key={i} points={f.points} stroke={f.stroke} strokeWidth={f.sw} strokeLinecap="round" fill="none" />)}
            {pts.length < 4 && pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={c.primario} stroke={c.sobrePrimario} strokeWidth={r / 3} />)}
          </Svg>
        </View>}
      </Pressable>
      {pts.length > 0 && <Boton chico tipo="quiet" icono="refresh" texto="Volver a marcar las esquinas" onPress={() => { setPts([]); guardar(null); }} />}
    </View>
  );
}
