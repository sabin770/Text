const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

client.prefixCommands = new Collection();
const cooldowns = new Collection();
const PREFIX = process.env.PREFIX || 'wow';
const OWNER_ID = process.env.OWNER_ID; // Get owner ID from .env

// MongoDB Connection
async function connectToDatabase() {
    try {
        console.log('🔗 Connecting to MongoDB...');
        
        // For mongoose 6.x and above - simplified connection
        await mongoose.connect(process.env.MONGODB_URI);
        
        console.log('✅ Connected to MongoDB!');
        console.log(`📊 Database: ${mongoose.connection.db.databaseName}`);
        console.log(`📡 Host: ${mongoose.connection.host}`);
        
        // Listen for connection events
        mongoose.connection.on('error', err => {
            console.error('❌ MongoDB connection error:', err);
        });
        
        mongoose.connection.on('disconnected', () => {
            console.log('⚠️  MongoDB disconnected');
        });
        
        mongoose.connection.on('reconnected', () => {
            console.log('✅ MongoDB reconnected');
        });
        
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        
        // Provide helpful error messages
        if (error.name === 'MongoServerSelectionError') {
            console.log('\n💡 TROUBLESHOOTING TIPS:');
            console.log('1. Go to MongoDB Atlas → Network Access');
            console.log('2. Click "Add IP Address"');
            console.log('3. Click "Allow Access from Anywhere" (0.0.0.0/0)');
            console.log('4. Click "Confirm" and wait 1-2 minutes');
            console.log('\n🔗 Or use this temporary connection string for testing:');
            console.log('MONGODB_URI=mongodb://localhost:27017/discord_bot');
        }
        
        if (error.message.includes('bad auth') || error.message.includes('authentication')) {
            console.log('\n🔧 Authentication Error:');
            console.log('1. Check your username and password in the connection string');
            console.log('2. Make sure user has correct database privileges');
        }
        
        console.log('\n⚠️  Continuing without database connection...');
        console.log('⚠️  Some features may not work properly');
    }
}

// Load commands
function loadCommands() {
    try {
        const commandsPath = path.join(__dirname, 'commands');
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        let loadedCount = 0;
        for (const file of commandFiles) {
            try {
                const filePath = path.join(commandsPath, file);
                const command = require(filePath);
                
                if (command.alias && (command.execute || command.prefixExecute)) {
                    command.alias.forEach(alias => {
                        client.prefixCommands.set(alias.toLowerCase(), command);
                    });
                    console.log(`✅ Loaded command: ${command.alias[0]}`);
                    loadedCount++;
                }
            } catch (error) {
                console.error(`❌ Error loading command ${file}:`, error.message);
            }
        }
        
        console.log(`📦 Successfully loaded ${loadedCount} commands`);
        
    } catch (error) {
        console.error('❌ Error loading commands:', error);
    }
}

// Send DM to owner function (reusable)
async function sendOwnerDM(message) {
    if (!OWNER_ID) {
        console.log('⚠️  OWNER_ID not set in .env file');
        return;
    }
    
    try {
        const owner = await client.users.fetch(OWNER_ID);
        await owner.send(message);
        console.log(`📨 DM sent to owner: ${owner.tag}`);
    } catch (error) {
        console.error('❌ Failed to send DM to owner:', error.message);
        
        // Check specific error codes
        if (error.code === 50007) { // Cannot send messages to this user
            console.log('⚠️  Cannot send DM to owner (DMs might be closed)');
        } else if (error.code === 10013) { // Unknown user
            console.log('⚠️  Owner user not found. Check your OWNER_ID in .env');
        }
    }
}

// Bot ready event
client.once('ready', async () => {
    console.log(`\n🎉 ========================================`);
    console.log(`✅ Logged in as ${client.user.tag}!`);
    console.log(`✅ Client ID: ${client.user.id}`);
    console.log(`✅ Prefix: "${PREFIX}"`);
    console.log(`✅ Servers: ${client.guilds.cache.size}`);
    console.log(`✅ Commands: ${client.prefixCommands.size}`);
    console.log(`✅ MongoDB: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
    console.log(`🎉 ========================================\n`);
    
    // Set bot activity
    client.user.setActivity(`${PREFIX} help`, { type: 'PLAYING' });
    
    // Send DM to owner when bot comes online
    const onlineMessage = `🤖 **Bot Online!**\n• Logged in as: ${client.user.tag}\n• Servers: ${client.guilds.cache.size}\n• Commands: ${client.prefixCommands.size}\n• Time: ${new Date().toLocaleString()}\n\nBot is now active and ready! 🚀`;
    await sendOwnerDM(onlineMessage);
    
    // Log guilds (optional, for debugging)
    client.guilds.cache.forEach(guild => {
        console.log(`🏰 ${guild.name} (${guild.id}) - ${guild.memberCount} members`);
    });
});

// Handle prefix commands
client.on('messageCreate', async (message) => {
    // Ignore bots
    if (message.author.bot) return;
    
    // Check if message starts with prefix (case insensitive)
    const content = message.content.toLowerCase();
    const prefix = PREFIX.toLowerCase();
    
    if (!content.startsWith(prefix)) return;
    
    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    // Check if command exists
    const command = client.prefixCommands.get(commandName);
    if (!command) return;
    
    // Check bot permissions if specified
    if (command.bot !== undefined && command.bot === true) {
        const botPermissions = message.channel.permissionsFor(message.guild.members.me);
        if (!botPermissions.has('SEND_MESSAGES')) return;
    }
    
    // Check user permissions if specified
    if (command.permissions && command.permissions.length > 0) {
        const userPermissions = message.channel.permissionsFor(message.author);
        const missingPermissions = command.permissions.filter(perm => !userPermissions.has(perm));
        
        if (missingPermissions.length > 0) {
            return message.channel.send(`❌ You need the following permissions: ${missingPermissions.join(', ')}`);
        }
    }
    
    // Cooldown check
    const cooldownKey = command.alias[0];
    if (!cooldowns.has(cooldownKey)) {
        cooldowns.set(cooldownKey, new Collection());
    }
    
    const now = Date.now();
    const timestamps = cooldowns.get(cooldownKey);
    const cooldownAmount = (command.cooldown || 3000);
    
    if (timestamps.has(message.author.id)) {
        const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
        if (now < expirationTime) {
            const timeLeft = (expirationTime - now) / 1000;
            return message.channel.send(`⏰ Please wait ${timeLeft.toFixed(1)} more seconds before using this command again.`);
        }
    }
    
    // Set cooldown
    timestamps.set(message.author.id, now);
    setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
    
    // Log command usage
    console.log(`[${PREFIX}] ${message.author.tag} in #${message.channel.name}: ${message.content}`);
    
    try {
        // Execute command
        if (command.prefixExecute) {
            await command.prefixExecute(message, args);
        } else if (command.execute) {
            await command.execute(message, args);
        }
    } catch (error) {
        console.error(`❌ Error executing ${commandName}:`, error);
        
        // Send error message to user
        try {
            await message.channel.send('❌ There was an error executing this command!');
        } catch (sendError) {
            console.error('Failed to send error message:', sendError);
        }
    }
});

// Error handling
client.on('error', error => {
    console.error('❌ Discord Client Error:', error);
});

client.on('warn', warning => {
    console.warn('⚠️  Discord Client Warning:', warning);
});

client.on('disconnect', event => {
    console.warn(`🔌 Bot disconnected: ${event.reason} (${event.code})`);
    
    // Optional: Send DM on disconnect
    const disconnectMessage = `🔌 **Bot Disconnected!**\n• Reason: ${event.reason}\n• Code: ${event.code}\n• Time: ${new Date().toLocaleString()}`;
    sendOwnerDM(disconnectMessage);
});

client.on('reconnecting', () => {
    console.log('🔄 Bot reconnecting...');
    
    // Optional: Send DM when reconnecting
    const reconnectMessage = `🔄 **Bot Reconnecting...**\n• Time: ${new Date().toLocaleString()}\n• Attempting to reconnect...`;
    sendOwnerDM(reconnectMessage);
});

// Process error handling
process.on('unhandledRejection', error => {
    console.error('❌ Unhandled Promise Rejection:', error);
});

process.on('uncaughtException', error => {
    console.error('❌ Uncaught Exception:', error);
});

process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down bot...');
    
    // Send shutdown notification to owner
    const shutdownMessage = `🛑 **Bot Shutting Down!**\n• Time: ${new Date().toLocaleString()}\n• Reason: Manual shutdown (SIGINT)`;
    await sendOwnerDM(shutdownMessage);
    
    // Close MongoDB connection
    if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
        console.log('✅ MongoDB connection closed');
    }
    
    // Destroy Discord client
    if (client.isReady()) {
        client.destroy();
        console.log('✅ Discord client destroyed');
    }
    
    process.exit(0);
});

// Initialize and start bot
async function startBot() {
    try {
        console.log('🚀 Starting bot...');
        
        // Check for required environment variables
        if (!process.env.DISCORD_TOKEN) {
            console.error('❌ DISCORD_TOKEN not found in .env file!');
            console.log('💡 Make sure your .env file has: DISCORD_TOKEN=your_bot_token_here');
            process.exit(1);
        }
        
        if (!OWNER_ID) {
            console.warn('⚠️  OWNER_ID not found in .env file');
            console.log('💡 Add to .env: OWNER_ID=your_discord_user_id');
            console.log('💡 Bot will still work, but no DMs will be sent to owner');
        }
        
        // Load commands first
        loadCommands();
        
        // Connect to MongoDB
        await connectToDatabase();
        
        // Login to Discord
        const token = process.env.DISCORD_TOKEN;
        await client.login(token);
        
    } catch (error) {
        console.error('❌ Failed to start bot:', error);
        
        // Send error notification if possible
        const errorMessage = `❌ **Bot Failed to Start!**\n• Error: ${error.message}\n• Time: ${new Date().toLocaleString()}`;
        sendOwnerDM(errorMessage);
        
        process.exit(1);
    }
}

// Start the bot
startBot();

// Export for testing if needed
module.exports = { client, mongoose };