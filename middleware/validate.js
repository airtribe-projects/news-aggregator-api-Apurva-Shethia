/**
 * Input validation middleware helpers.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates POST /users/signup body.
 * Rules:
 *  - name      : required, non-empty string
 *  - email     : required, valid email format
 *  - password  : required, minimum 8 characters
 *  - preferences: optional, but if present must be an array of non-empty strings
 */
function validateSignup(req, res, next) {
    const { name, email, password, preferences } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({ error: 'name is required and must be a non-empty string' });
    }

    if (!email || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ error: 'A valid email address is required' });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: 'password is required and must be at least 8 characters' });
    }

    if (preferences !== undefined) {
        if (!Array.isArray(preferences) || preferences.some((p) => typeof p !== 'string' || p.trim() === '')) {
            return res.status(400).json({ error: 'preferences must be an array of non-empty strings' });
        }
    }

    next();
}

/**
 * Validates PUT /users/preferences body.
 * Rules:
 *  - preferences: required, array of non-empty strings
 */
function validatePreferences(req, res, next) {
    const { preferences } = req.body;

    if (!Array.isArray(preferences)) {
        return res.status(400).json({ error: 'preferences must be an array' });
    }

    if (preferences.some((p) => typeof p !== 'string' || p.trim() === '')) {
        return res.status(400).json({ error: 'each preference must be a non-empty string' });
    }

    next();
}

module.exports = { validateSignup, validatePreferences };
