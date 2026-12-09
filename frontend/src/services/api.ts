import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error('No se encontró EXPO_PUBLIC_API_URL');
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const token = await AsyncStorage.getItem('kuyen:token');

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.mensaje || 'Ocurrió un error en la solicitud');
  }

  return data;
}