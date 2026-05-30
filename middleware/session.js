const { getUserById, saveUser } = require('../config/database');

function loadUser(req, res, next) {
  if (req.session && req.session.userId) {
    const user = getUserById(req.session.userId);
    if (user) {
      req.user = user;
      res.locals.user = user;
      return next();
    }
    delete req.session.userId;
  }
  res.locals.user = null;
  next();
}

module.exports = { loadUser };
