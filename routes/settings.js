const router = require('express').Router();
const { getSettings, saveSettings, getMtTexts, saveMtTexts } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);
router.use(requireAdmin);

router.get('/', (req, res) => {
  res.render('settings', {
    title: 'Settings - ADI FIX MERAH',
    activeTab: 'settings',
    settings: getSettings(),
    templates: getMtTexts(),
    user: req.user
  });
});

module.exports = router;
