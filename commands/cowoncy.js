const db = require('../utils/database');

module.exports = {
    alias: ['cowoncy', 'money', 'currency', 'cash', 'credit', 'balance'],

    args: '',

    desc: 'Check your cowoncy balance! You can earn more cowoncy through dailies and voting!',

    example: [],

    related: ['owo give', 'owo daily', 'owo vote', 'owo my money'],

    permissions: ['SendMessages'],

    group: ['economy'],

    cooldown: 5000,
    half: 100,
    six: 500,

    async execute(message, args) {
        const userId = message.author.id;
        const displayName = message.author.displayName || message.author.username;
        
        // Get balance from database
        const balance = await db.getBalance(userId);
        const money = this.toFancyNum(balance);
        
        let text = `<:Cowoncy:1464091323815563311> **${displayName}**, you currently have **__${money}__ cowoncy!**`;
        
        await message.channel.send(text);
    },

    toFancyNum(num) {
        return num.toLocaleString('en-US');
    },

    prefixExecute: async function(message, args) {
        await this.execute(message, args);
    }
};