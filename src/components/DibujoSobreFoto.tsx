// Mueble sobre la foto de una pared. v18: se marca UNA vez dónde va (dos toques sobre la foto a pantalla completa:
// esquina de arriba a la izquierda y de abajo a la derecha del mueble), se ve el dibujo exacto con sus medidas y al tocar "Listo" se genera solo el render
// fotorrealista (compuesto en el servidor: foto original + mueble). Las esquinas se guardan en el cotizador (guardar_puntos).
import { useEffect, useMemo, useState } from 'react';
import { View, Modal, Pressable, Image as RNImage, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Polygon, Polyline, Circle } from 'react-native-svg';
import { cotizador } from '@/lib/supabase';
import { formas, layoutPared, desdeCaja, type ModDibujo, type Pt } from '@/lib/dibujo';
import { T, Boton, Segmentado, Aviso, Cargando } from '@/components/ui';
import { radius, useTema } from '@/lib/theme';

function Dibujo({ tam, pts, mods }: { tam: Pt; pts: Pt[]; mods: ModDibujo[] }) {
  const fs = useMemo(() => (pts.length === 4 ? formas(pts, mods, tam[0]).formas : []), [tam, pts, mods]);
  return (
    <Svg viewBox={`0 0 ${tam[0]} ${tam[1]}`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} pointerEvents="none">
      {fs.map((f, i) => f.tipo === 'polygon'
        ? <Polygon key={i} points={f.points} fill={f.fill} fillOpacity={f.op ?? 1} stroke={f.stroke} strokeWidth={f.sw ?? 0} />
        : <Polyline key={i} points={f.points} stroke={f.stroke} strokeWidth={f.sw} strokeLinecap="round" fill="none" />)}
    </Svg>
  );
}

export default function DibujoSobreFoto({ sid, url, mods, n, puntosIni, fotoIni }: { sid: string | null; url: string; mods: ModDibujo[]; n: number; puntosIni?: Pt[] | null; fotoIni?: string | null }) {
  const { c } = useTema();
  const pantalla = useWindowDimensions();
  const [tam, setTam] = useState<Pt | null>(null);
  const [ancho, setAncho] = useState(0);
  const [pts, setPts] = useState<Pt[]>(puntosIni?.length === 4 ? puntosIni : []);
  const [foto, setFoto] = useState<string | null>(puntosIni?.length === 4 ? fotoIni ?? null : null);
  const [ver, setVer] = useState<'dibujo' | 'foto'>(foto ? 'foto' : 'dibujo');
  const [marcando, setMarcando] = useState(false);
  const [marca, setMarca] = useState<Pt[]>([]);
  const [toques, setToques] = useState<Pt[]>([]); // v18: dos toques (esquina de arriba a la izquierda y de abajo a la derecha), en píxeles de la foto
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { RNImage.getSize(url, (w, h) => setTam([w, h]), () => setTam(null)); }, [url]);
  const { W, H } = useMemo(() => layoutPared(mods), [mods]);

  const fotorrealista = async () => {
    setGenerando(true); setError(null);
    try { const d = await cotizador<{ render: string | null }>({ accion: 'fotorrealista', sesion_id: sid, url }); if (d.render) { setFoto(d.render); setVer('foto'); } }
    catch (e) { setError((e as Error).message); }
    finally { setGenerando(false); }
  };
  const listo = async () => {
    setMarcando(false);
    if (marca.length !== 4) return;
    setPts(marca); setFoto(null); setVer('dibujo'); setError(null);
    try { await cotizador({ accion: 'guardar_puntos', sesion_id: sid, url, puntos: marca }); await fotorrealista(); }
    catch (e) { setError((e as Error).message); }
  };

  // Foto a pantalla completa para marcar (sin scroll que robe el gesto).
  const fw = tam ? Math.min(pantalla.width - 24, (pantalla.height * 0.72) * tam[0] / tam[1]) : 0, fh = tam ? fw * tam[1] / tam[0] : 0, k = tam && fw ? tam[0] / fw : 1;
  // v18: dos toques en vez de arrastrar (el arrastre no andaba con el S Pen). El hijo tiene pointerEvents="none", así
  // el que recibe el toque es el Pressable (mismo tamaño que la foto) y locationX/Y son relativos a la foto.
  const tocar = (e: GestureResponderEvent) => {
    const q: Pt = [e.nativeEvent.locationX * k, e.nativeEvent.locationY * k];
    const t = toques.length >= 2 ? [toques[0], toques[1]].sort((a, b) => Math.hypot(a[0] - q[0], a[1] - q[1]) - Math.hypot(b[0] - q[0], b[1] - q[1])).slice(1).concat([q]) : [...toques, q];
    setToques(t);
    setMarca(t.length === 2 ? desdeCaja(t[0][0], t[0][1], t[1][0], t[1][1], mods) : []);
  };
  const abrir = () => { setToques([]); setMarca([]); setMarcando(true); };

  const conFoto = ver === 'foto' && !!foto;
  return (
    <View style={{ gap: 8 }}>
      <T v="chico">Pared {n}: {(W / 1000).toLocaleString('es-AR')} m × {(H / 1000).toLocaleString('es-AR')} m.</T>
      <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessibilityLabel={`Foto de la pared ${n}`}>
        {tam && ancho > 0 && <View style={{ width: ancho, height: ancho * tam[1] / tam[0], borderRadius: radius.sm, overflow: 'hidden' }}>
          <Image source={{ uri: conFoto ? foto! : url }} style={{ width: '100%', height: '100%' }} contentFit="fill" />
          {!conFoto && pts.length === 4 && <Dibujo tam={tam} pts={pts} mods={mods} />}
        </View>}
      </View>
      {foto && <Segmentado valor={ver} onChange={setVer} opciones={[['foto', 'Fotorrealista'], ['dibujo', 'Dibujo exacto']]} />}
      {generando && <Cargando texto="Generando el render fotorrealista (hasta 1 minuto)…" />}
      {error && <Aviso tono="error" texto={error} />}
      {!generando && (pts.length !== 4
        ? <Boton icono="gesture-tap" texto="Marcar dónde va el mueble" onPress={abrir} />
        : <View style={{ gap: 4 }}>
          {!foto && <Boton chico tipo="secundario" icono="image-auto-adjust" texto="Generar render fotorrealista" onPress={fotorrealista} />}
          <Boton chico tipo="quiet" icono="gesture-tap" texto="Volver a marcar dónde va" onPress={abrir} />
        </View>)}

      <Modal visible={marcando} animationType="fade" onRequestClose={() => setMarcando(false)}>
        <View style={{ flex: 1, backgroundColor: c.respaldo, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 12 }}>
          <T style={{ textAlign: 'center' }}>Pared {n}: {toques.length === 0 ? 'tocá la esquina de ARRIBA A LA IZQUIERDA del mueble.' : toques.length === 1 ? 'ahora tocá la esquina de ABAJO A LA DERECHA del mueble.' : 'si no calza, tocá de nuevo cerca de la esquina a corregir.'}</T>
          {tam && <Pressable onPress={tocar} style={{ width: fw, height: fh }} accessibilityLabel={`Foto de la pared ${n} para marcar el mueble`}>
            <View style={{ width: fw, height: fh }} pointerEvents="none">
              <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="fill" />
              {marca.length === 4 && <Dibujo tam={tam} pts={marca} mods={mods} />}
              {marca.length !== 4 && toques.length > 0 && <Svg viewBox={`0 0 ${tam[0]} ${tam[1]}`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
                {toques.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={tam[0] / 60} fill={c.primario} stroke={c.sobrePrimario} strokeWidth={tam[0] / 250} />)}
              </Svg>}
            </View>
          </Pressable>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Boton tipo="quiet" texto="Cancelar" onPress={() => setMarcando(false)} />
            <Boton icono="check" texto="Listo, generar render" disabled={marca.length !== 4} onPress={listo} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
