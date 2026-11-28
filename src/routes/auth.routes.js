const express = require('express');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { autenticar } = require('../middlewares/auth.middleware');

const { limitar } = require('../middlewares/limite.middleware');

router.post('/registro', limitar(10, 15 * 60 * 1000), authController.registro);
router.post('/login', limitar(20, 15 * 60 * 1000), authController.login);

router.get('/perfil', autenticar, authController.perfil);

module.exports = router;