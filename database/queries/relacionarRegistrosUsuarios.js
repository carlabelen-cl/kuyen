const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const User = require('../../backend/src/models/User');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');
const Symptom = require('../../backend/src/models/Symptom');

async function relacionarRegistrosPorUsuaria() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas\n');

    const [usuarias, catalogo] = await Promise.all([
      User.find({}).select('nombre correo perfilClinico').lean(),
      Symptom.find({}).lean(),
    ]);

    const mapaNombres = {};
    catalogo.forEach((s) => {
      mapaNombres[s.id] = s.nombre;
    });

    for (const u of usuarias) {
      const [diarios, sintomasReg] = await Promise.all([
        DiaryRecord.find({ userId: u._id }).sort({ fecha: -1 }).limit(5).lean(),
        SymptomRecord.find({ userId: u._id }).sort({ fecha: -1 }).limit(5).lean(),
      ]);

      console.log(`Usuaria: ${u.nombre} (${u.correo})`);
      console.log(`  Diagnósticos: ${(u.perfilClinico?.diagnosticos || []).join(', ') || 'Sin especificar'}`);
      console.log(`  Registros recientes -> Diario: ${diarios.length} | Síntomas: ${sintomasReg.length}`);

      sintomasReg.forEach((r) => {
        const fecha = new Date(r.fecha).toISOString().slice(0, 10);
        const nombres = (r.sintomas || []).map((id) => mapaNombres[id] || id).join(', ');
        console.log(`    [${fecha}] Sangrado: ${r.nivelSangrado} | Síntomas: ${nombres || 'Ninguno'}`);
      });
      console.log('');
    }
  } catch (error) {
    console.error('Error al relacionar registros:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

relacionarRegistrosPorUsuaria();