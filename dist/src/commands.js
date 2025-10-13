// // commands.ts
// import { Telegraf } from 'telegraf';
export {};
// // Bot commands
// bot.command('list', (ctx) => {
//     ctx.reply('Available parachain: paseo');
// });
// bot.command('add', async (ctx) => {
//     const args = ctx.message.text.split(' ').slice(1);
//     if (args.length !== 1) {
//         return ctx.reply('Usage: /add <address>');
//     }
//     const address = args[0];
//     // Basic validation
//     try {
//         decodeAddress(address);
//         if (address.length < 47 || address.length > 48) throw new Error();
//     } catch {
//         return ctx.reply('Invalid address.');
//     }
//     const telegramId = ctx.from.id;
//     // Ensure user exists in users table
//     await db.execute({
//         sql: 'INSERT OR IGNORE INTO users (telegram_id, wallet_address) VALUES (?, NULL)',
//         args: [telegramId],
//     });
//     // Store subscription
//     await db.execute({
//         sql: 'INSERT OR REPLACE INTO subscriptions (telegram_id, parachain, wallet_address) VALUES (?, ?, ?)',
//         args: [telegramId, 'paseo', address],
//     });
//     // Update memory
//     if (!subscriptions.has(address)) {
//         subscriptions.set(address, new Set());
//     }
//     subscriptions.get(address)!.add(telegramId);
//     ctx.reply(`Added address ${address} for Paseo AssetHub.`);
// });
// bot.catch((err, ctx) => {
//     console.error(`Error for ${ctx.updateType}:`, err);
// });
