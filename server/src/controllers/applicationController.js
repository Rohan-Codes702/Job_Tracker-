const mongoose = require('mongoose');
const Application = require('../models/Application');

const ALLOWED_FIELDS = ['company', 'role', 'status', 'dateApplied', 'followUpDate', 'notes'];
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Escape user input before building a RegExp so special characters act literally
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Parse "YYYY-MM-DD" as UTC midnight so dates never shift by timezone
function parseDateOnly(value) {
  if (value === null || value === '') return null;
  if (typeof value === 'string' && DATE_ONLY_REGEX.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return date;
    }
  }
  return value;
}

// Copy only allowlisted fields so callers can never set or change "user" or other internals
function pickAllowedFields(body) {
  const data = {};

  for (const field of ALLOWED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (field === 'dateApplied' || field === 'followUpDate') {
        data[field] = parseDateOnly(body[field]);
      } else {
        data[field] = body[field];
      }
    }
  }

  return data;
}

// Format date fields back as YYYY-MM-DD strings (UTC) to keep form/DB/list aligned
function formatApplication(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    id: obj._id.toString(),
    user: obj.user.toString(),
    company: obj.company,
    role: obj.role,
    status: obj.status,
    dateApplied: obj.dateApplied ? new Date(obj.dateApplied).toISOString().slice(0, 10) : null,
    followUpDate: obj.followUpDate ? new Date(obj.followUpDate).toISOString().slice(0, 10) : null,
    notes: obj.notes || '',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

// GET /api/applications/stats
async function getStats(req, res, next) {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const results = await Application.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const stats = {
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
      total: 0,
    };

    for (const row of results) {
      if (Object.prototype.hasOwnProperty.call(stats, row._id)) {
        stats[row._id] = row.count;
        stats.total += row.count;
      }
    }

    return res.status(200).json(stats);
  } catch (err) {
    return next(err);
  }
}

// GET /api/applications
async function getApplications(req, res, next) {
  try {
    const { search, status, sort = 'dateApplied_desc' } = req.query;
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const filter = { user: userObjectId };

    if (status) {
      filter.status = status;
    }

    if (typeof search === 'string' && search.trim() !== '') {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { company: { $regex: safeSearch, $options: 'i' } },
        { role: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    let applications;

    if (sort === 'followUpDate_asc' || sort === 'followUpDate_desc') {
      const direction = sort === 'followUpDate_asc' ? 1 : -1;
      // Push records without a follow-up date to the end regardless of direction
      applications = await Application.aggregate([
        { $match: filter },
        {
          $addFields: {
            missingFollowUp: {
              $cond: [{ $ifNull: ['$followUpDate', false] }, 0, 1],
            },
          },
        },
        { $sort: { missingFollowUp: 1, followUpDate: direction, createdAt: -1 } },
        { $project: { missingFollowUp: 0 } },
      ]);
    } else {
      const direction = sort === 'dateApplied_asc' ? 1 : -1;
      applications = await Application.find(filter).sort({ dateApplied: direction, createdAt: -1 });
    }

    return res.status(200).json({
      applications: applications.map(formatApplication),
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/applications/:id
async function getApplicationById(req, res, next) {
  try {
    // Scope query by req.user.id so another user's ID returns 404 (not 403)
    const application = await Application.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!application) {
      const error = new Error('Application not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({ application: formatApplication(application) });
  } catch (err) {
    return next(err);
  }
}

// POST /api/applications
async function createApplication(req, res, next) {
  try {
    const allowedData = pickAllowedFields(req.body);
    // Always set user from the verified token, never from req.body
    const application = await Application.create({
      ...allowedData,
      user: req.user.id,
    });

    return res.status(201).json({ application: formatApplication(application) });
  } catch (err) {
    return next(err);
  }
}

// PUT /api/applications/:id
async function updateApplication(req, res, next) {
  try {
    const updates = pickAllowedFields(req.body);

    const application = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!application) {
      const error = new Error('Application not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({ application: formatApplication(application) });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/applications/:id
async function deleteApplication(req, res, next) {
  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!application) {
      const error = new Error('Application not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({ message: 'Application deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStats,
  getApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
  escapeRegex,
};
