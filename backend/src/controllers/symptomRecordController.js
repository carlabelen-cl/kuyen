const SymptomRecord = require('../models/SymptomRecord');
const CatalogItem = require('../models/CatalogItem');

const normalizarFecha = (fecha) => {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return null;
  }
  const fechaNormalizada = new Date(`${fecha}T00:00:00.000Z`);
  if (
    Number.isNaN(fechaNormalizada.getTime()) ||
    fechaNormalizada.toISOString().slice(0, 10) !== fecha
  ) {
    return null;
  }
  return fechaNormalizada;
};

const normalizarTexto = (texto) =>
  typeof texto === 'string' ? texto.trim().toLowerCase() : '';

// Registrar alimentos y deportes nuevos en CatalogItem sin bloquear el guardado
const sincronizarCatalogo = async (comidas = [], actividadesFisicas = []) => {
  const operaciones = [];

  comidas.forEach((comida) => {
    (comida.ingredientes || []).forEach((ing) => {
      const nombre = normalizarTexto(ing);
      if (nombre) {
        operaciones.push({
          updateOne: {
            filter: { tipo: 'alimento', nombre },
            update: { $setOnInsert: { tipo: 'alimento', nombre, categoria: 'general' } },
            upsert: true,
          },
        });
      }
    });
  });

  actividadesFisicas.forEach((act) => {
    const nombre = normalizarTexto(act.nombre);
    if (nombre) {
      operaciones.push({
        updateOne: {
          filter: { tipo: 'deporte', nombre },
          update: {
            $setOnInsert: {
              tipo: 'deporte',
              nombre,
              categoria: normalizarTexto(act.categoria) || 'general',
            },
          },
          upsert: true,
        },
      });
    }
  });

  if (operaciones.length > 0) {
    await CatalogItem.bulkWrite(operaciones, { ordered: false }).catch(() => {});
  }
};

// Crear o actualizar el registro de síntomas del día (upsert)
const guardarRegistroSintomas = async (req, res) => {
  try {
    const {
      fecha,
      nivelSangrado,
      dolores,
      sintomas,
      comidas,
      actividadesFisicas,
      emociones,
      nivelEstres,
      sueno,
    } = req.body;

    const fechaNormalizada = normalizarFecha(fecha);

    if (!fechaNormalizada) {
      return res.status(400).json({
        mensaje: 'Debes proporcionar una fecha válida en formato YYYY-MM-DD',
      });
    }

    const comidasLimpias = Array.isArray(comidas)
      ? comidas.map((c) => ({
          momento: c.momento || 'almuerzo',
          ingredientes: Array.isArray(c.ingredientes)
            ? c.ingredientes.map(normalizarTexto).filter(Boolean)
            : [],
          sensacionDespues: Array.isArray(c.sensacionDespues) ? c.sensacionDespues : [],
        }))
      : [];

    const actividadesLimpias = Array.isArray(actividadesFisicas)
      ? actividadesFisicas
          .filter((a) => normalizarTexto(a.nombre))
          .map((a) => ({
            nombre: normalizarTexto(a.nombre),
            categoria: normalizarTexto(a.categoria) || 'general',
            intensidad: a.intensidad || 'moderada',
            sensacionDespues: Array.isArray(a.sensacionDespues) ? a.sensacionDespues : [],
          }))
      : [];

    const registro = await SymptomRecord.findOneAndUpdate(
      { userId: req.usuarioId, fecha: fechaNormalizada },
      {
        $set: {
          nivelSangrado: nivelSangrado || 'ninguno',
          dolores: Array.isArray(dolores) ? dolores : [],
          sintomas: Array.isArray(sintomas) ? sintomas : [],
          comidas: comidasLimpias,
          actividadesFisicas: actividadesLimpias,
          emociones: Array.isArray(emociones) ? emociones : [],
          nivelEstres: nivelEstres ?? null,
          sueno: {
            horas: sueno?.horas ?? null,
            calidad: sueno?.calidad ?? '',
          },
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    await sincronizarCatalogo(comidasLimpias, actividadesLimpias);

    res.status(200).json({
      mensaje: 'Registro de síntomas guardado correctamente',
      registro,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        mensaje: 'Los datos del registro de síntomas no son válidos',
      });
    }
    console.error('Error al guardar registro de síntomas:', error.message);
    res.status(500).json({
      mensaje: 'Error al guardar el registro de síntomas',
    });
  }
};

// Obtener registros de síntomas (por fecha, por mes YYYY-MM, o todos)
const obtenerRegistrosSintomas = async (req, res) => {
  try {
    const filtro = { userId: req.usuarioId };

    if (req.query.fecha) {
      const fecha = normalizarFecha(req.query.fecha);
      if (!fecha) {
        return res.status(400).json({
          mensaje: 'La fecha debe tener el formato YYYY-MM-DD',
        });
      }
      filtro.fecha = fecha;
    } else if (req.query.mes && /^\d{4}-\d{2}$/.test(req.query.mes)) {
      const inicio = new Date(`${req.query.mes}-01T00:00:00.000Z`);
      const fin = new Date(inicio);
      fin.setUTCMonth(fin.getUTCMonth() + 1);
      filtro.fecha = { $gte: inicio, $lt: fin };
    }

    const registros = await SymptomRecord.find(filtro)
      .sort({ fecha: -1 })
      .lean();

    res.status(200).json({
      mensaje: 'Registros de síntomas obtenidos correctamente',
      total: registros.length,
      registros,
    });
  } catch (error) {
    console.error('Error al obtener registros de síntomas:', error.message);
    res.status(500).json({
      mensaje: 'Error al obtener los registros de síntomas',
    });
  }
};

// Buscar sugerencias de alimentos o deportes en el catálogo
const buscarCatalogo = async (req, res) => {
  try {
    const { tipo, q } = req.query;
    const filtro = {};

    if (tipo === 'alimento' || tipo === 'deporte') {
      filtro.tipo = tipo;
    }

    if (typeof q === 'string' && q.trim()) {
      const textoSeguro = q.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filtro.nombre = { $regex: textoSeguro, $options: 'i' };
    }

    const items = await CatalogItem.find(filtro)
      .sort({ nombre: 1 })
      .limit(25)
      .lean();

    res.status(200).json({
      items,
    });
  } catch (error) {
    console.error('Error al buscar catálogo:', error.message);
    res.status(500).json({
      mensaje: 'Error al buscar en el catálogo',
    });
  }
};

module.exports = {
  guardarRegistroSintomas,
  obtenerRegistrosSintomas,
  buscarCatalogo,
};