# Base de datos NoSQL de Kuyén

## 1. Elección del motor de base de datos

Para el desarrollo de Kuyén se seleccionó **MongoDB Atlas** como sistema de gestión de base de datos NoSQL orientado a documentos.

La elección se basa en la estructura de la información que maneja la aplicación. Kuyén permite registrar síntomas, niveles de dolor, sangrado, actividades físicas, emociones, horas de sueño, medicamentos y notas personales. Estos datos presentan una estructura variable, por lo que resulta conveniente almacenarlos mediante documentos BSON con objetos anidados y arreglos.

MongoDB permite representar esta información de manera flexible, agrupando en un mismo documento los datos que pertenecen a un registro diario. Además, ofrece consultas mediante filtros, operaciones CRUD y un sistema de agregación que permite analizar los registros y relacionarlos entre colecciones.

Se utilizó **MongoDB Atlas** para alojar la base de datos en la nube, mientras que **Mongoose** se incorporó en el backend de Node.js para definir los modelos, establecer reglas de validación y facilitar la interacción con las colecciones.

### 1.1. Comparación con otras alternativas

| Criterio | MongoDB Atlas | Base de datos relacional | Firebase Firestore |
|---|---|---|---|
| Modelo de datos | Documentos BSON | Tablas y relaciones | Documentos y colecciones |
| Estructura | Flexible y anidada | Esquema estructurado | Flexible |
| Relaciones | Referencias y agregaciones | Claves primarias y foráneas | Referencias y consultas entre colecciones |
| Consultas | Filtros y pipeline de agregación | SQL y JOIN | Consultas por campos e índices |
| Validación | Mediante esquemas y validadores | Mediante restricciones | Mediante reglas y validaciones en la aplicación |
| Sincronización en tiempo real | Requiere implementar mecanismos adicionales | Requiere implementar mecanismos adicionales | Compatibilidad integrada con listeners |
| Funcionamiento sin conexión | No es una característica nativa de Atlas | Depende de la arquitectura implementada | Soporte de persistencia local en clientes compatibles |

### 1.2. Justificación de la elección

Una base de datos relacional permitiría organizar la información de Kuyén mediante tablas, por ejemplo, usuarias, síntomas y registros diarios. Sin embargo, los registros contienen estructuras anidadas y listas de datos que pertenecen a una misma jornada. En un modelo relacional, parte de esta información podría requerir tablas adicionales y operaciones JOIN para reconstruir cada registro.

Firebase Firestore también constituye una alternativa NoSQL válida, especialmente por sus capacidades de sincronización en tiempo real y persistencia sin conexión en clientes compatibles. No obstante, para este proyecto se priorizó MongoDB por su flexibilidad documental, el uso de Mongoose para validar los datos y las posibilidades de consulta y análisis que ofrece su pipeline de agregación.

Por estas razones, MongoDB Atlas se considera adecuado para las necesidades actuales de Kuyén, ya que permite almacenar registros diarios con estructuras anidadas, mantener relaciones entre las usuarias y sus registros, y realizar consultas para obtener información relevante de la aplicación.

## 2. Modelo de datos

La base de datos de Kuyén está organizada en seis colecciones, cada una con una responsabilidad específica dentro de la aplicación:

- **users:** almacena la información de las usuarias, sus credenciales de acceso y sus perfiles clínicos.
- **diaryrecords:** almacena los registros personales del diario, incluyendo información sobre menstruación, medicamentos y notas.
- **symptomrecords:** almacena los registros de síntomas, dolores, alimentación, actividades físicas, emociones, estrés y sueño.
- **symptoms:** contiene el catálogo de síntomas disponibles para seleccionar en la aplicación.
- **symptomcategories:** contiene las categorías utilizadas para organizar los síntomas.
- **catalogitems:** almacena los elementos del catálogo utilizados para registrar alimentos y actividades físicas.

Las colecciones `users`, `diaryrecords` y `symptomrecords` corresponden a las principales entidades de información de las usuarias. Por otra parte, `symptoms`, `symptomcategories` y `catalogitems` cumplen funciones de catálogo y clasificación.

### 2.1. Colección users

Almacena los datos de las usuarias, sus credenciales de acceso y su perfil clínico.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "nombre": "Usuaria de ejemplo",
  "edad": 25,
  "correo": "ejemplo@correo.com",
  "passwordHash": "hash_de_contrasena",
  "perfilClinico": {
    "diagnosticos": ["Endometriosis"],
    "etapa": null,
    "antiguedad": null,
    "sintomas": ["dolor-pelvico"],
    "onboardingCompleto": true
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id`: ObjectId.
- `nombre`: String.
- `edad`: Number.
- `correo`: String, único.
- `passwordHash`: String.
- `perfilClinico`: objeto anidado.
- `diagnosticos` y `sintomas`: arreglos de String.
- `onboardingCompleto`: Boolean.
- `createdAt` y `updatedAt`: Date.

La contraseña no se almacena directamente, sino mediante su hash, lo que permite proteger las credenciales de las usuarias.

### 2.2. Colección diaryrecords

Almacena los registros personales del diario de cada usuaria. Cada documento se encuentra asociado a una usuaria y una fecha determinada.

En esta colección se registra información relacionada con la menstruación, los medicamentos y las notas personales.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "userId": "ObjectId",
  "fecha": "2026-11-26T00:00:00.000Z",
  "estaMenstruando": true,
  "medicamentos": [],
  "notas": "Registro de ejemplo.",
  "notasLista": [],
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id` y `userId`: ObjectId.
- `fecha`: Date.
- `estaMenstruando`: Boolean.
- `medicamentos`: arreglo de elementos embebidos.
- `notas`: String.
- `notasLista`: arreglo de String.
- `createdAt` y `updatedAt`: Date.

Los medicamentos se almacenan como elementos embebidos dentro del documento. Esto permite mantener la información relacionada con cada jornada en una misma colección.

Además, se utiliza un índice compuesto único sobre `userId` y `fecha`, evitando que una misma usuaria tenga más de un registro del diario para el mismo día.

### 2.3. Colección symptomrecords

Almacena los registros de síntomas y otros factores relacionados con la experiencia diaria de cada usuaria.

Cada documento contiene información sobre los síntomas seleccionados, intensidad de los dolores, alimentación, actividades físicas, emociones, nivel de estrés y sueño.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "userId": "ObjectId",
  "fecha": "2026-11-26T00:00:00.000Z",
  "nivelSangrado": "leve",
  "dolores": [
    {
      "sintomaId": "dolor-pelvico",
      "intensidad": 5
    }
  ],
  "sintomas": ["dolor-pelvico"],
  "comidas": [],
  "actividadesFisicas": [],
  "emociones": [],
  "nivelEstres": 3,
  "suenoBloques": [],
  "sueno": {},
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id` y `userId`: ObjectId.
- `fecha`: Date.
- `nivelSangrado`: String con valores permitidos.
- `dolores`: arreglo de objetos con `sintomaId` String e `intensidad` Number.
- `sintomas`: arreglo de String.
- `comidas`: arreglo de elementos relacionados con la alimentación.
- `actividadesFisicas`: arreglo de elementos relacionados con las actividades realizadas.
- `emociones`: arreglo de String.
- `nivelEstres`: Number.
- `suenoBloques`: arreglo de elementos relacionados con el sueño.
- `sueno`: objeto con información del sueño.
- `createdAt` y `updatedAt`: Date.

El modelo utiliza subesquemas para organizar y validar determinados elementos del registro, como los dolores, las comidas y las actividades físicas. También permite almacenar información relacionada con el sueño y las emociones.

El campo `userId` permite asociar cada registro con su respectiva usuaria. Además, se definió un índice compuesto único sobre `userId` y `fecha`, evitando que una misma usuaria tenga más de un registro de síntomas para el mismo día.

### 2.4. Colección symptoms

Contiene el catálogo de síntomas que pueden seleccionarse y asociarse a los registros de las usuarias.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "id": "dolor-pelvico",
  "nombre": "Dolor pélvico",
  "categoriaId": "dolor",
  "activo": true,
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id`: ObjectId.
- `id`: String, único.
- `nombre`: String.
- `categoriaId`: String.
- `activo`: Boolean.
- `createdAt` y `updatedAt`: Date.

El campo `categoriaId` permite identificar a qué categoría pertenece cada síntoma, mientras que `activo` permite controlar si se encuentra disponible para su selección.

Los identificadores propios de los síntomas también permiten asociarlos con los dolores registrados en `symptomrecords`.

### 2.5. Colección symptomcategories

Almacena las categorías que permiten organizar el catálogo de síntomas.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "id": "dolor",
  "titulo": "Dolor",
  "icono": "heart",
  "afinidad": ["Endometriosis", "Adenomiosis"],
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id`: ObjectId.
- `id`: String, único.
- `titulo`: String.
- `icono`: String.
- `afinidad`: arreglo de String.
- `createdAt` y `updatedAt`: Date.

El campo `afinidad` permite asociar una categoría con uno o más diagnósticos contemplados por la aplicación.

### 2.6. Colección catalogitems

Contiene los elementos del catálogo utilizados para registrar alimentos y actividades físicas en Kuyén.

Esta colección permite mantener opciones organizadas y clasificadas para que las usuarias puedan seleccionarlas al completar sus registros.

Ejemplo de documento:

```json
{
  "_id": "ObjectId",
  "tipo": "comida",
  "nombre": "Ejemplo de alimento",
  "etiqueta": "Ejemplo",
  "categoria": "Alimento",
  "polaridad": "neutral",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

**Tipos de datos principales:**

- `_id`: ObjectId.
- `tipo`: String, identifica el tipo de elemento.
- `nombre`: String.
- `etiqueta`: String.
- `categoria`: String.
- `polaridad`: String.
- `createdAt` y `updatedAt`: Date.

Se utiliza un índice compuesto único sobre `tipo` y `nombre`, evitando duplicar elementos con el mismo nombre dentro de un mismo tipo de catálogo.

Esta colección permite centralizar las opciones disponibles para la alimentación y las actividades físicas, facilitando su consulta y organización.

## 3. Relaciones y decisiones de modelado

Para organizar la información de Kuyén se utilizaron documentos embebidos y referencias entre colecciones. Esta decisión considera la independencia de cada entidad y la manera en que la aplicación necesita consultar los datos.

### 3.1. Documentos embebidos

En las colecciones `diaryrecords` y `symptomrecords` se utilizan arreglos y objetos embebidos para agrupar información que pertenece a un mismo registro.

En `diaryrecords`, los medicamentos y las notas se almacenan como parte del documento correspondiente a una jornada.

En `symptomrecords`, los dolores se representan mediante objetos que contienen el identificador del síntoma y su intensidad. También se utilizan arreglos para almacenar comidas, actividades físicas, emociones y bloques de sueño.

Esta decisión permite mantener agrupada la información relacionada con cada fecha, facilitando su recuperación y actualización.

### 3.2. Referencias entre colecciones

Las principales relaciones entre las colecciones se mantienen mediante identificadores almacenados en los documentos.

**Relación entre users y diaryrecords**

Cada documento de `diaryrecords` contiene el campo `userId`, que identifica a la usuaria correspondiente en la colección `users`.

Una usuaria puede tener múltiples registros del diario, mientras que cada registro pertenece a una sola usuaria.

**Relación entre users y symptomrecords**

De manera similar, cada documento de `symptomrecords` contiene el campo `userId`, que permite asociarlo con la usuaria correspondiente en `users`.

Esto permite mantener separados los registros del diario y los registros de síntomas, sin perder su relación con la misma usuaria.

**Relación entre symptomcategories y symptoms**

Cada documento de `symptoms` contiene el campo `categoriaId`, que permite identificar la categoría correspondiente mediante el campo `id` de `symptomcategories`.

Por ejemplo, un síntoma con `categoriaId: "dolor"` pertenece a la categoría cuyo identificador es `"dolor"`.

**Relación entre symptoms y symptomrecords**

Dentro del arreglo `dolores` de `symptomrecords`, el campo `sintomaId` permite identificar el síntoma correspondiente mediante su campo `id` en la colección `symptoms`.

De esta manera, los registros pueden almacenar la intensidad de cada dolor utilizando identificadores estables, en lugar de depender exclusivamente del nombre visible del síntoma.

**Relación funcional con catalogitems**

La colección `catalogitems` proporciona las opciones de alimentos y actividades físicas que pueden seleccionarse en la aplicación.

Los registros almacenan los elementos seleccionados dentro de sus propios documentos, manteniendo la información correspondiente a cada jornada.

### 3.3. Diagrama de relaciones

El siguiente diagrama representa las relaciones principales entre las colecciones de Kuyén:

```mermaid
erDiagram
    USERS ||--o{ DIARYRECORDS : "tiene"
    USERS ||--o{ SYMPTOMRECORDS : "tiene"
    SYMPTOMCATEGORIES ||--o{ SYMPTOMS : "organiza"
    SYMPTOMS ||--o{ SYMPTOMRECORDS : "se registra en"

    USERS {
        ObjectId _id
        String nombre
        String correo
    }

    DIARYRECORDS {
        ObjectId _id
        ObjectId userId
        Date fecha
        Boolean estaMenstruando
        Array medicamentos
        String notas
    }

    SYMPTOMRECORDS {
        ObjectId _id
        ObjectId userId
        Date fecha
        String nivelSangrado
        Array dolores
        Array sintomas
        Array comidas
        Array actividadesFisicas
    }

    SYMPTOMCATEGORIES {
        ObjectId _id
        String id
        String titulo
    }

    SYMPTOMS {
        ObjectId _id
        String id
        String nombre
        String categoriaId
    }

    CATALOGITEMS {
        ObjectId _id
        String tipo
        String nombre
        String etiqueta
    }
```

La colección `catalogitems` se representa como catálogo independiente, ya que proporciona opciones para los registros, pero los elementos seleccionados se almacenan dentro de los documentos correspondientes.

MongoDB no utiliza claves foráneas como una base de datos relacional. Por lo tanto, las relaciones se mantienen mediante los identificadores almacenados en los documentos y pueden consultarse utilizando operaciones como `$lookup` cuando es necesario.

## 7. Uso de inteligencia artificial

Durante el desarrollo de la base de datos de Kuyén se utilizó ChatGPT como herramienta de apoyo para resolver dudas técnicas, analizar alternativas de implementación y comprender distintos conceptos relacionados con MongoDB y Mongoose.

La herramienta se utilizó principalmente para:

- Analizar la estructura de documentos y decidir cuándo utilizar documentos embebidos o referencias entre colecciones.
- Revisar la definición de esquemas y validaciones mediante Mongoose.
- Comprender e implementar operaciones CRUD.
- Desarrollar consultas de agregación utilizando etapas como `$lookup`, `$unwind`, `$group` y `$project`.
- Definir índices y analizar su funcionamiento mediante `explain("executionStats")`.
- Identificar errores durante la ejecución de scripts y corregirlos.
- Organizar la documentación técnica y las instrucciones de ejecución.

### 7.1. Revisión y validación de las sugerencias

Las respuestas generadas por inteligencia artificial se utilizaron como orientación y no se incorporaron automáticamente al proyecto.

Cada propuesta fue revisada y adaptada de acuerdo con los requerimientos de Kuyén y la estructura real de la aplicación.

La implementación se comprobó mediante:

- Ejecución de los scripts de inicialización de datos.
- Pruebas de operaciones CRUD.
- Verificación de consultas de agregación.
- Pruebas de validación de documentos.
- Comparación de consultas con y sin índices.
- Comprobación de las respuestas de los endpoints del backend.

Las decisiones finales de diseño e implementación fueron revisadas durante el desarrollo del proyecto, considerando su funcionamiento y los requerimientos establecidos.

### 7.2. Ejemplos de prompts utilizados

Los siguientes son ejemplos representativos de las consultas realizadas durante el desarrollo de Kuyén. Fueron reconstruidos a partir del proceso de trabajo y no corresponden necesariamente a transcripciones textuales.

**1. Rubrica del profesor**

> holaaa, necesito que me ayudes con la base de datos de kuyén, te voy a adjuntar la rubrica del profesor para que veamos que tenemos que hacer y como podemos cumplir con todo lo que pide. quiero que avancemos de a poquito pq hay varias cosas que no entiendo mucho todavía muejeje

**2. Explicación de Kuyén**

> antes de empezar te quiero explicar bien de que se trata kuyén y como funciona la aplicacion, pq necesito que entiendas la idea. tenemos varias pantallas, una es para el registro de las usuarias y otra para los diarios, donde pueden ir anotando sus sintomas y otras cosas, te paso el figma pa q puedas revisarlo c:

**3. Pruebas de Kuyén**

> yaaa continuemos con las pruebas de kuyén te voy a mostrar lo que hice y lo que me aparece en la terminal pq no se si esta todo bien. me salio un warning cuando ejecute el script y no entiendo muy bien que significa, podemos revisarlo y despues seguimos con lo que falta? :c

**4. Estadisticas de sintomas**

> mira existe una matriz de correlación que te adjunte en el figma, acontece q la base de datos debe alimentar esa matriz y esa información la recibiremos de registrar mi día, o de mi diario en el caso de si estas menstruando o not, así que igual debe responder a la parte matemática de alguna u otra forma :D

**5. Funcionalidad**

> PORRRRR FINNNN FUNCIONAAAAAAA se conecto mongoDB, el problemita era el tema de la IP habia registrada otra, por el wifi puede ser :D
## 8. Evidencia de las colecciones en MongoDB Atlas

### 8.1. Colección catalogitems

![Colección catalogitems](imagen/catalogitems.png)

### 8.2. Colección diaryrecords

![Colección diaryrecords](imagen/diaryrecords.png)

### 8.3. Colección symptomcategories

![Colección symptomcategories](imagen/symptomcategories.png)

### 8.4. Colección symptomrecords

![Colección symptomrecords](imagen/symptomrecords.png)

### 8.5. Colección symptoms

![Colección symptoms](imagen/symptoms.png)

### 8.6. Colección users

![Colección users](imagen/users.png)
