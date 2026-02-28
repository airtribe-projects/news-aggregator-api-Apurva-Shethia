const { Router } = require('express');
const authenticate = require('../middleware/auth');
const { validateSignup, validatePreferences } = require('../middleware/validate');
const {
    signup,
    login,
    getPreferences,
    updatePreferences,
} = require('../controllers/userController');

const router = Router();

// Public routes
router.post('/signup', validateSignup, signup);
router.post('/login', login);

// Protected routes (require valid JWT)
router.get('/preferences', authenticate, getPreferences);
router.put('/preferences', authenticate, validatePreferences, updatePreferences);

module.exports = router;
