const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const HTMLController = require('../controllers/htmlController');
const UserController = require('../controllers/userController');
const MatchController = require('../controllers/matchContoller');
const CardController = require('../controllers/cardController');

router.get('/logout', AuthController.logout);
router.get('/', HTMLController.getLoginPage);
router.get('/signup', HTMLController.getSignupPage);
router.get('/home', HTMLController.getHomePage);
router.get('/forgot-password', HTMLController.getForgotPasswordPage);
router.get('/reset-password', HTMLController.getResetPasswordPage);

router.get('/game-screen', HTMLController.getGamePage);
router.get('/game-over', HTMLController.getWinLosePage);

router.post('/api/auth/login', AuthController.login);
router.post('/api/auth/signup', AuthController.signup);
router.post('/api/auth/password-reset/send', AuthController.sendEmail);
router.post('/api/auth/password-reset/confirm', AuthController.resetPassword);


router.get('/api/users/me', UserController.getProfile);
router.patch('/api/users/me', UserController.changeData);
router.delete('/api/users/me', UserController.deleteAccount);
router.patch('/api/users/me/points', UserController.updatePoints);

router.get('/api/matches/history/me', MatchController.getUsersHistory);
router.get('/api/matches/history/me/stats', MatchController.getUsersHistoryStats);
router.get('/api/matches/history/global', MatchController.getGlobalHistory);
router.get('/api/leaders', UserController.getLeaders)


router.get('/api/cards', CardController.getCards);

module.exports = router;
