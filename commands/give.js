const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const ongoingTransactions = {};
const agree = '✅';
const decline = '❎';
const spacer = '                                                               ';

module.exports = {
    alias: ['give', 'send'],
    args: '{@user} {amount}',
    desc: 'Send some cowoncy to other users! This command must contain a @mention and an amount\n\nThere is a limit on how much cowoncy you can receive and give.',
    example: ['wow give @User 25'],
    group: ['economy'],
    cooldown: 5000,
    bot: true,

    async prefixExecute(message, args) {
        try {
            // Parse arguments
            const { amount, user, error } = await parseArgs(message, args);
            if (error) return;

            let confirmationMsg;
            try {
                // Show confirmation
                confirmationMsg = await confirmation(message, user, amount);
                if (!confirmationMsg) {
                    return;
                }

                // Process transaction
                if (!(await sendMoney(message, user, amount, confirmationMsg))) {
                    removeOngoing(message.author.id, user.id);
                    return;
                }
            } catch (err) {
                console.error(err);
            } finally {
                removeOngoing(message.author.id, user.id);
            }

            // Just update the existing embed color (no new message)
            await updateToSuccess(message, user, amount, confirmationMsg);

        } catch (error) {
            console.error('Error in give command:', error);
            message.channel.send('❌ There was an error sending cowoncy! Please try again later.');
        }
    }
};

async function parseArgs(message, args) {
    let amount, id, invalid;

    // Grab ID and Amount
    for (let i = 0; i < args.length; i++) {
        if (isInt(args[i]) && !amount) {
            amount = parseInt(args[i]);
        } else if (isUser(args[i]) && !id) {
            id = args[i].match(/[0-9]+/)[0];
        } else {
            invalid = true;
        }
    }

    // Check for valid amount/id
    if (invalid || !id || !amount || amount <= 0) {
        message.channel.send('❌ Invalid arguments! >:c').then(msg => {
            setTimeout(() => msg.delete(), 3000);
        });
        return { error: true };
    }

    // Check if valid user
    const user = await getMention(message, id);
    if (!user) {
        message.channel.send('❌ I could not find that user').then(msg => {
            setTimeout(() => msg.delete(), 3000);
        });
        return { error: true };
    } else if (user.bot) {
        message.channel.send("❌ You can't send cowoncy to a bot, silly!").then(msg => {
            setTimeout(() => msg.delete(), 3000);
        });
        return { error: true };
    } else if (user.id == message.author.id) {
        message.channel.send(
            `**💳 | ${getTag(message.author)}** sent **${toFancyNum(amount)} cowoncy** to... **${getTag(user)}**... *but... why?*`
        );
        return { error: true };
    }

    return { user, amount };
}

async function sendMoney(message, user, amount, confirmationMsg) {
    let ongoingUser = checkOngoing(message.author, user);
    if (ongoingUser) {
        message.channel.send(`❌ ${getTag(ongoingUser)} already has an ongoing cowoncy transaction!`);
        return false;
    }
    addOngoing(message.author.id, user.id);

    try {
        const User = require('../models/User');
        
        // Check if user has enough balance
        const senderData = await User.findOne({ userId: message.author.id });
        const senderBalance = senderData?.balance || 0;
        
        if (senderBalance < amount) {
            // Update confirmation embed to show error
            const embed = confirmationMsg.embeds[0];
            embed.data.color = 0xFF0000; // Red
            embed.data.description = `❌ **${getName(message.author)}**, you silly hooman! You don't have enough cowoncy!\n\n**<@${message.author.id}> tried to give <@${user.id}>:**\n\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``;
            
            await confirmationMsg.edit({ 
                content: '', 
                embeds: [EmbedBuilder.from(embed.data)], 
                components: [] 
            });
            return false;
        }

        // Start transaction
        const mongoose = require('mongoose');
        const session = await mongoose.startSession();
        
        try {
            await session.withTransaction(async () => {
                // Update sender's balance (decrease)
                await User.findOneAndUpdate(
                    { userId: message.author.id },
                    { $inc: { balance: -amount } },
                    { session, upsert: true }
                );

                // Update receiver's balance (increase)
                await User.findOneAndUpdate(
                    { userId: user.id },
                    { $inc: { balance: amount } },
                    { session, upsert: true }
                );

                // Log transaction if Transaction model exists
                try {
                    const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', new mongoose.Schema({
                        sender: String,
                        receiver: String,
                        amount: Number,
                        timestamp: { type: Date, default: Date.now }
                    }));
                    
                    await Transaction.create([{
                        sender: message.author.id,
                        receiver: user.id,
                        amount: amount
                    }], { session });
                } catch (logError) {
                    // Skip logging if model doesn't exist
                }
            });

            await session.endSession();
            return true;

        } catch (error) {
            await session.endSession();
            throw error;
        }

    } catch (error) {
        console.error(error);
        
        // Update confirmation embed to show error
        const embed = confirmationMsg.embeds[0];
        embed.data.color = 0xFF0000; // Red
        embed.data.description = `❌ There was an error sending cowoncy! Please try again later.\n\n**<@${message.author.id}> tried to give <@${user.id}>:**\n\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``;
        
        await confirmationMsg.edit({ 
            content: '', 
            embeds: [EmbedBuilder.from(embed.data)], 
            components: [] 
        });
        
        return false;
    }
}

async function updateToSuccess(message, user, amount, confirmationMsg) {
    const embed = confirmationMsg.embeds[0];
    
    // Just change color to green and update description
    embed.data.color = 0x00FF00; // Green for success
    embed.data.description = 
        `✅ Transaction completed successfully!\n\n` +
        `**<@${message.author.id}> gave <@${user.id}>:**\n` +
        `\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``;
    
    await confirmationMsg.edit({ 
        content: '', 
        embeds: [EmbedBuilder.from(embed.data)], 
        components: [] 
    });
}

async function confirmation(message, user, amount) {
    const embed = new EmbedBuilder()
        .setDescription(
            `\nTo confirm this transaction, click ${agree} Confirm.` +
            `\nTo cancel this transaction, click ${decline} Cancel.` +
            `\n\n⚠️ *It is against our rules to trade cowoncy for anything of monetary value. This includes real money, crypto, nitro, or anything similar. You will be* ***banned*** *for doing so.*` +
            `\n\n**<@${message.author.id}> will give <@${user.id}>:**` +
            `\n\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``
        )
        .setColor(0x00AE86) // Blue for pending
        .setTimestamp()
        .setAuthor({
            name: `${getName(message.author)}, you are about to give cowoncy to ${getName(user)}`,
            iconURL: message.author.displayAvatarURL()
        });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('give_accept')
                .setLabel('Confirm')
                .setStyle(ButtonStyle.Success)
                .setEmoji(agree),
            new ButtonBuilder()
                .setCustomId('give_decline')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Danger)
                .setEmoji(decline)
        );

    const confirmationMsg = await message.channel.send({ 
        embeds: [embed], 
        components: [row] 
    });

    const filter = (interaction) => 
        ['give_accept', 'give_decline'].includes(interaction.customId) &&
        [message.author.id].includes(interaction.user.id);
    
    const collector = confirmationMsg.createMessageComponentCollector({ 
        filter, 
        time: 900000, // 15 minutes
        idle: 120000  // 2 minutes idle
    });

    return new Promise((resolve) => {
        const accepted = {};
        
        collector.on('collect', async (interaction) => {
            if (interaction.customId === 'give_decline') {
                collector.stop('done');
                
                embed.setColor(0xFF0000); // Red for cancelled
                embed.setDescription(`❌ Transaction cancelled.\n\n**<@${message.author.id}> tried to give <@${user.id}>:**\n\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``);
                
                // Disable buttons
                row.components[0].setDisabled(true);
                row.components[1].setDisabled(true);
                
                await interaction.update({ 
                    embeds: [embed],
                    components: [row]
                });
                resolve(false);
                
            } else if (interaction.customId === 'give_accept') {
                if (accepted[interaction.user.id]) {
                    return;
                }
                
                accepted[interaction.user.id] = true;
                
                // Update embed to show who accepted
                const usernames = [];
                if (accepted[message.author.id]) {
                    usernames.push(getName(message.author));
                }
                if (accepted[user.id]) {
                    usernames.push(getName(user));
                }
                
                embed.setFooter({ 
                    text: usernames.join(' and ') + ' accepted!' 
                });
                
                await interaction.update({ 
                    embeds: [embed], 
                    components: [row] 
                });
                
                if (accepted[message.author.id]) {
                    collector.stop('done');
                    resolve(confirmationMsg);
                }
            }
        });

        collector.on('end', async (collected, reason) => {
            if (reason === 'done') return;
            
            embed.setColor(0xFFA500); // Orange for timeout
            embed.setDescription(`⏰ Transaction timed out.\n\n**<@${message.author.id}> tried to give <@${user.id}>:**\n\`\`\`fix\n${toFancyNum(amount)} cowoncy${spacer}\n\`\`\``);
            
            // Disable buttons
            row.components[0].setDisabled(true);
            row.components[1].setDisabled(true);
            
            try {
                await confirmationMsg.edit({ 
                    embeds: [embed],
                    components: [row]
                });
            } catch (err) {
                console.error(`Could not edit message: ${err}`);
            }
            resolve(false);
        });
    });
}

// Helper functions
function isInt(value) {
    return /^\d+$/.test(value);
}

function isUser(value) {
    return /<@!?\d+>/.test(value);
}

function toFancyNum(number) {
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function getName(user) {
    return user.globalName || user.username;
}

function getTag(user) {
    return `${user.username}#${user.discriminator}`;
}

async function getMention(message, id) {
    try {
        return await message.client.users.fetch(id);
    } catch (error) {
        return null;
    }
}

function addOngoing(user1, user2) {
    ongoingTransactions[user1] = true;
    ongoingTransactions[user2] = true;
}

function removeOngoing(user1, user2) {
    delete ongoingTransactions[user1];
    delete ongoingTransactions[user2];
}

function checkOngoing(user1, user2) {
    if (ongoingTransactions[user1.id]) {
        return user1;
    }
    if (ongoingTransactions[user2.id]) {
        return user2;
    }
    return false;
}