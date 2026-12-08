const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const bcrypt = require('../../backend/node_modules/bcryptjs');

const User = require('../../backend/src/models/User');
const SymptomRecord = require('../../backend/src/models/SymptomRecord');
const DiaryRecord = require('../../backend/src/models/DiaryRecord');

const CORREO_DEMO = 'camila.demo@kuyen.cl';
const CLAVE_DEMO = 'Kuyen2026!';

const fechaHaceDiasUTC = (diasAtras) => {
  const hoyChile = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const base = new Date(`${hoyChile}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() - diasAtras);
  return base;
};

const poblar30DiasDemo = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas\n');

    // 1. Crear o actualizar la usuaria demo con los campos exactos del esquema User.js
    const passwordHash = await bcrypt.hash(CLAVE_DEMO, 10);

    const usuaria = await User.findOneAndUpdate(
      { correo: CORREO_DEMO },
      {
        $set: {
          nombre: 'Camila Valdés',
          edad: 28,
          correo: CORREO_DEMO,
          passwordHash,
          perfilClinico: {
            diagnosticos: ['Adenomiosis', 'Endometriosis'],
            etapa: 'En estudio médico',
            antiguedad: '3 a 5 años',
            sintomas: [
              'dolor-pelvico',
              'colicos-intensos',
              'dolor-lumbar',
              'migrana-aura',
              'hinchazon-abdominal',
              'fatiga-extrema',
              'bochornos',
            ],
            onboardingCompleto: true,
          },
        },
        $unset: {
          clave: 1,
          diagnosticos: 1,
          etapa: 1,
          antiguedad: 1,
          sintomas: 1,
          onboardingCompleto: 1,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    console.log(`Usuaria demo lista: ${usuaria.nombre} (${CORREO_DEMO})`);

    // Limpiar registros previos solo de esta usuaria demo para evitar duplicados
    await SymptomRecord.deleteMany({ userId: usuaria._id });
    await DiaryRecord.deleteMany({ userId: usuaria._id });

    const registrosSintomas = [];
    const registrosDiario = [];

    // 2. Generar 30 días consecutivos (desde hace 29 días hasta hoy = 30 días)
    for (let i = 29; i >= 0; i--) {
      const diaCiclo = 30 - i; // Día 1 al 30
      const fecha = fechaHaceDiasUTC(i);

      // Fases realistas del mes
      const esMenstruacion = diaCiclo >= 1 && diaCiclo <= 5;
      const esPrimerDia = diaCiclo === 1;
      const esOvulacion = diaCiclo >= 13 && diaCiclo <= 15;
      const esSobrecargaEmocional =
        (diaCiclo >= 8 && diaCiclo <= 11) || (diaCiclo >= 23 && diaCiclo <= 26);
      const esBienestarEmocional =
        (diaCiclo >= 6 && diaCiclo <= 7) ||
        (diaCiclo >= 16 && diaCiclo <= 21) ||
        diaCiclo === 29;

      // Sangrado
      let nivelSangrado = 'ninguno';
      if (diaCiclo === 1 || diaCiclo === 2) nivelSangrado = 'intenso';
      else if (diaCiclo === 3 || diaCiclo === 4) nivelSangrado = 'moderado';
      else if (diaCiclo === 5) nivelSangrado = 'leve';

      // Dolores y síntomas del día
      const dolores = [];
      const sintomas = [];

      if (esPrimerDia) {
        dolores.push(
          { sintomaId: 'migrana-aura', intensidad: 8 },
          { sintomaId: 'dolor-pelvico', intensidad: 8 },
          { sintomaId: 'dolor-lumbar', intensidad: 7 }
        );
        sintomas.push(
          'migrana-aura',
          'dolor-pelvico',
          'colicos-intensos',
          'dolor-lumbar',
          'nauseas',
          'fatiga-extrema',
          'bochornos'
        );
      } else if (esMenstruacion) {
        const intPelv = diaCiclo <= 3 ? 7 : 5;
        dolores.push(
          { sintomaId: 'dolor-pelvico', intensidad: intPelv },
          { sintomaId: 'dolor-lumbar', intensidad: intPelv - 1 }
        );
        sintomas.push(
          'dolor-pelvico',
          'dolor-lumbar',
          'hinchazon-abdominal',
          'fatiga-extrema'
        );
        if (diaCiclo === 2 || diaCiclo === 3) {
          sintomas.push('dolor-piernas', 'bochornos');
        }
      } else if (esOvulacion) {
        dolores.push(
          { sintomaId: 'dolor-ovulacion', intensidad: 6 },
          { sintomaId: 'dolor-pelvico', intensidad: 5 }
        );
        sintomas.push('dolor-ovulacion', 'dolor-pelvico', 'hinchazon-abdominal', 'sensibilidad-senos');
      } else if (esSobrecargaEmocional) {
        dolores.push({ sintomaId: 'dolor-pelvico', intensidad: 5 });
        sintomas.push('dolor-pelvico', 'hinchazon-abdominal', 'niebla-mental', 'bochornos');
        if (diaCiclo === 9 || diaCiclo === 24) {
          sintomas.push('nauseas', 'fatiga-extrema');
        }
      } else if (esBienestarEmocional) {
        if (diaCiclo % 3 === 0) {
          dolores.push({ sintomaId: 'dolor-pelvico', intensidad: 2 });
          sintomas.push('dolor-pelvico');
        }
      } else {
        dolores.push({ sintomaId: 'dolor-lumbar', intensidad: 3 });
        sintomas.push('dolor-lumbar', 'hinchazon-abdominal');
      }

      // Comidas del día con ingredientes reales y sensaciones posteriores
      const comidas = [];

      if (esSobrecargaEmocional || esMenstruacion) {
        comidas.push({
          momento: 'desayuno',
          ingredientes: ['café', 'leche entera', 'pan de molde blanco'],
          sensacionDespues: ['Hinchazón abdominal', 'Pesadez', 'Náuseas'],
          registradoEn: fecha,
        });
        comidas.push({
          momento: 'almuerzo',
          ingredientes: ['arroz blanco', 'pechuga de pollo', 'zapallo italiano'],
          sensacionDespues: ['Sin molestias', 'Ligera'],
          registradoEn: fecha,
        });
        if (diaCiclo % 2 === 0) {
          comidas.push({
            momento: 'once',
            ingredientes: ['queso mantecoso', 'pan integral'],
            sensacionDespues: ['Hinchazón abdominal', 'Acidez o reflujo'],
            registradoEn: fecha,
          });
        }
      } else {
        comidas.push({
          momento: 'desayuno',
          ingredientes: ['avena', 'semillas de linaza', 'plátano', 'infusión de manzanilla'],
          sensacionDespues: ['Con energía', 'Digestión ligera', 'Sin molestias'],
          registradoEn: fecha,
        });
        comidas.push({
          momento: 'almuerzo',
          ingredientes: ['salmón', 'quínoa', 'palta', 'espinaca'],
          sensacionDespues: ['Con energía', 'Saciada'],
          registradoEn: fecha,
        });
        comidas.push({
          momento: 'cena',
          ingredientes: ['huevo', 'pan de masa madre', 'té de menta'],
          sensacionDespues: ['Ligera', 'Sin molestias'],
          registradoEn: fecha,
        });
      }

      // Actividad física
      const actividadesFisicas = [];
      if (!esPrimerDia && (diaCiclo % 2 === 0 || esBienestarEmocional)) {
        if (esMenstruacion || esSobrecargaEmocional) {
          actividadesFisicas.push({
            nombre: 'yoga suave',
            categoria: 'bajo-impacto',
            intensidad: 'leve',
            sensacionDespues: ['Alivio de dolor', 'Relajada'],
            registradoEn: fecha,
          });
        } else {
          actividadesFisicas.push({
            nombre: diaCiclo % 4 === 0 ? 'pilates' : 'caminata',
            categoria: 'bajo-impacto',
            intensidad: 'moderada',
            sensacionDespues: ['Con energía', 'Alivio de dolor'],
            registradoEn: fecha,
          });
        }
      }

      // Sueño (noche + siesta ocasional)
      const horasNoche = esPrimerDia || esSobrecargaEmocional ? 5.5 : esBienestarEmocional ? 8.0 : 7.0;
      const calidadSueno =
        horasNoche < 6 ? 'malo' : horasNoche >= 8 ? 'excelente' : 'bueno';

      const suenoBloques = [
        {
          tipo: 'noche',
          horas: horasNoche,
          calidad: calidadSueno,
          sensacionDespues: horasNoche < 6 ? ['Cansada al despertar'] : ['Descansada'],
          registradoEn: fecha,
        },
      ];

      let horasTotales = horasNoche;
      if (esMenstruacion && diaCiclo <= 3) {
        suenoBloques.push({
          tipo: 'siesta',
          horas: 1.0,
          calidad: 'regular',
          sensacionDespues: ['Alivio leve'],
          registradoEn: fecha,
        });
        horasTotales += 1.0;
      }

      // Emocionalidad y nivel de estrés
      let emociones = ['Calma'];
      let nivelEstres = 2;

      if (esPrimerDia) {
        emociones = ['Agotada', 'Sensible'];
        nivelEstres = 4;
      } else if (esSobrecargaEmocional) {
        emociones = ['Ansiosa', 'Abrumada', 'Niebla mental'];
        nivelEstres = 4;
      } else if (esBienestarEmocional) {
        emociones = ['Calma', 'Feliz', 'Motivada'];
        nivelEstres = 1;
      } else if (esMenstruacion) {
        emociones = ['Cansada', 'Sensible'];
        nivelEstres = 3;
      }

      registrosSintomas.push({
        userId: usuaria._id,
        fecha,
        nivelSangrado,
        dolores,
        sintomas: Array.from(new Set(sintomas)),
        comidas,
        actividadesFisicas,
        emociones,
        nivelEstres,
        suenoBloques,
        sueno: {
          horas: horasTotales,
          calidad: calidadSueno,
        },
      });

      // Registro correspondiente en Mi Diario (DiaryRecord)
      const medicamentos = [];
      const notasLista = [];

      if (esMenstruacion) {
        medicamentos.push({
          nombre: 'Ácido mefenámico',
          dosis: '500 mg',
          cantidad: 1,
          unidad: 'comprimido',
          tomado: true,
        });
        if (esPrimerDia) {
          medicamentos.push({
            nombre: 'Paracetamol',
            dosis: '500 mg',
            cantidad: 1,
            unidad: 'comprimido',
            tomado: true,
          });
          notasLista.push({
            texto:
              'Día 1 del ciclo: empecé con migraña con aura en la mañana, dolor pélvico fuerte y sangrado abundante al ir al baño.',
            creadaEn: fecha,
          });
        } else if (diaCiclo === 2) {
          notasLista.push({
            texto:
              'Segundo día de sangrado intenso con bochornos en la tarde. Una siesta corta y yoga suave ayudaron a bajar la tensión.',
            creadaEn: fecha,
          });
        } else {
          notasLista.push({
            texto: `Día ${diaCiclo} de menstruación, sangrado disminuyendo gradualmente.`,
            creadaEn: fecha,
          });
        }
      } else if (esOvulacion) {
        medicamentos.push({
          nombre: 'Magnesio bisglicinato',
          dosis: '300 mg',
          cantidad: 1,
          unidad: 'cápsula',
          tomado: true,
        });
        notasLista.push({
          texto: 'Molestia ovulatoria unilateral e hinchazón abdominal moderada.',
          creadaEn: fecha,
        });
      } else if (esSobrecargaEmocional) {
        notasLista.push({
          texto:
            'Semana con mucha carga laboral y ansiedad; noté mayor sensibilidad digestiva tras tomar café con leche y más tensión pélvica.',
          creadaEn: fecha,
        });
      } else if (diaCiclo === 18) {
        medicamentos.push({
          nombre: 'Magnesio bisglicinato',
          dosis: '300 mg',
          cantidad: 1,
          unidad: 'cápsula',
          tomado: true,
        });
        notasLista.push({
          texto:
            'Fin de semana de paseo y descanso: dormí 8 horas, me sentí tranquila y toleré todas las comidas sin hinchazón.',
          creadaEn: fecha,
        });
      } else if (diaCiclo % 5 === 0) {
        notasLista.push({
          texto: 'Día estable, manteniendo hidratación y alimentación antiinflamatoria.',
          creadaEn: fecha,
        });
      }

      registrosDiario.push({
        userId: usuaria._id,
        fecha,
        estaMenstruando: esMenstruacion,
        medicamentos,
        notasLista,
      });
    }

    await SymptomRecord.insertMany(registrosSintomas);
    await DiaryRecord.insertMany(registrosDiario);

    console.log(`SymptomRecord insertados: ${registrosSintomas.length} días`);
    console.log(`DiaryRecord insertados: ${registrosDiario.length} días`);
    console.log('\nCredenciales para probar en la app:');
    console.log(`  Correo: ${CORREO_DEMO}`);
    console.log(`  Clave:  ${CLAVE_DEMO}`);
  } catch (error) {
    console.error('Error al poblar los 30 días de prueba:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

poblar30DiasDemo();