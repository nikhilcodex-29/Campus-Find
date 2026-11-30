import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// ==========================================
// TOKEN EXTRACTION
// ==========================================

const getTokenFromHeader = (req) => {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return null;
    }

    return authorization.split(' ')[1];
};

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

export const protect = async (req, res, next) => {
    try {
        const token = getTokenFromHeader(req);

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please log in.'
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const userId = decoded.id || decoded.userId || decoded._id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Invalid authentication token.'
            });
        }

        const user = await User.findById(userId).select('-password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User account no longer exists.'
            });
        }

        req.user = user;

        next();

    } catch (error) {
        console.error('AUTHENTICATION ERROR:', error);

        return res.status(401).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// OPTIONAL AUTHENTICATION
// ==========================================

export const optionalProtect = async (req, res, next) => {
    try {
        const token = getTokenFromHeader(req);

        if (!token) {
            return next();
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const userId = decoded.id || decoded.userId || decoded._id;

        if (userId) {
            const user = await User.findById(userId).select('-password');

            if (user) {
                req.user = user;
            }
        }

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired authentication token.'
        });
    }
};

// ==========================================
// ADMIN AUTHORIZATION
// ==========================================

export const adminOnly = (req, res, next) => {

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Please authenticate first.'
        });
    }

    if (String(req.user.role).toLowerCase() !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.'
        });
    }

    next();
};