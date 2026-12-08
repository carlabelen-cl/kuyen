const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');

// Agregación para relacionar registros de síntomas y diario con sus usuarias.
const relacionarRegistrosUsuarios = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas');

    const resultados = await mongoose.connection
      .collection('symptomrecords')
      .aggregate([
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'usuaria',
          },
        },
        {
          $unwind: '$usuaria',
        },
        {
          $lookup: {
            from: 'diaryrecords',
            let: { uid: '$userId', f: '$fecha' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$userId', '$$uid'] },
                      { $eq: ['$fecha', '$$f'] },
                    ],
                  },
                },
              },
            ],
            as: 'diario',
          },
        },
        {
          $unwind: {
            path: '$diario',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            fecha: 1,
            'usuaria.nombre': 1,
            'usuaria.correo': 1,
            nivelSangrado: 1,
            sintomas: 1,
            'diario.estaMenstruando': 1,
            'diario.notasLista': 1,
          },
        },
        {
          $sort: {
            fecha: 1,
          },
        },
      ])
      .toArray();

    console.log('\nRegistros diarios relacionados con sus usuarias:');
    console.log(JSON.stringify(resultados, null, 2));
    console.log(`\nTotal de registros relacionados: ${resultados.length}`);
  } catch (error) {
    console.error('Error al ejecutar la agregación:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

relacionarRegistrosUsuarios();