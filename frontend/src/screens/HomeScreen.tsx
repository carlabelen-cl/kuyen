import { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { colors, fonts } from '../theme/colors';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type MatrizFila = {
  factor: string;
  dolor: number | null;
  ansiedad: number | null;
};

const nivelCoincidencia = (v: number | null) => {
  if (v === null) return 0;
  if (v >= 80) return 3;
  if (v >= 70) return 2;
  if (v >= 50) return 1;
  return 0;
};

const FONDOS_MATRIZ = [
  colors.surface,     // < 50% (clarito)
  colors.primarySoft, // 50% - 69%
  colors.primary,     // 70% - 79%
  colors.primaryDark, // >= 80% (oscuro)
];

function CeldaPorcentaje({ valor }: { valor: number | null }) {
  const n = nivelCoincidencia(valor);
  return (
    <View style={[styles.heatCell, { backgroundColor: FONDOS_MATRIZ[n] }]}>
      <Text style={[styles.heatCellText, { color: n >= 2 ? colors.card : colors.text }]}>
        {valor === null ? '—' : `${valor}%`}
      </Text>
    </View>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { usuaria } = useAuth();

  const [cargandoMatriz, setCargandoMatriz] = useState(true);
  const [listoPatrones, setListoPatrones] = useState(false);
  const [diasRegistrados, setDiasRegistrados] = useState(0);
  const [matriz, setMatriz] = useState<MatrizFila[]>([]);

  const cargarResumenPatrones = useCallback(async () => {
    setCargandoMatriz(true);
    try {
      const resp = await apiRequest('/api/patrones?dias=30');
      setListoPatrones(Boolean(resp.listoParaAnalisis));
      setDiasRegistrados(Number(resp.totalDiasRegistrados) || 0);
      setMatriz(resp.matrizCorrelacion || []);
    } catch (error) {
      console.log('Error cargando resumen de patrones en inicio:', error);
    } finally {
      setCargandoMatriz(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarResumenPatrones();
    }, [cargarResumenPatrones])
  );

  const primerNombre = (usuaria?.nombre || 'Bienvenida').trim().split(' ')[0];

  const hoy = useMemo(() => {
    const raw = new Date().toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        {/* Saludo */}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{hoy}</Text>
            <Text style={styles.greeting}>Hola, {primerNombre}</Text>
            <Text style={styles.sub}>Un día a la vez, contigo.</Text>
          </View>
          <View style={styles.moon}>
            <Ionicons name="moon" size={24} color={colors.primary} />
          </View>
        </View>

        {/* Tarjeta de acción principal */}
        <View style={styles.heroCard}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>TU SEGUIMIENTO DE HOY</Text>
          </View>
          <Text style={styles.heroTitle}>¿Cómo te sientes hoy?</Text>
          <Text style={styles.heroSub}>
            Registra tu nivel de sangrado, síntomas, comida y descanso en menos de un minuto.
          </Text>
          <Button
            title="Registrar mi día"
            onPress={() => navigation.navigate('SymptomRecord')}
          />
        </View>

        {/* Matriz de correlación */}
        <Text style={styles.sectionTitle}>Conoce tus patrones</Text>
        <Text style={styles.sectionSub}>Últimos 30 días</Text>

        {cargandoMatriz ? (
          <View style={styles.matrixCard}>
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
          </View>
        ) : !listoPatrones ? (
          <View style={styles.matrixCard}>
            <Text style={styles.pendingTitle}>
              Faltan {Math.max(0, 14 - diasRegistrados)} día(s) de registro ({diasRegistrados}/14)
            </Text>
            <Text style={styles.pendingSub}>
              Cuando completes al menos 14 días registrados, aquí verás el porcentaje de coincidencia entre tus hábitos y tus síntomas.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.matrixCard}>
              <Text style={styles.matrixTitle}>Posibles gatillantes</Text>

              <View style={styles.matrixHeaderRow}>
                <Text style={[styles.headText, { flex: 1.3, textAlign: 'left' }]}>Factor</Text>
                <Text style={styles.headText}>Dolor</Text>
                <Text style={styles.headText}>Ansiedad</Text>
              </View>

              {matriz.map((row) => (
                <View key={row.factor} style={styles.matrixDataRow}>
                  <Text style={styles.factorText}>{row.factor}</Text>
                  <CeldaPorcentaje valor={row.dolor} />
                  <CeldaPorcentaje valor={row.ansiedad} />
                </View>
              ))}

              <View style={styles.legendRow}>
                <Text style={styles.legendText}>Menor coincidencia</Text>
                {FONDOS_MATRIZ.map((bg, i) => (
                  <View key={i} style={[styles.legendBox, { backgroundColor: bg }]} />
                ))}
                <Text style={styles.legendText}>Mayor</Text>
              </View>
            </View>

            <View style={styles.clinicalNote}>
              <Ionicons name="information-circle-outline" size={18} color={colors.muted} />
              <Text style={styles.clinicalNoteText}>
                % de días con el factor en que apareció el síntoma. Son coincidencias, no causas ni un diagnóstico.
              </Text>
            </View>
          </>
        )}
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  date: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.muted,
  },
  greeting: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: colors.text,
    marginTop: 2,
  },
  sub: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: 2,
  },
  moon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginBottom: 26,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.card,
    marginBottom: 12,
  },
  badgeText: { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1, color: colors.primary },
  heroTitle: { fontFamily: fonts.heading, fontSize: 24, color: colors.text, marginBottom: 6 },
  heroSub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: 18 },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.text },
  sectionSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2, marginBottom: 14 },
  matrixCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pendingTitle: {
    fontFamily: fonts.semi,
    fontSize: 15,
    color: colors.primary,
    marginBottom: 6,
  },
  pendingSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
  },
  matrixTitle: { fontFamily: fonts.semi, fontSize: 16, color: colors.text, marginBottom: 14 },
  matrixHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  matrixDataRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  headText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.muted, textAlign: 'center' },
  factorText: { flex: 1.3, fontFamily: fonts.semi, fontSize: 14, color: colors.text },
  heatCell: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  heatCellText: { fontFamily: fonts.semi, fontSize: 14 },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 },
  legendBox: { width: 18, height: 10, borderRadius: 3 },
  legendText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  clinicalNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  clinicalNoteText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
  },
});