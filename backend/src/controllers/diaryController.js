const DiaryRecord = require('../models/DiaryRecord');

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

const esFechaFutura = (fechaISO) => {
  const hoyChile = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return fechaISO > hoyChile;
};

// Crear o actualizar el registro de "Mi diario" para una fecha
const guardarDiario = async (req, res) => {
  try {
    const { fecha, estaMenstruando, medicamentos, nuevaNota } = req.body;
    const fechaNormalizada = normalizarFecha(fecha);

    if (!fechaNormalizada) {
      return res.status(400).json({
        mensaje: 'Debes proporcionar una fecha válida en formato YYYY-MM-DD',
      });
    }

    const futura = esFechaFutura(fecha);

    let registro = await DiaryRecord.findOne({
      userId: req.usuarioId,
      fecha: fechaNormalizada,
    });

    if (!registro) {
      registro = new DiaryRecord({
        userId: req.usuarioId,
        fecha: fechaNormalizada,
        notasLista: [],
      });
    }

    if (registro.notas && registro.notas.trim() && registro.notasLista.length === 0) {
      registro.notasLista.push({
        texto: registro.notas.trim(),
        creadaEn: registro.updatedAt || new Date(),
      });
      registro.notas = '';
    }

    if (!futura) {
      registro.estaMenstruando = Boolean(estaMenstruando);
      registro.medicamentos = Array.isArray(medicamentos) ? medicamentos : [];
    }

    const textoNota = typeof nuevaNota === 'string' ? nuevaNota.trim().slice(0, 500) : '';
    if (textoNota) {
      if (registro.notasLista.length >= 10) {
        return res.status(400).json({
          mensaje: 'Has alcanzado el límite de 10 notas para este día',
        });
      }
      registro.notasLista.push({
        texto: textoNota,
        creadaEn: new Date(),
      });
    }

    await registro.save();

    res.status(200).json({
      mensaje: 'Diario guardado correctamente',
      registro,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        mensaje: 'Los datos del diario no son válidos',
      });
    }
    console.error('Error al guardar diario:', error.message);
    res.status(500).json({
      mensaje: 'Error al guardar el diario',
    });
  }
};

// Obtener registros de "Mi diario"
const obtenerDiarios = async (req, res) => {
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
      filtro.fecha = { $gte: inicio,$lt: fin };
    }

    const registros = await DiaryRecord.find(filtro)
      .sort({ fecha: -1 })
      .lean();

    res.status(200).json({
      mensaje: 'Registros de diario obtenidos correctamente',
      total: registros.length,
      registros,
    });
  } catch (error) {
    console.error('Error al obtener diarios:', error.message);
    res.status(500).json({
      mensaje: 'Error al obtener los registros del diario',
    });
  }
};

module.exports = {
  guardarDiario,
  obtenerDiarios,
};