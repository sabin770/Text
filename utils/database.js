// Simple in-memory database for demonstration
// In a real bot, use SQLite, PostgreSQL, MongoDB, etc.

class SimpleDatabase {
    constructor() {
        this.balances = new Map(); // userID -> balance
        // Initialize with some demo balances
        this.balances.set('DEMO_USER_1', 10000);
        this.balances.set('DEMO_USER_2', 5000);
    }

    getBalance(userId) {
        return this.balances.get(userId) || 0;
    }

    setBalance(userId, amount) {
        this.balances.set(userId, amount);
        return amount;
    }

    addBalance(userId, amount) {
        const current = this.getBalance(userId);
        const newBalance = current + amount;
        this.balances.set(userId, newBalance);
        return newBalance;
    }

    deductBalance(userId, amount) {
        const current = this.getBalance(userId);
        if (current < amount) {
            return false; // Insufficient funds
        }
        const newBalance = current - amount;
        this.balances.set(userId, newBalance);
        return newBalance;
    }
}

module.exports = new SimpleDatabase();