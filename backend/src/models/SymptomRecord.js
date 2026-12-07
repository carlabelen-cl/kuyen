const mongoose = require('mongoose');

const dolorSchema = new mongoose.Schema(
  {
    sintomaId: {
      type: String,
      required: true,
      trim: true,
    },
    intensidad: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
  },
  { _id: false }
);

const comidaSchema = new mongoose.Schema(
  {
    momento: {
      type: String,
      enum: ['desayuno', 'almuerzo', 'once', 'cena', 'snack'],
      default: 'almuerzo',
    },
    ingredientes: {
      type: [String],
      default: [],
    },
    sensacionDespues: {
      type: [String],
      default: [],
    },
    registradoEn: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const actividadSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    categoria: {
      type: String,
      default: 'general',
      trim: true,
      lowercase: true,
    },
    intensidad: {
      type: String,
      enum: ['leve', 'moderada', 'intensa'],
      required: true,
    },
    sensacionDespues: {
      type: [String],
      default: [],
    },
    registradoEn: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const suenoBloqueSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['noche', 'siesta'],
      default: 'noche',
    },
    horas: {
      type: Number,
      required: true,
      min: 0.5,
      max: 24,
    },
    calidad: {
      type: String,
      enum: ['muy-malo', 'malo', 'regular', 'bueno', 'excelente', ''],
      default: 'regular',
    },
    sensacionDespues: {
      type: [String],
      default: [],
    },
    registradoEn: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const symptomRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fecha: {
      type: Date,
      required: true,
    },
    nivelSangrado: {
      type: String,
      enum: ['ninguno', 'leve', 'moderado', 'intenso'],
      default: 'ninguno',
    },
    dolores: {
      type: [dolorSchema],
      default: [],
    },
    sintomas: {
      type: [String],
      default: [],
    },
    comidas: {
      type: [comidaSchema],
      default: [],
    },
    actividadesFisicas: {
      type: [actividadSchema],
      default: [],
    },
    emociones: {
      type: [String],
      default: [],
    },
    nivelEstres: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    suenoBloques: {
      type: [suenoBloqueSchema],
      default: [],
    },
    sueno: {
      horas: {
        type: Number,
        min: 0,
        max: 24,
        default: null,
      },
      calidad: {
        type: String,
        enum: ['muy-malo', 'malo', 'regular', 'bueno', 'excelente', ''],
        default: '',
      },
    },
  },
  {
    timestamps: true,
  }
);


symptomRecordSchema.index({ userId: 1, fecha: 1 }, { unique: true });

module.exports = mongoose.model('SymptomRecord', symptomRecordSchema);