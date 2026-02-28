const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { users } = require('../data/store');

const JWT_SECRET = process.env.JWT_SECRET || 'news_aggregator_secret';
const SALT_ROUNDS = 10;

/**
 * POST /users/signup
 * Registers a new user with a bcrypt-hashed password.
 * Input validation is handled by middleware/validate.js (validateSignup).
 */
async function signup(req, res) {
    const { name, email, password, preferences } = req.body;

    if (users[email]) {
        return res.status(409).json({ error: 'User already exists' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        users[email] = {
            name: name.trim(),
            email: email.toLowerCase(),
            passwordHash,
            preferences: Array.isArray(preferences) ? preferences.map((p) => p.trim()) : [],
        };

        return res.status(200).json({ message: 'User registered successfully' });
    } catch (err) {
        console.error('[signup] Error:', err.message);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * POST /users/login
 * Validates credentials and returns a signed JWT token on success.
 */
async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'email and password are required' });
    }

    try {
        const user = users[email] || users[email?.toLowerCase()];
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const match = await bcrypt.compare(password, user.passwordHash);
        if (!match) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { email: user.email, name: user.name },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.status(200).json({ token });
    } catch (err) {
        console.error('[login] Error:', err.message);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * GET /users/preferences
 * Returns the authenticated user's news preferences.
 */
function getPreferences(req, res) {
    const user = users[req.user.email];
    return res.status(200).json({ preferences: user.preferences });
}

/**
 * PUT /users/preferences
 * Replaces the authenticated user's news preferences.
 * Input validation is handled by middleware/validate.js (validatePreferences).
 */
function updatePreferences(req, res) {
    const { preferences } = req.body;
    const trimmed = preferences.map((p) => p.trim());
    users[req.user.email].preferences = trimmed;
    return res.status(200).json({ message: 'Preferences updated', preferences: trimmed });
}

module.exports = { signup, login, getPreferences, updatePreferences };
