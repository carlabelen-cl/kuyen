const express = require('express');
const {
  guardarRegistroSintomas,
  obtenerRegistrosSintomas,
  buscarCatalogo,
} = require('../controllers/symptomRecordController');
const verificarToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verificarToken);
router.post('/', guardarRegistroSintomas);
router.get('/', obtenerRegistrosSintomas);
router.get('/catalogo', buscarCatalogo);

module.exports = router;