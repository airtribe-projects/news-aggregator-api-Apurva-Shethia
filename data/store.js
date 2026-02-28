/**
 * In-memory data store.
 *
 * users: { [email]: { name, email, passwordHash, preferences: [] } }
 *
 * newsCache: { [topic]: { articles: [], cachedAt: Date } }
 *   Articles contain a stable `id` derived from their URL (base64).
 *
 * userInteractions: { [email]: { read: Set<id>, favorites: Set<id> } }
 *   Tracks which article IDs each user has read / favorited.
 *
 * allCachedArticles: { [id]: articleObject }
 *   Flat lookup for every article we have ever cached.
 */
const users = {};
const newsCache = {};
const userInteractions = {};
const allCachedArticles = {};

module.exports = { users, newsCache, userInteractions, allCachedArticles };
