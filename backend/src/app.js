const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const perfilRoutes = require('./routes/perfilRoutes');
const sintomasRoutes = require('./routes/sintomasRoutes');
const diaryRoutes = require('./routes/diaryRoutes');
const symptomRecordRoutes = require('./routes/symptomRecordRoutes');
const patronesRoutes = require('./routes/patronesRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/sintomas', sintomasRoutes);
app.use('/api/diario', diaryRoutes);
app.use('/api/registro-sintomas', symptomRecordRoutes);
app.use('/api/patrones', patronesRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    mensaje: 'Bienvenida a la API de Kuyén',
  });
});

module.exports = app;