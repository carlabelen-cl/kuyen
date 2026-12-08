const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const User = require('../../backend/src/models/User');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');

async function ejecutarCRUD() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas\n');

    const usuaria = await User.findOne({ correo: 'camila.demo@kuyen.cl' }).lean();
    if (!usuaria) {
      console.log('No se encontró la usuaria demo.');
      return;
    }

    const fechaPrueba = new Date('2026-12-31T00:00:00.000Z');

    // 1. CREATE / UPSERT
    const diarioCreado = await DiaryRecord.findOneAndUpdate(
      { userId: usuaria._id, fecha: fechaPrueba },
      {
        $set: {
          estaMenstruando: true,
          medicamentos: [
            { nombre: 'Ácido mefenámico', dosis: '500 mg', cantidad: 1, unidad: 'comprimido', tomado: true },
          ],
          notasLista: [{ texto: 'Registro de prueba CRUD', creadaEn: new Date() }],
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    const sintomasCreados = await SymptomRecord.findOneAndUpdate(
      { userId: usuaria._id, fecha: fechaPrueba },
      {
        $set: {
          nivelSangrado: 'moderado',
          dolores: [{ sintomaId: 'colicos', intensidad: 6 }],
          sintomas: ['colicos', 'fatiga', 'hinchazon'],
          comidas: [
            {
              momento: 'almuerzo',
              ingredientes: ['quinoa', 'pollo', 'palta'],
              sensacionDespues: ['Energía', 'Digestión ligera'],
            },
          ],
          actividadesFisicas: [
            {
              nombre: 'caminata suave',
              categoria: 'cardio',
              intensidad: 'leve',
              sensacionDespues: ['Alivio', 'Calma'],
            },
          ],
          emociones: ['Calma'],
          nivelEstres: 2,
          sueno: { horas: 7.5, calidad: 'bueno' },
        },
      },
      { new: true, upsert: true, runValidators: true }
    );
    console.log('1. CREATE -> Diario ID:', diarioCreado._id, '| Síntomas ID:', sintomasCreados._id);

    // 2. READ
    const lectura = await SymptomRecord.findOne({ userId: usuaria._id, fecha: fechaPrueba }).lean();
    console.log('2. READ -> Síntomas:', lectura.sintomas, '| Sangrado:', lectura.nivelSangrado);

    // 3. UPDATE
    const actualizado = await SymptomRecord.findByIdAndUpdate(
      sintomasCreados._id,
      {
        $set: {
          nivelSangrado: 'leve',
          dolores: [{ sintomaId: 'colicos', intensidad: 3 }],
        },
      },
      { new: true }
    );
    console.log('3. UPDATE -> Nuevo sangrado:', actualizado.nivelSangrado, '| Dolor:', actualizado.dolores[0].intensidad);

    // 4. DELETE (limpieza del registro de prueba)
    await DiaryRecord.deleteOne({ _id: diarioCreado._id });
    await SymptomRecord.deleteOne({ _id: sintomasCreados._id });
    console.log('4. DELETE -> Registros de prueba eliminados correctamente');
  } catch (error) {
    console.error('Error en operaciones CRUD:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

ejecutarCRUD();