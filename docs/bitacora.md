# Bitácora de integración y datos — Kuyén

## Avance N°2: Integración con base de datos NoSQL y funcionalidad nativa

**Proyecto:** Kuyén — Tu cuerpo, tu propio ritmo  
**Asignatura:** Tecnologías Web y Móviles  
**Carrera:** Ingeniería Civil en Informática  
**Tecnologías principales:** React Native, Expo, Node.js, Express, Mongoose y MongoDB Atlas.

---

## 1. Arquitectura de la integración

### 1.1 Arquitectura seleccionada

Para integrar la aplicación móvil con una base de datos se seleccionó MongoDB Atlas mediante una API REST propia desarrollada con Node.js, Express y Mongoose.

Esta alternativa permite mantener separadas las responsabilidades del frontend, backend y base de datos. La aplicación móvil no accede directamente a MongoDB, sino que realiza solicitudes HTTP a la API.

La API se encarga de autenticar a la usuaria, validar la información recibida y ejecutar las operaciones correspondientes en MongoDB Atlas.

### 1.2 Justificación de la arquitectura

Se eligió MongoDB Atlas porque el dominio de Kuyén trabaja con información que puede variar entre registros, como síntomas, intensidad, hábitos y antecedentes del perfil.

El uso de documentos permite representar esta información de forma flexible y organizarla en colecciones relacionadas mediante identificadores.

La implementación de una API propia permite centralizar la autenticación, las validaciones y las operaciones de lectura y escritura, evitando que la aplicación móvil tenga acceso directo a las credenciales de la base de datos.

### 1.3 Recorrido de la información

```mermaid
flowchart TD
    A[Aplicación móvil React Native]
    B[Servicio de solicitudes api.ts]
    C[API REST Express]
    D[Middleware de autenticación JWT]
    E[Controladores]
    F[Modelos Mongoose]
    G[(MongoDB Atlas)]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> F
    F --> E
    E --> C
    C --> B
    B --> A
```

### 1.4 Ejemplo de flujo: guardar un registro diario

1. La usuaria completa la información en la pantalla de registro diario.
2. El frontend ejecuta la función correspondiente del servicio `api.ts`.
3. El servicio realiza una solicitud HTTP al endpoint `/api/diario`.
4. La solicitud incorpora el token JWT almacenado en el dispositivo.
5. El backend recibe la solicitud y verifica la autenticación mediante el middleware.
6. El controlador valida la información y ejecuta la operación correspondiente.
7. Mongoose interactúa con la colección `diaryrecords` de MongoDB Atlas.
8. La API devuelve una respuesta al frontend.
9. La aplicación actualiza la interfaz con el resultado de la operación.

### 1.5 Manejo de estados de interfaz

Las pantallas conectadas a la API consideran estados de carga y error para informar a la usuaria cuando la información se está procesando o cuando ocurre un problema durante la comunicación con el servidor.

Los formularios también consideran validaciones antes de enviar la información y estados de guardado para evitar solicitudes repetidas.

---

## 2. Modelo de datos

### 2.1 Colecciones utilizadas

La base de datos utilizada por Kuyén se denomina `kuyen_db` y contiene seis colecciones principales:

| Colección | Descripción |
|---|---|
| `users` | Almacena las cuentas y perfiles de las usuarias. |
| `diaryrecords` | Almacena registros diarios asociados a una usuaria. |
| `symptomrecords` | Almacena registros de síntomas e intensidad. |
| `symptomcategories` | Contiene las categorías del catálogo de síntomas. |
| `symptoms` | Contiene los síntomas asociados a sus categorías. |
| `catalogitems` | Contiene elementos de catálogo utilizados por los registros. |

### 2.2 Ejemplos de documentos

Los siguientes documentos muestran la estructura general de las colecciones. Los identificadores y valores son ilustrativos.

**users**

```json
{
  "_id": "ObjectId",
  "nombre": "Ejemplo",
  "correo": "ejemplo@correo.com",
  "password": "hash_bcrypt",
  "etapa": "Etapa III",
  "onboardingCompleto": true
}
```

La colección almacena la información de la cuenta y el perfil de la usuaria. La contraseña se almacena como hash, no como texto plano.

**diaryrecords**

```json
{
  "_id": "ObjectId",
  "userId": "ObjectId",
  "fecha": "Date",
  "contenido": "Registro diario de ejemplo"
}
```

Cada registro diario se relaciona con la usuaria mediante `userId`.

**symptomrecords**

```json
{
  "_id": "ObjectId",
  "userId": "ObjectId",
  "fecha": "Date",
  "sintomas": [
    {
      "sintomaId": "ObjectId",
      "intensidad": 7
    }
  ]
}
```

La estructura representa un registro de síntomas asociado a una usuaria y a los elementos del catálogo correspondientes.

**symptomcategories**

```json
{
  "_id": "ObjectId",
  "id": "categoria-ejemplo",
  "nombre": "Categoría de ejemplo",
  "activo": true
}
```

**symptoms**

```json
{
  "_id": "ObjectId",
  "id": "sintoma-ejemplo",
  "categoriaId": "categoria-ejemplo",
  "nombre": "Síntoma de ejemplo",
  "activo": true
}
```

**catalogitems**

```json
{
  "_id": "ObjectId",
  "tipo": "tipo-ejemplo",
  "nombre": "Elemento de ejemplo"
}
```

> Los ejemplos son representaciones simplificadas para explicar el modelo. Para una revisión de campos y tipos exactos, se deben considerar los esquemas Mongoose implementados y los documentos reales de MongoDB Atlas.

### 2.3 Decisiones de embebido y referencia

Se utilizan referencias cuando los datos corresponden a entidades independientes o compartidas por distintos registros.

Por ejemplo:

- Los registros diarios y de síntomas mantienen una referencia a la usuaria mediante `userId`.
- Los síntomas se relacionan con sus categorías mediante `categoriaId`.
- Los registros de síntomas pueden referenciar los elementos del catálogo mediante sus identificadores.

Se utilizan estructuras embebidas cuando los datos forman parte de un registro y se consultan como una unidad, evitando separar información que no requiere una colección independiente.

Esta decisión permite consultar los registros de cada usuaria y mantener los catálogos reutilizables.

### 2.4 Índices y consultas

Se definieron índices para mejorar las consultas frecuentes y mantener restricciones de unicidad.

Entre los índices implementados se encuentran:

- Índice único para el correo de las usuarias.
- Índices compuestos por usuaria y fecha en los registros diarios y de síntomas.
- Índice por `categoriaId` y `activo` en la colección `symptoms`.
- Índices únicos para identificadores de categorías y síntomas.
- Índice compuesto por `tipo` y `nombre` en `catalogitems`.

Se realizó una comparación entre consultas con y sin índice mediante `explain()`.

En la prueba del índice `categoriaId_1_activo_1`, MongoDB utilizó `IXSCAN`, mientras que la consulta sin el índice correspondiente utilizó `COLLSCAN`.

Esto permite observar la diferencia entre recorrer los documentos de una colección y utilizar una estructura de índice para localizar los resultados.

---

## 3. Evidencia de la base de datos

La base de datos se implementó en MongoDB Atlas, dentro de la base `kuyen_db`.

Se realizaron capturas de las colecciones para demostrar su estructura y contenido.

**Evidencias:**

- Colección `users`: `img/users.png`
- Colección `diaryrecords`: `img/diaryrecords.png`
- Colección `symptomrecords`: `img/symptomrecords.png`
- Colección `symptomcategories`: `img/symptomcategories.png`
- Colección `symptoms`: `img/symptoms.png`
- Colección `catalogitems`: `img/catalogitems.png`

**Evidencia de comparación de índices:**

- `img/compararIndices.png`

> Reemplazar o ajustar los nombres de archivo anteriores para que coincidan exactamente con las capturas guardadas en la carpeta `img/`.

---

## 4. Seguridad y validación

### 4.1 Validación en el frontend

El frontend realiza validaciones antes de enviar información al servidor. Esto permite entregar retroalimentación inmediata cuando los datos ingresados no cumplen las condiciones del formulario.

### 4.2 Validación en el backend

El backend utiliza esquemas Mongoose para definir los tipos de datos, campos requeridos y restricciones de los documentos.

La validación del servidor es necesaria porque los datos no deben considerarse válidos únicamente por haber pasado las verificaciones del frontend.

Por ejemplo, se comprobó que el sistema rechaza valores de intensidad superiores al máximo permitido de 10.

### 4.3 Autenticación

La autenticación se implementa mediante JWT.

Cuando una usuaria inicia sesión, el backend verifica sus credenciales y genera un token. El frontend conserva el token para incluirlo en las solicitudes que requieren autenticación.

El middleware de autenticación verifica el token antes de permitir el acceso a las rutas protegidas.

### 4.4 Protección de contraseñas

Las contraseñas se protegen mediante hash utilizando bcryptjs. Este procedimiento no corresponde a un cifrado reversible: se almacena una representación hash que permite verificar una contraseña sin guardar su valor original.

### 4.5 Variables de entorno

Las variables de entorno mantienen separadas las configuraciones del código fuente.

**Backend:**

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`

**Frontend:**

- `EXPO_PUBLIC_API_URL`

La cadena de conexión de MongoDB Atlas y el secreto JWT permanecen exclusivamente en el backend.

La variable `EXPO_PUBLIC_API_URL` contiene la dirección pública de la API. Al tener el prefijo `EXPO_PUBLIC_`, su valor puede quedar expuesto en la aplicación compilada; por eso no debe contener credenciales ni secretos.

Los archivos `.env` se encuentran excluidos del repositorio mediante `.gitignore`. Se mantienen archivos `.env.example` con los nombres de las variables necesarias, sin incluir sus valores.

---

## 5. Funcionalidad nativa

### 5.1 Generación y exportación de informes PDF

Kuyén incorpora la generación de informes en formato PDF utilizando las bibliotecas `expo-print` y `expo-sharing`.

La funcionalidad se integra en la sección de patrones, donde la usuaria puede generar un informe a partir de información consultada desde la API.

El proceso es el siguiente:

1. La aplicación solicita los datos de patrones al endpoint `/api/patrones?dias=`.
2. El backend consulta la información correspondiente en MongoDB Atlas.
3. El frontend recibe los datos y prepara el contenido del informe.
4. `expo-print` transforma el contenido HTML en un documento PDF.
5. `expo-sharing` permite compartir el archivo o utilizar las opciones disponibles en el dispositivo.

### 5.2 Uso en el caso de Kuyén

El informe permite disponer de una representación del historial y los patrones consultados en la aplicación, facilitando su conservación y eventual compartición.

La funcionalidad utiliza las capacidades de impresión y compartición disponibles en el dispositivo móvil.

### 5.3 Almacenamiento del documento

El PDF se genera en el dispositivo. No se almacena como documento en MongoDB Atlas, ya que la base de datos conserva los registros que sirven como fuente para construir el informe.

La exportación corresponde a una representación de información ya almacenada, por lo que no se consideró necesario crear una colección adicional para guardar cada archivo PDF.

**Acuerdo con el docente:** la funcionalidad de generación y exportación PDF fue revisada y aceptada como funcionalidad nativa para este avance.

### 5.4 Evidencia

Agregar capturas tomadas desde el teléfono que muestren:

- La opción para generar el informe.
- El documento PDF generado.
- Las opciones de compartir o guardar disponibles en el dispositivo.

---

## 6. Bitácora de uso de inteligencia artificial

### 6.1 Herramientas utilizadas

Durante el desarrollo del proyecto se utilizaron herramientas de inteligencia artificial generativa como apoyo para resolver dudas técnicas, revisar código, comprender errores y mejorar la documentación.

**Herramientas:**

- Google Gemini.
- Claude.
- ChatGPT.

La utilización de estas herramientas fue complementaria al desarrollo. Las sugerencias se revisaron y contrastaron con el código del proyecto y las pruebas realizadas.

### 6.2 Prompts principales y evidencias

**Prompt 1 — Integración del backend y MongoDB**

[PEGAR AQUÍ EL PROMPT ORIGINAL UTILIZADO EN GEMINI]

**Evidencia:** `img/ia_prompt_1.png`

**Prompt 2 — Modelo de datos, colecciones y consultas**

[PEGAR AQUÍ EL PROMPT ORIGINAL UTILIZADO EN GEMINI]

**Evidencia:** `img/ia_prompt_2.png`

**Prompt 3 — Documentación y verificación de la integración**

[PEGAR AQUÍ EL PROMPT ORIGINAL UTILIZADO EN GEMINI]

**Evidencia:** `img/ia_prompt_3.png`

Agregar también los prompts relevantes utilizados en Claude o ChatGPT, si corresponde, junto con sus respectivas capturas.

### 6.3 Errores encontrados y correcciones realizadas

**1. Problemas de conexión con MongoDB Atlas**

Durante las primeras pruebas se presentaron problemas de conexión con MongoDB Atlas debido a la configuración de acceso de red.

Se revisó la configuración de acceso de red de Atlas y se ajustaron las direcciones permitidas para que el backend pudiera establecer la conexión.

**2. Configuración de la URL de la API en el frontend**

Inicialmente, la dirección del backend estaba definida directamente en el servicio de solicitudes del frontend.

Se modificó la implementación para obtener la dirección desde la variable de entorno `EXPO_PUBLIC_API_URL`. De esta manera, la dirección del servidor puede configurarse sin modificar el código fuente.

La aplicación utiliza la API desplegada en Render:

`https://kuyen.onrender.com`

La configuración se mantiene en el archivo `.env` del frontend, excluido del repositorio.

**3. Validación de los datos**

Durante las pruebas se verificó que las validaciones no debían depender exclusivamente del frontend.

Se incorporaron y revisaron validaciones en los esquemas Mongoose para impedir que el servidor acepte información que no cumple las restricciones definidas.

**4. Verificación de las operaciones con datos reales**

Se realizaron pruebas de registro, inicio de sesión y operaciones sobre los registros de la aplicación.

Se comprobó que la información creada desde la aplicación móvil se almacenara en MongoDB Atlas y pudiera consultarse posteriormente.

### 6.4 Validación del código generado o sugerido

Las respuestas de las herramientas de IA no se incorporaron automáticamente al proyecto. Las sugerencias se revisaron, adaptaron a la arquitectura existente y probaron durante el desarrollo.

Se utilizaron pruebas desde Expo Go, solicitudes a la API y consultas en MongoDB Atlas para comprobar el funcionamiento de la integración.

### 6.5 Declaración de uso de IA

La inteligencia artificial se utilizó como herramienta de apoyo durante el desarrollo de Kuyén, principalmente para comprender tecnologías, analizar errores, revisar implementaciones y mejorar la documentación.

Las decisiones finales de implementación y las pruebas de funcionamiento fueron realizadas y verificadas durante el desarrollo del proyecto.
