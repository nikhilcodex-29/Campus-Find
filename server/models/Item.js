import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Item title is required'],
            trim: true,
            minlength: 3,
            maxlength: 100
        },

        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            minlength: 10,
            maxlength: 1000
        },

        category: {
            type: String,
            required: true,
            enum: [
                'Electronics',
                'Documents',
                'Accessories',
                'Books',
                'Clothing',
                'Bags',
                'Keys',
                'Other'
            ]
        },

        itemType: {
            type: String,
            required: true,
            enum: ['Lost', 'Found']
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        date: {
            type: Date,
            required: true
        },

        image: {
            type: String,
            default: null
        },

        status: {
            type: String,
            enum: [
                'Pending',
                'Approved',
                'Claim Requested',
                'Resolved',
                'Rejected'
            ],
            default: 'Pending'
        },

        postedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        claimedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        claimMessage: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Indexes for efficient searching
itemSchema.index({ itemType: 1, status: 1 });
itemSchema.index({ category: 1 });
itemSchema.index({ location: 'text', title: 'text', description: 'text' });

const Item = mongoose.model('Item', itemSchema);

export default Item;