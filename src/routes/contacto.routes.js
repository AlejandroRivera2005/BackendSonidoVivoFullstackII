const router = require('express').Router();
const controlador = require('../controllers/contacto.controller');
const { autenticar, soloAdmin } = require('../middlewares/auth.middleware');
const { limitar } = require('../middlewares/limite.middleware');

router.post('/', limitar(10, 15 * 60 * 1000), controlador.crear);
router.get('/', autenticar, soloAdmin, controlador.listar);

module.exports = router;