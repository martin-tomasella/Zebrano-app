// Render fotorrealista de una pared sobre su foto. v19: no se marca nada. El cotizador (v90) le pasa a la IA la foto del lugar
// y el plano de frente exacto de esa pared, y la IA coloca el mueble. Las paredes se generan solas, de a una (turno).
import { useEffect, useMemo, useState } from 'react';
import { View, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import { cotizador } from '@/lib/supabase';
import { layoutPared, type ModDibujo, type Pt } from '@/lib/dibujo';
import { T, Boton, Aviso, Cargando } from '@/components/ui';
import { radius } from '@/lib/theme';

export default function DibujoSobreFoto({ sid, url, mods, n, fotoIni, turno, onListo }: { sid: string | null; url: string; mods: ModDibujo[]; n: number; fotoIni?: string | null; turno: boolean; onListo: () => void }) {
  const [tam, setTam] = useState<Pt | null>(null);
  const [ancho, setAncho] = useState(0);
  const [foto, setFoto] = useState<string | null>(fotoIni ?? null);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { RNImage.getSize(url, (w, h) => setTam([w, h]), () => setTam(null)); }, [url]);
  const { W, H } = useMemo(() => layoutPared(mods), [mods]);

  const generar = async () => {
    setGenerando(true); setError(null);
    try { const d = await cotizador<{ render: string | null }>({ accion: 'fotorrealista', sesion_id: sid, url }); if (d.render) setFoto(d.render); }
    catch (e) { setError((e as Error).message); }
    finally { setGenerando(false); }
  };
  // Cuando le toca, genera (si no tiene render) y pasa el turno a la pared siguiente; el servidor no aguanta varias a la vez.
  useEffect(() => {
    if (!turno) return;
    if (foto) { onListo(); return; }
    generar().finally(onListo);
  }, [turno]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ gap: 8 }}>
      <T v="chico">Pared {n}: {(W / 1000).toLocaleString('es-AR')} m × {(H / 1000).toLocaleString('es-AR')} m.{!foto && !generando && !error ? ' En espera…' : ''}</T>
      <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessibilityLabel={foto ? `Render fotorrealista de la pared ${n}` : `Foto de la pared ${n}`}>
        {tam && ancho > 0 && <View style={{ width: ancho, height: ancho * tam[1] / tam[0], borderRadius: radius.sm, overflow: 'hidden' }}>
          <Image source={{ uri: foto ?? url }} style={{ width: '100%', height: '100%' }} contentFit="fill" />
        </View>}
      </View>
      {generando && <Cargando texto="Generando el render fotorrealista (hasta 1 minuto)…" />}
      {error && <Aviso tono="error" texto={error} />}
      {!generando && (foto || error) && <Boton chico tipo="secundario" icono="image-auto-adjust" texto={foto ? 'Rehacer render' : 'Reintentar'} onPress={generar} />}
    </View>
  );
}
