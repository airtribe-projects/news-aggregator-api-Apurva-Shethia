const { Router } = require('express');
const authenticate = require('../middleware/auth');
const {
    getNews,
    searchArticles,
    markAsRead,
    markAsFavorite,
    getReadArticles,
    getFavoriteArticles,
} = require('../controllers/newsController');

const router = Router();

// All news routes require authentication
router.use(authenticate);

// Static-path routes must come before parameterised /:id routes
router.get('/', getNews);
router.get('/read', getReadArticles);
router.get('/favorites', getFavoriteArticles);
router.get('/search/:keyword', searchArticles);

// Article interaction routes
router.post('/:id/read', markAsRead);
router.post('/:id/favorite', markAsFavorite);

module.exports = router;
