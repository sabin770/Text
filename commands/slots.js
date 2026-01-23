module.exports = {
    // Command metadata
    alias: ['slots', 'slot', 's'],
    desc: 'Bet your money in the slot machine! Earn up to 10x your money!',
    args: '{amount}',
    example: ['w slots 1000', 'w slots all', 'w s 100'],
    related: ['help'],
    permissions: ['SendMessages'],
    group: ['gambling'],
    cooldown: 15000,
    half: 90,
    six: 500,
    bot: true,

    // Command execution
    async execute(message, args) {
        const maxBet = 250000;
        const slots = [
            '<:Eggplant:1464091325812052009>',  //eggplant
            '<:Heart:1464091327779307632>',     //heart
            '<:Cherry:1464091320795664455>',    //cherry
            '<:cowoncy:1464113745549852929>',   // Slotcowoncy <:cowoncy:1464113745549852929>  and normal cowoncy <:Cowoncy:1464091323815563311>
            '<:O_:1464091329930989722>',        // O
            '<:W_:1464091335735771136>',        // w
        ];
        const moving = '<a:spinning:1464091333319983154>';
        
        let amount;
        const displayName = message.author.displayName;
        
        if (args.length === 0) {
            amount = 1; // Default bet
        } else if (args[0].toLowerCase() === 'all') {
            amount = 'all';
        } else if (this.isInt(args[0])) {
            amount = parseInt(args[0]);
        } else {
            return message.channel.send(`🚫 | ${displayName}, uwu.. you can't bet 0 silly!`);
        }

        // Validate amount
        if (amount < 1) {
            return message.channel.send(`🚫 | ${displayName}, uwu.. you can't bet 0 silly!`);
        }

        // Check balance from database
        const userId = message.author.id;
        const db = require('../utils/database');
        const userBalance = await db.getBalance(userId);
        
        if (amount === 'all') {
            amount = userBalance;
        }

        if (amount > userBalance) {
            return message.channel.send(`🚫 | ${displayName}, you don't have enough cowoncy!`);
        }

        if (amount > maxBet) {
            amount = maxBet;
        }

        // Generate slot results
        const rand = Math.random() * 100;
        let rslots = [];
        let win = 0;
        
        if (rand <= 20) {
            // 1x - 20%
            win = amount;
            rslots = [slots[0], slots[0], slots[0]];
        } else if (rand <= 40) {
            // 2x - 20%
            win = amount * 2;
            rslots = [slots[1], slots[1], slots[1]];
        } else if (rand <= 45) {
            // 3x - 5%
            win = amount * 3;
            rslots = [slots[2], slots[2], slots[2]];
        } else if (rand <= 47.5) {
            // 4x - 2.5%
            win = amount * 4;
            rslots = [slots[3], slots[3], slots[3]];
        } else if (rand <= 48.5) {
            // 10x - 1%
            win = amount * 10;
            rslots = [slots[4], slots[5], slots[4]];
        } else {
            // Lose - 51.5%
            const slot1 = Math.floor(Math.random() * (slots.length - 1));
            let slot2 = Math.floor(Math.random() * (slots.length - 1));
            const slot3 = Math.floor(Math.random() * (slots.length - 1));
            
            if (slot2 === slot1) {
                slot2 = (slot1 + Math.ceil(Math.random() * (slots.length - 2))) % (slots.length - 1);
            }
            if (slot2 === slots.length - 2) slot2++;
            
            rslots = [slots[slot1], slots[slot2], slots[slot3]];
        }

        // Update database
        if (win > 0) {
            await db.addBalance(userId, win);
        } else {
            await db.deductBalance(userId, amount);
        }

        // Format win message
        const winmsg = win === 0 
            ? 'nothing... :c' 
            : `<:Cowoncy:1464091323815563311> ${this.toFancyNum(win)}`;

        // Display slots
        let machine = 
            `**  \`___SLOTS___\`**\n\` \` ${moving} ${moving} ${moving} \` \` ${displayName} bet <:Cowoncy:1464091323815563311> ${this.toFancyNum(amount)}\n  \`|         |\`\n  \`|         |\``;
        
        const slotMessage = await message.channel.send(machine);
        
        // Animated sequence
        setTimeout(async () => {
            machine = 
                `**  \`___SLOTS___\`**\n\` \` ${rslots[0]} ${moving} ${moving} \` \` ${displayName} bet <:Cowoncy:1464091323815563311> ${this.toFancyNum(amount)}\n  \`|         |\`\n  \`|         |\``;
            await slotMessage.edit(machine);
            
            setTimeout(async () => {
                machine = 
                    `**  \`___SLOTS___\`**\n\` \` ${rslots[0]} ${moving} ${rslots[2]} \` \` ${displayName} bet <:Cowoncy:1464091323815563311> ${this.toFancyNum(amount)}\n  \`|         |\`\n  \`|         |\``;
                await slotMessage.edit(machine);
                
                setTimeout(async () => {
                    machine = 
                        `**  \`___SLOTS___\`**\n\` \` ${rslots[0]} ${rslots[1]} ${rslots[2]} \` \` ${displayName} bet <:Cowoncy:1464091323815563311> ${this.toFancyNum(amount)}\n  \`|         |\`   and won ${winmsg}\n  \`|         |\``;
                    await slotMessage.edit(machine);
                    
                }, 1000);
            }, 700);
        }, 1000);
    },

    // Helper functions
    isInt(str) {
        if (!str) return false;
        const num = parseInt(str);
        return !isNaN(num) && num.toString() === str;
    },

    toFancyNum(num) {
        return num.toLocaleString('en-US');
    },

    // For compatibility
    prefixExecute: async function(message, args) {
        await this.execute(message, args);
    }
};