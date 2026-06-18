const jwt = require('jsonwebtoken');
const JWTSECRET = 'race01';

function checkToken(token) {
  if (!token) return false;

  try {
    const decoded = jwt.verify(token, JWTSECRET);
    return {
      id: decoded.id,
      username: decoded.username,
      avatar: decoded.avatar
    };
  } catch (err) {
    return false;
  }
}

module.exports = checkToken;