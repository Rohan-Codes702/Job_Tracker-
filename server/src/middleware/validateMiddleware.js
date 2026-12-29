const { validationResult } = require('express-validator');

// Checks express-validator results and returns a 400 error if any rule failed
function validate(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const error = new Error('Validation failed');
  error.statusCode = 400;
  error.errorsList = result.array().map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return next(error);
}

module.exports = validate;
