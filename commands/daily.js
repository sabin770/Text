module.exports = {
    alias: ['daily'],
    args: '',
    desc: 'Grab your daily cowoncy every day after 12am PST! Daily streaks will give you extra cowoncy!',
    example: [],
    related: ['cowoncy'],
    permissions: ['SendMessages'],
    group: ['economy'],
    cooldown: 5000,
    half: 100,
    six: 500,
    bot: true,

    async execute(message, args) {
        const userId = message.author.id;
        const displayName = message.author.displayName || message.author.username;
        const moneyEmoji = '💰';
        const cowoncyEmoji = '<:Cowoncy:1464091323815563311>';
        
        const User = require('../models/User');
        
        try {
            let user = await User.findOne({ userId });
            
            if (!user) {
                user = new User({ userId });
                await user.save();
            }
            
            const now = new Date();
            
            // Check if user has claimed daily in last 24 hours
            if (user.lastDaily) {
                const lastDaily = new Date(user.lastDaily);
                const hoursSince = (now - lastDaily) / (1000 * 60 * 60);
                
                if (hoursSince < 24) {
                    const timeLeft = 24 - hoursSince;
                    const hours = Math.floor(timeLeft);
                    const minutes = Math.floor((timeLeft - hours) * 60);
                    const seconds = Math.floor((timeLeft * 3600) % 60);
                    
                    const text = `**⏱ |** Nu! **${displayName}**! You need to wait **${hours}H ${minutes}M ${seconds}S**`;
                    await message.channel.send(text);
                    return;
                }
            }
            
            // Calculate reward
            const baseReward = 500 + Math.floor(Math.random() * 200);
            let streak = user.dailyStreak || 0;
            
            // Check for streak
            if (user.lastDaily) {
                const lastDaily = new Date(user.lastDaily);
                const lastDay = new Date(lastDaily);
                lastDay.setHours(0, 0, 0, 0);
                
                const currentDay = new Date(now);
                currentDay.setHours(0, 0, 0, 0);
                
                const daysDifference = Math.floor((currentDay - lastDay) / (1000 * 60 * 60 * 24));
                
                if (daysDifference === 1) {
                    // Claimed yesterday, continue streak
                    streak++;
                } else if (daysDifference > 1) {
                    // Missed a day, reset streak
                    streak = 1;
                } else {
                    // Same day but >24 hours? Shouldn't happen but handle it
                    streak = user.dailyStreak || 1;
                }
            } else {
                // First time claiming
                streak = 1;
            }
            
            let reward = baseReward + (streak * 25);
            if (reward > 5000) reward = 5000;
            
            // Update user
            user.balance += reward;
            user.lastDaily = now;
            user.dailyStreak = streak;
            user.updatedAt = now;
            await user.save();
            
            // Create response
            let text = `${moneyEmoji} **| ${displayName}**, Here is your daily **${cowoncyEmoji} ${this.toFancyNum(reward)} Cowoncy**!`;
            
            if (streak > 1) {
                text += `\n${'⠀'} **|** You're on a **${streak} daily streak**!`;
            }
            
            // Calculate next available time (24 hours from now)
            const nextTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            const nextHours = nextTime.getHours().toString().padStart(2, '0');
            const nextMinutes = nextTime.getMinutes().toString().padStart(2, '0');
            
            text += `\n**⏱️ |** Your next daily is available at **${nextHours}:${nextMinutes}**`;
            
            await message.channel.send(text);
            
        } catch (error) {
            console.error('Error in daily command:', error);
            await message.channel.send('❌ There was an error processing your daily claim!');
        }
    },

    toFancyNum(num) {
        return num.toLocaleString('en-US');
    },

    prefixExecute: async function(message, args) {
        await this.execute(message, args);
    }
};