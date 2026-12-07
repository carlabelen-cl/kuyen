const mongoose = require('mongoose');

const medicamentoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    dosis: {
      type: String,
      default: '',
      trim: true,
    },
    cantidad: {
      type: Number,
      min: 0,
      default: 1,
    },
    unidad: {
      type: String,
      default: 'unidad',
      trim: true,
    },
    tomado: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const diaryRecordSchema = new mongoose.Schema(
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
    estaMenstruando: {
      type: Boolean,
      default: false,
    },
    medicamentos: {
      type: [medicamentoSchema],
      default: [],
    },
    notas: {
      type: String,
      default: '',
      maxlength: 500,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

diaryRecordSchema.index({ userId: 1, fecha: 1 }, { unique: true });

module.exports = mongoose.model('DiaryRecord', diaryRecordSchema);