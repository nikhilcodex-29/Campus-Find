
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import itemRoutes from './routes/itemRoutes.js';

// Load environment variables
dotenv.config();

// Initialize Express application
const app = express();

// Resolve directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Security middleware
app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: 'cross-origin'
        }
    })
);

// CORS configuration
app.use(cors());

// Request body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images
app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// Authentication routes
app.use('/api/auth', authRoutes);

// Lost and Found item routes
app.use('/api/items', itemRoutes);

// API health check
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'CampusFind API is running successfully'
    });
});

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
});

// Server configuration
const PORT = process.env.PORT || 5000;

// Connect database and start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log('================================');
            console.log('CampusFind Backend Started');
            console.log(`Server: http://localhost:${PORT}`);
            console.log(`API: http://localhost:${PORT}/api`);
            console.log('================================');
        });
    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

// Start application
startServer();
