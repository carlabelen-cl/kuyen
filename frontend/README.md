# Kuyén — Tu cuerpo, tu propio ritmo

Kuyén es una aplicación móvil orientada a personas con endometriosis, adenomiosis y síndrome de ovario poliquístico (SOP). Su propósito es facilitar el registro de síntomas, hábitos y otros factores cotidianos para que las usuarias puedan observar su evolución, reconocer patrones y comprender mejor su experiencia de salud.

El nombre **Kuyén** significa luna en mapudungun y representa la relación entre los ciclos, el cuerpo y sus cambios.

## Tabla de contenidos

1. [Descripción de la aplicación](#1-descripción-de-la-aplicación)
2. [Funcionalidades principales](#2-funcionalidades-principales)
3. [Arquitectura del sistema](#3-arquitectura-del-sistema)
4. [Tecnologías utilizadas](#4-tecnologías-utilizadas)
5. [Estructura del repositorio](#5-estructura-del-repositorio)
6. [Modelo de datos](#6-modelo-de-datos)
7. [API REST](#7-api-rest)
8. [Pantallas y navegación](#8-pantallas-y-navegación)
9. [Funcionalidad nativa](#9-funcionalidad-nativa)
10. [Seguridad y validaciones](#10-seguridad-y-validaciones)
11. [Variables de entorno](#11-variables-de-entorno)
12. [Instalación y ejecución](#12-instalación-y-ejecución)
13. [Scripts de base de datos](#13-scripts-de-base-de-datos)
14. [Documentación adicional](#14-documentación-adicional)

## 1. Descripción de la aplicación

Kuyén busca ofrecer un espacio donde las usuarias puedan registrar información relacionada con su salud y consultar posteriormente sus registros.

La aplicación considera que los síntomas pueden variar entre personas y a lo largo del tiempo. Por eso, permite registrar información cotidiana y visualizar relaciones entre los síntomas y otros factores, sin reemplazar una evaluación ni un diagnóstico médico.

## 2. Funcionalidades principales

- Registro e inicio de sesión de usuarias.
- Configuración del perfil y antecedentes relacionados con la salud.
- Registro diario de información personal.
- Registro de síntomas y su intensidad.
- Consulta de registros anteriores.
- Visualización de patrones y relaciones entre los datos registrados.
- Consulta de estadísticas relacionadas con síntomas, alimentos, actividad física y otros factores.
- Generación y exportación de informes en formato PDF.

Los registros principales se almacenan en MongoDB Atlas mediante una API REST propia. La aplicación utiliza los datos de la usuaria autenticada para consultar y administrar su información.

## 3. Arquitectura del sistema

El sistema utiliza una arquitectura cliente-servidor:

- **Frontend:** aplicación móvil desarrollada con React Native y Expo.
- **Backend:** API REST desarrollada con Node.js y Express.
- **Base de datos:** MongoDB Atlas.
- **Comunicación:** solicitudes HTTP mediante `fetch`, con autenticación basada en tokens JWT.

El frontend no se conecta directamente a MongoDB. Las solicitudes se envían al backend, que valida la autenticación y los datos recibidos antes de ejecutar las operaciones correspondientes en la base de datos.

La URL de la API se configura mediante una variable de entorno del frontend, lo que permite cambiar el servidor sin modificar directamente el código del servicio.

## 4. Tecnologías utilizadas

### Frontend

- React Native 0.88.
- Expo SDK 58.
- TypeScript.
- React Navigation.
- Context API.
- AsyncStorage.
- `expo-print`.
- `expo-sharing`.

### Backend

- Node.js.
- Express 5.
- Mongoose 9.
- MongoDB Atlas.
- bcryptjs.
- jsonwebtoken.
- dotenv.
- cors.

### Despliegue

- Backend: Render.
- Base de datos: MongoDB Atlas.

## 5. Estructura del repositorio

La organización general del proyecto es la siguiente:

```text
Kuyen/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── navigation/
│   │   ├── screens/
│   │   ├── services/
│   │   ├── data/
│   │   ├── theme/
│   │   └── utils/
│   ├── docs/
│   │   ├── bitacora.md
│   │   └── img/
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── database/
│   ├── schema/
│   ├── seed/
│   └── queries/
│
├── docs/
│   └── bd-nosql.md
│
└── .gitignore
```

## 6. Modelo de datos

La base de datos `kuyen_db` utiliza seis colecciones principales:

| Colección | Propósito |
|---|---|
| `users` | Información de las usuarias, autenticación y perfil. |
| `diaryrecords` | Registros diarios de cada usuaria. |
| `symptomrecords` | Registros de síntomas e intensidad. |
| `symptomcategories` | Categorías del catálogo de síntomas. |
| `symptoms` | Síntomas asociados a sus categorías. |
| `catalogitems` | Elementos del catálogo utilizados en los registros. |

Se utilizan referencias entre documentos cuando la información pertenece a entidades independientes o se reutiliza entre distintos registros. Los datos propios de cada registro se mantienen dentro de su documento cuando corresponde.

Los esquemas Mongoose definen los tipos de datos, campos requeridos y validaciones del servidor.

Para más detalles sobre las colecciones, ejemplos de documentos, relaciones e índices, revisar la [documentación de la base de datos NoSQL](../docs/bd-nosql.md).

## 7. API REST

La aplicación se comunica con el backend mediante endpoints REST.

### Autenticación

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/auth/registro` | Registra una nueva usuaria. |
| POST | `/api/auth/login` | Inicia sesión. |
| GET | `/api/auth/verificar` | Verifica la validez de la sesión. |

### Perfil

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/perfil` | Obtiene el perfil de la usuaria autenticada. |
| PUT | `/api/perfil` | Actualiza información del perfil. |

### Síntomas

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/sintomas/categorias` | Obtiene las categorías de síntomas. |
| GET | `/api/sintomas?categoria=` | Obtiene síntomas filtrados por categoría. |

### Diario

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/diario` | Obtiene los registros diarios. |
| POST | `/api/diario` | Crea un registro diario. |

### Registro de síntomas

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/registro-sintomas` | Obtiene los registros de síntomas. |
| POST | `/api/registro-sintomas` | Crea un registro de síntomas. |
| GET | `/api/registro-sintomas/catalogo?tipo=&q=` | Consulta elementos del catálogo. |

### Patrones

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/patrones?dias=` | Obtiene información para el análisis de patrones durante el período solicitado. |

Los endpoints que requieren una sesión utilizan el encabezado de autorización con el token JWT.

## 8. Pantallas y navegación

La navegación se organiza mediante React Navigation.

Entre las pantallas principales se encuentran:

- `WelcomeScreen`: bienvenida a la aplicación.
- `RegisterScreen`: registro de usuarias.
- `LoginScreen`: inicio de sesión.
- `ClinicalProfileScreen`: configuración del perfil clínico.
- `OnboardingSymptomsScreen`: selección inicial de síntomas.
- `HomeScreen`: pantalla de inicio.
- `DailyRecordScreen`: registro diario.
- `SymptomRecordScreen`: registro de síntomas.
- `PatternsScreen`: visualización de patrones y estadísticas.
- `ProfileScreen`: consulta y edición del perfil.

`RootNavigator.tsx` determina qué flujo de navegación mostrar según el estado de autenticación. `MainTabs.tsx` organiza las secciones principales de la aplicación.

## 9. Funcionalidad nativa

Kuyén incorpora la generación y exportación de informes PDF mediante las bibliotecas:

- `expo-print`: genera un documento PDF a partir de contenido HTML.
- `expo-sharing`: permite compartir el archivo generado mediante las opciones disponibles en el dispositivo.

El informe utiliza información obtenida desde la API, particularmente desde el endpoint de patrones. El contenido se prepara en el frontend y se transforma en un documento PDF que puede guardarse o compartirse desde el teléfono.

El archivo PDF se genera en el dispositivo. No se almacena como documento en MongoDB Atlas.

## 10. Seguridad y validaciones

La aplicación utiliza distintas medidas para proteger la información:

- Autenticación mediante JSON Web Tokens (JWT).
- Contraseñas protegidas mediante hash con bcryptjs.
- Middleware de autenticación para proteger rutas privadas.
- Validación de datos en el frontend y en el backend.
- Esquemas Mongoose con tipos, campos requeridos y restricciones.
- Variables de entorno para evitar publicar credenciales y configuraciones privadas.

La cadena de conexión de MongoDB Atlas se mantiene exclusivamente en el backend. El frontend solo conoce la URL pública de la API.

## 11. Variables de entorno

### Frontend

Archivo: `frontend/.env`

```env
EXPO_PUBLIC_API_URL=https://kuyen.onrender.com
```

La variable se utiliza para configurar la dirección del backend desde el servicio de solicitudes del frontend.

El prefijo `EXPO_PUBLIC_` indica que el valor puede incorporarse al código de la aplicación móvil. Por lo tanto, debe utilizarse únicamente para información que pueda ser pública, como la URL de la API, y nunca para contraseñas o secretos.

### Backend

Archivo: `backend/.env`

```env
PORT=
MONGODB_URI=
JWT_SECRET=
```

Estas variables contienen la configuración del servidor, la conexión a MongoDB Atlas y la clave utilizada para firmar los tokens JWT.

Los archivos `.env` no deben subirse al repositorio. Se incluyen archivos `.env.example` con los nombres de las variables, sin sus valores.

## 12. Instalación y ejecución

### Requisitos

- Node.js y npm.
- Expo Go compatible con el SDK del proyecto.
- Cuenta de MongoDB Atlas para configurar una base de datos propia.
- Git.

### Backend

Desde la carpeta del backend:

```bash
cd backend
npm install
```

Crear el archivo `.env` con las variables requeridas y sus valores correspondientes.

Iniciar el servidor en modo desarrollo:

```bash
npm run dev
```

El servidor local utiliza el puerto configurado en `PORT` (por defecto, 3000).

### Frontend

Desde la carpeta del frontend:

```bash
cd frontend
npm install
```

Crear `frontend/.env` y configurar:

```env
EXPO_PUBLIC_API_URL=https://kuyen.onrender.com
```

Iniciar Expo:

```bash
npx expo start -c
```

Escanear el código QR con Expo Go para abrir la aplicación en el teléfono.

Si se modifica una variable de entorno, es necesario reiniciar el servidor de desarrollo de Expo para que tome la nueva configuración.

## 13. Scripts de base de datos

La carpeta `database/` contiene scripts para inicializar, poblar y consultar la base de datos.

Entre ellos se encuentran:

- Scripts de inicialización de datos de prueba.
- Scripts para cargar categorías y síntomas.
- Operaciones CRUD.
- Consultas para relacionar registros con usuarias.
- Consultas estadísticas.
- Comparación de índices y planes de ejecución.

Los scripts de seed permiten inicializar catálogos y generar datos de demostración. No representan el mecanismo de persistencia de las operaciones principales de la aplicación, que se realizan mediante la API y MongoDB Atlas.

## 14. Documentación adicional

- [Bitácora de integración y uso de IA](docs/bitacora.md).
- [Documentación de la base de datos NoSQL](../docs/bd-nosql.md).
- [Repositorio del backend](URL_REPOSITORIO_BACKEND).
- [Repositorio del frontend](URL_REPOSITORIO_FRONTEND).
- [Prototipo de Kuyén en Figma](URL_FIGMA).
- [API desplegada en Render](https://kuyen.onrender.com).
