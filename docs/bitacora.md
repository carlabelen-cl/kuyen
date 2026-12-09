# Bitácora de IA generativa — Kuyén

Registro del uso de inteligencia artificial generativa durante el desarrollo de **Kuyén**, una aplicación móvil de seguimiento menstrual, síntomas clínicos y bienestar diario (nutrición, sueño, ejercicio) con generación de reportes médicos en PDF.

---

## Índice

1. [Herramientas utilizadas](#1-herramientas-utilizadas)
2. [Contexto del proyecto entregado a la IA](#2-contexto-del-proyecto-entregado-a-la-ia)
3. [Metodología de trabajo con la IA](#3-metodología-de-trabajo-con-la-ia)
4. [Prompts principales](#4-prompts-principales)
5. [Errores y alucinaciones detectados y corregidos](#5-errores-y-alucinaciones-detectados-y-corregidos)
6. [Distribución del trabajo entre la IA y el equipo de desarrollo](#6-distribución-del-trabajo-entre-la-ia-y-el-equipo-de-desarrollo)
7. [Aprendizajes](#7-aprendizajes)
8. [Capturas de pantalla](#8-capturas-de-pantalla)

---

## 1. Herramientas utilizadas

| Herramienta | Uso principal |
|---|---|
| **Google Gemini** (chat) | Asistente principal: depuración de código, conexión frontend–backend, diseño del seed de datos, redacción de README y bitácora. |
| **Figma** | Diseño de referencia de las 12 pantallas. Se utilizó como "fuente de verdad" para corregir a la IA, por ejemplo en la matriz de correlación. |
| **Visual Studio Code** | Edición y verificación manual de todo el código sugerido. |
| **PowerShell / Node.js** | Ejecución de los scripts de `database/` y reinicio del backend para comprobar cada cambio. |

> Todo el código sugerido por la IA fue probado manualmente antes de integrarlo al repositorio.

---

## 2. Contexto del proyecto entregado a la IA

Al inicio de la conversación se entregó contexto del proyecto para que la IA trabajara sobre el estado real del código (el texto original completo se encuentra en el [Prompt 1](#prompt-1--contexto-del-proyecto-y-solicitud-de-revisión-de-errores)). Resumen:

**Stack tecnológico**

- **Frontend:** React Native con Expo (TypeScript), React Navigation (NativeStack + BottomTabs), `expo-print` y `expo-sharing` para el PDF.
- **Backend:** Node.js, Express, MongoDB con Mongoose, autenticación JWT y `bcryptjs`.
- **Modelos:** `User`, `Symptom` (catálogo), `SymptomRecord` (registro clínico diario: sangrado, dolor, síntomas, comidas, actividades) y `DiaryRecord` (bienestar diario: sueño, ánimo, energía, notas).

**Pendientes técnicos**

1. Actualizar los scripts de `database/` (`operacionesCRUD.js`, `estadisticasSintomas.js`, `relacionarRegistrosUsuarios.js`, `pruebaValidacion.js` y `datosPruebaSeed.js`), que aún importaban el modelo antiguo `DailyRecord`.
2. Corregir la navegación hacia `Settings` en `HomeScreen.tsx`.
3. Alinear catálogos y etiquetas: agregar `flujo-alterado` a `sintomasSeed.js` y alinear `ETIQUETAS_DIAGNOSTICO` de `exportarReportePdf.ts` con los valores reales (`Endometriosis`, `Adenomiosis`, `SOMP`).
4. Ajustes de estabilidad: zona horaria en `diaryController.js`, validación de `JWT_SECRET` en `server.js`, eliminación de archivos sin uso (`mockDb.ts`, `PlaceholderScreen.tsx`) y verificación de la codificación UTF-8.

---

## 3. Metodología de trabajo con la IA

Se trabajó **paso a paso**, validando cada bloque antes de avanzar:

1. **Paso 1 — Backend:** validar `JWT_SECRET`, corregir la zona horaria y agregar `flujo-alterado` al seed.
2. **Paso 2 — Frontend:** conectar las pantallas, alinear las etiquetas del PDF y eliminar archivos sin uso.
3. **Paso 3 — Database:** actualizar los scripts a `SymptomRecord` / `DiaryRecord` y crear un seed de 30 días.
4. **Paso 4 — Cierre:** pruebas, eliminación de toda referencia a `DailyRecord`, ruta relativa del `.env`, README y bitácora.

Reglas establecidas para la IA durante la conversación:

- Analizar el contexto y el archivo `.txt` con todo el código antes de responder.
- Entregar **archivos completos** y no fragmentos, para no desordenar el código.
- Explicar qué hace cada parte del código.
- No entregar información innecesaria: un paso a la vez.

---

## 4. Prompts principales

> Los prompts se presentan **tal como fueron enviados a Gemini**, sin correcciones de ortografía ni de redacción. Las capturas correspondientes están reunidas en la [sección 8](#8-capturas-de-pantalla).

### Prompt 1 — Contexto del proyecto y solicitud de revisión de errores

> Contexto del proyecto: Kuyén
> Aplicación móvil de seguimiento menstrual, síntomas clínicos y bienestar diario (nutrición, sueño, ejercicio) con generación de reportes médicos en PDF.
>
> * Stack tecnológico:
> * Frontend: React Native con Expo (TypeScript), React Navigation (NativeStack + BottomTabs), expo-print y expo-sharing para PDF.
> * Backend: Node.js, Express, MongoDB con Mongoose, autenticación JWT y bcryptjs.
> * Base de datos / Modelos actuales: User, Symptom (catálogo), SymptomRecord (registro clínico diario: sangrado, dolor, síntomas, comidas, actividades) y DiaryRecord (registro diario de bienestar: sueño, ánimo, energía, notas).
>
> Estado actual y pendientes técnicos por resolver
>
> 1. Limpieza y actualización de scripts en database/:
>
> * Los archivos en database/queries/ (operacionesCRUD.js, estadisticasSintomas.js, relacionarRegistrosUsuarios.js), database/schema/pruebaValidacion.js y database/seed/datosPruebaSeed.js siguen importando el modelo antiguo DailyRecord (que fue reemplazado por SymptomRecord y DiaryRecord). Hay que actualizarlos para que usen los modelos actuales.
>
> 2. Navegación de Settings en el Frontend:
>
> * En HomeScreen.tsx existe un botón que llama a navigation.navigate('Settings'), pero la ruta Settings aún no está creada ni registrada en types.ts, RootNavigator.tsx o MainTabs.tsx.
>
> 3. Consistencia de catálogos y etiquetas:
>
> * Síntomas: En frontend/src/data/sintomas.ts existe el ID 'flujo-alterado', que falta agregar en database/seed/sintomasSeed.js para que el análisis de patrones en patronesController.js muestre su nombre legible.
> * Diagnósticos en PDF: En frontend/src/utils/exportarReportePdf.ts, el mapa ETIQUETAS_DIAGNOSTICO tiene claves en minúsculas (endometriosis, sop), mientras que User.js y ClinicalProfileScreen.tsx guardan valores como 'Endometriosis', 'Adenomiosis' y 'SOMP'. Hay que alinear las claves para que se impriman correctamente en el reporte.
>
> 4. Ajustes menores de estabilidad y limpieza:
>
> * Zona horaria: En backend/src/controllers/diaryController.js, esFechaFutura compara fechas usando UTC en vez de la hora local del cliente (lo que puede bloquear registros después de las 21:00 hrs en Chile).
> * Validación de entorno: Verificar process.env.JWT_SECRET al iniciar backend/src/server.js.
> * Archivos sin uso: Eliminar frontend/src/database/mockDb.ts y frontend/src/screens/PlaceholderScreen.tsx (remanentes de la etapa previa a la conexión con MongoDB).
> * Codificación UTF-8: Asegurar que los archivos se guarden en UTF-8 para evitar problemas con tildes y eñes en textos y en el HTML del PDF., tenemos listas casi todas las pantallas el punto es que no todas se relacionan bien por lo visto, el punto es que ahora revises dónde están los errores porfavor para dejar conectado todo el frontend con backend y luego crear seeds en database despues

**Objetivo:** que la IA revisara la conexión entre frontend y backend a partir del contexto del proyecto.

### Prompt 2 — Confusión con la pantalla "Settings"

> primero, no sé que es settingscreen, segundo, home screen no debe navegar hacia mi perfil por eso está en la parte de abajo, los códigos que me acabas de dar ya lo actualicé, y el boton de engranaje quizá lo estas confundiendo con el engranaje que aparece predeterminado por expo, por que la configuración se ve en "mi perfil"

**Objetivo:** corregir una suposición errónea de la IA (ver [error 1](#error-1--pantalla-settings-inexistente)).

### Prompt 3 — Plan de trabajo ordenado

> 2. Plan de trabajo ordenado (sin romper nada)
>
> Vamos paso a paso, verificando cada bloque antes de pasar al siguiente:
>
> 1. Paso 1 — Backend (server.js + diaryController.js + sintomasSeed.js):
>
> * Validar JWT_SECRET al iniciar server.js.
> * Corregir zona horaria Chile en diaryController.js para que no bloquee registros después de las 21:00 hrs.
> * Agregar 'flujo-alterado' a database/seed/sintomasSeed.js y correr el seed.
>
> 2. Paso 2 — Frontend limpio y conectado (Settings / ProfileScreen + HomeScreen + exportarReportePdf.ts + borrar archivos sin uso):
>
> * Decidir si el engranaje de HomeScreen.tsx navega a la pestaña 'Mi perfil' (donde mostramos y editamos diagnósticos, etapa y síntomas) o creamos una pantalla SettingsScreen.tsx dedicada.
> * Alinear ETIQUETAS_DIAGNOSTICO en exportarReportePdf.ts con 'Endometriosis', 'Adenomiosis' y 'SOMP'.
> * Eliminar mockDb.ts y PlaceholderScreen.tsx.
>
> 3. Paso 3 — Actualizar database/ y crear el Seed de 30 días:
>
> * Actualizar operacionesCRUD.js, estadisticasSintomas.js, relacionarRegistrosUsuarios.js y pruebaValidacion.js a SymptomRecord y DiaryRecord.
> * Crear el seed de 30 días de registros realistas (SymptomRecord + DiaryRecord) para una usuaria demo con adenomiosis/endometriosis y verificar que Patrones, la matriz del Home y el PDF médico se generen completos.

**Objetivo:** ordenar el trabajo para evitar cambios que rompieran el proyecto.

### Prompt 4 — Reclamo por ignorar el contexto y el archivo con el código

> por que me estas diciendo de un nuevo chat? el anterior te lo deje de contexto pero por algo te pase todo de nuevo para poder trabajar por ahora tenemos listo el paso 1, ahora como te digo no debería existir una setting screen, si eso está en mi perfil, porfavor, no me vuelvas a escribir cosas sin sentido sin antes analizar el contexto, siempre analiza el contexto en todos los chats y luego responde, ademas, te recalque que sea paso por paso así no estás dando información innecesaria,,,, pero ese es otro problema, te pase el archivo TXT con todos todos los codigos, tu mismo lo analizaste, porque sino voy a tener que estar todo el rato copiando y pegando codigo, analiza el archivo porfavor

**Objetivo:** forzar a la IA a usar el archivo `.txt` con todo el código (ver [error 2](#error-2--pérdida-de-contexto-y-respuestas-sin-analizar-el-archivo)).

### Prompt 5 — Revisión manual antes de continuar

> yap, primero reviso mjr si q toda la app esté funcionando de forma adecuada, una vez te dé el visto bueno, pasamos a ello

**Objetivo:** verificar el funcionamiento de la app antes de avanzar al siguiente paso.

### Prompt 6 — Inconsistencia entre Patrones y la matriz del Home

> yap, funciona bien la parte de patrones, dice 1/14 días c:, la que parece no estar funcionando del todo bien es la de home con la matriz de correlación por que dice 0/14 días yyy, que debajo de Hola, Carla iba un texto que decía, Un día a la vez, contigo.

**Objetivo:** detectar y corregir inconsistencias entre el Home y Patrones (ver [error 6](#error-6--inconsistencia-014-vs-114-en-home-y-patrones)).

### Prompt 7 — Confirmación de la corrección y consulta previa al seed

> hora si aparecen ambas cosas, la matriz de correlación dice 1/14 y patrones 1/14 :3 muy felizz jejejeje, hay algún error o algo que debamos revisar antes de pasar a crear un seed.py con una usuaria que ya haya registrado 30 días :D

**Objetivo:** confirmar la corrección y consultar si quedaban errores pendientes antes de crear el seed de 30 días.

### Prompt 8 — Limpieza de `DailyRecord` y mensaje al exportar PDF

> si hagamos eso de database de eliminar toda referencia a dailyrecord yyy también esto mira, antes de subir los cambios, porque los dos archivos ya los borré :D le di a exportar pdf y abajo sale ese mensaje, y la idea es que diga algo como, Lo sentimos aún no podemos exportar un PDF porque no existen patrones :( o bien que no aparezca si es que aún no hay patrones c:

**Objetivo:** limpiar el modelo antiguo y mejorar la experiencia de usuario al exportar el PDF sin datos (ver [error 8](#error-8--mensaje-inadecuado-al-exportar-pdf-sin-patrones)).

### Prompt 9 — Resultado de la prueba del script

> mucho dsp: no por eso lo digo, esa parte del archivo menos la he subido, hice lo del node en powershell, luego reinicie el backend y el frontend y pues bueno no funciono

**Objetivo:** informar que el script se ejecutó en PowerShell y que, tras reiniciar backend y frontend, el problema persistía.

### Prompt 10 — Seed de 30 días e inicio de sesión

> ah con razón no podía iniciar sesión, arreglemos eso en el datosPrueba30DiasSeed

**Objetivo:** corregir el seed de la usuaria demo para poder iniciar sesión con ella (ver [error 7](#error-7--seed-de-la-usuaria-demo-sin-inicio-de-sesión-funcional)).

### Prompt 11 — Matriz de correlación distinta al diseño de Figma

> Bien, bien, bien, funciona, pero hoy tenemos un problema, un problema feo porque esta no es la matriz de correlación que en mi cabeza estaba. De hecho, no se parece en nada. Mira, en la parte de vamos al Figma de hecho. En la parte de posibles gatillantes, nosotros acá en la correlación estamos buscando gatillantes y en porcentaje. Por ejemplo, en esta parte de acá lo que se explica y se ve en el figma es que dice, por ejemplo, comidas al 68% dolor. Eso quiere decir que las comidas que yo estoy comiendo me están provocando dolor en un 68%. Quizás si me sale un 14% por ejemplo, es que no me están provocando dolor, estoy comiendo bien. Y dice que me está provocando un 24% de ansiedad, entonces eso es bueno. Abajo dice estrés y se asocia con un 72% de dolor. O sea, normalmente el estrés siempre va a salir alto, sería raro que diga estrés y el dolor sea bajo. Y también provoca 84% de ansiedad. ¿Qué quiere decir esto? Que en realidad en las veces que he tenido ansiedad, un 84% de veces se relaciona con el estrés. Y lo mismo dormir poco. Entonces la idea es que se relacione por color y por porcentaje. Por ejemplo, en el caso de que salga un porcentaje de un 15%, que en este caso la matriz trae comida, estrés, dormir poco y está arriba dolor y ansiedad. O sea, en la columna son dolor y ansiedad y las filas son comidas, estrés y dormir poco. A esto se le puede agregar más columnas o se le puede agregar más filas. Pero la idea es que salga en porcentaje y en colores. Por ejemplo, que un 15% sea parte de mi paleta de colores de color clarito, ya el 50% sea como eh un color más oscurito y ya el 80 o para arriba o arriba del 70 un color bien oscuro. A eso me refería yo con la matriz de correlación, que se exprese en porcentajes, no en porque ahora estamos ahí dice factor ánimo emoción y dice dolor sensible, que me no me dice nada. Sueño menos de 6,5 horas, dolor alto. O sea, la matriz de correlación está mal hecha en alguna de las partes y podemos averiguarlo bien ejecutando algún el código para que analices en qué parte es donde está el error o si es la semilla o qué es lo que está sucediendo, pero esa no es la matriz de correlación que yo necesito. De hecho, te voy a mandar el pantallazo para que entiendas a lo que me estoy refiriendo y te voy a mandar el pantallazo de ambas cosas, de lo que tenemos y de lo que se espera.

**Objetivo:** corregir el cálculo y la visualización de la matriz de correlación según el diseño aprobado (ver [error 4](#error-4--matriz-de-correlación-mal-interpretada)).

### Prompt 12 — Guiones en términos y condiciones

> Quedó súper bien lo del acepto términos y condiciones, pero hay una cuestión rara que en la privacidad de uso anonimizado en estudios médicos al lado de junto hay dos guiones y después de desvinculados de tu identidad también hay dos guiones. Creo que lo que trataste de hacer fue como destacar algo, pero no no funcionó. Me gustaría quitar esos guiones.

**Objetivo:** eliminar símbolos de formato mal interpretados en la interfaz (ver [error 5](#error-5--guiones-dobles-en-términos-y-condiciones)).

### Prompt 13 — Revisión de la rúbrica

> Antes de continuar, revisemos qué es lo que ya tenemos cubierto de la rúbrica y qué es lo que nos vendría faltando, porque esto tengo que presentarlo mañana. Veamos qué es lo que tenemos y qué es lo que no tenemos.

**Objetivo:** detectar brechas respecto a los criterios de evaluación.

### Prompt 14 — Pruebas, bitácora y README

> Creo que antes de redactar, bueno, primero quiero entender si mi o sea, según yo mi proyecto ya está terminado en realidad. Ah, no sé, o sea, faltarían hacer pruebas. No sé qué tipo otro tipo de pruebas podría hacer, quizás alguna en el inicio de sesión o en el registro en particular. Y de ahí podríamos hacer lo mismo que habíamos hecho la vez pasada de que puedas revisar el código, generar un archivo de código de texto, porque también tengo la bitácora, está en los documentos. Te puedo pasar si quieres, ahora te paso la estructura, el markdown de la estructura. Así que te paso eso, revisamos eso, hacemos la bitácora y actualizamos el README porque ahora ya tengo este ya tengo README y tengo bitácora. Y ahí vemos también qué fotos pide específicamente. Y tenemos que revisar que el código idealmente cumpla todo, o sea, no puede estar, por ejemplo, no puede estar alimentándose algo de datos estáticos, tiene que venir todo el backend. No pueden existir algo como un mock o datos locales. No, tiene que venir todo del backend, todo de MongoDB. Así que todas las cosas tienen que estar sumamente ordenadas, todo bien especificado. Tiene que cumplir con todo, así que por eso revisemos el código, revisemos lo que tenemos en la bitácora, revisemos lo que tenemos en el README, revisemos la aplicación completa y de ahí hacemos eso.

**Objetivo:** cierre del proyecto con pruebas, README y bitácora consistentes con el código, sin mocks ni datos locales.

### Prompt 15 — Limpieza final: `DailyRecord` y ruta del `.env`

> dejar todo listo porque los visuales según yo funcionan ya bien y las funcionalidades también están todas bien, así que tendríamos que eliminar toda referencia a Daily Record, también lo de la ruta relativa del .env en los scripts de database porque si no ahí sí que puedo flaquear, y este la limpieza final en el README y en la bitácora. Eso tendríamos que hacer, o sea, y en ese orden, tal como lo presentaste, vamos parte por parte. Lo último que hacemos es la actualización del README y la actualización del frontend, o sea, de la bitácora, perdón.

**Objetivo:** dejar los scripts de `database/` ejecutables desde cualquier ubicación y sin código obsoleto (ver [error 9](#error-9--rutas-relativas-del-env-en-scripts-de-database)).

### Prompt 16 — Reclamo por respuestas contradictorias

> Por favor, concéntrate. Lo que estábamos viendo era lo de lo que me dices del script antiguo. De hecho, te recalco lo que me dijiste acá arriba, que era de que primero daily records ausente en backend src models. ¿Puedes revisar bien las cosas? Porque me estás confundiendo muchísimo. Daily records no debería existir ninguna referencia porque ya es totalmente eh ya no no existe esa esa esa en el en el en el MongoDB. Y lo de datos de prueba catálogo sitecinto más site, pues si tú me pasaste esos códigos, o sea, lo lógico es que no te estés, tú tú me los diste. Y luego que me dices de que prueba validación y datos prueba site no deberían. Por favor, revísalo. Haz las cosas a conciencia. Revisa el chat.

**Objetivo:** corregir contradicciones de la IA sobre qué archivos existían (ver [error 3](#error-3--contradicciones-sobre-dailyrecord-y-archivos-de-database)).

### Prompt 17 — README completo y variable de entorno de la API

> Pásame el markdown del README completo, no me lo pases por partes, pásamelo completo. Y después me dices cómo es eso de verificar que la API URL lea lo de process.env.EXPO_PUBLIC_. ¿Cómo verifico eso? Primero pásame el markdown completo de todo lo que me pasaste. Déjalo todo junto, solo en una sola cosa, porque el README es en formato markdown. Pásame el markdown completo.

**Objetivo:** obtener el README en un solo bloque y verificar que la URL de la API se lea desde la variable de entorno `EXPO_PUBLIC_` (ver [error 12](#error-12--respuestas-entregadas-en-fragmentos)).

---

## 5. Errores y alucinaciones detectados y corregidos

### Error 1 — Pantalla "Settings" inexistente

- **Qué hizo la IA:** asumió que existía una ruta `Settings` y propuso crear una `SettingsScreen.tsx` dedicada, registrándola en `types.ts`, `RootNavigator.tsx` y `MainTabs.tsx`.
- **Por qué estaba mal:** en el diseño de Figma la configuración vive dentro de la pestaña **Mi perfil**. El engranaje que la IA interpretó correspondía al ícono por defecto de Expo, no a una pantalla del diseño.
- **Corrección:** se eliminó la referencia a `Settings` y se mantuvo la configuración dentro de "Mi perfil". Se verificó que `HomeScreen` no navega a esa ruta.

### Error 2 — Pérdida de contexto y respuestas sin analizar el archivo

- **Qué hizo la IA:** sugirió abrir un chat nuevo y respondió sin revisar el archivo `.txt` con todo el código que ya había recibido.
- **Corrección:** se exigió a la IA analizar el contexto y el archivo completo antes de cada respuesta, y trabajar paso a paso. Desde entonces las respuestas se basaron en el código real.

### Error 3 — Contradicciones sobre `DailyRecord` y archivos de `database/`

- **Qué hizo la IA:** indicó que `DailyRecord` estaba ausente en `backend/src/models` y luego afirmó que `pruebaValidacion` y `datosPrueba` "no deberían existir", siendo que ella misma había entregado esos códigos.
- **Corrección:** se revisó el historial y el código real. Se eliminaron todas las referencias a `DailyRecord` y los scripts quedaron usando `SymptomRecord` y `DiaryRecord`. Se verificó con una búsqueda en el proyecto que no quedara ninguna referencia.

### Error 4 — Matriz de correlación mal interpretada

- **Qué hizo la IA:** implementó una matriz con factores cualitativos y frases como "Sueño menos de 6,5 horas, dolor alto" o "Factor ánimo/emoción: dolor sensible".
- **Por qué estaba mal:** el diseño de Figma define una matriz **de gatillantes en porcentajes** (filas: comidas, estrés, dormir poco; columnas: dolor, ansiedad), con intensidad de color proporcional al porcentaje (≈15% claro, ≈50% medio, >70% oscuro).
- **Corrección:** se comparó la captura de Figma con la pantalla real y se indicó el comportamiento esperado, solicitando revisar si el problema estaba en el cálculo, en la semilla de datos o en la visualización.

### Error 5 — Guiones dobles en términos y condiciones

- **Qué hizo la IA:** insertó `--` alrededor de ciertas frases del texto de privacidad (probablemente con la intención de resaltarlas), pero se mostraron literalmente en la pantalla.
- **Corrección:** se eliminaron los guiones del texto de la pantalla.

### Error 6 — Inconsistencia 0/14 vs 1/14 en Home y Patrones

- **Qué ocurría:** Patrones mostraba "1/14 días" mientras que la matriz del Home mostraba "0/14 días", y el texto "Un día a la vez, contigo" no aparecía bajo el saludo.
- **Corrección:** se corrigió la lógica del Home para que usara la misma fuente de datos que Patrones. Tras reiniciar el backend y el frontend, ambos mostraron 1/14 y el texto reapareció.

### Error 7 — Seed de la usuaria demo sin inicio de sesión funcional

- **Qué ocurría:** al ejecutar el seed de 30 días no era posible iniciar sesión con la usuaria demo.
- **Corrección:** se ajustó `datosPrueba30DiasSeed` para que la usuaria se creara con credenciales válidas (contraseña hasheada con `bcryptjs`) y se verificó el inicio de sesión desde la app.

### Error 8 — Mensaje inadecuado al exportar PDF sin patrones

- **Qué ocurría:** al exportar el PDF sin patrones suficientes aparecía un mensaje de error poco claro.
- **Corrección:** se definió un mensaje amigable ("aún no podemos exportar un PDF porque no existen patrones") o bien ocultar el botón mientras no existan patrones.

### Error 9 — Rutas relativas del `.env` en scripts de `database/`

- **Qué ocurría:** los scripts dependían de la carpeta desde la que se ejecutaban para encontrar el `.env`.
- **Corrección:** se cambió a una ruta basada en la ubicación del propio archivo, de modo que los scripts funcionan sin importar el directorio actual.

### Error 10 — Etiquetas de diagnóstico y catálogo desalineados

- **Qué ocurría:** `ETIQUETAS_DIAGNOSTICO` tenía claves en minúsculas (`endometriosis`, `sop`) mientras que la app guardaba `Endometriosis`, `Adenomiosis` y `SOMP`; además, `flujo-alterado` no estaba en el seed de síntomas.
- **Corrección:** se alinearon las claves del mapa con los valores reales y se agregó `flujo-alterado` a `sintomasSeed.js`.

### Error 11 — Zona horaria

- **Qué ocurría:** `esFechaFutura` comparaba fechas en UTC, lo que podía bloquear registros después de las 21:00 hrs en Chile.
- **Corrección:** se cambió la comparación a la fecha local del cliente.

### Error 12 — Respuestas entregadas en fragmentos

- **Qué ocurría:** la IA entregaba el README y el código por partes o como fragmentos sueltos, lo que desordenaba los archivos.
- **Corrección:** se estableció la regla de recibir **siempre el archivo completo** para reemplazar, con una explicación de qué hace cada sección.


---

## 6. Distribución del trabajo entre la IA y el equipo de desarrollo

| Tarea | IA (Gemini) | Equipo de desarrollo |
|---|---|---|
| Diseño de pantallas | — | Diseño completo en Figma |
| Estructura y modelos | Sugerencias de modelos Mongoose | Definición de requisitos y validación |
| Código de backend y frontend | Propuestas y correcciones | Revisión, pruebas manuales e integración |
| Seed de 30 días | Generación del script | Verificación en la app (Patrones, Home y PDF) |
| Matriz de correlación | Primera implementación | Detección del incumplimiento del diseño y corrección con capturas de Figma |
| Documentación | Borradores de README y bitácora | Revisión final y ajustes |

---

## 7. Aprendizajes

- La IA **no sustituye la validación**: cada propuesta se probó ejecutando el backend y la app.
- Entregar **contexto completo** (código en `.txt`, diseño en Figma, rúbrica) reduce las alucinaciones.
- Comparar el resultado con el **diseño de referencia** fue la forma más eficaz de detectar errores de interpretación.
- Trabajar **paso a paso** y exigir **archivos completos** evitó romper el proyecto.

---

## 8. Capturas de pantalla

Las capturas se encuentran en la carpeta `img/` del repositorio.

![Captura 1](image/pantallazo1.png)

![Captura 2](image/pantallazo2.png)

![Captura 3](image/pantallazo3.png)

![Captura 4](image/pantallazo4.png)

![Captura 5](image/pantallazo5.png)

![Captura 6](image/pantallazo6.png)

![Captura 7](image/pantallazo7.png)

![Captura 8](image/pantallazo8.png)

![Captura 9](image/pantallazo9.png)

![Captura 10](image/pantallazo10.png)

![Captura 11](image/pantallazo11.png)

![Captura 12](image/pantallazo12.png)

![Captura 13](image/pantallazo13.png)

![Captura 14](image/pantallazo14.png)