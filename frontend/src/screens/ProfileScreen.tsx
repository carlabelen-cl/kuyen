import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import Chip from '../components/Chip';
import SelectField from '../components/SelectField';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { colors, fonts } from '../theme/colors';

const DIAGNOSTICOS_OPCIONES = ['Endometriosis', 'Adenomiosis', 'SOMP'];

const ETAPAS_OPCIONES = [
  'Diagnóstico confirmado',
  'En estudio médico',
  'Sospecha clínica',
  'Prefiero no indicar',
];

const ANTIGUEDAD_OPCIONES = [
  'Menos de 1 año',
  '1 a 3 años',
  '3 a 5 años',
  'Más de 5 años',
  'No estoy segura',
];

export default function ProfileScreen() {
  const { usuaria, actualizarPerfil, salir } = useAuth();

  const [diagnosticos, setDiagnosticos] = useState<string[]>([]);
  const [etapa, setEtapa] = useState<string | undefined>(undefined);
  const [antiguedad, setAntiguedad] = useState<string | undefined>(undefined);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  useEffect(() => {
    if (!usuaria) return;
    setDiagnosticos(usuaria.diagnosticos ?? []);
    setEtapa(usuaria.etapa || undefined);
    setAntiguedad(usuaria.antiguedad || undefined);
  }, [usuaria]);

  const alternarDiagnostico = (item: string) => {
    setAviso(null);
    setDiagnosticos((prev) =>
      prev.includes(item) ? prev.filter((d) => d !== item) : [...prev, item]
    );
  };

  const manejarGuardarPerfil = async () => {
    setGuardando(true);
    setAviso(null);
    try {
      await actualizarPerfil({
        diagnosticos,
        etapa: etapa ?? '',
        antiguedad: antiguedad ?? '',
      });
      setAviso({
        tipo: 'ok',
        texto: 'Tu perfil clínico quedó actualizado.',
      });
    } catch (error) {
      setAviso({
        tipo: 'error',
        texto:
          error instanceof Error
            ? error.message
            : 'No se pudieron guardar los cambios.',
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <Text style={styles.title}>Mi perfil</Text>
        <Text style={styles.subtitle}>
          Tu información personal y contexto clínico en Kuyén.
        </Text>

        {/* Datos de la cuenta */}
        <View style={styles.card}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{usuaria?.nombre || 'Usuaria'}</Text>
              <Text style={styles.userMeta}>
                {usuaria?.correo || ''}
                {usuaria?.edad ? ` · ${usuaria.edad} años` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Perfil clínico editable */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Tu historia de salud</Text>
          <Text style={styles.helperText}>
            Puedes actualizar tus diagnósticos o etapa en cualquier momento; esto también se refleja en tu reporte médico PDF.
          </Text>

          <Text style={styles.fieldLabel}>Diagnósticos o condiciones</Text>
          <View style={styles.chipsWrap}>
            {DIAGNOSTICOS_OPCIONES.map((item) => (
              <Chip
                key={item}
                label={item}
                selected={diagnosticos.includes(item)}
                onPress={() => alternarDiagnostico(item)}
              />
            ))}
          </View>

          <SelectField
            label="Etapa del diagnóstico"
            placeholder="Selecciona una opción"
            value={etapa}
            options={ETAPAS_OPCIONES}
            onSelect={(val: string) => {
              setAviso(null);
              setEtapa(val);
            }}
          />

          <SelectField
            label="Tiempo desde los primeros síntomas"
            placeholder="Selecciona una opción"
            value={antiguedad}
            options={ANTIGUEDAD_OPCIONES}
            onSelect={(val: string) => {
              setAviso(null);
              setAntiguedad(val);
            }}
          />

          <View style={{ marginTop: 8 }}>
            <Button
              title={guardando ? 'Guardando cambios...' : 'Guardar perfil clínico'}
              disabled={guardando}
              onPress={manejarGuardarPerfil}
            />
          </View>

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
        </View>

        {/* Cerrar sesión */}
        <Pressable style={styles.logoutBtn} onPress={salir}>
          <Ionicons name="log-out-outline" size={20} color={colors.primaryDark} />
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </Pressable>
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 40 },
  title: { fontFamily: fonts.heading, fontSize: 28, color: colors.text },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
    marginBottom: 18,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  userName: {
    fontFamily: fonts.semi,
    fontSize: 17,
    color: colors.text,
  },
  userMeta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: fonts.semi,
    fontSize: 16,
    color: colors.text,
  },
  helperText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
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
  logoutBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  logoutText: {
    fontFamily: fonts.semi,
    fontSize: 15,
    color: colors.primaryDark,
  },
});