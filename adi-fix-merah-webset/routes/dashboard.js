const router = require('express').Router();
const ctrl = require('../controllers/dashboardController');
const { requireLogin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);
router.use(requireLogin);

router.get('/', ctrl.index);
router.get('/history', ctrl.history);

module.exports = router;
