import mongoose from 'mongoose';
import Item from '../models/Item.js';

// Helper: Get authenticated user ID
const getUserId = (req) =>
    req.user?._id || req.user?.id || req.user?.userId;

// Helper: Validate MongoDB ID
const isValidId = (id) =>
    mongoose.Types.ObjectId.isValid(id);

// ==========================================
// 1. CREATE LOST / FOUND ITEM
// ==========================================

export const createItem = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            itemType,
            location,
            date,
            image
        } = req.body;

        if (!title || !description || !category ||
            !itemType || !location || !date) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required item details.'
            });
        }

        const item = await Item.create({
            title,
            description,
            category,
            itemType,
            location,
            date,
            image: image || null,
            postedBy: getUserId(req)
        });

        res.status(201).json({
            success: true,
            message: 'Item submitted successfully. Awaiting admin approval.',
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 2. GET ALL APPROVED ITEMS
// ==========================================

export const getItems = async (req, res) => {
    try {
        const {
            search,
            category,
            itemType,
            location,
            page = 1,
            limit = 12
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

        const filter = {
            status: 'Approved'
        };

        if (category) filter.category = category;

        if (itemType) filter.itemType = itemType;

        if (location) {
            filter.location = {
                $regex: location,
                $options: 'i'
            };
        }

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { location: { $regex: search, $options: 'i' } }
            ];
        }

        const totalItems = await Item.countDocuments(filter);

        const items = await Item.find(filter)
            .populate('postedBy', 'name email')
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * pageLimit)
            .limit(pageLimit);

        res.status(200).json({
            success: true,
            count: items.length,
            pagination: {
                currentPage,
                totalPages: Math.ceil(totalItems / pageLimit),
                totalItems
            },
            data: items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 3. GET SINGLE ITEM
// ==========================================

export const getItemById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        const item = await Item.findById(id)
            .populate('postedBy', 'name email');

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Item not found.'
            });
        }

        // Only approved items or the owner/admin can view details.
        const userId = getUserId(req);
        const isOwner = userId &&
            item.postedBy._id.toString() === userId.toString();

        const isAdmin = req.user?.role === 'admin';

        if (item.status !== 'Approved' && !isOwner && !isAdmin) {
            return res.status(404).json({
                success: false,
                message: 'Item not found.'
            });
        }

        res.status(200).json({
            success: true,
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 4. GET MY ITEMS
// ==========================================

export const getMyItems = async (req, res) => {
    try {
        const items = await Item.find({
            postedBy: getUserId(req)
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            data: items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 5. UPDATE MY ITEM
// ==========================================

export const updateItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        const item = await Item.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Item not found.'
            });
        }

        if (item.postedBy.toString() !== getUserId(req).toString()) {
            return res.status(403).json({
                success: false,
                message: 'You cannot update another user’s item.'
            });
        }

        if (item.status !== 'Pending') {
            return res.status(400).json({
                success: false,
                message: 'Only pending items can be edited.'
            });
        }

        const allowedFields = [
            'title',
            'description',
            'category',
            'itemType',
            'location',
            'date',
            'image'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                item[field] = req.body[field];
            }
        });

        await item.save();

        res.status(200).json({
            success: true,
            message: 'Item updated successfully.',
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 6. DELETE MY ITEM
// ==========================================

export const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        const item = await Item.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Item not found.'
            });
        }

        const isOwner =
            item.postedBy.toString() === getUserId(req).toString();

        const isAdmin = req.user?.role === 'admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Permission denied.'
            });
        }

        await item.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Item deleted successfully.'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 7. SUBMIT CLAIM REQUEST
// ==========================================

export const claimItem = async (req, res) => {
    try {
        const { id } = req.params;
        const { claimMessage } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        if (!claimMessage || claimMessage.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Please explain your ownership proof (minimum 10 characters).'
            });
        }

        const item = await Item.findById(id);

        if (!item || item.status !== 'Approved' ||
            item.itemType !== 'Found') {
            return res.status(404).json({
                success: false,
                message: 'This item is not available for claiming.'
            });
        }

        if (item.postedBy.toString() === getUserId(req).toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot claim your own item.'
            });
        }

        item.claimedBy = getUserId(req);
        item.claimMessage = claimMessage.trim();
        item.status = 'Claim Requested';

        await item.save();

        res.status(200).json({
            success: true,
            message: 'Claim request submitted successfully.',
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 8. ADMIN: VIEW PENDING ITEMS
// ==========================================

export const getPendingItems = async (req, res) => {
    try {
        const items = await Item.find({
            status: 'Pending'
        })
            .populate('postedBy', 'name email')
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            count: items.length,
            data: items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 9. ADMIN: APPROVE / REJECT ITEM
// ==========================================

export const moderateItem = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        if (!['Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid moderation status.'
            });
        }

        const item = await Item.findById(id);

        if (!item || item.status !== 'Pending') {
            return res.status(404).json({
                success: false,
                message: 'Pending item not found.'
            });
        }

        item.status = status;

        await item.save();

        res.status(200).json({
            success: true,
            message: `Item ${status.toLowerCase()} successfully.`,
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==========================================
// 10. ADMIN: REVIEW CLAIM
// ==========================================

export const reviewClaim = async (req, res) => {
    try {
        const { id } = req.params;
        const { decision } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid item ID.'
            });
        }

        if (!['Approved', 'Rejected'].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: 'Decision must be Approved or Rejected.'
            });
        }

        const item = await Item.findOne({
            _id: id,
            status: 'Claim Requested'
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Claim request not found.'
            });
        }

        if (decision === 'Approved') {
            item.status = 'Resolved';
            item.resolvedAt = new Date();
        } else {
            item.status = 'Approved';
            item.claimedBy = null;
            item.claimMessage = null;
        }

        await item.save();

        res.status(200).json({
            success: true,
            message: `Claim ${decision.toLowerCase()} successfully.`,
            data: item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// @desc    Get all pending claim requests
// @route   GET /api/items/admin/claims
// @access  Admin
export const getPendingClaims = async (req, res) => {
  try {
    const claims = await Item.find({
      status: 'Claim Requested'
    })
      .populate('claimedBy', 'name email')
      .populate('postedBy', 'name email')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: claims.length,
      data: claims
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending claims',
      error: error.message
    });
  }
};
// @desc    Find potentially matching lost/found items
// @route   GET /api/items/:id/matches
// @access  Public
export const getMatchingItems = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const oppositeType =
      item.itemType === 'Lost' ? 'Found' : 'Lost';

    const candidates = await Item.find({
      _id: { $ne: item._id },
      itemType: oppositeType,
      category: item.category,
      status: 'Approved'
    }).lean();

    const getWords = value =>
      String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 2);

    const sourceWords = new Set([
      ...getWords(item.title),
      ...getWords(item.description)
    ]);

    const matches = candidates.map(candidate => {
      const candidateWords = new Set([
        ...getWords(candidate.title),
        ...getWords(candidate.description)
      ]);

      const commonWords = [...sourceWords].filter(word =>
        candidateWords.has(word)
      );

      let score = 0;

      // Same category
      if (candidate.category === item.category) {
        score += 30;
      }

      // Matching title/description keywords
      if (sourceWords.size > 0) {
        score += Math.round(
          (commonWords.length / sourceWords.size) * 50
        );
      }

      // Same reported location
      if (
        item.location &&
        candidate.location &&
        item.location.trim().toLowerCase() ===
          candidate.location.trim().toLowerCase()
      ) {
        score += 20;
      }

      return {
        ...candidate,
        matchScore: Math.min(score, 100),
        matchingKeywords: commonWords
      };
    })
    .filter(candidate => candidate.matchScore >= 30)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);

    res.status(200).json({
      success: true,
      count: matches.length,
      data: matches
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to find matching items',
      error: error.message
    });
  }
};