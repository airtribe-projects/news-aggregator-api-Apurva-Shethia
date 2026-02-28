const { users, userInteractions, allCachedArticles } = require('../data/store');
const { getNewsForPreferences, searchNews } = require('../services/newsService');

/** Ensure a user's interaction record exists. */
function ensureInteractions(email) {
    if (!userInteractions[email]) {
        userInteractions[email] = { read: new Set(), favorites: new Set() };
    }
    return userInteractions[email];
}

/**
 * GET /news
 * Fetches news articles for the logged-in user based on their preferences.
 * Results are served from cache when fresh; otherwise fetched from GNews API.
 */
async function getNews(req, res) {
    try {
        const user = users[req.user.email];
        const articles = await getNewsForPreferences(user.preferences);
        return res.status(200).json({ news: articles });
    } catch (err) {
        console.error('[getNews] Error:', err.message);
        if (err.message.includes('GNEWS_API key')) {
            return res.status(503).json({ error: 'News service is not configured' });
        }
        if (err.response) {
            // Axios HTTP error from GNews
            return res.status(502).json({ error: 'Failed to fetch news from external API', details: err.response.data });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * GET /news/search/:keyword
 * Searches GNews API for articles matching the keyword.
 */
async function searchArticles(req, res) {
    const { keyword } = req.params;

    if (!keyword || keyword.trim() === '') {
        return res.status(400).json({ error: 'keyword is required' });
    }

    try {
        const articles = await searchNews(keyword.trim());
        return res.status(200).json({ news: articles });
    } catch (err) {
        console.error('[searchArticles] Error:', err.message);
        if (err.message.includes('GNEWS_API key')) {
            return res.status(503).json({ error: 'News service is not configured' });
        }
        if (err.response) {
            return res.status(502).json({ error: 'Failed to search news from external API', details: err.response.data });
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

/**
 * POST /news/:id/read
 * Marks the article with the given ID as read for the authenticated user.
 */
function markAsRead(req, res) {
    const { id } = req.params;

    if (!allCachedArticles[id]) {
        return res.status(404).json({ error: 'Article not found' });
    }

    const interactions = ensureInteractions(req.user.email);
    interactions.read.add(id);
    return res.status(200).json({ message: 'Article marked as read', articleId: id });
}

/**
 * POST /news/:id/favorite
 * Marks the article with the given ID as a favorite for the authenticated user.
 */
function markAsFavorite(req, res) {
    const { id } = req.params;

    if (!allCachedArticles[id]) {
        return res.status(404).json({ error: 'Article not found' });
    }

    const interactions = ensureInteractions(req.user.email);
    interactions.favorites.add(id);
    return res.status(200).json({ message: 'Article marked as favorite', articleId: id });
}

/**
 * GET /news/read
 * Returns all articles the authenticated user has marked as read.
 */
function getReadArticles(req, res) {
    const interactions = ensureInteractions(req.user.email);
    const articles = [...interactions.read]
        .map((id) => allCachedArticles[id])
        .filter(Boolean);
    return res.status(200).json({ news: articles });
}

/**
 * GET /news/favorites
 * Returns all articles the authenticated user has marked as favorites.
 */
function getFavoriteArticles(req, res) {
    const interactions = ensureInteractions(req.user.email);
    const articles = [...interactions.favorites]
        .map((id) => allCachedArticles[id])
        .filter(Boolean);
    return res.status(200).json({ news: articles });
}

module.exports = {
    getNews,
    searchArticles,
    markAsRead,
    markAsFavorite,
    getReadArticles,
    getFavoriteArticles,
};

