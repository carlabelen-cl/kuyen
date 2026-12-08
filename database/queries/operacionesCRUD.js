const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');

const User = require('../../backend/src/models/User');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');

const ejecutarCRUD = async () => {
  let usuario;
  const fechaPrueba = new Date('2026-11-26T00:00:00.000Z');

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas');

    usuario = await User.findOne({
      correo: 'demo.kuyen01@example.com',
    });

    if (!usuario) {
      throw new Error('No se encontró la usuaria de prueba.');
    }

    // 1. CREATE: crear registros en SymptomRecord y DiaryRecord
    const nuevoSintomaReg = await SymptomRecord.create({
      userId: usuario._id,
      fecha: fechaPrueba,
      nivelSangrado: 'leve',
      dolores: [{ sintomaId: 'dolor-pelvico', intensidad: 5 }],
      sintomas: ['dolor-pelvico'],
    });

    const nuevoDiarioReg = await DiaryRecord.create({
      userId: usuario._id,
      fecha: fechaPrueba,
      estaMenstruando: true,
      notasLista: [
        {
          texto: 'Registro creado para probar operaciones CRUD.',
          creadaEn: new Date(),
        },
      ],
    });

    console.log('\n1. CREATE: registros creados');
    console.log('SymptomRecord:', nuevoSintomaReg._id.toString());
    console.log('DiaryRecord:', nuevoDiarioReg._id.toString());

    // 2. READ: consultar los registros de la usuaria
    const registros = await SymptomRecord.find({
      userId: usuario._id,
    }).sort({ fecha: -1 });

    console.log('\n2. READ: registros de síntomas de la usuaria');
    console.log(`Total encontrado: ${registros.length}`);

    // 3. READ: consultar un registro específico
    const registroEncontrado = await DiaryRecord.findOne({
      _id: nuevoDiarioReg._id,
      userId: usuario._id,
    });

    console.log('\n3. READ: registro de diario específico');
    console.log(registroEncontrado._id.toString());

    // 4. UPDATE: modificar el registro
    const registroActualizado = await DiaryRecord.findOneAndUpdate(
      {
        _id: nuevoDiarioReg._id,
        userId: usuario._id,
      },
      {
        $set: {
          'notasLista.0.texto': 'Registro actualizado correctamente.',
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    console.log('\n4. UPDATE: registro actualizado');
    console.log(registroActualizado.notasLista[0].texto);

    // 5. DELETE: eliminar los registros de prueba
    const sintomaEliminado = await SymptomRecord.findOneAndDelete({
      _id: nuevoSintomaReg._id,
      userId: usuario._id,
    });

    const diarioEliminado = await DiaryRecord.findOneAndDelete({
      _id: nuevoDiarioReg._id,
      userId: usuario._id,
    });

    console.log('\n5. DELETE: registros eliminados');
    console.log(
      sintomaEliminado && diarioEliminado
        ? 'Eliminación exitosa'
        : 'No se encontraron los registros'
    );
  } catch (error) {
    console.error('\nError al ejecutar las operaciones CRUD:', error.message);
  } finally {
    if (usuario) {
      await SymptomRecord.deleteOne({ userId: usuario._id, fecha: fechaPrueba });
      await DiaryRecord.deleteOne({ userId: usuario._id, fecha: fechaPrueba });
    }
    await mongoose.disconnect();
  }
};

ejecutarCRUD();