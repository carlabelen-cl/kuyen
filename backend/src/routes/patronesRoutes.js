const express = require('express');
const router = express.Router();
const verificarToken = require('../middleware/authMiddleware');
const patronesController = require('../controllers/patronesController');

router.get('/', verificarToken, patronesController.obtenerPatrones);

module.exports = router;