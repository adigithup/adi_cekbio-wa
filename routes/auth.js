const router = require('express').Router();
const auth = require('../controllers/authController');
const { requireLogin, redirectIfLoggedIn } = require('../middleware/auth');
const { loadUser } = require('../middleware/session');

router.use(loadUser);

router.get('/', (req, res) => res.redirect(req.session.userId ? '/dashboard' : '/login'));
router.get('/login', redirectIfLoggedIn, auth.loginPage);
router.post('/login', redirectIfLoggedIn, auth.login);
router.get('/register', redirectIfLoggedIn, auth.registerPage);
router.post('/register', redirectIfLoggedIn, auth.register);
router.post('/logout', auth.logout);
router.get('/logout', auth.logout);
router.get('/profile', requireLogin, auth.profilePage);
router.post('/profile/update', requireLogin, auth.updateProfile);

module.exports = router;
