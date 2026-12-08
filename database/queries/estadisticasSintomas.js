const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');
const Symptom = require('../../backend/src/models/Symptom');

async function calcularEstadisticas() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas\n');

    const catalogo = await Symptom.find({}).lean();
    const mapaNombres = {};
    catalogo.forEach((s) => {
      mapaNombres[s.id] = s.nombre;
    });

    // 1. Top síntomas más frecuentes en SymptomRecord
    const topSintomas = await SymptomRecord.aggregate([
      { $unwind: '$sintomas' },
      { $group: { _id: '$sintomas', totalDias: { $sum: 1 } } },
      { $sort: { totalDias: -1 } },
      { $limit: 10 },
    ]);

    console.log('=== TOP SÍNTOMAS MÁS FRECUENTES ===');
    topSintomas.forEach((item, i) => {
      console.log(`${i + 1}. ${mapaNombres[item._id] || item._id} (${item._id}): ${item.totalDias} día(s)`);
    });

    // 2. Intensidad promedio de dolores
    const promedioDolores = await SymptomRecord.aggregate([
      { $unwind: '$dolores' },
      {
        $group: {
          _id: '$dolores.sintomaId',
          promedioIntensidad: { $avg: '$dolores.intensidad' },
          maxIntensidad: { $max: '$dolores.intensidad' },
          registros: { $sum: 1 },
        },
      },
      { $sort: { promedioIntensidad: -1 } },
    ]);

    console.log('\n=== INTENSIDAD PROMEDIO DE DOLORES (1-10) ===');
    promedioDolores.forEach((d) => {
      console.log(
        `- ${mapaNombres[d._id] || d._id}: promedio ${d.promedioIntensidad.toFixed(1)}/10 (máx ${d.maxIntensidad}/10, ${d.registros} registros)`
      );
    });

    // 3. Resumen de días con sangrado en DiaryRecord
    const diasSangrado = await DiaryRecord.countDocuments({ estaMenstruando: true });
    const totalDiarios = await DiaryRecord.countDocuments({});
    console.log(`\n=== DÍAS CON MENSTRUACIÓN EN DIARIO ===\n${diasSangrado} de ${totalDiarios} registros diarios`);
  } catch (error) {
    console.error('Error en estadísticas:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

calcularEstadisticas();