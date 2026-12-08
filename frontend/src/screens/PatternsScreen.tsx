import { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import Button from '../components/Button';
import { apiRequest } from '../services/api';
import { exportarReporteMedicoPDF, ReporteClinicoData } from '../utils/exportarReportePdf';
import { colors, fonts } from '../theme/colors';

type Hallazgo = {
  id: string;
  categoria: string;
  titulo: string;
  detalle: string;
  nivel: 'alto' | 'moderado' | 'positivo';
};

type PatronesResponse = {
  minimoDias: number;
  totalDiasRegistrados: number;
  diasRestantes: number;
  listoParaAnalisis: boolean;
  hallazgos: Hallazgo[];
  topSintomas: {
    id: string;
    nombre: string;
    dias: number;
    porcentaje: number;
    esDolor: boolean;
    intensidadPromedio: number | null;
    intensidadMax: number | null;
  }[];
  alimentosConMalestar: {
    nombre: string;
    etiqueta: string;
    veces: number;
    conMalestar: number;
    tasaMalestar: number;
    sensacionesFrecuentes: string[];
  }[];
  alimentosBienTolerados: {
    nombre: string;
    etiqueta: string;
    veces: number;
  }[];
  emocionalidad: {
    emocionesFrecuentes: { nombre: string; dias: number; porcentaje: number }[];
    diasBienestar: number;
    diasCarga: number;
    dolorEnBienestarEmocional: number | null;
    dolorEnCargaEmocional: number | null;
    toleranciaComidaEnBienestar: number | null;
    toleranciaComidaEnCarga: number | null;
  };
  sueno: {
    promedioHorasSueno: number | null;
    dolorTrasPocoSueno: number | null;
    dolorTrasBuenSueno: number | null;
  };
  actividad: {
    diasConEjercicio: number;
    dolorConEjercicio: number | null;
    dolorSinEjercicio: number | null;
  };
  ciclo: {
    diasSangrado: number;
    dolorEnSangrado: number | null;
    dolorFueraSangrado: number | null;
  };
  reporteClinico: ReporteClinicoData;
};

export default function PatternsScreen() {
  const navigation = useNavigation<any>();
  const [data, setData] = useState<PatronesResponse | null>(null);
  const [cargando, setCargando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargarPatrones = useCallback(async () => {
    setCargando(true);
    try {
      const resp = await apiRequest('/api/patrones?dias=30');
      setData(resp);
    } catch (error) {
      console.log('Error cargando patrones:', error);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarPatrones();
    }, [cargarPatrones])
  );

  const manejarDescargarPDF = async () => {
    if (!data?.reporteClinico) return;
    setExportando(true);
    setAviso(null);
    try {
      await exportarReporteMedicoPDF(data.reporteClinico, 'imprimir');
      setAviso({
        tipo: 'ok',
        texto: 'Vista nativa de guardado/impresión PDF abierta.',
      });
    } catch (error) {
      setAviso({
        tipo: 'error',
        texto:
          error instanceof Error
            ? error.message
            : 'No se pudo generar el archivo PDF.',
      });
    } finally {
      setExportando(false);
    }
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const totalDias = data?.totalDiasRegistrados ?? 0;
  const minimoDias = data?.minimoDias ?? 14;
  const porcentajeProgreso = Math.min(100, Math.round((totalDias / minimoDias) * 100));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <Text style={styles.title}>Patrones</Text>
        <Text style={styles.subtitle}>
          Correlaciones reales detectadas en los últimos 30 días de registro.
        </Text>

        {/* Tarjeta de progreso / estado de ventana de 14 días */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={data?.listoParaAnalisis ? 'analytics' : 'hourglass-outline'}
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>
                {data?.listoParaAnalisis
                  ? `Análisis activo (${totalDias} días registrados)`
                  : `Progreso hacia el análisis (${totalDias}/${minimoDias} días)`}
              </Text>
              <Text style={styles.cardSub}>
                {data?.listoParaAnalisis
                  ? 'Ventana móvil de los últimos 30 días evaluada con tus registros.'
                  : `Faltan ${data?.diasRestantes ?? minimoDias} día(s) de registro para desbloquear correlaciones confiables.`}
              </Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${porcentajeProgreso}%` }]} />
          </View>

          {!data?.listoParaAnalisis && (
            <Pressable
              style={styles.ctaInlineBtn}
              onPress={() => navigation.navigate('SymptomRecord')}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.card} />
              <Text style={styles.ctaInlineText}>Completar registro de hoy</Text>
            </Pressable>
          )}
        </View>

        {/* Si aún no tiene 14 días, mostramos qué descubrirá al completarlos */}
        {!data?.listoParaAnalisis ? (
          <View style={styles.previewCard}>
            <Text style={styles.sectionTitle}>¿Qué verás al completar 14 días?</Text>
            <Text style={styles.previewLine}>
              • <Text style={styles.bold}>Síntomas y dolores frecuentes:</Text> cuáles se repiten más y su intensidad promedio (1–10).
            </Text>
            <Text style={styles.previewLine}>
              • <Text style={styles.bold}>Emocionalidad y dolor:</Text> cómo influye tu bienestar emocional en la percepción del dolor y tu tolerancia digestiva.
            </Text>
            <Text style={styles.previewLine}>
              • <Text style={styles.bold}>Alimentación y digestión:</Text> qué alimentos coinciden con náuseas, hinchazón o fatiga posterior.
            </Text>
            <Text style={styles.previewLine}>
              • <Text style={styles.bold}>Sueño, movimiento y ciclo:</Text> impacto del descanso, la actividad física y los días de sangrado.
            </Text>
          </View>
        ) : (
          <>
            {/* 1. Hallazgos clave */}
            <Text style={styles.sectionTitle}>Hallazgos principales</Text>
            {data.hallazgos.length === 0 ? (
              <Text style={styles.emptyText}>
                Sigue registrando tus comidas, ánimo, sueño y síntomas para detectar tendencias más marcadas.
              </Text>
            ) : (
              data.hallazgos.map((h) => (
                <View key={h.id} style={styles.findingCard}>
                  <View style={styles.findingTop}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{h.categoria.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={styles.findingTitle}>{h.titulo}</Text>
                  <Text style={styles.findingDetail}>{h.detalle}</Text>
                </View>
              ))
            )}

            {/* 2. Emocionalidad y modulación del dolor */}
            {data.emocionalidad && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Emocionalidad y respuesta corporal
                </Text>
                <View style={styles.card}>
                  {data.emocionalidad.emocionesFrecuentes.length > 0 && (
                    <View style={[styles.metricRow, styles.rowBorder]}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.metricName}>Estados emocionales más frecuentes</Text>
                        <Text style={styles.metricSub}>
                          {data.emocionalidad.emocionesFrecuentes
                            .map((e) => `${e.nombre} (${e.dias} días)`)
                            .join(' · ')}
                        </Text>
                      </View>
                    </View>
                  )}

                  <View style={[styles.metricRow, styles.rowBorder]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metricName}>Dolor según estado emocional</Text>
                      <Text style={styles.metricSub}>
                        {data.emocionalidad.dolorEnBienestarEmocional !== null &&
                        data.emocionalidad.dolorEnCargaEmocional !== null
                          ? `En días de calma/bienestar: ${data.emocionalidad.dolorEnBienestarEmocional}/10 · En sobrecarga emocional: ${data.emocionalidad.dolorEnCargaEmocional}/10`
                          : 'Aún faltan días comparables de calma vs. sobrecarga emocional'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metricRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metricName}>Tolerancia digestiva y ánimo</Text>
                      <Text style={styles.metricSub}>
                        {data.emocionalidad.toleranciaComidaEnBienestar !== null &&
                        data.emocionalidad.toleranciaComidaEnCarga !== null
                          ? `Comidas sin malestar en bienestar: ${data.emocionalidad.toleranciaComidaEnBienestar}% · En sobrecarga: ${data.emocionalidad.toleranciaComidaEnCarga}%`
                          : 'Se calculará al acumular comidas en distintos estados emocionales'}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {/* 3. Síntomas y dolores más frecuentes */}
            {data.topSintomas.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Síntomas y dolores recurrentes
                </Text>
                <View style={styles.card}>
                  {data.topSintomas.map((s, idx) => (
                    <View
                      key={s.id}
                      style={[
                        styles.metricRow,
                        idx < data.topSintomas.length - 1 && styles.rowBorder,
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.metricName}>{s.nombre}</Text>
                        <Text style={styles.metricSub}>
                          {s.dias} de {totalDias} días · {s.porcentaje}% de los días registrados
                        </Text>
                      </View>
                      {s.esDolor && s.intensidadPromedio !== null && (
                        <View style={styles.intensityPill}>
                          <Text style={styles.intensityText}>
                            {s.intensidadPromedio}/10
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </>
            )}

            {/* 4. Alimentación */}
            {(data.alimentosConMalestar.length > 0 || data.alimentosBienTolerados.length > 0) && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Alimentación y respuesta posterior
                </Text>
                <View style={styles.card}>
                  {data.alimentosConMalestar.map((a, idx) => (
                    <View
                      key={a.nombre}
                      style={[
                        styles.metricRow,
                        idx < data.alimentosConMalestar.length - 1 && styles.rowBorder,
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.metricName}>{a.etiqueta}</Text>
                        <Text style={styles.metricSub}>
                          Malestar en {a.conMalestar} de {a.veces} comidas ({a.tasaMalestar}%)
                          {a.sensacionesFrecuentes.length > 0
                            ? ` · ${a.sensacionesFrecuentes.join(', ')}`
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}

                  {data.alimentosBienTolerados.length > 0 && (
                    <View style={styles.toleratedBox}>
                      <Text style={styles.toleratedLabel}>Bien tolerados sin malestar:</Text>
                      <Text style={styles.toleratedText}>
                        {data.alimentosBienTolerados
                          .map((a) => `${a.etiqueta} (${a.veces} veces)`)
                          .join(', ')}
                      </Text>
                    </View>
                  )}
                </View>
              </>
            )}

            {/* 5. Sueño, actividad y ciclo */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
              Sueño, movimiento y ciclo
            </Text>
            <View style={styles.card}>
              <View style={[styles.metricRow, styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.metricName}>Promedio de sueño</Text>
                  <Text style={styles.metricSub}>
                    {data.sueno.promedioHorasSueno !== null
                      ? `${data.sueno.promedioHorasSueno} horas por noche/día`
                      : 'Sin registros suficientes de sueño'}
                  </Text>
                </View>
              </View>

              <View style={[styles.metricRow, styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.metricName}>Actividad física</Text>
                  <Text style={styles.metricSub}>
                    {data.actividad.diasConEjercicio} día(s) activos
                    {data.actividad.dolorConEjercicio !== null
                      ? ` · Dolor promedio: ${data.actividad.dolorConEjercicio}/10`
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={styles.metricRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.metricName}>Días con sangrado</Text>
                  <Text style={styles.metricSub}>
                    {data.ciclo.diasSangrado} día(s) registrados
                    {data.ciclo.dolorEnSangrado !== null
                      ? ` · Dolor promedio: ${data.ciclo.dolorEnSangrado}/10`
                      : ''}
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Exportación a PDF médico usando función nativa de Android */}
        {totalDias > 0 && (
          <View style={styles.exportSection}>
            <Text style={styles.sectionTitle}>Reporte para consulta médica</Text>
            <Text style={styles.exportSub}>
              Descarga un documento PDF ordenado con tus síntomas, escala de dolor, emocionalidad, alimentación, sueño y medicación para compartir o guardar en tu teléfono.
            </Text>
            <Button
              title={exportando ? 'Generando PDF...' : 'Descargar reporte médico'}
              disabled={exportando}
              onPress={manejarDescargarPDF}
            />
          </View>
        )}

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
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.text },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
    marginBottom: 18,
  },
  progressCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginBottom: 18,
  },
  progressHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.text },
  cardSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: { height: 8, backgroundColor: colors.primary },
  ctaInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
  },
  ctaInlineText: { fontFamily: fonts.semi, fontSize: 13, color: colors.card },
  previewCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  sectionTitle: { fontFamily: fonts.semi, fontSize: 16, color: colors.text, marginBottom: 10 },
  previewLine: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
    marginBottom: 8,
  },
  bold: { fontFamily: fonts.semi, color: colors.primary },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginBottom: 12 },
  findingCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  findingTop: { flexDirection: 'row', marginBottom: 6 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  badgeText: { fontFamily: fonts.semi, fontSize: 10, letterSpacing: 0.8, color: colors.primary },
  findingTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.text, marginBottom: 4 },
  findingDetail: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  metricName: { fontFamily: fonts.semi, fontSize: 14, color: colors.text },
  metricSub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  intensityPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  intensityText: { fontFamily: fonts.semi, fontSize: 12, color: colors.primary },
  toleratedBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  toleratedLabel: { fontFamily: fonts.semi, fontSize: 12, color: colors.primary, marginBottom: 2 },
  toleratedText: { fontFamily: fonts.body, fontSize: 12, color: colors.text },
  exportSection: {
    marginTop: 22,
    padding: 18,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  exportSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
    marginBottom: 14,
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
  toastBoxError: { borderColor: colors.primaryDark },
  toastText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text },
});