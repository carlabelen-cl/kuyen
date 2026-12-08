const DiaryRecord = require('../models/DiaryRecord');
const SymptomRecord = require('../models/SymptomRecord');
const Symptom = require('../models/Symptom');
const User = require('../models/User');

const MINIMO_DIAS_PATRONES = 14;

const EMOCIONES_BIENESTAR = new Set([
  'calma',
  'feliz',
  'motivada',
  'tranquila',
  'alegre',
  'agradecida',
]);

const EMOCIONES_CARGA = new Set([
  'ansiosa',
  'ansiedad',
  'irritable',
  'irritabilidad',
  'triste',
  'tristeza',
  'abrumada',
  'sensible',
  'agotada',
  'niebla mental',
  'estresada',
  'estrés',
  'agobio',
]);

const SENSACIONES_NEGATIVAS = new Set([
  'hinchazón',
  'hinchazon',
  'hinchazón abdominal',
  'pesadez',
  'acidez',
  'acidez o reflujo',
  'reflujo',
  'náuseas',
  'nauseas',
  'dolor',
  'dolor abdominal',
  'cólicos',
  'colicos',
  'gases',
  'fatiga',
  'cansancio',
  'malestar',
  'diarrea',
  'estreñimiento',
  'estrenimiento',
  'bochorno',
  'bochornos',
  'mareos',
]);

const SENSACIONES_POSITIVAS = new Set([
  'energía',
  'energia',
  'con energía',
  'ligera',
  'digestión ligera',
  'digestion ligera',
  'bien',
  'satisfecha',
  'saciada',
  'confort',
  'alivio',
  'activa',
  'sin molestias',
]);

const toISODate = (d) => new Date(d).toISOString().slice(0, 10);

exports.obtenerPatrones = async (req, res) => {
  try {
    const userId = req.usuarioId;
    const diasVentana = Math.min(90, Math.max(14, Number(req.query.dias) || 30));

    // Margen de 1 día hacia atrás en UTC para no perder registros por zona horaria Chile (-03:00)
    const hoy = new Date();
    const desde = new Date(hoy);
    desde.setUTCDate(desde.getUTCDate() - (diasVentana + 1));
    desde.setUTCHours(0, 0, 0, 0);

    const [usuaria, registrosSintomas, registrosDiario, catalogoSintomas] = await Promise.all([
      User.findById(userId).select('nombre edad perfilClinico').lean(),
      SymptomRecord.find({
        $or: [{ userId }, { usuariaId: userId }],
        fecha: { $gte: desde },
      })
        .sort({ fecha: 1 })
        .lean(),
      DiaryRecord.find({
        $or: [{ userId }, { usuariaId: userId }],
        fecha: { $gte: desde },
      })
        .sort({ fecha: 1 })
        .lean(),
      Symptom.find({}).lean(),
    ]);

    const mapaSintomas = {};
    catalogoSintomas.forEach((s) => {
      mapaSintomas[s.id] = s.nombre;
    });

    // Unificar días únicos entre SymptomRecord y DiaryRecord
    const diasMap = new Map();

    registrosSintomas.forEach((reg) => {
      const clave = toISODate(reg.fecha);
      diasMap.set(clave, {
        fecha: clave,
        nivelSangrado: reg.nivelSangrado || 'ninguno',
        dolores: reg.dolores || [],
        sintomas: reg.sintomas || [],
        comidas: reg.comidas || [],
        actividadesFisicas: reg.actividadesFisicas || [],
        sueno: reg.sueno || { horas: null, calidad: 'sin-registro' },
        emociones: reg.emociones || [],
        nivelEstres: reg.nivelEstres ?? null,
        estaMenstruando: Boolean(reg.nivelSangrado && reg.nivelSangrado !== 'ninguno'),
        medicamentos: [],
        notas: [],
      });
    });

    registrosDiario.forEach((reg) => {
      const clave = toISODate(reg.fecha);
      const existente = diasMap.get(clave) || {
        fecha: clave,
        nivelSangrado: reg.estaMenstruando ? 'leve' : 'ninguno',
        dolores: [],
        sintomas: [],
        comidas: [],
        actividadesFisicas: [],
        sueno: { horas: null, calidad: 'sin-registro' },
        emociones: [],
        nivelEstres: null,
        estaMenstruando: false,
        medicamentos: [],
        notas: [],
      };

      if (reg.estaMenstruando) {
        existente.estaMenstruando = true;
        if (existente.nivelSangrado === 'ninguno') {
          existente.nivelSangrado = 'leve';
        }
      }
      existente.medicamentos = reg.medicamentos || [];
      existente.notas =
        reg.notasLista && reg.notasLista.length > 0
          ? reg.notasLista.map((n) => n.texto)
          : reg.notas
          ? [reg.notas]
          : [];

      diasMap.set(clave, existente);
    });

    const diasOrdenados = Array.from(diasMap.values()).sort((a, b) =>
      a.fecha.localeCompare(b.fecha)
    );
    const totalDiasRegistrados = diasOrdenados.length;
    const listoParaAnalisis = totalDiasRegistrados >= MINIMO_DIAS_PATRONES;

    const dolorPromedioDia = (d) =>
      d.dolores.length
        ? d.dolores.reduce((acc, x) => acc + x.intensidad, 0) / d.dolores.length
        : 0;

    // 1. Frecuencia de síntomas y dolores
    const conteoSintomas = {};
    const acumuladorDolores = {};

    diasOrdenados.forEach((dia) => {
      const unicosDia = new Set([
        ...(dia.sintomas || []),
        ...(dia.dolores || []).map((d) => d.sintomaId),
      ]);
      unicosDia.forEach((id) => {
        conteoSintomas[id] = (conteoSintomas[id] || 0) + 1;
      });

      (dia.dolores || []).forEach((d) => {
        if (!acumuladorDolores[d.sintomaId]) {
          acumuladorDolores[d.sintomaId] = { suma: 0, count: 0, max: 0 };
        }
        acumuladorDolores[d.sintomaId].suma += d.intensidad;
        acumuladorDolores[d.sintomaId].count += 1;
        acumuladorDolores[d.sintomaId].max = Math.max(
          acumuladorDolores[d.sintomaId].max,
          d.intensidad
        );
      });
    });

    const topSintomas = Object.entries(conteoSintomas)
      .map(([id, diasCount]) => {
        const dolorInfo = acumuladorDolores[id];
        return {
          id,
          nombre: mapaSintomas[id] || id,
          dias: diasCount,
          porcentaje: totalDiasRegistrados
            ? Math.round((diasCount / totalDiasRegistrados) * 100)
            : 0,
          esDolor: Boolean(dolorInfo),
          intensidadPromedio: dolorInfo
            ? Number((dolorInfo.suma / dolorInfo.count).toFixed(1))
            : null,
          intensidadMax: dolorInfo ? dolorInfo.max : null,
        };
      })
      .sort((a, b) => b.dias - a.dias)
      .slice(0, 6);

    // 2. Alimentación vs sensaciones posteriores (desde SymptomRecord.comidas)
    const statsAlimentos = {};
    diasOrdenados.forEach((dia) => {
      (dia.comidas || []).forEach((comida) => {
        const sensaciones = comida.sensacionDespues || [];
        const tuvoMalestar = sensaciones.some((s) =>
          SENSACIONES_NEGATIVAS.has(s.toLowerCase().trim())
        );
        const tuvoBienestar = sensaciones.some((s) =>
          SENSACIONES_POSITIVAS.has(s.toLowerCase().trim())
        );

        (comida.ingredientes || []).forEach((ing) => {
          const clave = String(ing).trim();
          if (!clave) return;
          if (!statsAlimentos[clave]) {
            statsAlimentos[clave] = {
              nombre: clave,
              etiqueta: clave,
              veces: 0,
              conMalestar: 0,
              conBienestar: 0,
              sensacionesNegativas: {},
            };
          }
          statsAlimentos[clave].veces += 1;
          if (tuvoMalestar) {
            statsAlimentos[clave].conMalestar += 1;
            sensaciones.forEach((s) => {
              if (SENSACIONES_NEGATIVAS.has(s.toLowerCase().trim())) {
                statsAlimentos[clave].sensacionesNegativas[s] =
                  (statsAlimentos[clave].sensacionesNegativas[s] || 0) + 1;
              }
            });
          }
          if (tuvoBienestar) {
            statsAlimentos[clave].conBienestar += 1;
          }
        });
      });
    });

    const alimentosConMalestar = Object.values(statsAlimentos)
      .filter((a) => a.veces >= 2 && a.conMalestar > 0)
      .map((a) => ({
        nombre: a.nombre,
        etiqueta: a.etiqueta,
        veces: a.veces,
        conMalestar: a.conMalestar,
        tasaMalestar: Math.round((a.conMalestar / a.veces) * 100),
        sensacionesFrecuentes: Object.entries(a.sensacionesNegativas)
          .sort((x, y) => y[1] - x[1])
          .map(([s]) => s)
          .slice(0, 3),
      }))
      .sort((a, b) => b.tasaMalestar - a.tasaMalestar || b.veces - a.veces)
      .slice(0, 5);

    const alimentosBienTolerados = Object.values(statsAlimentos)
      .filter((a) => a.veces >= 2 && a.conMalestar === 0)
      .map((a) => ({
        nombre: a.nombre,
        etiqueta: a.etiqueta,
        veces: a.veces,
      }))
      .sort((a, b) => b.veces - a.veces)
      .slice(0, 5);

    // 3. Sueño y su impacto en el dolor
    const diasConSueno = diasOrdenados.filter(
      (d) => typeof d.sueno?.horas === 'number' && d.sueno.horas > 0
    );
    const promedioHorasSueno = diasConSueno.length
      ? Number(
          (
            diasConSueno.reduce((acc, d) => acc + d.sueno.horas, 0) / diasConSueno.length
          ).toFixed(1)
        )
      : null;

    const diasPocoSueno = diasConSueno.filter((d) => d.sueno.horas < 6.5);
    const diasBuenSueno = diasConSueno.filter((d) => d.sueno.horas >= 6.5);

    const dolorTrasPocoSueno = diasPocoSueno.length
      ? Number(
          (
            diasPocoSueno.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasPocoSueno.length
          ).toFixed(1)
        )
      : null;

    const dolorTrasBuenSueno = diasBuenSueno.length
      ? Number(
          (
            diasBuenSueno.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasBuenSueno.length
          ).toFixed(1)
        )
      : null;

    // 4. Actividad física y respuesta corporal
    const diasConEjercicio = diasOrdenados.filter((d) => (d.actividadesFisicas || []).length > 0);
    const diasSinEjercicio = diasOrdenados.filter((d) => (d.actividadesFisicas || []).length === 0);

    const dolorConEjercicio = diasConEjercicio.length
      ? Number(
          (
            diasConEjercicio.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasConEjercicio.length
          ).toFixed(1)
        )
      : null;

    const dolorSinEjercicio = diasSinEjercicio.length
      ? Number(
          (
            diasSinEjercicio.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasSinEjercicio.length
          ).toFixed(1)
        )
      : null;

    // 5. Ciclo y sangrado
    const diasSangrado = diasOrdenados.filter((d) => d.estaMenstruando);
    const diasSinSangrado = diasOrdenados.filter((d) => !d.estaMenstruando);

    const dolorEnSangrado = diasSangrado.length
      ? Number(
          (
            diasSangrado.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasSangrado.length
          ).toFixed(1)
        )
      : null;

    const dolorFueraSangrado = diasSinSangrado.length
      ? Number(
          (
            diasSinSangrado.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasSinSangrado.length
          ).toFixed(1)
        )
      : null;

    // 6. Emocionalidad y respuesta corporal
    const conteoEmociones = {};
    const diasBienestarEmocional = [];
    const diasCargaEmocional = [];

    diasOrdenados.forEach((dia) => {
      const emociones = dia.emociones || [];
      const emosNorm = emociones.map((e) => e.toLowerCase().trim());

      emociones.forEach((e) => {
        conteoEmociones[e] = (conteoEmociones[e] || 0) + 1;
      });

      const tieneBienestar = emosNorm.some((e) => EMOCIONES_BIENESTAR.has(e));
      const tieneCarga = emosNorm.some((e) => EMOCIONES_CARGA.has(e));

      if (tieneBienestar && !tieneCarga) {
        diasBienestarEmocional.push(dia);
      } else if (tieneCarga) {
        diasCargaEmocional.push(dia);
      }
    });

    const emocionesFrecuentes = Object.entries(conteoEmociones)
      .map(([nombre, dias]) => ({
        nombre,
        dias,
        porcentaje: totalDiasRegistrados
          ? Math.round((dias / totalDiasRegistrados) * 100)
          : 0,
      }))
      .sort((a, b) => b.dias - a.dias)
      .slice(0, 4);

    const dolorEnBienestarEmocional = diasBienestarEmocional.length
      ? Number(
          (
            diasBienestarEmocional.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasBienestarEmocional.length
          ).toFixed(1)
        )
      : null;

    const dolorEnCargaEmocional = diasCargaEmocional.length
      ? Number(
          (
            diasCargaEmocional.reduce((acc, d) => acc + dolorPromedioDia(d), 0) /
            diasCargaEmocional.length
          ).toFixed(1)
        )
      : null;

    const calcularTasaToleranciaComidas = (listaDias) => {
      let totalComidas = 0;
      let sinMalestar = 0;
      listaDias.forEach((d) => {
        (d.comidas || []).forEach((c) => {
          totalComidas += 1;
          const malestar = (c.sensacionDespues || []).some((s) =>
            SENSACIONES_NEGATIVAS.has(s.toLowerCase().trim())
          );
          if (!malestar) sinMalestar += 1;
        });
      });
      return totalComidas >= 2 ? Math.round((sinMalestar / totalComidas) * 100) : null;
    };

    const toleranciaComidaEnBienestar = calcularTasaToleranciaComidas(diasBienestarEmocional);
    const toleranciaComidaEnCarga = calcularTasaToleranciaComidas(diasCargaEmocional);

    // 7. Hallazgos en lenguaje claro
    const hallazgos = [];

    if (topSintomas.length > 0) {
      const principal = topSintomas[0];
      hallazgos.push({
        id: 'sintoma-principal',
        categoria: 'Síntomas',
        titulo: `${principal.nombre} es tu registro más recurrente`,
        detalle: principal.esDolor
          ? `Apareció en ${principal.dias} de ${totalDiasRegistrados} días (${principal.porcentaje}%), con una intensidad promedio de ${principal.intensidadPromedio}/10.`
          : `Apareció en ${principal.dias} de ${totalDiasRegistrados} días (${principal.porcentaje}%).`,
        nivel: principal.porcentaje >= 40 ? 'alto' : 'moderado',
      });
    }

    if (dolorEnBienestarEmocional !== null && dolorEnCargaEmocional !== null) {
      const diffEmo = Number((dolorEnCargaEmocional - dolorEnBienestarEmocional).toFixed(1));
      hallazgos.push({
        id: 'emocionalidad-dolor',
        categoria: 'Emocionalidad',
        titulo:
          diffEmo >= 0.8
            ? 'Tu estado emocional modula la intensidad de tu dolor'
            : 'Tu registro emocional acompaña tu seguimiento físico',
        detalle: `En días con calma o bienestar emocional tu dolor promedio fue ${dolorEnBienestarEmocional}/10 frente a ${dolorEnCargaEmocional}/10 en días con sobrecarga emocional${
          toleranciaComidaEnBienestar !== null && toleranciaComidaEnCarga !== null
            ? ` (tolerancia digestiva: ${toleranciaComidaEnBienestar}% vs. ${toleranciaComidaEnCarga}%).`
            : '.'
        }`,
        nivel: diffEmo >= 1.2 ? 'alto' : 'positivo',
      });
    }

    if (alimentosConMalestar.length > 0) {
      const topAlim = alimentosConMalestar[0];
      hallazgos.push({
        id: 'alimentacion-malestar',
        categoria: 'Alimentación',
        titulo: `${topAlim.etiqueta} se asocia con malestar posterior`,
        detalle: `En ${topAlim.conMalestar} de ${topAlim.veces} comidas (${topAlim.tasaMalestar}%) reportaste ${topAlim.sensacionesFrecuentes.join(', ') || 'incomodidad'}.`,
        nivel: topAlim.tasaMalestar >= 60 ? 'alto' : 'moderado',
      });
    }

    if (dolorTrasPocoSueno !== null && dolorTrasBuenSueno !== null) {
      const diff = Number((dolorTrasPocoSueno - dolorTrasBuenSueno).toFixed(1));
      hallazgos.push({
        id: 'sueno-dolor',
        categoria: 'Sueño',
        titulo:
          diff > 0.5
            ? 'Dormir menos de 6.5 h eleva tu dolor promedio'
            : 'Tu descanso nocturno muestra estabilidad',
        detalle: `Promedio de sueño: ${promedioHorasSueno} h. Dolor promedio tras dormir < 6.5 h: ${dolorTrasPocoSueno}/10 vs. ${dolorTrasBuenSueno}/10 cuando duermes ≥ 6.5 h.`,
        nivel: diff > 1.2 ? 'alto' : 'positivo',
      });
    }

    if (dolorEnSangrado !== null && dolorFueraSangrado !== null && diasSangrado.length >= 2) {
      hallazgos.push({
        id: 'ciclo-dolor',
        categoria: 'Ciclo menstrual',
        titulo: 'Variación de dolor durante días de sangrado',
        detalle: `Registraste ${diasSangrado.length} día(s) con sangrado, con dolor promedio de ${dolorEnSangrado}/10 frente a ${dolorFueraSangrado}/10 el resto de los días.`,
        nivel: dolorEnSangrado >= 5 ? 'alto' : 'moderado',
      });
    }

    if (diasConEjercicio.length >= 2) {
      hallazgos.push({
        id: 'actividad-fisica',
        categoria: 'Actividad física',
        titulo: `Registraste movimiento en ${diasConEjercicio.length} días`,
        detalle: `Dolor promedio en días activos: ${dolorConEjercicio}/10 frente a ${dolorSinEjercicio ?? 0}/10 en días sin actividad.`,
        nivel: 'positivo',
      });
    }

    // 8. Matriz de correlación porcentual
    // Brote de dolor significativo (>= 5/10) para discriminar días de reagudización frente a dolor leve basal
    const tieneBroteDolor = (d) =>
      (d.dolores || []).some((x) => x.intensidad >= 5) ||
      (d.sintomas || []).includes('dolor-incapacitante');

    // Ansiedad / sobrecarga cognitivo-emocional
    const tieneAnsiedad = (d) =>
      (d.emociones || []).some((e) =>
        ['ansiosa', 'ansiedad', 'abrumada', 'niebla mental'].includes(
          e.toLowerCase().trim()
        )
      ) || (typeof d.nivelEstres === 'number' && d.nivelEstres >= 4);

    // En Comidas: evaluamos los días con comidas que generaron malestar digestivo vs. todos los días con registro alimentario
    const diasConComidas = diasOrdenados.filter((d) => (d.comidas || []).length > 0);
    const diasComidasConMalestarYBrote = diasConComidas.filter((d) => {
      const malestarDigestivo = (d.comidas || []).some((c) =>
        (c.sensacionDespues || []).some((s) =>
          SENSACIONES_NEGATIVAS.has(s.toLowerCase().trim())
        )
      );
      return malestarDigestivo && tieneBroteDolor(d);
    });
    const diasComidasConMalestarYAnsiedad = diasConComidas.filter((d) => {
      const malestarDigestivo = (d.comidas || []).some((c) =>
        (c.sensacionDespues || []).some((s) =>
          SENSACIONES_NEGATIVAS.has(s.toLowerCase().trim())
        )
      );
      return malestarDigestivo && tieneAnsiedad(d);
    });

    const calcularCoincidencia = (diasConFactor) => {
      if (!diasConFactor.length) return { dolor: null, ansiedad: null };
      const conDolor = diasConFactor.filter(tieneBroteDolor).length;
      const conAnsiedad = diasConFactor.filter(tieneAnsiedad).length;
      return {
        dolor: Math.round((conDolor / diasConFactor.length) * 100),
        ansiedad: Math.round((conAnsiedad / diasConFactor.length) * 100),
      };
    };

    const diasEstresAlto = diasOrdenados.filter(
      (d) =>
        (typeof d.nivelEstres === 'number' && d.nivelEstres >= 4) ||
        (d.emociones || []).some((e) => EMOCIONES_CARGA.has(e.toLowerCase().trim()))
    );

    const coincEstres = calcularCoincidencia(diasEstresAlto);
    const coincSueno = calcularCoincidencia(diasPocoSueno);
    const coincSangrado = calcularCoincidencia(diasSangrado);

    const matrizCorrelacion = [
      {
        factor: 'Comidas',
        dolor: diasConComidas.length
          ? Math.round((diasComidasConMalestarYBrote.length / diasConComidas.length) * 100)
          : null,
        ansiedad: diasConComidas.length
          ? Math.round((diasComidasConMalestarYAnsiedad.length / diasConComidas.length) * 100)
          : null,
      },
      {
        factor: 'Estrés',
        dolor: coincEstres.dolor,
        ansiedad: coincEstres.ansiedad,
      },
      {
        factor: 'Dormir poco',
        dolor: coincSueno.dolor,
        ansiedad: coincSueno.ansiedad,
      },
      {
        factor: 'Sangrado',
        dolor: coincSangrado.dolor,
        ansiedad: coincSangrado.ansiedad,
      },
    ];

    const emocionalidadResumen = {
      emocionesFrecuentes,
      diasBienestar: diasBienestarEmocional.length,
      diasCarga: diasCargaEmocional.length,
      dolorEnBienestarEmocional,
      dolorEnCargaEmocional,
      toleranciaComidaEnBienestar,
      toleranciaComidaEnCarga,
    };

    const medicamentosUnicos = new Set();
    diasOrdenados.forEach((d) => {
      (d.medicamentos || []).forEach((m) => {
        if (m.nombre) {
          medicamentosUnicos.add(m.dosis ? `${m.nombre} (${m.dosis})` : m.nombre);
        }
      });
    });

    const reporteClinico = {
      generadoEn: new Date().toISOString(),
      periodoDias: diasVentana,
      fechaInicio: diasOrdenados[0]?.fecha || toISODate(desde),
      fechaFin: diasOrdenados[diasOrdenados.length - 1]?.fecha || toISODate(hoy),
      usuaria: {
        nombre: usuaria?.nombre || 'Usuaria',
        diagnosticos: usuaria?.perfilClinico?.diagnosticos || [],
        medicamentosHabituales: Array.from(medicamentosUnicos),
      },
      resumenGeneral: {
        totalDiasRegistrados,
        diasConSangrado: diasSangrado.length,
        promedioHorasSueno,
        diasConActividad: diasConEjercicio.length,
      },
      topSintomas,
      alimentosConMalestar,
      alimentosBienTolerados,
      emocionalidad: emocionalidadResumen,
      sueno: {
        promedioHorasSueno,
        dolorTrasPocoSueno,
        dolorTrasBuenSueno,
      },
      actividad: {
        diasConEjercicio: diasConEjercicio.length,
        dolorConEjercicio,
        dolorSinEjercicio,
      },
      ciclo: {
        diasSangrado: diasSangrado.length,
        dolorEnSangrado,
        dolorFueraSangrado,
      },
      bitacoraReciente: diasOrdenados.slice(-14).map((d) => ({
        fecha: d.fecha,
        sangrado: d.nivelSangrado,
        dolores: (d.dolores || []).map(
          (x) => `${mapaSintomas[x.sintomaId] || x.sintomaId} (${x.intensidad}/10)`
        ),
        sintomas: (d.sintomas || []).map((id) => mapaSintomas[id] || id),
        emociones: d.emociones || [],
        suenoHoras: d.sueno?.horas ?? null,
        actividad: (d.actividadesFisicas || []).map((a) => `${a.nombre} (${a.intensidad})`),
        medicamentos: (d.medicamentos || []).map((m) =>
          m.dosis ? `${m.nombre} ${m.dosis}` : m.nombre
        ),
      })),
    };

    return res.json({
      minimoDias: MINIMO_DIAS_PATRONES,
      totalDiasRegistrados,
      diasRestantes: Math.max(0, MINIMO_DIAS_PATRONES - totalDiasRegistrados),
      listoParaAnalisis,
      hallazgos,
      topSintomas,
      alimentosConMalestar,
      alimentosBienTolerados,
      emocionalidad: emocionalidadResumen,
      sueno: {
        promedioHorasSueno,
        dolorTrasPocoSueno,
        dolorTrasBuenSueno,
      },
      actividad: {
        diasConEjercicio: diasConEjercicio.length,
        dolorConEjercicio,
        dolorSinEjercicio,
      },
      ciclo: {
        diasSangrado: diasSangrado.length,
        dolorEnSangrado,
        dolorFueraSangrado,
      },
      matrizCorrelacion,
      reporteClinico,
    });
  } catch (error) {
    console.error('Error al calcular patrones:', error);
    return res.status(500).json({ mensaje: 'Error interno al calcular patrones.' });
  }
};