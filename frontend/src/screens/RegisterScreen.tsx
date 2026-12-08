import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import OnboardingHeader from '../components/OnboardingHeader';
import KeyboardAwareScroll from '../components/KeyboardAwareScroll';
import TextField from '../components/TextField';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { colors, fonts } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

// Exige al menos 3 caracteres antes del @, al menos 2 en el dominio y extensión válida (ej. ana@correo.com)
const EMAIL_REGEX = /^[^\s@]{3,}@[^\s@]{2,}\.[a-zA-Z]{2,}$/;

export default function RegisterScreen({ navigation }: Props) {
  const { registrar } = useAuth();
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');

  const [terminosAbiertos, setTerminosAbiertos] = useState(false);
  const [aceptoTerminos, setAceptoTerminos] = useState(false);

  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const correoLimpio = correo.trim().toLowerCase();
  const correoValido = EMAIL_REGEX.test(correoLimpio);

  const edadNumero = parseInt(edad, 10);
  const edadValida = !Number.isNaN(edadNumero) && edadNumero >= 7 && edadNumero <= 99;

  const valido =
    nombre.trim().length >= 2 &&
    edadValida &&
    correoValido &&
    clave.length >= 8 &&
    aceptoTerminos;

  const manejarCambioEdad = (texto: string) => {
    const soloDigitos = texto.replace(/[^0-9]/g, '');
    setEdad(soloDigitos);
  };

  const continuar = async () => {
    if (!edadValida) {
      setError('Ingresa una edad válida (solo números entre 7 y 99).');
      return;
    }

    if (!correoValido) {
      setError('Ingresa un correo electrónico válido (ej. nombre@correo.com).');
      return;
    }

    if (!aceptoTerminos) {
      setError('Debes aceptar los términos y condiciones para crear tu cuenta.');
      return;
    }

    setError('');
    setGuardando(true);
    try {
      await registrar({
        nombre: nombre.trim(),
        edad: edadNumero,
        correo: correoLimpio,
        clave,
      });
      navigation.navigate('ClinicalProfile');
    } catch (e) {
      console.log('ERROR AL REGISTRAR:', e);
      setError(
        e instanceof Error && e.message.includes('correo')
          ? 'Este correo ya está registrado.'
          : 'No pudimos crear tu cuenta. Intenta de nuevo.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <OnboardingHeader step={1} onBack={() => navigation.goBack()} />
        <Text style={styles.title}>Comencemos por ti</Text>
        <Text style={styles.subtitle}>Crea tu cuenta para empezar a conocerte mejor.</Text>

        <TextField
          label="Nombre"
          placeholder="Tu nombre"
          value={nombre}
          onChangeText={setNombre}
        />

        <TextField
          label="Edad"
          placeholder="Tu edad"
          value={edad}
          onChangeText={manejarCambioEdad}
          keyboardType="number-pad"
          maxLength={2}
          hint={
            edad.length > 0 && !edadValida
              ? 'La edad debe estar entre 7 y 99 años.'
              : undefined
          }
        />

        <TextField
          label="Correo"
          placeholder="nombre@correo.com"
          value={correo}
          onChangeText={setCorreo}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          hint={
            correo.length > 0 && !correoValido
              ? 'Ingresa al menos 3 caracteres antes del @ y un dominio válido (ej. ana@correo.com).'
              : undefined
          }
        />

        <TextField
          label="Contraseña"
          placeholder="Crea una contraseña"
          value={clave}
          onChangeText={setClave}
          password
          hint="Usa al menos 8 caracteres."
        />

        {/* Desplegable de Términos, Privacidad y Descargo Clínico */}
        <View style={styles.termsCard}>
          <Pressable
            style={styles.termsHeader}
            onPress={() => setTerminosAbiertos((prev) => !prev)}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.termsHeaderTitle}>Leer términos y condiciones</Text>
              <Text style={styles.termsHeaderSub}>
                Privacidad, uso anonimizado y alcance médico
              </Text>
            </View>
            <Ionicons
              name={terminosAbiertos ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.muted}
            />
          </Pressable>

          {terminosAbiertos && (
            <View style={styles.termsBody}>
              <Text style={styles.termItem}>
                <Text style={styles.termBold}>1. Acompañamiento, no diagnóstico médico: </Text>
                Kuyén es una herramienta digital de registro personal y observación de hábitos. No constituye un dispositivo médico, no emite diagnósticos ni reemplaza una consulta, examen físico o informe ginecológico profesional. Ante dolor agudo, sangrado anormal o dudas clínicas, acude siempre a tu especialista.
              </Text>

              <Text style={styles.termItem}>
                <Text style={styles.termBold}>2. Limitaciones de los cálculos y patrones: </Text>
                Las correlaciones, porcentajes y gráficos mostrados en la aplicación se generan mediante modelos matemáticos y estadísticos a partir de los datos que tú ingresas. Estos resultados son referenciales y pueden presentar márgenes de error o variaciones individuales.
              </Text>

              <Text style={styles.termItem}>
                <Text style={styles.termBold}>3. Privacidad y uso anonimizado en estudios médicos: </Text>
                Tu identidad (nombre, correo electrónico y credenciales) es estrictamente confidencial y nunca será divulgada ni comercializada. Con tu consentimiento, tus registros de síntomas, ciclo y hábitos (junto con datos demográficos generales como rango de edad o nacionalidad, completamente anonimizados y desvinculados de tu identidad) podrán emplearse de forma agregada para investigación científica y estudios médicos orientados a mejorar la comprensión de patologías ginecológicas.
              </Text>

              <Text style={styles.termItem}>
                <Text style={styles.termBold}>4. Control sobre tus datos: </Text>
                Tus registros sensibles de salud se almacenan de forma segura y puedes modificarlos, exportarlos para tu consulta médica o solicitar la eliminación de tu cuenta en cualquier momento.
              </Text>
            </View>
          )}

          {/* Checkbox explícito de aceptación */}
          <Pressable
            style={styles.acceptRow}
            onPress={() => setAceptoTerminos((prev) => !prev)}
          >
            <View style={[styles.checkbox, aceptoTerminos && styles.checkboxOn]}>
              {aceptoTerminos && <Ionicons name="checkmark" size={14} color={colors.card} />}
            </View>
            <Text style={styles.acceptText}>
              Acepto los términos y condiciones, el descargo médico y el uso anonimizado de datos con fines de estudio.
            </Text>
          </Pressable>
        </View>

        {error !== '' && <Text style={styles.error}>{error}</Text>}

        <Button
          title={guardando ? 'Creando cuenta...' : 'Continuar'}
          disabled={!valido || guardando}
          onPress={continuar}
        />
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
    fontSize: 15,
    color: colors.muted,
    marginTop: 6,
    marginBottom: 24,
  },
  termsCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    marginTop: 6,
    marginBottom: 18,
  },
  termsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  termsHeaderTitle: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.primary,
  },
  termsHeaderSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  termsBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  termItem: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text,
    lineHeight: 18,
    marginBottom: 10,
  },
  termBold: {
    fontFamily: fonts.semi,
    color: colors.primaryDark,
  },
  acceptRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    marginTop: 1,
  },
  checkboxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  acceptText: {
    flex: 1,
    marginLeft: 10,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
    lineHeight: 18,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primaryDark,
    marginBottom: 12,
    textAlign: 'center',
  },
});