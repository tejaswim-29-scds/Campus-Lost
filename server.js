
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/ItemRoutes-temp');
const claimRoutes = require('./routes/claimRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend files from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Home route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API test route
app.get('/api/test', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Campus Lost and Found API is working!',
        database:
            mongoose.connection.readyState === 1
                ? 'Connected'
                : 'Not connected'
    });
});

// MongoDB status route
app.get('/api/db-status', (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        success: connected,
        database: connected
            ? 'Connected'
            : 'Not connected'
    });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Items routes
app.use('/api/items', itemRoutes);

// Claims routes
app.use('/api/claims', claimRoutes);

// 404 route
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err.message);

    res.status(500).json({
        success: false,
        message: 'Internal Server Error'
    });
});

// Start server
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
            console.log('Campus Lost and Found API is ready');
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
