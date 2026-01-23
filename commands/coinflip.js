module.exports = {
    // Command metadata
    alias: ['coinflip', 'cf', 'coin', 'flip'],
    desc: 'Flip a coin to earn some cowoncy! You can also shorten the command like in the example!',
    args: '[head|tail] {bet}',
    example: ['wow coinflip head 25', 'wow cf t 25', 'wow flip heads all'],
    related: ['slots'],
    permissions: ['sendMessages'],
    group: ['gambling'],
    cooldown: 15000,
    half: 90,
    six: 500,
    bot: true,

    // Command execution
    async execute(message, args) {
        const maxBet = 250000;
        const cowoncy = '<:Cowoncy:1464091323815563311>';
        const spin = '<a:coinflip:1464149536199938141>';
        const heads = '<:head:1464149489714729070>';
        const tails = '<:tail:1464149559696687104>';
        
        let bet = 1;
        let arg1 = args[0];
        const displayName = message.author.displayName;

        // Parse arguments
        if (this.isInt(arg1)) {
            bet = parseInt(arg1);
            arg1 = args[1];
        } else if (arg1 && arg1.toLowerCase() === 'all') {
            bet = 'all';
            arg1 = args[1];
        } else if (this.isInt(args[1])) {
            bet = parseInt(args[1]);
        } else if (args[1] && args[1].toLowerCase() === 'all') {
            bet = 'all';
        } else if (args.length > 1 && !this.isInt(args[1]) && args[1].toLowerCase() !== 'all') {
            return message.channel.send('❌ Invalid arguments! Usage: `wow coinflip [head|tail] <amount|all>`');
        }

        // Get user choice (default to heads if not specified)
        let choice = 'h';
        if (arg1 !== undefined) {
            arg1 = arg1.toLowerCase();
            if (arg1 === 'heads' || arg1 === 'h' || arg1 === 'head') {
                choice = 'h';
            } else if (arg1 === 'tails' || arg1 === 't' || arg1 === 'tail') {
                choice = 't';
            }
        }

        // Validate bet amount
        if (bet === 0) {
            return message.channel.send("❌ You can't bet 0 dum dum!");
        } else if (bet < 0) {
            return message.channel.send('❌ Do you understand how cowoncy works..??');
        }

        // Simulate database check (replace with actual database query)
        // const sql = 'SELECT money FROM cowoncy WHERE id = ' + message.author.id + ';';
        // const result = await p.query(sql);
        const userBalance = 50000; // Placeholder - replace with actual balance check
        let hasBalance = true;
        
        if (bet === 'all') {
            bet = userBalance;
        } else if (bet > userBalance) {
            hasBalance = false;
        }

        if (!hasBalance) {
            return message.channel.send(`**🚫 | ${displayName}**, You don't have enough cowoncy!`);
        }

        if (bet > maxBet) {
            bet = maxBet;
        }

        // Generate random coin flip (0 = tails, 1 = heads)
        const rand = Math.floor(Math.random() * 2);
        let win = false;
        
        // Check if user won
        if (rand === 0 && choice === 't') win = true; // tails
        else if (rand === 1 && choice === 'h') win = true; // heads

        // Simulate database update (replace with actual database update)
        // const sql = 'UPDATE cowoncy SET money = money ' + (win ? '+' : '-') + ' ' + bet + ' WHERE id = ' + message.author.id + ';';
        // await p.query(sql);

        // Logging (simulated)
        // if (win) {
        //     p.logger.incr('cowoncy', bet, { type: 'coinflip' }, p.msg);
        //     p.logger.incr('gamble', 1, { type: 'coinflip' }, p.msg);
        // } else {
        //     p.logger.decr('cowoncy', bet * -1, { type: 'coinflip' }, p.msg);
        //     p.logger.decr('gamble', -1, { type: 'coinflip' }, p.msg);
        // }

        // Create messages
        const choiceText = choice === 'h' ? '**heads**' : '**tails**';
        const resultEmoji = win 
            ? (choice === 'h' ? heads : tails) 
            : (choice === 'h' ? tails : heads);
        const resultText = win 
            ? `won **${cowoncy} ${this.toFancyNum(bet * 2)}**!!` 
            : 'lost it all... :c';

        let initialText = `**${displayName}** spent **${cowoncy} ${this.toFancyNum(bet)}** and chose ${choiceText}`;
        initialText += `\nThe coin spins... ${spin}`;

        let finalText = `**${displayName}** spent **${cowoncy} ${this.toFancyNum(bet)}** and chose ${choiceText}`;
        finalText += `\nThe coin spins... ${resultEmoji} and you ${resultText}`;

        // Send initial message
        const coinMessage = await message.channel.send(initialText);
        
        // Update after delay
        setTimeout(async () => {
            await coinMessage.edit(finalText);
            
            // Quest completion (simulated)
            // p.quest('gamble');
        }, 2000);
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