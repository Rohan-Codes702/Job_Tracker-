const express = require('express');
const { body, param, query } = require('express-validator');
const protect = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { STATUSES } = require('../models/Application');
const {
  getStats,
  getApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');

const router = express.Router();

const SORT_OPTIONS = [
  'dateApplied_desc',
  'dateApplied_asc',
  'followUpDate_asc',
  'followUpDate_desc',
];

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const idValidation = [
  param('id').isMongoId().withMessage('Invalid application ID'),
];

const listQueryValidation = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(STATUSES)
    .withMessage(`Status filter must be one of: ${STATUSES.join(', ')}`),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(SORT_OPTIONS)
    .withMessage(`Sort must be one of: ${SORT_OPTIONS.join(', ')}`),
  query('search')
    .optional()
    .isString()
    .isLength({ max: 100 })
    .withMessage('Search text cannot exceed 100 characters'),
];

const createValidation = [
  body('company')
    .trim()
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters'),
  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role title is required')
    .isLength({ max: 100 })
    .withMessage('Role title cannot exceed 100 characters'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('dateApplied')
    .notEmpty()
    .withMessage('Date applied is required')
    .custom(isValidDateOnly)
    .withMessage('Date applied must be a valid YYYY-MM-DD date'),
  body('followUpDate')
    .optional({ values: 'null' })
    .custom((value) => value === '' || isValidDateOnly(value))
    .withMessage('Follow-up date must be a valid YYYY-MM-DD date'),
  body('notes')
    .optional()
    .isString()
    .withMessage('Notes must be text')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
];

const updateValidation = [
  ...idValidation,
  body('company')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Company name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters'),
  body('role')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Role title cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Role title cannot exceed 100 characters'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('dateApplied')
    .optional()
    .notEmpty()
    .withMessage('Date applied cannot be empty')
    .custom(isValidDateOnly)
    .withMessage('Date applied must be a valid YYYY-MM-DD date'),
  body('followUpDate')
    .optional({ values: 'null' })
    .custom((value) => value === '' || isValidDateOnly(value))
    .withMessage('Follow-up date must be a valid YYYY-MM-DD date'),
  body('notes')
    .optional()
    .isString()
    .withMessage('Notes must be text')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
];

// All application routes require authentication
router.use(protect);

// Keep /stats before /:id so "stats" is not parsed as an ID
router.get('/stats', getStats);
router.get('/', listQueryValidation, validate, getApplications);
router.get('/:id', idValidation, validate, getApplicationById);
router.post('/', createValidation, validate, createApplication);
router.put('/:id', updateValidation, validate, updateApplication);
router.delete('/:id', idValidation, validate, deleteApplication);

module.exports = router;
