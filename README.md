# Kuyén 🌙
**Aplicación móvil de seguimiento clínico, reconocimiento de patrones y bienestar para personas con endometriosis, adenomiosis y SOMP.**

- **Asignatura:** Tecnologías Web y Móviles (6º semestre) — Ingeniería Civil en Informática, Universidad de Los Lagos
- **Avance:** Avance N°2 — Integración con Base de Datos NoSQL y Funcionalidad Nativa
- **API Desplegada (Render):** `https://kuyen.onrender.com`
- **Bitácora del Avance N°2:** [`docs/bitacora.md`](docs/bitacora.md)

---

## 1. Descripción del Proyecto

**Kuyén** permite a personas que viven con **endometriosis**, **adenomiosis** o **síndrome de ovario multifolicular/poliquístico (SOMP)** llevar un registro diario estructurado de su salud física, menstrual y emocional, detectar correlaciones estadísticas tras acumular al menos **14 días de registro**, y exportar un **reporte médico en PDF** listo para compartir en consulta clínica.

> **Descargo clínico:** Kuyén es una herramienta de registro personal y apoyo al autoconocimiento; no sustituye el diagnóstico, criterio ni tratamiento de un profesional de la salud.

---

## 2. Arquitectura del Avance N°2

El sistema utiliza una arquitectura cliente-servidor desacoplada con autenticación basada en **JWT (JSON Web Tokens)**:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│             APP MÓVIL (React Native + Expo SDK 58 + TypeScript)         │
│  Pantallas (Home, Mi Diario, Registrar mi Día, Patrones, Mi Perfil)     │
│         │                                                               │
│         ▼                                                               │
│  AuthContext.tsx (AsyncStorage JWT) ──► services/api.ts (fetch REST)    │
└───────────────────────────────────────────────────┼─────────────────────┘
                                                    │ HTTPS (JSON + Bearer JWT)
                                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                API REST PROPIA (Node.js + Express en Render)            │
│  authMiddleware.js ──► Controladores (auth, perfil, sintomas,           │
│                        diario, registro-sintomas, patrones)             │
└───────────────────────────────────────────────────┼─────────────────────┘
                                                    │ Mongoose ODM
                                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     BASE DE DATOS NoSQL (MongoDB Atlas)                 │
│  users · diaryrecords · symptomrecords · catalogitems · symptoms        │
└─────────────────────────────────────────────────────────────────────────┘