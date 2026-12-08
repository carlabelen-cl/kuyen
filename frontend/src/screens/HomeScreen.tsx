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
  dolor: string;
  fatiga: string;
};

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
        <Text style={styles.sectionTitle}>Matriz de correlación</Text>
        <Text style={styles.sectionSub}>
          Relación observada entre tus hábitos y tus síntomas en los últimos 30 días.
        </Text>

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
              Cuando completes al menos 14 días registrados, aquí verás cómo influyen tu sueño, alimentación, ejercicio y sangrado en tus síntomas.
            </Text>
          </View>
        ) : (
          <View style={styles.matrixCard}>
            <View style={[styles.matrixRow, styles.matrixHead]}>
              <Text style={[styles.cell, styles.headText, { flex: 1.4 }]}>Factor</Text>
              <Text style={[styles.cell, styles.headText]}>Dolor</Text>
              <Text style={[styles.cell, styles.headText]}>Fatiga</Text>
            </View>
            {matriz.map((row, idx) => (
              <View
                key={row.factor}
                style={[styles.matrixRow, idx < matriz.length - 1 && styles.matrixBorder]}
              >
                <Text style={[styles.cell, styles.factorText, { flex: 1.4 }]}>{row.factor}</Text>
                <View style={styles.cell}>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>{row.dolor}</Text>
                  </View>
                </View>
                <View style={styles.cell}>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>{row.fatiga}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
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
  sectionTitle: { fontFamily: fonts.semi, fontSize: 18, color: colors.text },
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
  matrixRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  matrixHead: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingTop: 4 },
  matrixBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  cell: { flex: 1, alignItems: 'center' },
  headText: { fontFamily: fonts.semi, fontSize: 12, color: colors.muted, textAlign: 'center' },
  factorText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, textAlign: 'left' },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  pillText: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary },
});