const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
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

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    if (command.alias && (command.execute || command.prefixExecute)) {
        command.alias.forEach(alias => {
            client.prefixCommands.set(alias.toLowerCase(), command);
        });
        console.log(`✅ Loaded command: ${command.alias[0]}`);
    }
}

// Bot ready
client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}!`);
    console.log(`✅ Bot is in ${client.guilds.cache.size} guild(s)`);
    console.log(`✅ Prefix: "${PREFIX}"`);
    
    client.user.setActivity(`${PREFIX} help`, { type: 'PLAYING' });
});

// Handle prefix commands
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (!message.content.toLowerCase().startsWith(PREFIX.toLowerCase())) return;
    
    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    const command = client.prefixCommands.get(commandName);
    if (!command) return;
    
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
    
    timestamps.set(message.author.id, now);
    setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
    
    console.log(`[${PREFIX}] ${message.author.tag}: ${message.content}`);
    
    try {
        if (command.prefixExecute) {
            await command.prefixExecute(message, args);
        } else if (command.execute) {
            await command.execute(message, args);
        }
    } catch (error) {
        console.error(`Error executing ${commandName}:`, error);
        message.channel.send('❌ There was an error executing this command!');
    }
});

// Error handling
client.on('error', error => console.error('Client error:', error));
client.on('warn', warning => console.warn('Client warning:', warning));

process.on('unhandledRejection', error => console.error('Unhandled rejection:', error));

// Login
const token = process.env.DISCORD_TOKEN;
if (!token) {
    console.error('❌ DISCORD_TOKEN not found in .env file!');
    process.exit(1);
}

client.login(token).catch(error => {
    console.error('Login failed:', error);
    process.exit(1);
});