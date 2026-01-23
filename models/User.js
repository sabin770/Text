const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true
    },
    balance: {
        type: Number,
        default: 10000
    },
    dailyStreak: {
        type: Number,
        default: 0
    },
    lastDaily: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update timestamp before saving
userSchema.pre('save', function() {
    this.updatedAt = Date.now();
});

module.exports = mongoose.model('User', userSchema);