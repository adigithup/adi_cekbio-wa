const router = require('express').Router();
const ctrl = require('../controllers/bandingController');
const { requireLogin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);
router.use(requireLogin);

router.get('/', ctrl.bandingPage);
router.post('/send', ctrl.sendBanding);

module.exports = router;
