const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const perfilRoutes = require('./routes/perfilRoutes');
const sintomasRoutes = require('./routes/sintomasRoutes');
const dailyRecordRoutes = require('./routes/dailyRecordRoutes');
const diaryRoutes = require('./routes/diaryRoutes');
const symptomRecordRoutes = require('./routes/symptomRecordRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/sintomas', sintomasRoutes);
app.use('/api/registros', dailyRecordRoutes);
app.use('/api/diario', diaryRoutes);
app.use('/api/registro-sintomas', symptomRecordRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    mensaje: 'Bienvenida a la API de Kuyén',
  });
});

module.exports = app;