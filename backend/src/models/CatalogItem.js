const mongoose = require('mongoose');

const catalogItemSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['alimento', 'deporte', 'sensacion_comida', 'sensacion_deporte', 'sensacion_sueno'],
      required: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    etiqueta: {
      type: String,
      required: true,
      trim: true,
    },
    categoria: {
      type: String,
      default: 'general',
      trim: true,
      lowercase: true,
    },
    polaridad: {
      type: String,
      enum: ['positiva', 'negativa', 'neutra'],
      default: 'neutra',
    },
  },
  {
    timestamps: true,
  }
);

catalogItemSchema.index({ tipo: 1, nombre: 1 }, { unique: true });

module.exports = mongoose.model('CatalogItem', catalogItemSchema);