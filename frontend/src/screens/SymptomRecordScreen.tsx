import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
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
  registradoEn?: string;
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

const SENSACIONES_COMIDA = [
  'Sin molestias',
  'Con energía',
  'Ligera',
  'Hinchazón',
  'Pesadez',
  'Dolor abdominal',
  'Gases',
  'Acidez o reflujo',
  'Náuseas',
  'Fatiga tras comer',
];

const INTENSIDADES_EJERCICIO = [
  { id: 'leve', label: 'Leve' },
  { id: 'moderada', label: 'Moderada' },
  { id: 'intensa', label: 'Intensa' },
] as const;

const SENSACIONES_EJERCICIO = [
  'Alivio de dolor',
  'Con energía',
  'Relajada',
  'Sin molestias',
  'Fatiga o agotamiento',
  'Aumento de dolor',
  'Mareos',
];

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

const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const hoyISO = () => {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function SymptomRecordScreen({ navigation }: Props) {
  const { usuaria } = useAuth();
  const fechaHoy = useMemo(() => hoyISO(), []);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Catálogo dinámico desde MongoDB (con respaldo local si falla red)
  const [categoriasCatalogo, setCategoriasCatalogo] = useState<CategoriaSintoma[]>(CATEGORIAS);
  const [busquedaSintoma, setBusquedaSintoma] = useState('');
  const [categoriaAbierta, setCategoriaAbierta] = useState<string>('dolor');

  // Estado acumulado del día
  const [nivelSangrado, setNivelSangrado] = useState<string>('ninguno');
  const [dolores, setDolores] = useState<DolorItem[]>([]);
  const [sintomas, setSintomas] = useState<string[]>([]);
  const [comidasGuardadas, setComidasGuardadas] = useState<ComidaItem[]>([]);
  const [actividadesGuardadas, setActividadesGuardadas] = useState<ActividadItem[]>([]);
  const [suenoGuardado, setSuenoGuardado] = useState<SuenoBloque[]>([]);
  const [emociones, setEmociones] = useState<string[]>([]);
  const [nivelEstres, setNivelEstres] = useState<number | null>(null);

  // Nueva comida a agregar en este momento
  const [momentoComida, setMomentoComida] = useState<'desayuno' | 'almuerzo' | 'once' | 'cena' | 'snack'>('almuerzo');
  const [ingredienteInput, setIngredienteInput] = useState('');
  const [sugerenciasAlimentos, setSugerenciasAlimentos] = useState<string[]>([]);
  const [ingredientesActuales, setIngredientesActuales] = useState<string[]>([]);
  const [sensacionComida, setSensacionComida] = useState<string[]>([]);

  // Nueva actividad física a agregar
  const [actividadInput, setActividadInput] = useState('');
  const [sugerenciasDeportes, setSugerenciasDeportes] = useState<string[]>([]);
  const [actividadIntensidad, setActividadIntensidad] = useState<'leve' | 'moderada' | 'intensa'>('moderada');
  const [sensacionActividad, setSensacionActividad] = useState<string[]>([]);

  // Nuevo bloque de sueño o siesta a agregar
  const [tipoSueno, setTipoSueno] = useState<'noche' | 'siesta'>('noche');
  const [horasSuenoInput, setHorasSuenoInput] = useState('');
  const [calidadSueno, setCalidadSueno] = useState<string>('regular');

  const mostrarAviso = (tipo: 'ok' | 'error', texto: string) => {
    setAviso({ tipo, texto });
    setTimeout(() => {
      setAviso((actual) => (actual?.texto === texto ? null : actual));
    }, 3500);
  };

  // Cargar catálogo real + registro existente de hoy
  const cargarDatosIniciales = useCallback(async () => {
    setCargando(true);
    try {
      const [respCats, respSints, respHoy] = await Promise.all([
        apiRequest('/api/sintomas/categorias').catch(() => null),
        apiRequest('/api/sintomas').catch(() => null),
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

  // Autocompletado de alimentos desde MongoDB
  useEffect(() => {
    const q = ingredienteInput.trim();
    if (q.length < 2) {
      setSugerenciasAlimentos([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const resp = await apiRequest(`/api/registro-sintomas/catalogo?tipo=alimento&q=${encodeURIComponent(q)}`);
        setSugerenciasAlimentos((resp.items || []).map((i: any) => i.nombre));
      } catch {
        setSugerenciasAlimentos([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [ingredienteInput]);

  // Autocompletado de deportes desde MongoDB
  useEffect(() => {
    const q = actividadInput.trim();
    if (q.length < 2) {
      setSugerenciasDeportes([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const resp = await apiRequest(`/api/registro-sintomas/catalogo?tipo=deporte&q=${encodeURIComponent(q)}`);
        setSugerenciasDeportes((resp.items || []).map((i: any) => i.nombre));
      } catch {
        setSugerenciasDeportes([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [actividadInput]);

  // Ordenar categorías: Dolor primero, luego las sugeridas por diagnóstico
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

  const agregarIngrediente = (nombreRaw?: string) => {
    const limpio = (nombreRaw ?? ingredienteInput).trim().toLowerCase();
    if (!limpio) return;
    if (!ingredientesActuales.includes(limpio)) {
      setIngredientesActuales((prev) => [...prev, limpio]);
    }
    setIngredienteInput('');
    setSugerenciasAlimentos([]);
  };

  const toggleLista = (lista: string[], setLista: (fn: (prev: string[]) => string[]) => void, item: string) => {
    setLista((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const formatearHora = (iso?: string) => {
    if (!iso || iso.endsWith('T00:00:00.000Z')) return '';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  };

  // Guardar todo (acumulando nueva comida, actividad o sueño si se ingresaron)
  const guardar = async (soloSincronizarListas?: {
    comidas?: ComidaItem[];
    actividadesFisicas?: ActividadItem[];
    suenoBloques?: SuenoBloque[];
  }) => {
    setGuardando(true);
    try {
      const horasNum = parseFloat(horasSuenoInput.replace(',', '.'));
      const tieneNuevaComida = !soloSincronizarListas && ingredientesActuales.length > 0;
      const tieneNuevaActividad = !soloSincronizarListas && actividadInput.trim().length > 0;
      const tieneNuevoSueno = !soloSincronizarListas && !Number.isNaN(horasNum) && horasNum > 0 && horasNum <= 24;

      const body: Record<string, unknown> = {
        fecha: fechaHoy,
        nivelSangrado,
        dolores,
        sintomas,
        emociones,
        nivelEstres,
      };

      if (soloSincronizarListas?.comidas) body.comidas = soloSincronizarListas.comidas;
      if (soloSincronizarListas?.actividadesFisicas) body.actividadesFisicas = soloSincronizarListas.actividadesFisicas;
      if (soloSincronizarListas?.suenoBloques) body.suenoBloques = soloSincronizarListas.suenoBloques;

      if (tieneNuevaComida) {
        body.nuevaComida = {
          momento: momentoComida,
          ingredientes: ingredientesActuales,
          sensacionDespues: sensacionComida,
        };
      }

      if (tieneNuevaActividad) {
        body.nuevaActividad = {
          nombre: actividadInput.trim().toLowerCase(),
          intensidad: actividadIntensidad,
          sensacionDespues: sensacionActividad,
        };
      }

      if (tieneNuevoSueno) {
        body.nuevoSueno = {
          tipo: tipoSueno,
          horas: horasNum,
          calidad: calidadSueno,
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

      if (tieneNuevaComida) {
        setIngredientesActuales([]);
        setSensacionComida([]);
      }
      if (tieneNuevaActividad) {
        setActividadInput('');
        setSensacionActividad([]);
      }
      if (tieneNuevoSueno) {
        setHorasSuenoInput('');
      }

      mostrarAviso('ok', 'Registro de hoy actualizado correctamente.');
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

  const qSintoma = normalizar(busquedaSintoma.trim());
  const resultadosBusqueda = useMemo(() => {
    if (!qSintoma) return [];
    return categoriasCatalogo.flatMap((c) =>
      c.sintomas
        .filter((s) => normalizar(s.nombre).includes(qSintoma))
        .map((s) => ({ ...s, esDolor: c.id === 'dolor' }))
    );
  }, [categoriasCatalogo, qSintoma]);

  const totalHorasSuenoHoy = useMemo(
    () => suenoGuardado.reduce((acc, b) => acc + (Number(b.horas) || 0), 0),
    [suenoGuardado]
  );

  const fechaLegible = useMemo(() => {
    return new Date().toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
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
          {fechaLegible} · Puedes entrar las veces que necesites para sumar comidas, descanso o síntomas.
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
        <Text style={styles.sectionTitle}>2. Síntomas y dolores</Text>
        <Text style={styles.helpText}>
          Al marcar cualquier tipo de dolor podrás indicar su intensidad del 1 al 10.
        </Text>

        {/* Buscador rápido */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar síntoma (ej. bochornos, lumbar, hinchazón...)"
            placeholderTextColor={colors.muted}
            value={busquedaSintoma}
            onChangeText={setBusquedaSintoma}
          />
          {busquedaSintoma !== '' && (
            <Pressable onPress={() => setBusquedaSintoma('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>

        {/* Resumen de síntomas activos hoy */}
        {sintomas.length > 0 && (
          <View style={styles.activeSummary}>
            <Text style={styles.activeSummaryTitle}>
              Registrados hoy ({sintomas.length})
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

        {/* Intensidad de cada dolor seleccionado */}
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

        {/* Categorías o resultados de búsqueda */}
        {qSintoma ? (
          <View style={styles.chipsRow}>
            {resultadosBusqueda.length === 0 ? (
              <Text style={styles.emptyText}>No encontramos ese síntoma con esa palabra.</Text>
            ) : (
              resultadosBusqueda.map((s) => (
                <Chip
                  key={s.id}
                  label={s.nombre}
                  selected={sintomas.includes(s.id)}
                  onPress={() => toggleSintoma(s.id, s.esDolor)}
                />
              ))
            )}
          </View>
        ) : (
          categoriasOrdenadas.map((cat) => {
            const abierta = categoriaAbierta === cat.id;
            const cant = cat.sintomas.filter((s) => sintomas.includes(s.id)).length;
            return (
              <View key={cat.id} style={[styles.catCard, abierta && styles.catCardOpen]}>
                <Pressable
                  style={styles.catHeader}
                  onPress={() => setCategoriaAbierta(abierta ? '' : cat.id)}
                >
                  <View style={styles.iconCircle}>
                    <Ionicons name={cat.icono} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catTitle}>{cat.titulo}</Text>
                    {cat.sugerida && <Text style={styles.catSub}>Sugerido según tu perfil</Text>}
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
          })
        )}

        {/* 3. ALIMENTACIÓN POR INGREDIENTES */}
        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>3. Comidas e ingredientes</Text>
        <Text style={styles.helpText}>
          Registra cada comida por sus ingredientes y cómo te sentiste después.
        </Text>

        {comidasGuardadas.map((c, idx) => (
          <View key={`comida-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                {c.momento.toUpperCase()} {formatearHora(c.registradoEn) ? `· ${formatearHora(c.registradoEn)}` : ''}
              </Text>
              <Pressable onPress={() => eliminarComida(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
            <Text style={styles.savedBlockBody}>
              Ingredientes: {c.ingredientes.join(', ')}
            </Text>
            {c.sensacionDespues.length > 0 && (
              <Text style={styles.savedBlockSub}>
                Sensación: {c.sensacionDespues.join(', ')}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Momento de la comida</Text>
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

          <Text style={styles.fieldLabel}>Agregar ingrediente</Text>
          <View style={styles.inlineInputRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Ej. huevo, arroz, leche de soja, prietas..."
              placeholderTextColor={colors.muted}
              value={ingredienteInput}
              onChangeText={setIngredienteInput}
              onSubmitEditing={() => agregarIngrediente()}
            />
            <Pressable style={styles.addBtn} onPress={() => agregarIngrediente()}>
              <Ionicons name="add" size={22} color={colors.card} />
            </Pressable>
          </View>

          {sugerenciasAlimentos.length > 0 && (
            <View style={styles.suggestionsRow}>
              {sugerenciasAlimentos.map((sug) => (
                <Pressable
                  key={sug}
                  style={styles.suggestionPill}
                  onPress={() => agregarIngrediente(sug)}
                >
                  <Text style={styles.suggestionText}>+ {sug}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {ingredientesActuales.length > 0 && (
            <View style={[styles.chipsRow, { marginTop: 8 }]}>
              {ingredientesActuales.map((ing) => (
                <Pressable
                  key={ing}
                  style={styles.pill}
                  onPress={() => setIngredientesActuales((prev) => prev.filter((x) => x !== ing))}
                >
                  <Text style={styles.pillText}>{ing}</Text>
                  <Ionicons name="close" size={13} color={colors.card} style={{ marginLeft: 5 }} />
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.fieldLabel, { marginTop: 10 }]}>¿Cómo te sentiste después de comer?</Text>
          <View style={styles.chipsRow}>
            {SENSACIONES_COMIDA.map((s) => (
              <Chip
                key={s}
                label={s}
                selected={sensacionComida.includes(s)}
                onPress={() => toggleLista(sensacionComida, setSensacionComida, s)}
              />
            ))}
          </View>
        </View>

        {/* 4. ACTIVIDAD FÍSICA */}
        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>4. Actividad física</Text>

        {actividadesGuardadas.map((act, idx) => (
          <View key={`act-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                {act.nombre.toUpperCase()} ({act.intensidad}) {formatearHora(act.registradoEn) ? `· ${formatearHora(act.registradoEn)}` : ''}
              </Text>
              <Pressable onPress={() => eliminarActividad(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
            {act.sensacionDespues.length > 0 && (
              <Text style={styles.savedBlockSub}>
                Sensación: {act.sensacionDespues.join(', ')}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Deporte o movimiento realizado</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. yoga, caminata, pesas, trekking..."
            placeholderTextColor={colors.muted}
            value={actividadInput}
            onChangeText={setActividadInput}
          />

          {sugerenciasDeportes.length > 0 && (
            <View style={[styles.suggestionsRow, { marginTop: 8 }]}>
              {sugerenciasDeportes.map((sug) => (
                <Pressable
                  key={sug}
                  style={styles.suggestionPill}
                  onPress={() => {
                    setActividadInput(sug);
                    setSugerenciasDeportes([]);
                  }}
                >
                  <Text style={styles.suggestionText}>{sug}</Text>
                </Pressable>
              ))}
            </View>
          )}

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

          <Text style={[styles.fieldLabel, { marginTop: 8 }]}>¿Cómo te sentiste después?</Text>
          <View style={styles.chipsRow}>
            {SENSACIONES_EJERCICIO.map((s) => (
              <Chip
                key={s}
                label={s}
                selected={sensacionActividad.includes(s)}
                onPress={() => toggleLista(sensacionActividad, setSensacionActividad, s)}
              />
            ))}
          </View>
        </View>

        {/* 5. SUEÑO Y SIESTAS */}
        <View style={styles.sleepHeaderRow}>
          <Text style={[styles.sectionTitle, { marginTop: 22 }]}>5. Sueño y descanso</Text>
          {totalHorasSuenoHoy > 0 && (
            <Text style={styles.totalSleep}>Total hoy: {totalHorasSuenoHoy} h</Text>
          )}
        </View>

        {suenoGuardado.map((b, idx) => (
          <View key={`sueno-${idx}`} style={styles.savedBlock}>
            <View style={styles.savedBlockHeader}>
              <Text style={styles.savedBlockTitle}>
                {b.tipo === 'siesta' ? 'SIESTA' : 'SUEÑO NOCTURNO'} · {b.horas} h ({b.calidad})
              </Text>
              <Pressable onPress={() => eliminarSueno(idx)} hitSlop={10}>
                <Ionicons name="trash-outline" size={16} color={colors.muted} />
              </Pressable>
            </View>
          </View>
        ))}

        <View style={styles.formCard}>
          <View style={styles.chipsRow}>
            <Chip
              label="Sueño nocturno"
              selected={tipoSueno === 'noche'}
              onPress={() => setTipoSueno('noche')}
            />
            <Chip
              label="Siesta"
              selected={tipoSueno === 'siesta'}
              onPress={() => setTipoSueno('siesta')}
            />
          </View>

          <Text style={styles.fieldLabel}>Horas dormidas</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. 7.5 o 1.5"
            placeholderTextColor={colors.muted}
            value={horasSuenoInput}
            onChangeText={setHorasSuenoInput}
            keyboardType="decimal-pad"
          />

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Calidad del descanso</Text>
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
        </View>

        {/* 6. EMOCIONALIDAD Y ESTRÉS */}
        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>6. Emocionalidad y estrés</Text>
        <View style={styles.chipsRow}>
          {EMOCIONES_LISTA.map((emo) => (
            <Chip
              key={emo}
              label={emo}
              selected={emociones.includes(emo)}
              onPress={() => toggleLista(emociones, setEmociones, emo)}
            />
          ))}
        </View>

        <View style={styles.formCard}>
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
    textTransform: 'capitalize',
  },
  sectionTitle: { fontFamily: fonts.semi, fontSize: 17, color: colors.text, marginBottom: 6 },
  helpText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginBottom: 12 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 23,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchInput: { flex: 1, marginLeft: 8, fontFamily: fonts.body, fontSize: 14, color: colors.text },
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
  catCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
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
  catSub: { fontFamily: fonts.body, fontSize: 12, color: colors.primary },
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
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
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
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.text, marginBottom: 8 },
  inlineInputRow: { flexDirection: 'row', gap: 8 },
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
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  suggestionPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  suggestionText: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary },
  sleepHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalSleep: { fontFamily: fonts.semi, fontSize: 13, color: colors.primary, marginTop: 22 },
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