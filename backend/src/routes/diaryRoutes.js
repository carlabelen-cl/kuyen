const express = require('express');
const { guardarDiario, obtenerDiarios } = require('../controllers/diaryController');
const verificarToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verificarToken);
router.post('/', guardarDiario);
router.get('/', obtenerDiarios);

module.exports = router;