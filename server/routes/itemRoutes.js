import express from 'express';

import {
    createItem,
    getItems,
    getItemById,
    getMyItems,
    updateItem,
    deleteItem,
    claimItem,
    getPendingItems,
    moderateItem,
    reviewClaim,
    getPendingClaims,
    getMatchingItems
} from '../controllers/itemController.js';

import {
    protect,
    optionalProtect,
    adminOnly
} from '../middleware/authMiddleware.js';

import {
    uploadItemImage
} from '../middleware/imageUpload.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/', getItems);

// IMAGE UPLOAD
router.post(
    '/upload-image',
    protect,
    uploadItemImage,
    (req, res) => {
        res.status(201).json({
            success: true,
            message: 'Image uploaded successfully.',
            image: req.uploadedImage
        });
    }
);

// STUDENT ROUTES
router.post('/', protect, createItem);

router.get('/my-items', protect, getMyItems);

router.post('/:id/claim', protect, claimItem);

router.put('/:id', protect, updateItem);

router.delete('/:id', protect, deleteItem);

// ADMIN ROUTES
router.get(
    '/admin/pending',
    protect,
    adminOnly,
    getPendingItems
);

router.get(
    '/admin/claims',
    protect,
    adminOnly,
    getPendingClaims
);

router.patch(
    '/admin/:id/moderate',
    protect,
    adminOnly,
    moderateItem
);

router.patch(
    '/admin/:id/review-claim',
    protect,
    adminOnly,
    reviewClaim
);

// SMART MATCHING
router.get('/:id/matches', getMatchingItems);

// SINGLE ITEM DETAILS
router.get('/:id', optionalProtect, getItemById);

export default router;