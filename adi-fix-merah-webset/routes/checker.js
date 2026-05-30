const router = require('express').Router();
const ctrl = require('../controllers/checkerController');
const { requireLogin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);
router.use(requireLogin);

router.get('/bio',        ctrl.cekBioPage);
router.post('/bio',       (req, res) => ctrl.doCheck(req, res, 'bio'));
router.get('/nomor',      ctrl.cekNomorPage);
router.post('/nomor',     (req, res) => ctrl.doCheck(req, res, 'registered'));
router.get('/repe',       ctrl.cekRepePage);
router.post('/repe',      (req, res) => ctrl.doCheck(req, res, 'repe'));
router.get('/meta',       ctrl.cekBioPage);
router.post('/meta',      (req, res) => ctrl.doCheck(req, res, 'meta'));

router.get('/export/:id/:format', ctrl.exportResult);

module.exports = router;
