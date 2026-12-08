const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const bcrypt = require('../../backend/node_modules/bcryptjs');

const User = require('../../backend/src/models/User');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');

const CORREO_DEMO = 'camila.demo@kuyen.cl';
const CLAVE_DEMO = 'KuyenDemo2026!';

const fechaHaceDiasUTC = (diasAtras) => {
  const ahora = new Date();
  const y = ahora.getUTCFullYear();
  const m = ahora.getUTCMonth();
  const d = ahora.getUTCDate() - diasAtras;
  return new Date(Date.UTC(y, m, d, 0, 0, 0, 0));
};

async function seed30Dias() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('Falta MONGODB_URI en backend/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas...');

    let usuaria = await User.findOne({ correo: CORREO_DEMO });
    if (!usuaria) {
      const claveHasheada = await bcrypt.hash(CLAVE_DEMO, 10);
      usuaria = await User.create({
        nombre: 'Camila Rojas',
        correo: CORREO_DEMO,
        clave: claveHasheada,
        edad: 29,
        perfilClinico: {
          diagnosticos: ['Endometriosis', 'Adenomiosis'],
          etapa: 'Diagnóstico confirmado',
          antiguedad: 'Más de 2 años',
          sintomas: ['colicos', 'dolor-pelvico', 'migrana', 'fatiga', 'hinchazon'],
          onboardingCompleto: true,
        },
      });
      console.log(`Usuaria demo creada: ${CORREO_DEMO}`);
    } else {
      console.log(`Usuaria demo encontrada: ${CORREO_DEMO}`);
    }

    const userId = usuaria._id;

    await Promise.all([
      DiaryRecord.deleteMany({ userId }),
      SymptomRecord.deleteMany({ userId }),
    ]);

    const diarios = [];
    const sintomasRegs = [];

    for (let i = 29; i >= 0; i--) {
      const fecha = fechaHaceDiasUTC(i);
      const diaCiclo = (30 - i) % 28 || 28;

      const enMenstruacion = diaCiclo >= 1 && diaCiclo <= 5;
      const esDia1O2 = diaCiclo === 1 || diaCiclo === 2;
      const esPremenstrual = diaCiclo >= 24 && diaCiclo <= 28;
      const esOvulacion = diaCiclo >= 13 && diaCiclo <= 15;

      let nivelSangrado = 'ninguno';
      if (diaCiclo === 1 || diaCiclo === 2) nivelSangrado = 'intenso';
      else if (diaCiclo === 3 || diaCiclo === 4) nivelSangrado = 'moderado';
      else if (diaCiclo === 5) nivelSangrado = 'leve';

      const dolores = [];
      const sintomas = [];

      if (esDia1O2) {
        dolores.push({ sintomaId: 'colicos', intensidad: 8 });
        dolores.push({ sintomaId: 'dolor-espalda-baja', intensidad: 7 });
        dolores.push({ sintomaId: 'migrana', intensidad: 7 });
        sintomas.push('colicos', 'dolor-espalda-baja', 'migrana', 'fatiga', 'nauseas');
      } else if (enMenstruacion) {
        dolores.push({ sintomaId: 'colicos', intensidad: 5 });
        sintomas.push('colicos', 'fatiga', 'hinchazon');
      } else if (esPremenstrual) {
        dolores.push({ sintomaId: 'dolor-pelvico', intensidad: 4 });
        sintomas.push('dolor-pelvico', 'hinchazon', 'calores-sudor', 'fatiga');
      } else if (esOvulacion) {
        dolores.push({ sintomaId: 'dolor-pelvico', intensidad: 3 });
        sintomas.push('dolor-pelvico');
      }

      const comidas = [];
      const diaConLacteo = i % 3 === 0;
      const diaConCafe = i % 4 === 0;

      if (diaConLacteo) {
        comidas.push({
          momento: 'desayuno',
          ingredientes: ['leche entera', 'pan blanco', 'queso'],
          sensacionDespues: ['Hinchazón', 'Pesadez', 'Gases'],
        });
      } else {
        comidas.push({
          momento: 'desayuno',
          ingredientes: ['avena', 'plátano', 'linaza'],
          sensacionDespues: ['Energía', 'Digestión ligera', 'Bien'],
        });
      }

      if (diaConCafe && (esPremenstrual || enMenstruacion)) {
        comidas.push({
          momento: 'once',
          ingredientes: ['café', 'chocolate'],
          sensacionDespues: ['Acidez', 'Malestar', 'Náuseas'],
        });
      } else {
        comidas.push({
          momento: 'almuerzo',
          ingredientes: ['arroz', 'pollo', 'zapallo', 'palta'],
          sensacionDespues: ['Satisfecha', 'Confort'],
        });
      }

      if (esDia1O2) {
        comidas.push({
          momento: 'cena',
          ingredientes: ['manzanilla', 'arroz'],
          sensacionDespues: ['Alivio', 'Digestión ligera'],
        });
      }

      const actividadesFisicas = [];
      if (!esDia1O2 && i % 2 === 0) {
        if (enMenstruacion || esPremenstrual) {
          actividadesFisicas.push({
            nombre: 'yoga',
            categoria: 'mente y cuerpo',
            intensidad: 'leve',
            sensacionDespues: ['Alivio', 'Calma'],
          });
        } else {
          actividadesFisicas.push({
            nombre: 'caminata suave',
            categoria: 'cardio',
            intensidad: 'moderada',
            sensacionDespues: ['Energía', 'Activa'],
          });
        }
      }

      const duermePoco = esDia1O2 || i % 5 === 0;
      const horasSueno = duermePoco ? 5.5 : 7.5;
      const calidadSueno = duermePoco ? 'malo' : 'bueno';

      let emociones = ['Calma', 'Tranquila'];
      let nivelEstres = 2;

      if (esDia1O2) {
        emociones = ['Agotada', 'Sensible'];
        nivelEstres = 4;
      } else if (esPremenstrual) {
        emociones = ['Irritable', 'Ansiosa'];
        nivelEstres = 4;
      } else if (i % 6 === 0) {
        emociones = ['Abrumada', 'Niebla mental'];
        nivelEstres = 5;
      } else if (i % 3 === 0) {
        emociones = ['Motivada', 'Agradecida'];
        nivelEstres = 1;
      }

      const medicamentos = [];
      if (esDia1O2) {
        medicamentos.push(
          { nombre: 'Ácido mefenámico', dosis: '500 mg', cantidad: 1, unidad: 'comprimido', tomado: true },
          { nombre: 'Paracetamol', dosis: '1 g', cantidad: 1, unidad: 'comprimido', tomado: true }
        );
      } else {
        medicamentos.push({
          nombre: 'Dienogest',
          dosis: '2 mg',
          cantidad: 1,
          unidad: 'comprimido',
          tomado: true,
        });
      }

      const notasLista = [];
      if (diaCiclo === 1) {
        notasLista.push({
          texto: 'Inicio del ciclo con migraña intensa, náuseas y cólicos fuertes desde la mañana.',
          creadaEn: fecha,
        });
      } else if (diaConLacteo && i % 6 === 0) {
        notasLista.push({
          texto: 'Noté bastante hinchazón y pesadez abdominal después del desayuno con lácteos.',
          creadaEn: fecha,
        });
      } else if (diaCiclo === 10) {
        notasLista.push({
          texto: 'Buen nivel de energía tras dormir 7.5 horas y hacer caminata suave.',
          creadaEn: fecha,
        });
      }

      diarios.push({
        userId,
        fecha,
        estaMenstruando: enMenstruacion,
        medicamentos,
        notasLista,
      });

      sintomasRegs.push({
        userId,
        fecha,
        nivelSangrado,
        dolores,
        sintomas: Array.from(new Set(sintomas)),
        comidas,
        actividadesFisicas,
        emociones,
        nivelEstres,
        suenoBloques: [
          {
            tipo: 'noche',
            horas: horasSueno,
            calidad: calidadSueno,
            registradoEn: fecha,
          },
        ],
        sueno: {
          horas: horasSueno,
          calidad: calidadSueno,
        },
      });
    }

    await DiaryRecord.insertMany(diarios);
    await SymptomRecord.insertMany(sintomasRegs);

    console.log('\nSeed de 30 días completado con éxito (IDs 100% alineados):');
    console.log(`- Usuaria: ${CORREO_DEMO}`);
    console.log(`- Contraseña: ${CLAVE_DEMO}`);
    console.log(`- Registros insertados: ${diarios.length} en diaryrecords y ${sintomasRegs.length} en symptomrecords`);
  } catch (error) {
    console.error('Error en seed de 30 días:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seed30Dias();