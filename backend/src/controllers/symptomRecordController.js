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

// Guardar o acumular registro de síntomas del día
const guardarRegistroSintomas = async (req, res) => {
  try {
    const {
      fecha,
      nivelSangrado,
      dolores,
      sintomas,
      emociones,
      nivelEstres,
      nuevaComida,
      nuevaActividad,
      nuevoSueno,
      comidas,
      actividadesFisicas,
      suenoBloques,
    } = req.body;

    const fechaNormalizada = normalizarFecha(fecha);

    if (!fechaNormalizada) {
      return res.status(400).json({
        mensaje: 'Debes proporcionar una fecha válida en formato YYYY-MM-DD',
      });
    }

    let registro = await SymptomRecord.findOne({
      userId: req.usuarioId,
      fecha: fechaNormalizada,
    });

    if (!registro) {
      registro = new SymptomRecord({
        userId: req.usuarioId,
        fecha: fechaNormalizada,
      });
    }

    if (nivelSangrado !== undefined) {
      registro.nivelSangrado = nivelSangrado || 'ninguno';
    }

    if (Array.isArray(dolores)) {
      registro.dolores = dolores;
    }

    if (Array.isArray(sintomas)) {
      registro.sintomas = Array.from(new Set(sintomas));
    }

    if (Array.isArray(emociones)) {
      registro.emociones = Array.from(new Set(emociones));
    }

    if (nivelEstres !== undefined) {
      registro.nivelEstres = nivelEstres;
    }

    if (Array.isArray(comidas)) {
      registro.comidas = comidas;
    }
    if (Array.isArray(actividadesFisicas)) {
      registro.actividadesFisicas = actividadesFisicas;
    }
    if (Array.isArray(suenoBloques)) {
      registro.suenoBloques = suenoBloques;
    }

    // Validar contra CatalogItem y acumular nueva comida
    if (nuevaComida && Array.isArray(nuevaComida.ingredientes) && nuevaComida.ingredientes.length > 0) {
      const ingredientesNormalizados = Array.from(
        new Set(nuevaComida.ingredientes.map(normalizarTexto).filter(Boolean))
      );

      const encontrados = await CatalogItem.find({
        tipo: 'alimento',
        nombre: { $in: ingredientesNormalizados },
      }).lean();

      if (encontrados.length !== ingredientesNormalizados.length) {
        return res.status(400).json({
          mensaje: 'Selecciona únicamente alimentos válidos desde la lista sugerida.',
        });
      }

      registro.comidas.push({
        momento: nuevaComida.momento || 'almuerzo',
        ingredientes: encontrados.map((e) => e.etiqueta),
        sensacionDespues: Array.isArray(nuevaComida.sensacionDespues) ? nuevaComida.sensacionDespues : [],
        registradoEn: new Date(),
      });
    }

    // Validar contra CatalogItem y acumular nueva actividad física
    if (nuevaActividad && normalizarTexto(nuevaActividad.nombre)) {
      const nombreDeporte = normalizarTexto(nuevaActividad.nombre);
      const deporteValido = await CatalogItem.findOne({
        tipo: 'deporte',
        nombre: nombreDeporte,
      }).lean();

      if (!deporteValido) {
        return res.status(400).json({
          mensaje: 'Selecciona un deporte o actividad física válida desde la lista.',
        });
      }

      registro.actividadesFisicas.push({
        nombre: deporteValido.etiqueta,
        categoria: deporteValido.categoria || 'general',
        intensidad: nuevaActividad.intensidad || 'moderada',
        sensacionDespues: Array.isArray(nuevaActividad.sensacionDespues) ? nuevaActividad.sensacionDespues : [],
        registradoEn: new Date(),
      });
    }

    
    // Acumular nuevo bloque de sueño o siesta
    if (nuevoSueno && Number(nuevoSueno.horas) > 0) {
      registro.suenoBloques.push({
        tipo: nuevoSueno.tipo === 'siesta' ? 'siesta' : 'noche',
        horas: Number(nuevoSueno.horas),
        calidad: nuevoSueno.calidad || 'regular',
        sensacionDespues: Array.isArray(nuevoSueno.sensacionDespues) ? nuevoSueno.sensacionDespues : [],
        registradoEn: new Date(),
      });
    }

    // Recalcular resumen total de sueño del día
    if (registro.suenoBloques.length > 0) {
      const totalHoras = registro.suenoBloques.reduce((acc, b) => acc + (Number(b.horas) || 0), 0);
      const ultimoBloque = registro.suenoBloques[registro.suenoBloques.length - 1];
      registro.sueno = {
        horas: Math.min(24, Number(totalHoras.toFixed(1))),
        calidad: ultimoBloque.calidad || '',
      };
    } else {
      registro.sueno = { horas: null, calidad: '' };
    }

    await registro.save();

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

// Obtener registros de síntomas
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

// Obtener ítems del catálogo (alimentos, deportes y sensaciones)
const buscarCatalogo = async (req, res) => {
  try {
    const { tipo, q } = req.query;
    const tiposValidos = ['alimento', 'deporte', 'sensacion_comida', 'sensacion_deporte', 'sensacion_sueno'];
    const filtro = {};

    if (tiposValidos.includes(tipo)) {
      filtro.tipo = tipo;
    }

    if (typeof q === 'string' && q.trim()) {
      const textoSeguro = q.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filtro.nombre = { $regex: textoSeguro, $options: 'i' };
    }

    const limite = tipo && tipo.startsWith('sensacion_') ? 50 : 40;

    const items = await CatalogItem.find(filtro)
      .sort({ etiqueta: 1 })
      .limit(limite)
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