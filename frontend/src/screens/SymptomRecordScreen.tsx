import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import Chip from '../components/Chip';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { CATEGORIAS, CategoriaSintoma, Diagnostico } from '../data/sintomas';
import { colors, fonts } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'SymptomRecord'>;

type DolorItem = {
  sintomaId: string;
  intensidad: number;
};

type ComidaItem = {
  momento: 'desayuno' | 'almuerzo' | 'once' | 'cena' | 'snack';
  ingredientes: string[];
  sensacionDespues: string[];
  registradoEn?: string;
};

type ActividadItem = {
  nombre: string;
  categoria?: string;
  intensidad: 'leve' | 'moderada' | 'intensa';
  sensacionDespues: string[];
  registradoEn?: string;
};

type SuenoBloque = {
  tipo: 'noche' | 'siesta';
  horas: number;
  calidad: string;
  sensacionDespues?: string[];
  registradoEn?: string;
};

type CatalogoItem = {
  nombre: string;
  etiqueta: string;
  categoria?: string;
  polaridad?: string;
};

const NIVELES_SANGRADO = [
  { id: 'ninguno', label: 'Ninguno' },
  { id: 'leve', label: 'Leve' },
  { id: 'moderado', label: 'Moderado' },
  { id: 'intenso', label: 'Intenso' },
] as const;

const MOMENTOS_COMIDA = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'once', label: 'Once' },
  { id: 'cena', label: 'Cena' },
  { id: 'snack', label: 'Snack' },
] as const;

const INTENSIDADES_EJERCICIO = [
  { id: 'leve', label: 'Leve' },
  { id: 'moderada', label: 'Moderada' },
  { id: 'intensa', label: 'Intensa' },
] as const;

const CALIDADES_SUENO = [
  { id: 'muy-malo', label: 'Muy malo' },
  { id: 'malo', label: 'Malo' },
  { id: 'regular', label: 'Regular' },
  { id: 'bueno', label: 'Bueno' },
  { id: 'excelente', label: 'Excelente' },
] as const;

const EMOCIONES_LISTA = [
  'Calma',
  'Feliz',
  'Motivada',
  'Sensible',
  'Cansada',
  'Agotada',
  'Ansiosa',
  'Irritable',
  'Triste',
  'Abrumada',
  'Niebla mental',
];

const hoyISO = () => {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function HorasSlider({
  valor,
  onChange,
}: {
  valor: number;
  onChange: (nuevo: number) => void;
}) {
  const MIN = 0.5;
  const MAX = 14;
  const anchoRef = useRef(0);

  const calcularDesdeX = (x: number) => {
    const ancho = anchoRef.current;
    if (ancho <= 0) return;
    const ratio = Math.max(0, Math.min(1, x / ancho));
    const crudo = MIN + ratio * (MAX - MIN);
    const redondeado = Math.round(crudo * 2) / 2;
    onChange(Number(redondeado.toFixed(1)));
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => calcularDesdeX(evt.nativeEvent.locationX),
      onPanResponderMove: (evt) => calcularDesdeX(evt.nativeEvent.locationX),
    })
  ).current;

  const porcentaje = ((valor - MIN) / (MAX - MIN)) * 100;

  return (
    <View style={sliderStyles.wrap}>
      <View style={sliderStyles.topRow}>
        <Pressable
          style={sliderStyles.stepBtn}
          onPress={() => onChange(Math.max(MIN, Number((valor - 0.5).toFixed(1))))}
        >
          <Ionicons name="remove" size={16} color={colors.primary} />
        </Pressable>
        <Text style={sliderStyles.valueText}>{valor} horas</Text>
        <Pressable
          style={sliderStyles.stepBtn}
          onPress={() => onChange(Math.min(MAX, Number((valor + 0.5).toFixed(1))))}
        >
          <Ionicons name="add" size={16} color={colors.primary} />
        </Pressable>
      </View>

      <View
        style={sliderStyles.trackArea}
        onLayout={(e) => {
          anchoRef.current = e.nativeEvent.layout.width;
        }}
        {...panResponder.panHandlers}
      >
        <View style={sliderStyles.track}>
          <View style={[sliderStyles.fill, { width: `${porcentaje}%` }]} />
        </View>
        <View style={[sliderStyles.thumb, { left: `${porcentaje}%` }]} />
      </View>

      <View style={sliderStyles.labelsRow}>
        <Text style={sliderStyles.limitText}>0.5 h</Text>
        <Text style={sliderStyles.limitText}>7 h</Text>
        <Text style={sliderStyles.limitText}>14 h</Text>
      </View>
    </View>
  );
}

const sliderStyles = StyleSheet.create({
  wrap: { marginVertical: 6 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: { fontFamily: fonts.heading, fontSize: 20, color: colors.primary },
  trackArea: { height: 34, justifyContent: 'center' },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: 8, backgroundColor: colors.primary },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  labelsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  limitText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
});

export default function SymptomRecordScreen({ navigation }: Props) {
  const { usuaria } = useAuth();
  const fechaHoy = useMemo(() => hoyISO(), []);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Catálogos desde MongoDB
  const [categoriasCatalogo, setCategoriasCatalogo] = useState<CategoriaSintoma[]>(CATEGORIAS);
  const [sensacionesComidaCat, setSensacionesComidaCat] = useState<CatalogoItem[]>([]);
  const [sensacionesDeporteCat, setSensacionesDeporteCat] = useState<CatalogoItem[]>([]);
  const [sensacionesSuenoCat, setSensacionesSuenoCat] = useState<CatalogoItem[]>([]);

  // Acordeones colapsados por defecto
  const [sintomasSeccionAbierta, setSintomasSeccionAbierta] = useState(false);
  const [categoriaAbierta, setCategoriaAbierta] = useState<string>('');
  const [comidaAbierta, setComidaAbierta] = useState(false);
  const [sensacionComidaAbierta, setSensacionComidaAbierta] = useState(false);
  const [deporteAbierto, setDeporteAbierto] = useState(false);
  const [sensacionDeporteAbierta, setSensacionDeporteAbierta] = useState(false);
  const [suenoAbierto, setSuenoAbierto] = useState(false);
  const [sensacionSuenoAbierta, setSensacionSuenoAbierta] = useState(false);
  const [emocionesAbiertas, setEmocionesAbiertas] = useState(false);

  // Estado acumulado del día
  const [nivelSangrado, setNivelSangrado] = useState<string>('ninguno');
  const [dolores, setDolores] = useState<DolorItem[]>([]);
  const [sintomas, setSintomas] = useState<string[]>([]);
  const [comidasGuardadas, setComidasGuardadas] = useState<ComidaItem[]>([]);
  const [actividadesGuardadas, setActividadesGuardadas] = useState<ActividadItem[]>([]);
  const [suenoGuardado, setSuenoGuardado] = useState<SuenoBloque[]>([]);
  const [emociones, setEmociones] = useState<string[]>([]);
  const [nivelEstres, setNivelEstres] = useState<number | null>(null);

  // Nueva comida
  const [momentoComida, setMomentoComida] = useState<'desayuno' | 'almuerzo' | 'once' | 'cena' | 'snack'>('desayuno');
  const [ingredienteBusqueda, setIngredienteBusqueda] = useState('');
  const [opcionesAlimentos, setOpcionesAlimentos] = useState<CatalogoItem[]>([]);
  const [ingredientesActuales, setIngredientesActuales] = useState<CatalogoItem[]>([]);
  const [sensacionComida, setSensacionComida] = useState<string[]>([]);

  // Nueva actividad física
  const [deporteBusqueda, setDeporteBusqueda] = useState('');
  const [opcionesDeportes, setOpcionesDeportes] = useState<CatalogoItem[]>([]);
  const [deporteSeleccionado, setDeporteSeleccionado] = useState<CatalogoItem | null>(null);
  const [actividadIntensidad, setActividadIntensidad] = useState<'leve' | 'moderada' | 'intensa'>('moderada');
  const [sensacionActividad, setSensacionActividad] = useState<string[]>([]);

  // Nuevo bloque de sueño o siesta
  const [tipoSueno, setTipoSueno] = useState<'noche' | 'siesta'>('noche');
  const [horasSueno, setHorasSueno] = useState<number>(7);
  const [calidadSueno, setCalidadSueno] = useState<string>('regular');
  const [sensacionSueno, setSensacionSueno] = useState<string[]>([]);

  const mostrarAviso = (tipo: 'ok' | 'error', texto: string) => {
    setAviso({ tipo, texto });
    setTimeout(() => {
      setAviso((actual) => (actual?.texto === texto ? null : actual));
    }, 3500);
  };

  const cargarDatosIniciales = useCallback(async () => {
    setCargando(true);
    try {
      const [
        respCats,
        respSints,
        respSensComida,
        respSensDeporte,
        respSensSueno,
        respAlimentosInit,
        respDeportesInit,
        respHoy,
      ] = await Promise.all([
        apiRequest('/api/sintomas/categorias').catch(() => null),
        apiRequest('/api/sintomas').catch(() => null),
        apiRequest('/api/registro-sintomas/catalogo?tipo=sensacion_comida').catch(() => ({ items: [] })),
        apiRequest('/api/registro-sintomas/catalogo?tipo=sensacion_deporte').catch(() => ({ items: [] })),
        apiRequest('/api/registro-sintomas/catalogo?tipo=sensacion_sueno').catch(() => ({ items: [] })),
        apiRequest('/api/registro-sintomas/catalogo?tipo=alimento').catch(() => ({ items: [] })),
        apiRequest('/api/registro-sintomas/catalogo?tipo=deporte').catch(() => ({ items: [] })),
        apiRequest(`/api/registro-sintomas?fecha=${fechaHoy}`).catch(() => ({ registros: [] })),
      ]);

      if (respCats?.categorias?.length && respSints?.sintomas?.length) {
        const armadas: CategoriaSintoma[] = respCats.categorias.map((cat: any) => ({
          id: cat.id,
          titulo: cat.titulo,
          icono: cat.icono || 'pulse-outline',
          afinidad: cat.afinidad || [],
          sintomas: respSints.sintomas
            .filter((s: any) => s.categoriaId === cat.id)
            .map((s: any) => ({ id: s.id, nombre: s.nombre })),
        }));
        setCategoriasCatalogo(armadas);
      }

      setSensacionesComidaCat(respSensComida.items || []);
      setSensacionesDeporteCat(respSensDeporte.items || []);
      setSensacionesSuenoCat(respSensSueno.items || []);
      setOpcionesAlimentos(respAlimentosInit.items || []);
      setOpcionesDeportes(respDeportesInit.items || []);

      const hoyReg = respHoy?.registros?.[0];
      if (hoyReg) {
        setNivelSangrado(hoyReg.nivelSangrado || 'ninguno');
        setDolores(hoyReg.dolores || []);
        setSintomas(hoyReg.sintomas || []);
        setComidasGuardadas(hoyReg.comidas || []);
        setActividadesGuardadas(hoyReg.actividadesFisicas || []);
        setSuenoGuardado(hoyReg.suenoBloques || []);
        setEmociones(hoyReg.emociones || []);
        setNivelEstres(hoyReg.nivelEstres ?? null);
      }
    } finally {
      setCargando(false);
    }
  }, [fechaHoy]);

  useEffect(() => {
    cargarDatosIniciales();
  }, [cargarDatosIniciales]);

  useEffect(() => {
    if (!comidaAbierta) return;
    const q = ingredienteBusqueda.trim();
    const timer = setTimeout(async () => {
      try {
        const url = q
          ? `/api/registro-sintomas/catalogo?tipo=alimento&q=${encodeURIComponent(q)}`
          : '/api/registro-sintomas/catalogo?tipo=alimento';
        const resp = await apiRequest(url);
        setOpcionesAlimentos(resp.items || []);
      } catch {
        setOpcionesAlimentos([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [ingredienteBusqueda, comidaAbierta]);

  useEffect(() => {
    if (!deporteAbierto) return;
    const q = deporteBusqueda.trim();
    const timer = setTimeout(async () => {
      try {
        const url = q
          ? `/api/registro-sintomas/catalogo?tipo=deporte&q=${encodeURIComponent(q)}`
          : '/api/registro-sintomas/catalogo?tipo=deporte';
        const resp = await apiRequest(url);
        setOpcionesDeportes(resp.items || []);
      } catch {
        setOpcionesDeportes([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [deporteBusqueda, deporteAbierto]);

  const categoriasOrdenadas = useMemo(() => {
    const mios = (usuaria?.diagnosticos ?? []) as Diagnostico[];
    const esSugerida = (c: CategoriaSintoma) => !!c.afinidad?.some((a) => mios.includes(a));
    return [...categoriasCatalogo]
      .sort((a, b) => {
        if (a.id === 'dolor') return -1;
        if (b.id === 'dolor') return 1;
        return Number(esSugerida(b)) - Number(esSugerida(a));
      })
      .map((c) => ({ ...c, sugerida: esSugerida(c) }));
  }, [categoriasCatalogo, usuaria?.diagnosticos]);

  const mapaNombresSintomas = useMemo(() => {
    const mapa: Record<string, string> = {};
    categoriasCatalogo.forEach((c) => {
      c.sintomas.forEach((s) => {
        mapa[s.id] = s.nombre;
      });
    });
    return mapa;
  }, [categoriasCatalogo]);

  const idsCategoriaDolor = useMemo(() => {
    const catDolor = categoriasCatalogo.find((c) => c.id === 'dolor');
    return new Set((catDolor?.sintomas || []).map((s) => s.id));
  }, [categoriasCatalogo]);

  const toggleSintoma = (id: string, esDolor: boolean) => {
    const yaEsta = sintomas.includes(id);
    if (yaEsta) {
      setSintomas((prev) => prev.filter((x) => x !== id));
      if (esDolor) {
        setDolores((prev) => prev.filter((d) => d.sintomaId !== id));
      }
    } else {
      setSintomas((prev) => [...prev, id]);
      if (esDolor) {
        setDolores((prev) => [...prev, { sintomaId: id, intensidad: 5 }]);
      }
    }
  };

  const cambiarIntensidadDolor = (sintomaId: string, intensidad: number) => {
    setDolores((prev) =>
      prev.map((d) => (d.sintomaId === sintomaId ? { ...d, intensidad } : d))
    );
  };

  const seleccionarAlimento = (item: CatalogoItem) => {
    if (!ingredientesActuales.some((i) => i.nombre === item.nombre)) {
      setIngredientesActuales((prev) => [...prev, item]);
    }
    setIngredienteBusqueda('');
  };

  const toggleLista = (
    setLista: (fn: (prev: string[]) => string[]) => void,
    item: string
  ) => {
    setLista((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const formatearHora = (iso?: string) => {
    if (!iso || iso.endsWith('T00:00:00.000Z')) return '';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  };

  const guardar = async (opciones?: {
    soloComida?: boolean;
    soloActividad?: boolean;
    soloSueno?: boolean;
    comidas?: ComidaItem[];
    actividadesFisicas?: ActividadItem[];
    suenoBloques?: SuenoBloque[];
  }) => {
    setGuardando(true);
    try {
      const esSincronizacion = Boolean(
        opciones?.comidas || opciones?.actividadesFisicas || opciones?.suenoBloques
      );
      const incluirComida =
        !esSincronizacion &&
        (opciones?.soloComida || (!opciones?.soloActividad && !opciones?.soloSueno)) &&
        ingredientesActuales.length > 0;
      const incluirActividad =
        !esSincronizacion &&
        (opciones?.soloActividad || (!opciones?.soloComida && !opciones?.soloSueno)) &&
        deporteSeleccionado !== null;
      const incluirSueno =
        !esSincronizacion &&
        (opciones?.soloSueno || (!opciones?.soloComida && !opciones?.soloActividad)) &&
        suenoAbierto &&
        horasSueno > 0;

      const body: Record<string, unknown> = {
        fecha: fechaHoy,
        nivelSangrado,
        dolores,
        sintomas,
        emociones,
        nivelEstres,
      };

      if (opciones?.comidas) body.comidas = opciones.comidas;
      if (opciones?.actividadesFisicas) body.actividadesFisicas = opciones.actividadesFisicas;
      if (opciones?.suenoBloques) body.suenoBloques = opciones.suenoBloques;

      if (incluirComida) {
        body.nuevaComida = {
          momento: momentoComida,
          ingredientes: ingredientesActuales.map((i) => i.nombre),
          sensacionDespues: sensacionComida,
        };
      }

      if (incluirActividad && deporteSeleccionado) {
        body.nuevaActividad = {
          nombre: deporteSeleccionado.nombre,
          intensidad: actividadIntensidad,
          sensacionDespues: sensacionActividad,
        };
      }

      if (incluirSueno) {
        body.nuevoSueno = {
          tipo: tipoSueno,
          horas: horasSueno,
          calidad: calidadSueno,
          sensacionDespues: sensacionSueno,
        };
      }

      const resp = await apiRequest('/api/registro-sintomas', {
        method: 'POST',
        body: JSON.stringify(body),
      });

      const reg = resp.registro;
      setComidasGuardadas(reg.comidas || []);
      setActividadesGuardadas(reg.actividadesFisicas || []);
      setSuenoGuardado(reg.suenoBloques || []);

      if (incluirComida) {
        setIngredientesActuales([]);
        setSensacionComida([]);
        setSensacionComidaAbierta(false);
        setComidaAbierta(false);
        mostrarAviso('ok', `Comida (${momentoComida}) guardada en tu registro de hoy.`);
      } else if (incluirActividad) {
        setDeporteSeleccionado(null);
        setDeporteBusqueda('');
        setSensacionActividad([]);
        setSensacionDeporteAbierta(false);
        setDeporteAbierto(false);
        mostrarAviso('ok', 'Actividad física guardada en tu registro de hoy.');
      } else if (incluirSueno) {
        setSensacionSueno([]);
        setSensacionSuenoAbierta(false);
        setSuenoAbierto(false);
        mostrarAviso('ok', 'Descanso guardado en tu registro de hoy.');
      } else {
        mostrarAviso('ok', 'Registro de hoy guardado correctamente.');
      }
    } catch (error) {
      mostrarAviso(
        'error',
        error instanceof Error ? error.message : 'No se pudo guardar el registro.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const eliminarComida = (index: number) => {
    const nuevas = comidasGuardadas.filter((_, i) => i !== index);
    setComidasGuardadas(nuevas);
    guardar({ comidas: nuevas });
  };

  const eliminarActividad = (index: number) => {
    const nuevas = actividadesGuardadas.filter((_, i) => i !== index);
    setActividadesGuardadas(nuevas);
    guardar({ actividadesFisicas: nuevas });
  };

  const eliminarSueno = (index: number) => {
    const nuevos = suenoGuardado.filter((_, i) => i !== index);
    setSuenoGuardado(nuevos);
    guardar({ suenoBloques: nuevos });
  };

  const totalHorasSuenoHoy = useMemo(
    () => suenoGuardado.reduce((acc, b) => acc + (Number(b.horas) || 0), 0),
    [suenoGuardado]
  );

  const fechaLegible = useMemo(() => {
    const raw = new Date().toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        {/* Cabecera */}
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.topLabel}>REGISTRAR MI DÍA</Text>
          <View style={{ width: 24 }} />
        </View>

        <Text style={styles.title}>¿Cómo va tu día?</Text>
        <Text style={styles.subtitle}>
          {fechaLegible}. Puedes volver a entrar y registrar las veces que necesites; todo queda guardado en tu día.
        </Text>

        {/* 1. SANGRADO */}
        <Text style={styles.sectionTitle}>1. Sangrado</Text>
        <View style={styles.chipsRow}>
          {NIVELES_SANGRADO.map((n) => (
            <Chip
              key={n.id}
              label={n.label}
              selected={nivelSangrado === n.id}
              onPress={() => setNivelSangrado(n.id)}
            />
          ))}
        </View>

        {/* 2. SÍNTOMAS Y DOLORES */}
        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>2. Síntomas y dolores</Text>

        {sintomas.length > 0 && (
          <View style={styles.activeSummary}>
            <Text style={styles.activeSummaryTitle}>
              Marcados hoy ({sintomas.length})
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {sintomas.map((id) => (
                <Pressable
                  key={id}
                  style={styles.pill}
                  onPress={() => toggleSintoma(id, idsCategoriaDolor.has(id))}
                >
                  <Text style={styles.pillText}>{mapaNombresSintomas[id] || id}</Text>
                  <Ionicons name="close" size={13} color={colors.card} style={{ marginLeft: 5 }} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {dolores.length > 0 && (
          <View style={styles.painCard}>
            <Text style={styles.painCardTitle}>Intensidad de tus dolores (1 a 10)</Text>
            {dolores.map((d) => (
              <View key={d.sintomaId} style={styles.painRow}>
                <View style={styles.painHeader}>
                  <Text style={styles.painName}>
                    {mapaNombresSintomas[d.sintomaId] || d.sintomaId}
                  </Text>
                  <Text style={styles.painValue}>{d.intensidad}/10</Text>
                </View>
                <View style={styles.scaleRow}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                    const activo = d.intensidad === num;
                    return (
                      <Pressable
                        key={num}
                        onPress={() => cambiarIntensidadDolor(d.sintomaId, num)}
                        style={[styles.scaleBtn, activo && styles.scaleBtnOn]}
                      >
                        <Text style={[styles.scaleText, activo && styles.scaleTextOn]}>
                          {num}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.accordionCard}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setSintomasSeccionAbierta((v) => !v)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="pulse-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catTitle}>Registrar síntomas o dolores</Text>
              <Text style={styles.catSub}>
                {sintomas.length > 0
                  ? `${sintomas.length} síntoma(s) registrado(s) hoy`
                  : 'Despliega solo si sientes alguna molestia hoy'}
              </Text>
            </View>
            <Ionicons
              name={sintomasSeccionAbierta ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {sintomasSeccionAbierta && (
            <View style={styles.accordionBody}>
              {categoriasOrdenadas.map((cat) => {
                const abierta = categoriaAbierta === cat.id;
                const cant = cat.sintomas.filter((s) => sintomas.includes(s.id)).length;
                return (
                  <View key={cat.id} style={[styles.nestedCatCard, abierta && styles.catCardOpen]}>
                    <Pressable
                      style={styles.catHeader}
                      onPress={() => setCategoriaAbierta(abierta ? '' : cat.id)}
                    >
                      <View style={styles.iconCircle}>
                        <Ionicons name={cat.icono} size={18} color={colors.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.catTitle}>{cat.titulo}</Text>
                        {cat.sugerida && (
                          <Text style={styles.nestedSubSugerido}>Sugerido según tu perfil</Text>
                        )}
                      </View>
                      {cant > 0 && (
                        <View style={styles.countBadge}>
                          <Text style={styles.countText}>{cant}</Text>
                        </View>
                      )}
                      <Ionicons
                        name={abierta ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color={colors.muted}
                      />
                    </Pressable>
                    {abierta && (
                      <View style={[styles.chipsRow, { marginTop: 12 }]}>
                        {cat.sintomas.map((s) => (
                          <Chip
                            key={s.id}
                            label={s.nombre}
                            selected={sintomas.includes(s.id)}
                            onPress={() => toggleSintoma(s.id, cat.id === 'dolor')}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* 3. ALIMENTACIÓN */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>3. Alimentación</Text>

        {comidasGuardadas.map((c, idx) => (
          <View key={`comida-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                ✓ {c.momento.toUpperCase()}{' '}
                {formatearHora(c.registradoEn) ? `· ${formatearHora(c.registradoEn)}` : ''}
              </Text>
              <Pressable onPress={() => eliminarComida(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
            <Text style={styles.savedBlockBody}>{c.ingredientes.join(', ')}</Text>
            {c.sensacionDespues.length > 0 && (
              <Text style={styles.savedBlockSub}>
                Después: {c.sensacionDespues.join(', ')}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.accordionCard}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setComidaAbierta((v) => !v)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="restaurant-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catTitle}>Agregar comida</Text>
              <Text style={styles.catSub}>
                {ingredientesActuales.length > 0
                  ? `${ingredientesActuales.length} ingrediente(s) en curso`
                  : 'Desayuno, almuerzo, once, cena o snack'}
              </Text>
            </View>
            <Ionicons
              name={comidaAbierta ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {comidaAbierta && (
            <View style={styles.accordionBody}>
              <Text style={styles.fieldLabel}>Momento</Text>
              <View style={styles.chipsRow}>
                {MOMENTOS_COMIDA.map((m) => (
                  <Chip
                    key={m.id}
                    label={m.label}
                    selected={momentoComida === m.id}
                    onPress={() => setMomentoComida(m.id)}
                  />
                ))}
              </View>

              <Text style={styles.fieldLabel}>Selecciona ingredientes de la lista</Text>
              <TextInput
                style={styles.input}
                placeholder="Escribe para filtrar (ej. huevo, arroz, leche de soja...)"
                placeholderTextColor={colors.muted}
                value={ingredienteBusqueda}
                onChangeText={setIngredienteBusqueda}
              />

              <View style={styles.catalogWrap}>
                {opcionesAlimentos.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No encontramos ese alimento en el catálogo.
                  </Text>
                ) : (
                  opcionesAlimentos.slice(0, 14).map((item) => {
                    const yaElegido = ingredientesActuales.some((i) => i.nombre === item.nombre);
                    return (
                      <Pressable
                        key={item.nombre}
                        style={[styles.catalogPill, yaElegido && styles.catalogPillOn]}
                        onPress={() => seleccionarAlimento(item)}
                      >
                        <Text
                          style={[
                            styles.catalogPillText,
                            yaElegido && styles.catalogPillTextOn,
                          ]}
                        >
                          {yaElegido ? `✓ ${item.etiqueta}` : `+ ${item.etiqueta}`}
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </View>

              {ingredientesActuales.length > 0 && (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                    Ingredientes en esta comida ({ingredientesActuales.length})
                  </Text>
                  <View style={styles.chipsRow}>
                    {ingredientesActuales.map((ing) => (
                      <Pressable
                        key={ing.nombre}
                        style={styles.pill}
                        onPress={() =>
                          setIngredientesActuales((prev) =>
                            prev.filter((x) => x.nombre !== ing.nombre)
                          )
                        }
                      >
                        <Text style={styles.pillText}>{ing.etiqueta}</Text>
                        <Ionicons
                          name="close"
                          size={13}
                          color={colors.card}
                          style={{ marginLeft: 5 }}
                        />
                      </Pressable>
                    ))}
                  </View>

                  <Pressable
                    style={styles.subAccordionBtn}
                    onPress={() => setSensacionComidaAbierta((v) => !v)}
                  >
                    <Text style={styles.subAccordionTitle}>
                      ¿Cómo te sentiste después de esta comida?{' '}
                      {sensacionComida.length > 0 ? `(${sensacionComida.length})` : ''}
                    </Text>
                    <Ionicons
                      name={sensacionComidaAbierta ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.primary}
                    />
                  </Pressable>

                  {sensacionComidaAbierta && (
                    <View style={[styles.chipsRow, { marginTop: 8 }]}>
                      {sensacionesComidaCat.map((s) => (
                        <Chip
                          key={s.nombre}
                          label={s.etiqueta}
                          selected={sensacionComida.includes(s.etiqueta)}
                          onPress={() => toggleLista(setSensacionComida, s.etiqueta)}
                        />
                      ))}
                    </View>
                  )}

                  <Pressable
                    style={styles.confirmInlineBtn}
                    disabled={guardando}
                    onPress={() => guardar({ soloComida: true })}
                  >
                    <Ionicons name="checkmark-circle" size={18} color={colors.card} />
                    <Text style={styles.confirmInlineText}>
                      {guardando ? 'Guardando...' : `Guardar ${momentoComida}`}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
        </View>

        {/* 4. ACTIVIDAD FÍSICA */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>4. Actividad física</Text>

        {actividadesGuardadas.map((act, idx) => (
          <View key={`act-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                ✓ {act.nombre.toUpperCase()} ({act.intensidad}){' '}
                {formatearHora(act.registradoEn) ? `· ${formatearHora(act.registradoEn)}` : ''}
              </Text>
              <Pressable onPress={() => eliminarActividad(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
            {act.sensacionDespues.length > 0 && (
              <Text style={styles.savedBlockSub}>
                Después: {act.sensacionDespues.join(', ')}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.accordionCard}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setDeporteAbierto((v) => !v)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="fitness-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catTitle}>Agregar actividad física</Text>
              <Text style={styles.catSub}>
                {deporteSeleccionado
                  ? `Seleccionado: ${deporteSeleccionado.etiqueta}`
                  : 'Deportes y movimiento del catálogo'}
              </Text>
            </View>
            <Ionicons
              name={deporteAbierto ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {deporteAbierto && (
            <View style={styles.accordionBody}>
              <Text style={styles.fieldLabel}>Selecciona un deporte o actividad</Text>
              <TextInput
                style={styles.input}
                placeholder="Filtrar actividad (ej. yoga, caminata, pesas...)"
                placeholderTextColor={colors.muted}
                value={deporteBusqueda}
                onChangeText={setDeporteBusqueda}
              />

              <View style={styles.catalogWrap}>
                {opcionesDeportes.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No encontramos esa actividad en el catálogo.
                  </Text>
                ) : (
                  opcionesDeportes.slice(0, 14).map((dep) => {
                    const activo = deporteSeleccionado?.nombre === dep.nombre;
                    return (
                      <Pressable
                        key={dep.nombre}
                        style={[styles.catalogPill, activo && styles.catalogPillOn]}
                        onPress={() =>
                          setDeporteSeleccionado(activo ? null : dep)
                        }
                      >
                        <Text
                          style={[
                            styles.catalogPillText,
                            activo && styles.catalogPillTextOn,
                          ]}
                        >
                          {activo ? `✓ ${dep.etiqueta}` : dep.etiqueta}
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </View>

              {deporteSeleccionado && (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Intensidad</Text>
                  <View style={styles.chipsRow}>
                    {INTENSIDADES_EJERCICIO.map((i) => (
                      <Chip
                        key={i.id}
                        label={i.label}
                        selected={actividadIntensidad === i.id}
                        onPress={() => setActividadIntensidad(i.id)}
                      />
                    ))}
                  </View>

                  <Pressable
                    style={styles.subAccordionBtn}
                    onPress={() => setSensacionDeporteAbierta((v) => !v)}
                  >
                    <Text style={styles.subAccordionTitle}>
                      ¿Cómo te sentiste después?{' '}
                      {sensacionActividad.length > 0 ? `(${sensacionActividad.length})` : ''}
                    </Text>
                    <Ionicons
                      name={sensacionDeporteAbierta ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.primary}
                    />
                  </Pressable>

                  {sensacionDeporteAbierta && (
                    <View style={[styles.chipsRow, { marginTop: 8 }]}>
                      {sensacionesDeporteCat.map((s) => (
                        <Chip
                          key={s.nombre}
                          label={s.etiqueta}
                          selected={sensacionActividad.includes(s.etiqueta)}
                          onPress={() => toggleLista(setSensacionActividad, s.etiqueta)}
                        />
                      ))}
                    </View>
                  )}

                  <Pressable
                    style={styles.confirmInlineBtn}
                    disabled={guardando}
                    onPress={() => guardar({ soloActividad: true })}
                  >
                    <Ionicons name="checkmark-circle" size={18} color={colors.card} />
                    <Text style={styles.confirmInlineText}>
                      {guardando ? 'Guardando...' : `Guardar ${deporteSeleccionado.etiqueta.toLowerCase()}`}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
        </View>

        {/* 5. SUEÑO Y DESCANSO */}
        <View style={styles.sleepHeaderRow}>
          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>5. Sueño y descanso</Text>
          {totalHorasSuenoHoy > 0 && (
            <Text style={styles.totalSleep}>Total hoy: {totalHorasSuenoHoy} h</Text>
          )}
        </View>

        {suenoGuardado.map((b, idx) => (
          <View key={`sueno-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                ✓ {b.tipo === 'siesta' ? 'SIESTA' : 'SUEÑO NOCTURNO'} · {b.horas} h ({b.calidad})
              </Text>
              <Pressable onPress={() => eliminarSueno(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
            {b.sensacionDespues && b.sensacionDespues.length > 0 && (
              <Text style={styles.savedBlockSub}>
                Al despertar: {b.sensacionDespues.join(', ')}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.accordionCard}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setSuenoAbierto((v) => !v)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="moon-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catTitle}>Registrar descanso o siesta</Text>
              <Text style={styles.catSub}>
                {suenoAbierto ? `${horasSueno} h seleccionadas` : 'Desliza las horas dormidas'}
              </Text>
            </View>
            <Ionicons
              name={suenoAbierto ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {suenoAbierto && (
            <View style={styles.accordionBody}>
              <View style={styles.chipsRow}>
                <Chip
                  label="Sueño nocturno"
                  selected={tipoSueno === 'noche'}
                  onPress={() => {
                    setTipoSueno('noche');
                    setHorasSueno(7);
                  }}
                />
                <Chip
                  label="Siesta"
                  selected={tipoSueno === 'siesta'}
                  onPress={() => {
                    setTipoSueno('siesta');
                    setHorasSueno(1.5);
                  }}
                />
              </View>

              <HorasSlider valor={horasSueno} onChange={setHorasSueno} />

              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Calidad del descanso</Text>
              <View style={styles.chipsRow}>
                {CALIDADES_SUENO.map((c) => (
                  <Chip
                    key={c.id}
                    label={c.label}
                    selected={calidadSueno === c.id}
                    onPress={() => setCalidadSueno(c.id)}
                  />
                ))}
              </View>

              <Pressable
                style={styles.subAccordionBtn}
                onPress={() => setSensacionSuenoAbierta((v) => !v)}
              >
                <Text style={styles.subAccordionTitle}>
                  ¿Cómo te sentiste al despertar?{' '}
                  {sensacionSueno.length > 0 ? `(${sensacionSueno.length})` : ''}
                </Text>
                <Ionicons
                  name={sensacionSuenoAbierta ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.primary}
                />
              </Pressable>

              {sensacionSuenoAbierta && (
                <View style={[styles.chipsRow, { marginTop: 8 }]}>
                  {sensacionesSuenoCat.map((s) => (
                    <Chip
                      key={s.nombre}
                      label={s.etiqueta}
                      selected={sensacionSueno.includes(s.etiqueta)}
                      onPress={() => toggleLista(setSensacionSueno, s.etiqueta)}
                    />
                  ))}
                </View>
              )}

              <Pressable
                style={styles.confirmInlineBtn}
                disabled={guardando}
                onPress={() => guardar({ soloSueno: true })}
              >
                <Ionicons name="checkmark-circle" size={18} color={colors.card} />
                <Text style={styles.confirmInlineText}>
                  {guardando ? 'Guardando...' : `Guardar ${tipoSueno === 'siesta' ? 'siesta' : 'descanso'}`}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* 6. EMOCIONALIDAD Y ESTRÉS */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>6. Emocionalidad y estrés</Text>

        <View style={styles.accordionCard}>
          <Pressable
            style={styles.accordionHeader}
            onPress={() => setEmocionesAbiertas((v) => !v)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="heart-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catTitle}>Emocionalidad</Text>
              <Text style={styles.catSub}>
                {emociones.length > 0
                  ? emociones.join(', ')
                  : 'Despliega para marcar cómo te sientes emocionalmente'}
              </Text>
            </View>
            <Ionicons
              name={emocionesAbiertas ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {emocionesAbiertas && (
            <View style={[styles.chipsRow, { marginTop: 12 }]}>
              {EMOCIONES_LISTA.map((emo) => (
                <Chip
                  key={emo}
                  label={emo}
                  selected={emociones.includes(emo)}
                  onPress={() => toggleLista(setEmociones, emo)}
                />
              ))}
            </View>
          )}

          <View style={styles.stressDivider} />

          <Text style={styles.fieldLabel}>Nivel de estrés hoy (1 = muy bajo · 5 = muy alto)</Text>
          <View style={styles.stressRow}>
            {[1, 2, 3, 4, 5].map((n) => {
              const on = nivelEstres === n;
              return (
                <Pressable
                  key={n}
                  onPress={() => setNivelEstres(on ? null : n)}
                  style={[styles.stressBtn, on && styles.stressBtnOn]}
                >
                  <Text style={[styles.stressText, on && styles.stressTextOn]}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Aviso con estética Kuyén */}
        {aviso && (
          <View style={[styles.toastBox, aviso.tipo === 'error' && styles.toastBoxError]}>
            <Ionicons
              name={aviso.tipo === 'ok' ? 'checkmark-circle' : 'alert-circle'}
              size={20}
              color={aviso.tipo === 'ok' ? colors.primary : colors.primaryDark}
            />
            <Text style={styles.toastText}>{aviso.texto}</Text>
          </View>
        )}

        <View style={{ height: 18 }} />
        <Button
          title={guardando ? 'Guardando...' : 'Guardar registro del día'}
          disabled={guardando}
          onPress={() => guardar()}
        />
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  topLabel: { fontFamily: fonts.semi, fontSize: 12, letterSpacing: 1.2, color: colors.muted },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.text },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 20,
  },
  sectionTitle: { fontFamily: fonts.semi, fontSize: 17, color: colors.text, marginBottom: 8 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  activeSummary: { marginBottom: 12 },
  activeSummaryTitle: { fontFamily: fonts.semi, fontSize: 12, color: colors.primary, marginBottom: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    marginRight: 8,
    marginBottom: 6,
  },
  pillText: { fontFamily: fonts.medium, fontSize: 12, color: colors.card },
  painCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginBottom: 14,
  },
  painCardTitle: { fontFamily: fonts.semi, fontSize: 14, color: colors.text, marginBottom: 10 },
  painRow: { marginBottom: 12 },
  painHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  painName: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  painValue: { fontFamily: fonts.semi, fontSize: 14, color: colors.primary },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  scaleBtn: {
    flex: 1,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  scaleText: { fontFamily: fonts.semi, fontSize: 12, color: colors.text },
  scaleTextOn: { color: colors.card },
  nestedCatCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  catCardOpen: { borderColor: colors.primarySoft },
  catHeader: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  catTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
  catSub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 1 },
  nestedSubSugerido: { fontFamily: fonts.body, fontSize: 12, color: colors.primary, marginTop: 1 },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  countText: { fontFamily: fonts.semi, fontSize: 11, color: colors.card },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 4 },
  savedBlock: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginBottom: 8,
  },
  savedBlockHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  savedBlockTitle: { fontFamily: fonts.semi, fontSize: 12, color: colors.primary },
  savedBlockBody: { fontFamily: fonts.medium, fontSize: 13, color: colors.text, marginTop: 4 },
  savedBlockSub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  accordionCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center' },
  accordionBody: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.text, marginBottom: 8 },
  input: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  catalogWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  catalogPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  catalogPillOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catalogPillText: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary },
  catalogPillTextOn: { color: colors.card },
  subAccordionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  subAccordionTitle: { fontFamily: fonts.semi, fontSize: 13, color: colors.primary },
  confirmInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  confirmInlineText: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.card,
  },
  sleepHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalSleep: { fontFamily: fonts.semi, fontSize: 13, color: colors.primary, marginTop: 18 },
  stressDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  stressRow: { flexDirection: 'row', gap: 8 },
  stressBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stressBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  stressText: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
  stressTextOn: { color: colors.card },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  toastBoxError: { borderColor: colors.primaryDark },
  toastText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text },
});