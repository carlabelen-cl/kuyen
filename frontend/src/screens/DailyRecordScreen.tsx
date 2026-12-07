import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import Button from '../components/Button';
import { apiRequest } from '../services/api';
import { CATEGORIAS } from '../data/sintomas';
import { colors, fonts } from '../theme/colors';

type Medicamento = {
  nombre: string;
  dosis: string;
  cantidad: number;
  unidad: string;
  tomado: boolean;
};

type NotaEntrada = {
  texto: string;
  creadaEn: string;
};

type RegistroDiario = {
  _id: string;
  fecha: string;
  estaMenstruando: boolean;
  medicamentos: Medicamento[];
  notas?: string;
  notasLista?: NotaEntrada[];
};

type RegistroSintomasDia = {
  fecha: string;
  nivelSangrado: string;
  dolores: { sintomaId: string; intensidad: number }[];
  sintomas: string[];
  comidas: { momento: string; ingredientes: string[]; sensacionDespues: string[] }[];
  actividadesFisicas: { nombre: string; intensidad: string; sensacionDespues: string[] }[];
  sueno?: { horas: number | null; calidad: string };
  emociones?: string[];
  nivelEstres?: number | null;
};

const MAX_NOTAS_DIA = 10;
const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const hoyISO = () => {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function DailyRecordScreen() {
  const hoy = useMemo(() => hoyISO(), []);
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>(hoy);
  const [mesVista, setMesVista] = useState(() => {
    const ahora = new Date();
    return { year: ahora.getFullYear(), month: ahora.getMonth() };
  });

  const [registrosMes, setRegistrosMes] = useState<Record<string, RegistroDiario>>({});
  const [sintomasMes, setSintomasMes] = useState<Record<string, RegistroSintomasDia>>({});
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [resumenClinicoAbierto, setResumenClinicoAbierto] = useState(false);

  const [estaMenstruando, setEstaMenstruando] = useState(false);
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [notasGuardadas, setNotasGuardadas] = useState<NotaEntrada[]>([]);
  const [nuevaNota, setNuevaNota] = useState('');

  const [nuevoMedNombre, setNuevoMedNombre] = useState('');
  const [nuevoMedDosis, setNuevoMedDosis] = useState('');

  const esFutura = fechaSeleccionada > hoy;
  const mesKey = `${mesVista.year}-${String(mesVista.month + 1).padStart(2, '0')}`;

  const mapaNombresSintomas = useMemo(() => {
    const mapa: Record<string, string> = {};
    CATEGORIAS.forEach((c) => {
      c.sintomas.forEach((s) => {
        mapa[s.id] = s.nombre;
      });
    });
    return mapa;
  }, []);

  const mostrarAviso = (tipo: 'ok' | 'error', texto: string) => {
    setAviso({ tipo, texto });
    setTimeout(() => {
      setAviso((actual) => (actual?.texto === texto ? null : actual));
    }, 3500);
  };

  const cargarMes = useCallback(async () => {
    setCargando(true);
    try {
      const [respDiario, respSintomas] = await Promise.all([
        apiRequest(`/api/diario?mes=${mesKey}`),
        apiRequest(`/api/registro-sintomas?mes=${mesKey}`).catch(() => ({ registros: [] })),
      ]);

      const mapaDiario: Record<string, RegistroDiario> = {};
      (respDiario.registros || []).forEach((reg: RegistroDiario) => {
        mapaDiario[reg.fecha.slice(0, 10)] = reg;
      });
      setRegistrosMes(mapaDiario);

      const mapaSintomas: Record<string, RegistroSintomasDia> = {};
      (respSintomas.registros || []).forEach((reg: RegistroSintomasDia) => {
        const clave = reg.fecha.slice(0, 10);
        mapaSintomas[clave] = reg;
      });
      setSintomasMes(mapaSintomas);
    } catch (error) {
      console.log('Error cargando mes del diario:', error);
    } finally {
      setCargando(false);
    }
  }, [mesKey]);

  useFocusEffect(
    useCallback(() => {
      cargarMes();
    }, [cargarMes])
  );

  useEffect(() => {
    setAviso(null);
    setNuevaNota('');
    setResumenClinicoAbierto(false);
    const reg = registrosMes[fechaSeleccionada];
    if (reg) {
      setEstaMenstruando(Boolean(reg.estaMenstruando));
      setMedicamentos(reg.medicamentos || []);
      const lista =
        reg.notasLista && reg.notasLista.length > 0
          ? reg.notasLista
          : reg.notas?.trim()
          ? [{ texto: reg.notas.trim(), creadaEn: reg.fecha }]
          : [];
      setNotasGuardadas(lista);
    } else {
      setEstaMenstruando(false);
      setMedicamentos([]);
      setNotasGuardadas([]);
    }
  }, [fechaSeleccionada, registrosMes]);

  const diasCalendario = useMemo(() => {
    const primerDia = new Date(mesVista.year, mesVista.month, 1);
    const totalDias = new Date(mesVista.year, mesVista.month + 1, 0).getDate();
    const offsetLunes = (primerDia.getDay() + 6) % 7;

    const celdas: (string | null)[] = Array(offsetLunes).fill(null);
    for (let d = 1; d <= totalDias; d++) {
      celdas.push(`${mesKey}-${String(d).padStart(2, '0')}`);
    }
    return celdas;
  }, [mesVista, mesKey]);

  const cambiarMes = (delta: number) => {
    setMesVista((prev) => {
      const fecha = new Date(prev.year, prev.month + delta, 1);
      return { year: fecha.getFullYear(), month: fecha.getMonth() };
    });
  };

  const agregarMedicamento = () => {
    const nombre = nuevoMedNombre.trim();
    if (!nombre) return;
    setMedicamentos((prev) => [
      ...prev,
      {
        nombre,
        dosis: nuevoMedDosis.trim(),
        cantidad: 1,
        unidad: 'unidad',
        tomado: true,
      },
    ]);
    setNuevoMedNombre('');
    setNuevoMedDosis('');
  };

  const toggleMedicamento = (index: number) => {
    setMedicamentos((prev) =>
      prev.map((m, i) => (i === index ? { ...m, tomado: !m.tomado } : m))
    );
  };

  const eliminarMedicamento = (index: number) => {
    setMedicamentos((prev) => prev.filter((_, i) => i !== index));
  };

  const guardar = async () => {
    if (esFutura && !nuevaNota.trim()) {
      mostrarAviso('error', 'Escribe una nota antes de guardar en una fecha futura.');
      return;
    }

    setGuardando(true);
    try {
      const resp = await apiRequest('/api/diario', {
        method: 'POST',
        body: JSON.stringify({
          fecha: fechaSeleccionada,
          estaMenstruando: esFutura ? false : estaMenstruando,
          medicamentos: esFutura ? [] : medicamentos,
          nuevaNota,
        }),
      });

      const guardado: RegistroDiario = resp.registro;
      setRegistrosMes((prev) => ({
        ...prev,
        [fechaSeleccionada]: guardado,
      }));
      setNuevaNota('');
      mostrarAviso('ok', 'Tu registro del diario se guardó correctamente.');
    } catch (error) {
      mostrarAviso(
        'error',
        error instanceof Error ? error.message : 'No se pudo guardar el diario.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const fechaLegible = useMemo(() => {
    const [y, m, d] = fechaSeleccionada.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const raw = dt.toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [fechaSeleccionada]);

  const formatearHora = (iso: string) => {
    if (!iso || iso.endsWith('T00:00:00.000Z')) return '';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  };

  const regSintomasDia = sintomasMes[fechaSeleccionada];
  const tieneResumenClinico = Boolean(
    regSintomasDia &&
      (regSintomasDia.nivelSangrado !== 'ninguno' ||
        regSintomasDia.dolores.length > 0 ||
        regSintomasDia.sintomas.length > 0 ||
        regSintomasDia.comidas.length > 0 ||
        regSintomasDia.actividadesFisicas.length > 0 ||
        (regSintomasDia.sueno?.horas && regSintomasDia.sueno.horas > 0) ||
        (regSintomasDia.emociones && regSintomasDia.emociones.length > 0) ||
        regSintomasDia.nivelEstres)
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <Text style={styles.title}>Mi diario</Text>
        <Text style={styles.subtitle}>Tu calendario íntimo, medicación y notas personales.</Text>

        {/* Calendario mensual */}
        <View style={styles.calendarCard}>
          <View style={styles.calHeader}>
            <Pressable onPress={() => cambiarMes(-1)} hitSlop={10}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.calTitle}>
              {MESES[mesVista.month]} {mesVista.year}
            </Text>
            <Pressable onPress={() => cambiarMes(1)} hitSlop={10}>
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {DIAS_SEMANA.map((dia) => (
              <Text key={dia} style={styles.weekLabel}>
                {dia}
              </Text>
            ))}
          </View>

          {cargando ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.daysGrid}>
              {diasCalendario.map((iso, idx) => {
                if (!iso) return <View key={`empty-${idx}`} style={styles.dayCell} />;
                const seleccionado = iso === fechaSeleccionada;
                const regDiario = registrosMes[iso];
                const regSint = sintomasMes[iso];

                const haySangrado = Boolean(
                  regDiario?.estaMenstruando ||
                    (regSint?.nivelSangrado && regSint.nivelSangrado !== 'ninguno')
                );
                const hayDolor = Boolean(regSint?.dolores && regSint.dolores.length > 0);
                const hayNotaOMed = Boolean(
                  (regDiario &&
                    ((regDiario.notasLista && regDiario.notasLista.length > 0) ||
                      Boolean(regDiario.notas?.trim()) ||
                      (regDiario.medicamentos && regDiario.medicamentos.length > 0))) ||
                    (regSint &&
                      (regSint.sintomas.length > 0 ||
                        regSint.comidas.length > 0 ||
                        regSint.actividadesFisicas.length > 0 ||
                        (regSint.sueno?.horas && regSint.sueno.horas > 0)))
                );
                const numeroDia = Number(iso.slice(8, 10));
                const iconColor = seleccionado ? colors.card : colors.primary;

                return (
                  <Pressable
                    key={iso}
                    onPress={() => setFechaSeleccionada(iso)}
                    style={[styles.dayCell, seleccionado && styles.daySelected]}
                  >
                    <Text style={[styles.dayText, seleccionado && styles.dayTextSelected]}>
                      {numeroDia}
                    </Text>
                    <View style={styles.iconsRow}>
                      {haySangrado && <Ionicons name="water" size={10} color={iconColor} />}
                      {hayDolor && <Ionicons name="flash" size={10} color={iconColor} />}
                      {hayNotaOMed && <View style={[styles.dot, { backgroundColor: iconColor }]} />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Leyenda */}
          <View style={styles.calLegend}>
            <View style={styles.legendItem}>
              <Ionicons name="water" size={12} color={colors.primary} />
              <Text style={styles.legendText}>Sangrado</Text>
            </View>
            <View style={styles.legendItem}>
              <Ionicons name="flash" size={12} color={colors.primary} />
              <Text style={styles.legendText}>Dolor</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              <Text style={styles.legendText}>Registro / Nota</Text>
            </View>
          </View>
        </View>

        {/* Encabezado del día seleccionado */}
        <View style={styles.selectedHeader}>
          <Text style={styles.selectedDate}>{fechaLegible}</Text>
          {esFutura ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>FECHA FUTURA</Text>
            </View>
          ) : (
            (registrosMes[fechaSeleccionada] || tieneResumenClinico) && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>REGISTRADO</Text>
              </View>
            )
          )}
        </View>

        {/* Resumen clínico desplegable de "Registrar mi día" */}
        {!esFutura && tieneResumenClinico && regSintomasDia && (
          <View style={styles.clinicalAccordionCard}>
            <Pressable
              style={styles.clinicalAccordionHeader}
              onPress={() => setResumenClinicoAbierto((v) => !v)}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="clipboard-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Resumen del día</Text>
                <Text style={styles.cardSub}>
                  {[
                    regSintomasDia.dolores.length > 0 ? `${regSintomasDia.dolores.length} dolor(es)` : '',
                    regSintomasDia.sintomas.length > 0 ? `${regSintomasDia.sintomas.length} síntoma(s)` : '',
                    regSintomasDia.comidas.length > 0 ? `${regSintomasDia.comidas.length} comida(s)` : '',
                    regSintomasDia.actividadesFisicas.length > 0
                      ? `${regSintomasDia.actividadesFisicas.length} actividad(es)`
                      : '',
                    regSintomasDia.sueno?.horas ? `${regSintomasDia.sueno.horas} h sueño` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Ver detalles registrados hoy'}
                </Text>
              </View>
              <Ionicons
                name={resumenClinicoAbierto ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.muted}
              />
            </Pressable>

            {resumenClinicoAbierto && (
              <View style={styles.clinicalAccordionBody}>
                {regSintomasDia.nivelSangrado !== 'ninguno' && (
                  <Text style={styles.summaryLine}>
                    • Sangrado: {regSintomasDia.nivelSangrado}
                  </Text>
                )}

                {regSintomasDia.dolores.length > 0 && (
                  <Text style={styles.summaryLine}>
                    • Dolores:{' '}
                    {regSintomasDia.dolores
                      .map((d) => `${mapaNombresSintomas[d.sintomaId] || d.sintomaId} (${d.intensidad}/10)`)
                      .join(', ')}
                  </Text>
                )}

                {regSintomasDia.sintomas.filter(
                  (id) => !regSintomasDia.dolores.some((d) => d.sintomaId === id)
                ).length > 0 && (
                  <Text style={styles.summaryLine}>
                    • Síntomas:{' '}
                    {regSintomasDia.sintomas
                      .filter((id) => !regSintomasDia.dolores.some((d) => d.sintomaId === id))
                      .map((id) => mapaNombresSintomas[id] || id)
                      .join(', ')}
                  </Text>
                )}

                {regSintomasDia.comidas.length > 0 && (
                  <Text style={styles.summaryLine}>
                    • Comidas:{' '}
                    {regSintomasDia.comidas
                      .map((c) => `${c.momento} (${c.ingredientes.join(', ')})`)
                      .join(' · ')}
                  </Text>
                )}

                {regSintomasDia.actividadesFisicas.length > 0 && (
                  <Text style={styles.summaryLine}>
                    • Actividad:{' '}
                    {regSintomasDia.actividadesFisicas
                      .map((a) => `${a.nombre} (${a.intensidad})`)
                      .join(', ')}
                  </Text>
                )}

                {regSintomasDia.sueno?.horas && regSintomasDia.sueno.horas > 0 && (
                  <Text style={styles.summaryLine}>
                    • Sueño total: {regSintomasDia.sueno.horas} h ({regSintomasDia.sueno.calidad})
                  </Text>
                )}

                {((regSintomasDia.emociones && regSintomasDia.emociones.length > 0) ||
                  regSintomasDia.nivelEstres) && (
                  <Text style={styles.summaryLine}>
                    • Ánimo / Estrés:{' '}
                    {[
                      regSintomasDia.emociones?.join(', '),
                      regSintomasDia.nivelEstres ? `Estrés ${regSintomasDia.nivelEstres}/5` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {esFutura ? (
          <View style={styles.futureBanner}>
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            <Text style={styles.futureText}>
              En fechas futuras solo puedes dejar notas o recordatorios. Cuando llegue el día podrás registrar menstruación y medicamentos.
            </Text>
          </View>
        ) : (
          <>
            {/* Menstruación */}
            <Pressable
              style={[styles.periodCard, estaMenstruando && styles.periodCardOn]}
              onPress={() => setEstaMenstruando((v) => !v)}
            >
              <View style={styles.iconCircle}>
                <Ionicons
                  name={estaMenstruando ? 'water' : 'water-outline'}
                  size={22}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Menstruación</Text>
                <Text style={styles.cardSub}>
                  {estaMenstruando ? 'Hoy estoy menstruando' : 'Toca si hoy tienes menstruación'}
                </Text>
              </View>
              <View style={[styles.checkbox, estaMenstruando && styles.checkboxOn]}>
                {estaMenstruando && <Ionicons name="checkmark" size={15} color={colors.card} />}
              </View>
            </Pressable>

            {/* Medicamentos */}
            <Text style={styles.sectionTitle}>Medicamentos</Text>
            <View style={styles.medInputRow}>
              <TextInput
                style={[styles.input, { flex: 1.4 }]}
                placeholder="Nombre (ej. Ácido mefenámico)"
                placeholderTextColor={colors.muted}
                value={nuevoMedNombre}
                onChangeText={setNuevoMedNombre}
              />
              <TextInput
                style={[styles.input, { flex: 0.8 }]}
                placeholder="Dosis (500 mg)"
                placeholderTextColor={colors.muted}
                value={nuevoMedDosis}
                onChangeText={setNuevoMedDosis}
              />
              <Pressable style={styles.addBtn} onPress={agregarMedicamento}>
                <Ionicons name="add" size={22} color={colors.card} />
              </Pressable>
            </View>

            {medicamentos.length === 0 ? (
              <Text style={styles.emptyText}>Sin medicamentos registrados este día.</Text>
            ) : (
              medicamentos.map((med, idx) => (
                <View key={`${med.nombre}-${idx}`} style={styles.medCard}>
                  <Pressable
                    style={styles.medCheckRow}
                    onPress={() => toggleMedicamento(idx)}
                  >
                    <View style={[styles.checkbox, med.tomado && styles.checkboxOn]}>
                      {med.tomado && <Ionicons name="checkmark" size={15} color={colors.card} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.medName}>{med.nombre}</Text>
                      {med.dosis !== '' && <Text style={styles.medDosis}>{med.dosis}</Text>}
                    </View>
                  </Pressable>
                  <Pressable onPress={() => eliminarMedicamento(idx)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={colors.muted} />
                  </Pressable>
                </View>
              ))
            )}
          </>
        )}

        {/* Notas del día */}
        <View style={styles.notesHeaderRow}>
          <Text style={styles.sectionTitle}>Notas del día</Text>
          <Text style={styles.notesLimit}>
            {notasGuardadas.length}/{MAX_NOTAS_DIA}
          </Text>
        </View>

        {notasGuardadas.map((nota, idx) => (
          <View key={`${nota.creadaEn}-${idx}`} style={styles.savedNoteCard}>
            <View style={styles.savedNoteTop}>
              <Ionicons name="lock-closed-outline" size={13} color={colors.primary} />
              <Text style={styles.savedNoteMeta}>
                Nota {idx + 1} {formatearHora(nota.creadaEn) ? `· ${formatearHora(nota.creadaEn)}` : ''}
              </Text>
            </View>
            <Text style={styles.savedNoteText}>{nota.texto}</Text>
          </View>
        ))}

        {notasGuardadas.length < MAX_NOTAS_DIA ? (
          <View style={styles.notesBox}>
            <TextInput
              style={styles.notesInput}
              placeholder="Escribe una nueva nota para este día..."
              placeholderTextColor={colors.muted}
              value={nuevaNota}
              onChangeText={(t) => setNuevaNota(t.slice(0, 500))}
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.counter}>{nuevaNota.length}/500</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>Alcanzaste el máximo de 10 notas para este día.</Text>
        )}

        {/* Aviso con estética Kuyén */}
        {aviso && (
          <View
            style={[
              styles.toastBox,
              aviso.tipo === 'error' && styles.toastBoxError,
            ]}
          >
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
          title={guardando ? 'Guardando...' : 'Guardar en mi diario'}
          disabled={guardando}
          onPress={guardar}
        />
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 4, marginBottom: 18 },
  calendarCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  calTitle: { fontFamily: fonts.semi, fontSize: 16, color: colors.text },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { width: '14.28%', textAlign: 'center', fontFamily: fonts.semi, fontSize: 12, color: colors.muted },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  daySelected: { backgroundColor: colors.primary },
  dayText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  dayTextSelected: { color: colors.card },
  iconsRow: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 12, marginTop: 1 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  calLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectedDate: {
    fontFamily: fonts.semi,
    fontSize: 15,
    color: colors.text,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.surface },
  badgeText: { fontFamily: fonts.semi, fontSize: 10, letterSpacing: 0.8, color: colors.primary },
  clinicalAccordionCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  clinicalAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clinicalAccordionBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryLine: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
    marginBottom: 3,
  },
  futureBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginBottom: 18,
  },
  futureText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.text, lineHeight: 19 },
  periodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  periodCardOn: { backgroundColor: colors.surface, borderColor: colors.primary },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
  cardSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  sectionTitle: { fontFamily: fonts.semi, fontSize: 16, color: colors.text, marginBottom: 10 },
  medInputRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  input: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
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
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginBottom: 8 },
  medCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  medCheckRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  medName: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  medDosis: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  notesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  notesLimit: { fontFamily: fonts.semi, fontSize: 12, color: colors.primary },
  savedNoteCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    padding: 14,
    marginBottom: 10,
  },
  savedNoteTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  savedNoteMeta: { fontFamily: fonts.semi, fontSize: 11, color: colors.primary },
  savedNoteText: { fontFamily: fonts.body, fontSize: 14, color: colors.text, lineHeight: 20 },
  notesBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  notesInput: {
    minHeight: 90,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  counter: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'right',
    marginTop: 6,
  },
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
  toastBoxError: {
    borderColor: colors.primaryDark,
  },
  toastText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
  },
});