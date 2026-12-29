const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects private routes by verifying the Bearer JWT and attaching req.user
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('Not authorized. Please log in.');
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      const error = new Error('Not authorized. Token missing.');
      error.statusCode = 401;
      return next(error);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id name email');

    if (!user) {
      const error = new Error('User belonging to this token no longer exists.');
      error.statusCode = 401;
      return next(error);
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };

    return next();
  } catch (err) {
    // JsonWebTokenError and TokenExpiredError are handled centrally as 401
    return next(err);
  }
}

module.exports = protect;
