const checkToken = require('./token');
const path = require('path');

class HTMLController {
  static getLoginPage(req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const token = checkToken(req.cookies.token);

    if (token.id) {
      return res.redirect('/home');
    }

    res.sendFile(path.join(__dirname, '..', 'views', 'login.html'));
  }

  static getHomePage(req, res) {
    const token = checkToken(req.cookies.token);

    if (token.id) {
      return res.sendFile(path.join(__dirname, '..', 'views', 'home.html'));
    }

    res.redirect('/');
  }

  static getSignupPage(req, res) {
    const token = checkToken(req.cookies.token);

    if (token.id) {
      return res.redirect('/home');
    }

    res.sendFile(path.join(__dirname, '..', 'views', 'signup.html'));
  }

  static getForgotPasswordPage(req, res) {
    const token = checkToken(req.cookies.token);

    if (token.id) {
      return res.redirect('/home');
    }

    res.sendFile(path.join(__dirname, '..', 'views', 'forgot-password.html'));
  }

  static getResetPasswordPage(req, res) {
    const token = checkToken(req.cookies.token);
    const urlToken = req.query.token;

    if (token.id || !urlToken) {
      return res.redirect('/home');
    }

    res.sendFile(path.join(__dirname, '..', 'views', 'reset-password.html'));
  }

  static getGamePage (req, res) {
    res.sendFile(path.join(__dirname, '..', 'views', 'game.html'));
  }

  static getWinLosePage(req, res) {
    res.sendFile(path.join(__dirname, '..', 'views', 'game-over.html'));
  }
}

module.exports = HTMLController;
