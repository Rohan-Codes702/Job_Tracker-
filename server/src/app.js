const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow requests from the React frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);

// Parse incoming JSON bodies
app.use(express.json());

// Quick health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Job Tracker API is running' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// Handle unknown routes and errors centrally
app.use(notFound);
app.use(errorHandler);

module.exports = app;
