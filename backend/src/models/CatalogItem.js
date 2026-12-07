const mongoose = require('mongoose');

const catalogItemSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['alimento', 'deporte'],
      required: true,
    },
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
  },
  {
    timestamps: true,
  }
);

catalogItemSchema.index({ tipo: 1, nombre: 1 }, { unique: true });

module.exports = mongoose.model('CatalogItem', catalogItemSchema);