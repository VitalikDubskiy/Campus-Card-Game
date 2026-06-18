const User = require('../models/users');
const checkToken = require('../controllers/token');

class UserController {
  static async getProfile(req, res) {
    const token = checkToken(req.cookies.token);
    const usersData = await User.getProfile(token.id);

    return res.json(usersData);
  }

  static async changeData(req, res) {
    const result = await User.changeUserData(req.body);

    if (!result.success) {
      return res.json(result);
    }

    res.cookie('token', result.token, {
      secure: false,
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7
    });

    return res.json({
      success: true,
      message: 'Your data has been updated!',
    });
  }

  static async deleteAccount(req, res) {
    await User.deleteAccount(req.body);
    res.clearCookie('token');
    res.json({ success: true });
  }

  static async updatePoints(req, res) {
    await User.updatePoints(req.body);
  }

  static async getLeaders(req, res) {
    const result = await User.getLeaders(Number(req.query.page));
    result.total = result.total > 15 ? Math.ceil(result.total / 15) : 0;
    res.json(result);
  }
}

module.exports = UserController;
