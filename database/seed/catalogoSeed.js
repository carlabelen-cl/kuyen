const path = require('path');

require('../../backend/node_modules/dotenv').config({
  path: path.join(__dirname, '../../backend/.env'),
});

const mongoose = require('../../backend/node_modules/mongoose');
const CatalogItem = require('../../backend/src/models/CatalogItem');

const ALIMENTOS_POR_CATEGORIA = {
  lacteos: [
    'Leche entera', 'Leche descremada', 'Leche sin lactosa', 'Yogur natural',
    'Yogur griego', 'Queso mantecoso', 'Queso fresco', 'Queso rallado', 'Crema de leche', 'Mantequilla',
  ],
  bebidas_vegetales: [
    'Leche de soja', 'Leche de almendras', 'Leche de avena', 'Leche de coco',
  ],
  cereales_panes: [
    'Pan de masa madre', 'Pan integral', 'Pan blanco', 'Pan pita', 'Pan sin gluten',
    'Pan de avena', 'Arroz blanco', 'Arroz integral', 'Fideos tradicionales', 'Fideos sin gluten',
    'Avena', 'Quinoa', 'Harina de arroz', 'Harina de trigo', 'Tortilla de maíz', 'Galletas',
  ],
  proteinas: [
    'Huevo', 'Pollo', 'Pavo', 'Carne de vacuno', 'Carne de cerdo', 'Prietas',
    'Salmón', 'Merluza', 'Atún', 'Mariscos', 'Tofu', 'Jamón',
  ],
  legumbres: [
    'Lentejas', 'Garbanzos', 'Porotos negros', 'Porotos blancos', 'Arvejas', 'Habas', 'Soja',
  ],
  verduras: [
    'Papa', 'Camote', 'Zanahoria', 'Zapallo', 'Espinaca', 'Acelga', 'Lechuga',
    'Tomate', 'Salsa de tomate', 'Palta', 'Brócoli', 'Coliflor', 'Repollo',
    'Cebolla', 'Ajo', 'Pimentón', 'Pepino', 'Champiñones', 'Berenjena', 'Zapallo italiano',
  ],
  frutas: [
    'Plátano', 'Manzana', 'Pera', 'Naranja', 'Mandarina', 'Frutillas', 'Arándanos',
    'Frambuesas', 'Uvas', 'Kiwi', 'Piña', 'Sandía', 'Melón', 'Durazno',
  ],
  grasas_semillas: [
    'Aceite de oliva', 'Aceite vegetal', 'Linaza', 'Chía', 'Nueces', 'Almendras', 'Maní', 'Mantequilla de maní',
  ],
  infusiones_otros: [
    'Café', 'Té negro', 'Té verde', 'Té de jengibre', 'Infusión de cúrcuma',
    'Manzanilla', 'Menta', 'Mate', 'Chocolate negro', 'Chocolate con leche',
    'Azúcar refinada', 'Miel', 'Frituras', 'Bebida gaseosa', 'Alcohol',
  ],
};

const DEPORTES_POR_CATEGORIA = {
  bajo_impacto: [
    'Yoga', 'Pilates', 'Estiramientos', 'Movilidad articular', 'Tai chi',
    'Caminata suave', 'Caminata rápida', 'Natación', 'Hidrogimnasia',
  ],
  fuerza: [
    'Entrenamiento de fuerza', 'Pesas', 'Sentadillas y glúteos', 'Calistenia',
    'Bandas elásticas', 'Funcional moderado',
  ],
  cardio: [
    'Ciclismo', 'Bicicleta estática', 'Trote suave', 'Running', 'Elíptica',
    'Baile', 'Zumba', 'Salto de cuerda', 'HIIT',
  ],
  aire_libre_deportes: [
    'Trekking', 'Senderismo', 'Fútbol', 'Vóleibol', 'Básquetbol', 'Tenis', 'Pádel', 'Escalada',
  ],
};

const SENSACIONES_COMIDA = [
  ['Sin molestias', 'positiva'],
  ['Con energía', 'positiva'],
  ['Ligera', 'positiva'],
  ['Buena digestión', 'positiva'],
  ['Saciada y cómoda', 'positiva'],
  ['Hinchazón abdominal', 'negativa'],
  ['Pesadez estomacal', 'negativa'],
  ['Dolor abdominal o cólicos', 'negativa'],
  ['Gases', 'negativa'],
  ['Acidez o reflujo', 'negativa'],
  ['Náuseas', 'negativa'],
  ['Fatiga o sueño tras comer', 'negativa'],
  ['Niebla mental tras comer', 'negativa'],
  ['Urgencia por ir al baño', 'negativa'],
  ['Inflamación general', 'negativa'],
];

const SENSACIONES_DEPORTE = [
  ['Alivio de dolor pélvico o lumbar', 'positiva'],
  ['Con más energía', 'positiva'],
  ['Relajada y despejada', 'positiva'],
  ['Mejor ánimo', 'positiva'],
  ['Sin molestias', 'positiva'],
  ['Menos hinchazón', 'positiva'],
  ['Fatiga o agotamiento extremo', 'negativa'],
  ['Aumento de dolor pélvico', 'negativa'],
  ['Aumento de dolor lumbar', 'negativa'],
  ['Mareos o debilidad', 'negativa'],
  ['Calambres o tirantez', 'negativa'],
  ['Bochornos o calor excesivo', 'negativa'],
];

const SENSACIONES_SUENO = [
  ['Descansada y con energía', 'positiva'],
  ['Sin dolor al despertar', 'positiva'],
  ['Mente despejada', 'positiva'],
  ['Desperté cansada', 'negativa'],
  ['Sueño interrumpido por dolor', 'negativa'],
  ['Sudoración nocturna o bochornos', 'negativa'],
  ['Rigidez o dolor lumbar al despertar', 'negativa'],
  ['Niebla mental al despertar', 'negativa'],
  ['Somnolencia durante el día', 'negativa'],
];

const ejecutarSeedCatalogo = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('No se encontró MONGODB_URI en backend/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Conectado a MongoDB Atlas');

    const operaciones = [];

    Object.entries(ALIMENTOS_POR_CATEGORIA).forEach(([categoria, lista]) => {
      lista.forEach((etiqueta) => {
        const nombre = etiqueta.trim().toLowerCase();
        operaciones.push({
          updateOne: {
            filter: { tipo: 'alimento', nombre },
            update: { $set: { tipo: 'alimento', nombre, etiqueta, categoria, polaridad: 'neutra' } },
            upsert: true,
          },
        });
      });
    });

    Object.entries(DEPORTES_POR_CATEGORIA).forEach(([categoria, lista]) => {
      lista.forEach((etiqueta) => {
        const nombre = etiqueta.trim().toLowerCase();
        operaciones.push({
          updateOne: {
            filter: { tipo: 'deporte', nombre },
            update: { $set: { tipo: 'deporte', nombre, etiqueta, categoria, polaridad: 'neutra' } },
            upsert: true,
          },
        });
      });
    });

    const agregarSensaciones = (tipo, lista) => {
      lista.forEach(([etiqueta, polaridad]) => {
        const nombre = etiqueta.trim().toLowerCase();
        operaciones.push({
          updateOne: {
            filter: { tipo, nombre },
            update: { $set: { tipo, nombre, etiqueta, categoria: 'sensacion', polaridad } },
            upsert: true,
          },
        });
      });
    };

    agregarSensaciones('sensacion_comida', SENSACIONES_COMIDA);
    agregarSensaciones('sensacion_deporte', SENSACIONES_DEPORTE);
    agregarSensaciones('sensacion_sueno', SENSACIONES_SUENO);

    await CatalogItem.bulkWrite(operaciones);
    console.log(`Catálogo poblado correctamente: ${operaciones.length} ítems procesados.`);
  } catch (error) {
    console.error('Error al poblar catálogo:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

ejecutarSeedCatalogo();