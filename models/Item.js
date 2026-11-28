
const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true
        },

        category: {
            type: String,
            required: true
        },

        type: {
            type: String,
            enum: ['Lost', 'Found'],
            required: true
        },

        location: {
            type: String,
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        image: {
            type: String,
            default: ''
        },

        status: {
            type: String,
            enum: ['Available', 'Claimed', 'Returned'],
            default: 'Available'
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);
const mongoose = require('mongoose');
module.exports = mongoose.models.Item || mongoose.model('Item', itemSchema);