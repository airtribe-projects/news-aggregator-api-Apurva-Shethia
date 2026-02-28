const axios = require('axios');
const { newsCache, allCachedArticles } = require('../data/store');

const GNEWS_BASE_URL = 'https://gnews.io/api/v4/search';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const PERIODIC_REFRESH_MS = 15 * 60 * 1000; // refresh cache every 15 minutes
const ARTICLES_PER_TOPIC = 5;

/** Generate a stable, URL-safe ID for an article from its URL. */
function makeArticleId(url) {
    return Buffer.from(url).toString('base64url');
}

/**
 * Fetch articles for a single topic from the GNews API.
 * Returns an array of article objects or throws on error.
 */
async function fetchFromGNews(topic) {
    const apiKey = process.env.GNEWS_API;
    if (!apiKey) {
        throw new Error('GNEWS_API key is not configured');
    }

    const response = await axios.get(GNEWS_BASE_URL, {
        params: {
            q: topic,
            lang: 'en',
            max: ARTICLES_PER_TOPIC,
            apikey: apiKey,
        },
        timeout: 8000,
    });

    const rawArticles = response.data.articles || [];
    return rawArticles.map((article) => {
        const id = makeArticleId(article.url);
        return {
            id,
            title: article.title,
            description: article.description,
            url: article.url,
            image: article.image,
            publishedAt: article.publishedAt,
            source: article.source,
            topic,
        };
    });
}

/**
 * Return cached articles for a topic, refreshing the cache if it is stale.
 * Falls back to stale cache if the API call fails.
 */
async function getArticlesForTopic(topic) {
    const cached = newsCache[topic];
    const now = Date.now();

    if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
        return cached.articles;
    }

    try {
        const articles = await fetchFromGNews(topic);
        // Store in topic cache
        newsCache[topic] = { articles, cachedAt: now };
        // Register every article in the flat lookup
        articles.forEach((a) => (allCachedArticles[a.id] = a));
        return articles;
    } catch (err) {
        // If we have stale data, return it rather than failing
        if (cached) {
            console.warn(`GNews fetch failed for topic "${topic}", serving stale cache:`, err.message);
            return cached.articles;
        }
        throw err;
    }
}

/**
 * Return all news articles for an array of preference topics.
 * Fetches each topic in parallel.
 */
async function getNewsForPreferences(preferences) {
    if (!preferences || preferences.length === 0) {
        return [];
    }

    const results = await Promise.allSettled(
        preferences.map((topic) => getArticlesForTopic(topic))
    );

    const articles = [];
    results.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
            articles.push(...result.value);
        } else {
            console.warn(`Failed to fetch news for topic "${preferences[idx]}":`, result.reason?.message);
        }
    });

    return articles;
}

/**
 * Search GNews for a keyword. Results are not cached to keep search fresh.
 */
async function searchNews(keyword) {
    const apiKey = process.env.GNEWS_API;
    if (!apiKey) {
        throw new Error('GNEWS_API key is not configured');
    }

    const response = await axios.get(GNEWS_BASE_URL, {
        params: {
            q: keyword,
            lang: 'en',
            max: 10,
            apikey: apiKey,
        },
        timeout: 8000,
    });

    const rawArticles = response.data.articles || [];
    return rawArticles.map((article) => {
        const id = makeArticleId(article.url);
        const enriched = {
            id,
            title: article.title,
            description: article.description,
            url: article.url,
            image: article.image,
            publishedAt: article.publishedAt,
            source: article.source,
            topic: keyword,
        };
        allCachedArticles[id] = enriched;
        return enriched;
    });
}

/**
 * Periodically refresh the cache for all currently cached topics so that
 * news stays fresh without waiting for user requests.
 */
function startPeriodicCacheRefresh() {
    setInterval(async () => {
        const topics = Object.keys(newsCache);
        if (topics.length === 0) return;

        console.log(`[Cache Refresh] Refreshing ${topics.length} topic(s): ${topics.join(', ')}`);

        await Promise.allSettled(
            topics.map(async (topic) => {
                try {
                    const articles = await fetchFromGNews(topic);
                    newsCache[topic] = { articles, cachedAt: Date.now() };
                    articles.forEach((a) => (allCachedArticles[a.id] = a));
                } catch (err) {
                    console.warn(`[Cache Refresh] Failed for topic "${topic}":`, err.message);
                }
            })
        );
    }, PERIODIC_REFRESH_MS);
}

module.exports = { getNewsForPreferences, searchNews, startPeriodicCacheRefresh };
