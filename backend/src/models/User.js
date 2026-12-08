const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },

    edad: {
      type: Number,
      required: true,
      min: 7,
      max: 99,
      validate: {
        validator: Number.isInteger,
        message: 'La edad debe ser un número entero',
      },
    },

    correo: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]{3,}@[^\s@]{2,}\.[a-zA-Z]{2,}$/, 'Formato de correo inválido'],
    },

    passwordHash: {
      type: String,
      required: true,
    },

    perfilClinico: {
      diagnosticos: {
        type: [String],
        default: [],
        enum: ['Endometriosis', 'Adenomiosis', 'SOMP'],
      },

      etapa: {
        type: String,
        default: null,
      },

      antiguedad: {
        type: String,
        default: null,
      },

      sintomas: {
        type: [String],
        default: [],
      },

      onboardingCompleto: {
        type: Boolean,
        default: false,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);