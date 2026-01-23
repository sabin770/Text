const User = require('../models/User');

class Database {
    async getBalance(userId) {
        try {
            const user = await User.findOne({ userId });
            if (!user) {
                // Create new user with default balance
                const newUser = new User({ 
                    userId, 
                    balance: 10000 
                });
                await newUser.save();
                return newUser.balance;
            }
            return user.balance;
        } catch (error) {
            console.error('Error getting balance:', error.message);
            return 10000; // Default balance
        }
    }

    async setBalance(userId, amount) {
        try {
            const user = await User.findOneAndUpdate(
                { userId },
                { 
                    balance: amount,
                    updatedAt: new Date()
                },
                { 
                    new: true, 
                    upsert: true,
                    setDefaultsOnInsert: true 
                }
            );
            return user.balance;
        } catch (error) {
            console.error('Error setting balance:', error.message);
            return 0;
        }
    }

    async addBalance(userId, amount) {
        try {
            const user = await User.findOne({ userId });
            if (!user) {
                const newUser = new User({ 
                    userId, 
                    balance: 10000 + amount 
                });
                await newUser.save();
                return newUser.balance;
            }
            
            user.balance += amount;
            user.updatedAt = new Date();
            await user.save();
            
            return user.balance;
        } catch (error) {
            console.error('Error adding balance:', error.message);
            return 0;
        }
    }

    async deductBalance(userId, amount) {
        try {
            const user = await User.findOne({ userId });
            if (!user) {
                return false;
            }
            
            if (user.balance < amount) {
                return false;
            }
            
            user.balance -= amount;
            user.updatedAt = new Date();
            await user.save();
            
            return user.balance;
        } catch (error) {
            console.error('Error deducting balance:', error.message);
            return false;
        }
    }

    async getTopUsers(limit = 10) {
        try {
            return await User.find()
                .sort({ balance: -1 })
                .limit(limit)
                .select('userId balance');
        } catch (error) {
            console.error('Error getting top users:', error.message);
            return [];
        }
    }
}

module.exports = new Database();