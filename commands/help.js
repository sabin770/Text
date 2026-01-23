module.exports = {
    // Command metadata
    alias: ['help', 'h', 'commands'],
    desc: 'This displays the commands or more info on a specific command',
    example: ['wow help', 'wow help slots'],
    related: [],
    permissions: ['sendMessages'],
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
        
        commands.forEach((cmd, alias) => {
            // Get main alias
            const mainAlias = cmd.alias[0];
            
            // Skip if we've already processed this command
            if (categories[mainAlias]) return;
            
            // Create category array if it doesn't exist
            const group = cmd.group ? cmd.group[0] : 'Gambling';
            if (!categories[group]) {
                categories[group] = [];
            }
            
            // Add command to category
            categories[group].push({
                name: mainAlias,
                aliases: cmd.alias.slice(1).join(', '),
                description: cmd.desc || 'No description'
            });
        });

        // Build embed
        const embed = {
            description: `Here is the list of commands!\nFor more info on a specific command, use \`${PREFIX} help {command}\``,
            color: 0xff69b4, // Pink color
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

        // Add fields for each category
        for (const [category, cmds] of Object.entries(categories)) {
            let categoryName = '';
            let categoryEmoji = '📁';
            
            switch(category) {
                case 'gambling':
                    categoryName = '🎲 Gambling';
                    break;
                case 'utility':
                    categoryName = '🛠️ Utility';
                    break;
                default:
                    categoryName = `📁 ${category.charAt(0).toUpperCase() + category.slice(1)}`;
            }
            
            const commandList = cmds.map(cmd => `\`${cmd.name}\``).join('  ');
            if (commandList) {
                embed.fields.push({
                    name: categoryName,
                    value: commandList,
                    inline: false
                });
            }
        }

        await message.channel.send({ embeds: [embed] });
    },

    // Describe a specific command
    async describeCommand(message, commandName) {
        const PREFIX = 'wow';
        const commands = message.client.prefixCommands;
        
        // Find command (check by any alias)
        let command;
        const normalizedName = commandName.toLowerCase();
        
        // First try exact match
        command = commands.get(normalizedName);
        
        if (!command) {
            // Try to find by main alias
            for (const [alias, cmd] of commands) {
                if (cmd.alias && cmd.alias[0] === normalizedName) {
                    command = cmd;
                    break;
                }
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