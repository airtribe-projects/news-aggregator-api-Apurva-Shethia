require('dotenv').config();
const express = require('express');
const userRoutes = require('./routes/userRoutes');
const newsRoutes = require('./routes/newsRoutes');
const { startPeriodicCacheRefresh } = require('./services/newsService');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/users', userRoutes);
app.use('/news', newsRoutes);

// Global error handler
app.use((err, req, res, next) => {
    console.error('[Unhandled Error]', err);
    res.status(500).json({ error: 'Unexpected internal server error' });
});

app.listen(port, (err) => {
    if (err) {
        return console.log('Something bad happened', err);
    }
    console.log(`Server is listening on ${port}`);
    // Start background cache refresh after server is up
    startPeriodicCacheRefresh();
});

module.exports = app;