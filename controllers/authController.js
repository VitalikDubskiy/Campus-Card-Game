const User = require('../models/users');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
const JWTSECRET = 'race01';

class AuthController {
  static async signup(req, res) {
    const newUser = new User(req.body);
    try {
      await newUser.save();
      res.json({ 
        success: true,
        message: 'User has been created!'
       });
    } catch (e){
      res.json({
        success: false,
        message: `User with such ${e.message.split('users.')[1].slice(0, -1).toUpperCase()} already exists!`
      });
    }
  }

  static async login(req, res) {
    const { username, password } = req.body;
    const result = await User.findUser(username, password);

    if (!result) {
      return res.json({ 
        success: false, 
        message: 'Invalid username or password!' 
      });
    }

    const token = jwt.sign({ id: result.id, username, avatar: result.avatar }, JWTSECRET);
    res.cookie('token', token, {
      secure: false,
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7
    });

    return res.json({ success: true });
  }

  static logout(req, res) {
    res.clearCookie('token');
    res.redirect('/');
  }

  static async sendEmail(req, res) {
    const email = req.body.email;
    const data = await User.findUserByEmailOrId(email);

    if (!data) {
      return res.json({ success: false });
    }

    const { id, password_hash } = data;
    const resetToken = jwt.sign({ id }, `${JWTSECRET}${password_hash}`, {expiresIn: '15m'});

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'web.sprint08@gmail.com',
        pass: 'phomzaadwtfhaijd' 
      }
    });

    const mailOptions = {
      from: '"MARVEL BATTLES Support" <web.sprint08@gmail.com>',
      to: email,
      subject: 'Password Recovery',
      html: `
    <div style="background-color: #1a1a1a; padding: 40px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #ffffff; text-align: center; border-radius: 10px;">
      <h1 style="color: #e62429; text-transform: uppercase; letter-spacing: 2px;">Identity Verification</h1>
      <p style="font-size: 16px; line-height: 1.5; color: #cccccc;">
        We received a request to reset your access to the <strong>MARVEL BATTLES</strong> portal. <br> 
        If this was you, click the button below to secure your account.
      </p>
      
      <div style="margin: 30px 0;">
        <a href="http://localhost:3000/reset-password?token=${resetToken}" 
           style="background-color: #e62429; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; text-transform: uppercase; box-shadow: 0 4px 8px rgba(230, 36, 41, 0.3);">
           Reset Password
        </a>
      </div>

      <p style="font-size: 12px; color: #777;">
        This link is active for <span style="color: #e62429;">15 minutes</span>. <br>
        If you didn't request this, you can safely ignore this transmission.
      </p>
      
      <hr style="border: 0; border-top: 1px solid #333; margin: 20px 0;">
      
      <p style="font-size: 10px; color: #555; text-transform: uppercase; letter-spacing: 1px;">
        © 2026 MARVEL BATTLES
      </p>
    </div>
  `
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        res.json({ 
          success: false, 
          message: `${error.message}`
        });
      } else {
        res.json({ success: true });
      }
    });
  }

  static async resetPassword(req, res) {
    const { token, newPassword } = req.body;

    try {
      const decode = jwt.decode(token);
      
      if (!decode) {
        return res.json({
          success: false,
          message: `Invalid token! <br> <br> <a href="/" style="text-decoration: none">GO TO LOGIN</a>`
        });
      }

      const user = await User.findUserByEmailOrId(decode.id);
      jwt.verify(token, `${JWTSECRET}${user.password_hash}`);

      await User.resetPassword(decode.id, newPassword);

      return res.json({
        success: true,
        message: 'Password has been changed!'
      });
    } catch (e) {
      let message = `Reset link already expires! <br> <br> <a href="/" style="text-decoration: none">GO TO LOGIN</a>`;

      if (e.name !== 'TokenExpiredError') {
        message = `Password has already been changed! <br> <br> <a href="/" style="text-decoration: none">GO TO LOGIN</a>`;
      }

      return res.json({
        success: false,
        message 
      });
    }
  }
}

module.exports = AuthController;
