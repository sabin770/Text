module.exports = {
    // Command metadata
    alias: ['help', 'h', 'commands'],
    desc: 'This displays the commands or more info on a specific command',
    example: ['wow help', 'wow help slots'],
    related: [],
    permissions: ['SendMessages'],
    group: ['utility'],
    cooldown: 5000,
    half: 100,
    six: 500,
    bot: true,

    // Command execution
    async execute(message, args) {
        if (args.length === 0) {
            await this.displayAll(message);
        } else {
            await this.describeCommand(message, args[0]);
        }
    },

    // Display all commands
    async displayAll(message) {
        const PREFIX = 'wow';
        
        // Get all commands
        const commands = message.client.prefixCommands;
        
        // Group commands by category
        const categories = {};
        
        // Track processed commands to avoid duplicates
        const processedCommands = new Set();
        
        // Convert commands Map to array for easier processing
        const commandArray = Array.from(commands.values());
        
        // Process each command only once
        for (const cmd of commandArray) {
            // Skip if no alias array
            if (!cmd.alias || !Array.isArray(cmd.alias) || cmd.alias.length === 0) {
                continue;
            }
            
            // Get main alias (first in the array)
            const mainAlias = cmd.alias[0];
            
            // Skip if we've already processed this command
            if (processedCommands.has(mainAlias)) {
                continue;
            }
            
            // Mark this command as processed
            processedCommands.add(mainAlias);
            
            // Get category (default to 'gambling' if not specified)
            const group = cmd.group && Array.isArray(cmd.group) && cmd.group.length > 0 
                ? cmd.group[0].toLowerCase() 
                : 'gambling';
            
            // Create category array if it doesn't exist
            if (!categories[group]) {
                categories[group] = [];
            }
            
            // Add command to category
            categories[group].push({
                name: mainAlias,
                description: cmd.desc || 'No description'
            });
        }

        // Build embed
        const embed = {
            description: `Here is the list of commands!\nFor more info on a specific command, use \`${PREFIX} help {command}\``,
            color: 0x808080, // gray
            author: { 
                name: 'Command List', 
                icon_url: message.author.displayAvatarURL()
            },
            fields: [],
            footer: {
                text: `Prefix: ${PREFIX} | Use ${PREFIX} help [command] for detailed info`
            },
            timestamp: new Date()
        };

        // Define category order and display names
        const categoryOrder = ['gambling', 'economy', 'utility', 'other'];
        const categoryNames = {
            'gambling': '🎲 Gambling',
            'economy': '💰 Economy', 
            'utility': '🛠️ Utility',
            'other': '📁 Other'
        };

        // Process categories in order
        for (const category of categoryOrder) {
            if (categories[category] && categories[category].length > 0) {
                // Sort commands alphabetically
                categories[category].sort((a, b) => a.name.localeCompare(b.name));
                
                const commandList = categories[category].map(cmd => `\`${cmd.name}\``).join('  ');
                const displayName = categoryNames[category] || `📁 ${category.charAt(0).toUpperCase() + category.slice(1)}`;
                
                embed.fields.push({
                    name: displayName,
                    value: commandList || 'No commands',
                    inline: false
                });
            }
        }

        // Add any remaining categories not in the predefined order
        for (const [category, cmds] of Object.entries(categories)) {
            if (!categoryOrder.includes(category)) {
                cmds.sort((a, b) => a.name.localeCompare(b.name));
                const commandList = cmds.map(cmd => `\`${cmd.name}\``).join('  ');
                const displayName = `📁 ${category.charAt(0).toUpperCase() + category.slice(1)}`;
                
                embed.fields.push({
                    name: displayName,
                    value: commandList || 'No commands',
                    inline: false
                });
            }
        }

        // Check if there are no commands
        if (embed.fields.length === 0) {
            embed.fields.push({
                name: 'No Commands',
                value: 'There are no commands available.',
                inline: false
            });
        }

        await message.channel.send({ embeds: [embed] });
    },

    // Describe a specific command
    async describeCommand(message, commandName) {
        const PREFIX = 'wow';
        const commands = message.client.prefixCommands;
        
        // Find command (check by any alias)
        let command = null;
        const normalizedName = commandName.toLowerCase();
        
        // Search through all commands
        for (const [alias, cmd] of commands) {
            // Check if this command has the alias we're looking for
            if (cmd.alias && cmd.alias.some(a => a.toLowerCase() === normalizedName)) {
                command = cmd;
                break;
            }
        }
        
        if (!command) {
            return message.channel.send('**🚫 |** Could not find that command :c');
        }
        
        // Get the main command info
        const mainAlias = command.alias[0];
        const args = command.args || '';
        
        // Build the command description
        let title = `< ${PREFIX} ${mainAlias} ${args} >`.trim();
        
        let desc = '\n# Description\n' + (command.desc || 'No description provided.');
        
        let alias = '';
        if (command.alias && command.alias.length > 1) {
            alias = '\n# Aliases\n';
            alias += command.alias.slice(1).join(' , ');
        }
        
        let example = '';
        if (command.example && command.example.length > 0) {
            example = '\n# Example Command(s)\n';
            // Convert examples to use our prefix
            const convertedExamples = command.example.map(ex => 
                ex.replace('owo ', `${PREFIX} `).replace('wow ', `${PREFIX} `)
            );
            example += convertedExamples.join(' , ');
        }
        
        let related = '';
        if (command.related && command.related.length > 0) {
            related = '\n# Related Command(s)\n';
            related += command.related.join(' , ');
        }
        
        // Add cooldown info
        let cooldown = '';
        if (command.cooldown) {
            const cooldownSeconds = command.cooldown / 1000;
            cooldown = `\n# Cooldown\n${cooldownSeconds} seconds`;
        }
        
        // Add permissions info
        let permissions = '';
        if (command.permissions && command.permissions.length > 0) {
            permissions = `\n# Required Permissions\n${command.permissions.join(' , ')}`;
        }
        
        // Add group info
        let group = '';
        if (command.group && command.group.length > 0) {
            group = `\n# Category\n${command.group.join(' , ')}`;
        }
        
        // Format the help text with markdown blocks
        let text = 
            '```md\n' +
            title +
            '``````md' +
            alias +
            desc +
            cooldown +
            permissions +
            group +
            example +
            related +
            '``````md\n> Remove brackets when typing commands\n> [] = optional arguments\n> {} = required arguments```';
        
        await message.channel.send(text);
    },

    // For compatibility with the command handler
    prefixExecute: async function(message, args) {
        await this.execute(message, args);
    }
};