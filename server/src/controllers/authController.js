const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      const error = new Error('An account with that email already exists.');
      error.statusCode = 409;
      return next(error);
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    const token = signToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/auth/logout
// JWTs are stateless, so logout simply confirms the request; the client discards the token.
function logout(req, res) {
  res.status(200).json({ message: 'Logged out successfully.' });
}

// GET /api/auth/me
function getMe(req, res) {
  res.status(200).json({ user: req.user });
}

module.exports = { register, login, logout, getMe };
