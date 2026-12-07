import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../services/api';

export type Usuaria = {
  id: string;
  nombre: string;
  edad: number;
  correo: string;
  diagnosticos: string[];
  etapa?: string;
  antiguedad?: string;
  sintomas: string[];
  onboardingCompleto: boolean;
};

// Información que devuelve el backend al iniciar sesión
type RespuestaLogin = {
  token: string;
  usuaria: {
    id: string;
    nombre: string;
    edad: number;
    correo: string;
    perfilClinico?: {
      diagnosticos?: string[];
      etapa?: string | null;
      antiguedad?: string | null;
      sintomas?: string[];
      onboardingCompleto?: boolean;
    };
  };
};

const TOKEN_KEY = 'kuyen:token';
const USER_KEY = 'kuyen:sessionUser';

// Convertir los datos de MongoDB al formato que utilizan las pantallas
const convertirUsuaria = (datos: RespuestaLogin['usuaria']): Usuaria => {
  const perfil = datos.perfilClinico;

  return {
    id: datos.id,
    nombre: datos.nombre,
    edad: datos.edad,
    correo: datos.correo,
    diagnosticos: perfil?.diagnosticos ?? [],
    etapa: perfil?.etapa ?? undefined,
    antiguedad: perfil?.antiguedad ?? undefined,
    sintomas: perfil?.sintomas ?? [],
    onboardingCompleto: perfil?.onboardingCompleto ?? false,
  };
};

type AuthValue = {
  usuaria: Usuaria | null;
  cargando: boolean;
  registrar: (datos: { nombre: string; edad: number; correo: string; clave: string }) => Promise<void>;
  ingresar: (correo: string, clave: string) => Promise<void>;
  actualizarPerfil: (cambios: Partial<Usuaria>) => Promise<void>;
  salir: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuaria, setUsuaria] = useState<Usuaria | null>(null);
  const [cargando, setCargando] = useState(true);

  // Recuperar la sesión cuando se abre la aplicación
  useEffect(() => {
    const recuperarSesion = async () => {
      try {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        const usuariaGuardada = await AsyncStorage.getItem(USER_KEY);

        if (!token || !usuariaGuardada) return;

        // Comprobar que el token siga siendo válido
        await apiRequest('/api/auth/verificar', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const usuariaLocal: Usuaria = JSON.parse(usuariaGuardada);

        // Recuperar el perfil clínico actualizado desde MongoDB
        const respuesta = await apiRequest('/api/perfil', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const usuariaActualizada: Usuaria = {
          ...usuariaLocal,
          ...respuesta.perfilClinico,
        };

        setUsuaria(usuariaActualizada);
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(usuariaActualizada));

      } catch (error) {
        await AsyncStorage.removeItem(TOKEN_KEY);
        await AsyncStorage.removeItem(USER_KEY);
        setUsuaria(null);
      } finally {
        setCargando(false);
      }
    };

    recuperarSesion();
  }, []);

  const value: AuthValue = {
    usuaria,
    cargando,

    // Registrar la cuenta en MongoDB e iniciar sesión
    registrar: async (datos) => {
      await apiRequest('/api/auth/registro', {
        method: 'POST',
        body: JSON.stringify({
          nombre: datos.nombre,
          edad: datos.edad,
          correo: datos.correo,
          clave: datos.clave,
        }),
      });

      // El registro no devuelve token, por eso iniciamos sesión después
      const respuesta: RespuestaLogin = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          correo: datos.correo,
          clave: datos.clave,
        }),
      });

      const nuevaUsuaria = convertirUsuaria(respuesta.usuaria);

      await AsyncStorage.setItem(TOKEN_KEY, respuesta.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(nuevaUsuaria));

      setUsuaria(nuevaUsuaria);
    },

    // Iniciar sesión con las credenciales guardadas en MongoDB
    ingresar: async (correo, clave) => {
      const respuesta: RespuestaLogin = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ correo, clave }),
      });

      const usuariaIngresada = convertirUsuaria(respuesta.usuaria);

      await AsyncStorage.setItem(TOKEN_KEY, respuesta.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(usuariaIngresada));

      setUsuaria(usuariaIngresada);
    },

    // Actualizar el perfil clínico en MongoDB
    actualizarPerfil: async (cambios) => {
      if (!usuaria) return;

      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) throw new Error('No hay una sesión activa');

      const camposPermitidos = [
        'diagnosticos',
        'etapa',
        'antiguedad',
        'sintomas',
        'onboardingCompleto',
      ];

      const datosPerfil: Record<string, unknown> = {};

      camposPermitidos.forEach((campo) => {
        if (cambios[campo as keyof Usuaria] !== undefined) {
          datosPerfil[campo] = cambios[campo as keyof Usuaria];
        }
      });

      if (Object.keys(datosPerfil).length === 0) return;

      const respuesta = await apiRequest('/api/perfil', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(datosPerfil),
      });

      const usuariaActualizada: Usuaria = {
        ...usuaria,
        ...respuesta.perfilClinico,
      };

      setUsuaria(usuariaActualizada);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(usuariaActualizada));
    },

    // Cerrar sesión
    salir: async () => {
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      setUsuaria(null);
    },
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return ctx;
}