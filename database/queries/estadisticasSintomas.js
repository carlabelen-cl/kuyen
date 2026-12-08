const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');

const obtenerEstadisticasSintomas = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas');

    const resultados = await mongoose.connection
      .collection('symptomrecords')
      .aggregate([
        {
          $match: {
            'sintomas.0': { $exists: true },
          },
        },
        {
          $unwind: '$sintomas',
        },
        {
          $group: {
            _id: '$sintomas',
            cantidad: { $sum: 1 },
            usuarias: { $addToSet: '$userId' },
          },
        },
        {
          $project: {
            _id: 0,
            sintoma: '$_id',
            cantidad: 1,
            cantidadUsuarias: { $size: '$usuarias' },
          },
        },
        {
          $sort: {
            cantidad: -1,
          },
        },
      ])
      .toArray();

    console.log('\nEstadísticas de síntomas:');
    console.log(JSON.stringify(resultados, null, 2));
  } catch (error) {
    console.error('Error al obtener estadísticas:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

obtenerEstadisticasSintomas();