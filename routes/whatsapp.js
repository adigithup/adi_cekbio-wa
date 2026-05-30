const router = require('express').Router();
const ctrl = require('../controllers/whatsappController');
const { requireLogin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);
router.use(requireLogin);

router.get('/', ctrl.index);
router.post('/create', ctrl.createSession);
router.get('/:id/qr', ctrl.getQR);
router.post('/:id/reconnect', ctrl.reconnect);
router.post('/:id/delete', ctrl.deleteSession);
router.get('/:id/status', ctrl.status);

module.exports = router;
