import { passetHub } from "@polkadot-api/descriptors";
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws-provider";
import { isAddress } from '@polkadot/util-crypto';
import dotenv from 'dotenv';
import express from 'express';
import { Client, createClient as createDbClient } from '@libsql/client';
import { Telegraf } from 'telegraf';

dotenv.config();

const TURSO_URL = process.env.TURSO_DATABASE_URL!;
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN!;
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN!;


// exit if env vars are missing
if (!TURSO_URL || !TURSO_TOKEN || !TELEGRAM_TOKEN) {
    console.error('Missing required environment variables. Please set TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, and TELEGRAM_TOKEN.');
    process.exit(1);
}


// Paseo AssetHub WS endpoints
const WS_ENDPOINTS = [
    "wss://sys.ibp.network/asset-hub-paseo",
    "wss://asset-hub-paseo.dotters.network",
    "wss://rpc.ibp.network/asset-hub-paseo",
    "wss://asset-hub-paseo-rpc.dwellir.com",
];

// In-memory map: address -> Set<user_id>
const subscriptions = new Map<string, Set<number>>();

// Turso DB client
let db: Client;
try {
    db = createDbClient({ url: TURSO_URL, authToken: TURSO_TOKEN });
} catch (error) {
    throw new Error(`🟥 DB-ERROR: ${error}`);
}
console.log("✅ -> Connected to TursoDB cloud! ✅");


// Telegram bot
const bot = new Telegraf(TELEGRAM_TOKEN);

// Express app
const app = express();
const PORT = 3000;


// const createUser = async (telegramId: number) => {
//     const u = await db.execute({
//         sql: 'INSERT OR IGNORE INTO users (telegram_id) VALUES (?)',
//         args: [telegramId],
//     });
// }


// Bot commands
bot.command('start', (ctx) => {
    ctx.reply(
        "👋 Hey there, Trailblazer!\n\n" +
        "Welcome to Wallet Peep Bot🤖 your personal on-chain watchdog! 🐶🪙\n\n" +
        "Here's what I can do for you:\n" +
        "💬 /chains - See which networks I'm watching (Paseo AssetHub for now)! .\n" +
        "📬 /add <address> - Get alerts whenever wallet <address> sends or receives PAS.\n" +
        "🔔 /alerts - View your active subscriptions.\n" +
        "❌ /remove <address> - Stop tracking a wallet address.\n\n" +
        "Stay ahead of every transaction, never miss a transfer, ever again⚡\n\n" +
        "Let's get started: try adding your first wallet with\n" +
        "👉 /add <your_wallet_address>\n\n" +
        "🌫️The chain never sleeps 💤, but now, you don't have to either. 🌙"
    );

    console.info(`🌫️ [Start]: User:${ctx.from.username}`);

    // Insert user into DB if not exists
    const telegramId = ctx.from.id;
    db.execute({
        sql: 'INSERT OR IGNORE INTO users (telegram_id, username) VALUES (?, ?)',
        args: [telegramId, ctx.from.username || ""],
    })
        .then((r) => {
            console.log(`✅ -> User:${ctx.from.username} added to DB with RowId:${r.lastInsertRowid}`);
            ctx.reply(`\n✅ Welcome: ${ctx.from.username}`);
        })
        .catch(console.error);
});

bot.command('chains', (ctx) => {
    ctx.reply('⛓️ Asset Hub (PASEO) 🌫️');
});

bot.command('alerts', async (ctx) => {
    const telegramId = ctx.from.id;
    const result = await db.execute({
        sql: 'SELECT parachain, wallet_address FROM subscriptions WHERE telegram_id = ?',
        args: [telegramId],
    });
    if (result.rows.length === 0) {
        return ctx.reply('You have no subscriptions. Use /add <address> to subscribe to a wallet address.');
    }
    const subscriptionsList = result.rows
        .map(row => `• ${row.parachain}: ${row.wallet_address}`)
        .join('\n');
    ctx.reply(`🌫️ Monitored Wallets:\n${subscriptionsList}`);
});


bot.command('add', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length !== 1) {
        return ctx.reply('Usage: /add <address>');
    }
    const address = args[0];
    console.log(`🌫️ -> Adding watchlist address:${address} for user:${ctx.from.username}`);

    if (!isAddress(address)) {
        return ctx.reply('🟥 Invalid address format, please provide a valid Substrate address.');
    }

    const userId = ctx.from.id;
    // Store in DB
    try {
        await db.execute({
            sql: 'INSERT OR REPLACE INTO subscriptions (telegram_id, parachain, wallet_address) VALUES (?, ?, ?)',
            args: [userId, 'paseo', address],
        });
    }
    catch (error) {
        console.log(`🟥 Error Adding Address:${address} for User:${ctx.from.username}`, error);
        return ctx.reply("🟥 Failed to add address to watchlist.");
    }

    // Update memory
    if (!subscriptions.has(address)) {
        subscriptions.set(address, new Set());
    }
    subscriptions.get(address)!.add(userId);
    ctx.reply(`✅ Added address ${address} for Paseo AssetHub!⚡.`);
    console.log(`✅ -> Address:${address} added to watchlist for:${ctx.from.username}`);
    console.log("🌫️ [Subscriptions]: ", subscriptions);
});


bot.command('remove', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length !== 1) return ctx.reply('Usage: /remove <address>');
    const address = args[0];
    const telegramId = ctx.from.id;
    const result = await db.execute({
        sql: 'DELETE FROM subscriptions WHERE telegram_id = $telegram_id AND parachain = $parachain AND wallet_address = $wallet_address',
        args: { telegram_id: telegramId, parachain: 'paseo', wallet_address: address },
    });
    if (result.rowsAffected === 0) {
        return ctx.reply('🌫️ No subscription found for that address.');
    }
    if (subscriptions.has(address)) {
        subscriptions.get(address)!.delete(telegramId);

        // If no subscriptions exist for the address, we obliterate it.
        if (subscriptions.get(address)!.size === 0) {
            subscriptions.delete(address);
        }
    }
    ctx.reply(`✅ Removed address ${address} from Paseo AssetHub watchlist!.`);
});


// Links a user telegram to a wallet address.
bot.command('linkwallet', async (ctx) => {
    console.info(`🌫️ [LinkWallet]: User:${ctx.from.username}`);
    ctx.reply("😁 Chill! . . . feature is still cooking!👨🏾‍🍳");
});

bot.on('text', (ctx) => {
    ctx.reply('Unknown command. Use /chains to see available parachains or /add <address> to subscribe.');
    console.error(`🟥 -> Unknown Command: ${ctx.updateType}:${ctx.message.text} from:${ctx.from.username}`);
});

bot.catch((err, ctx) => {
    console.error(`🟥 -> Error for ${ctx.updateType}:`, err);
    ctx.reply('An error occurred. Please try again later.');
});


// Load subscriptions from DB into memory
async function loadSubscriptions() {
    const result = await db.execute({
        sql: 'SELECT telegram_id, wallet_address, parachain FROM subscriptions WHERE parachain = $parachain',
        args: { parachain: 'paseo' },
    });
    console.log("🌫️ [Alert Subscriptions]: ", result.rows);

    for (const row of result.rows) {
        const telegramId = Number(row.telegram_id);
        const address = row.wallet_address as string;
        if (subscriptions.has(address)) {
            subscriptions.get(address)!.add(telegramId);
        } else {
            const subscribedUsers = new Set<number>([telegramId]);
            subscriptions.set(address, subscribedUsers);
        }
    }
    console.log('✅ -> Loaded subscriptions from DB.');
}

// Start event listener for Paseo AssetHub
async function startListener() {
    const client = createClient(getWsProvider(WS_ENDPOINTS));
    const api = client.getTypedApi(passetHub);
    console.log('\n[BlockCHain]\n✅ Connected to Paseo AssetHub \n🌫️ Listening for transfer events...\n');

    // Subscribe to transfer events
    api.event.Balances.Transfer.watch((_) => true).subscribe(event => {
        const { from, to, amount } = event.payload;
        const amountStr = (BigInt(amount) / BigInt(1e10)).toString(); // PLANCK, 10 decimals
        const { number: blockNumber, hash: blockHash } = event.meta.block;


        // Check if from or to matches subscribed wallet addresses
        const matchedUsers = new Set<number>();
        if (subscriptions.has(from)) {
            subscriptions.get(from)!.forEach(tId => matchedUsers.add(tId));
        }
        if (subscriptions.has(to)) {
            subscriptions.get(to)!.forEach(tId => matchedUsers.add(tId));
        }

        if (matchedUsers.size === 0) {
            console.log(`🌫️[Transfer Event]: \nFrom:${from} \nTo:${to} \nAmount:${amount} \nBlockNo:#${blockNumber} \nBlockHash(${blockHash})`);
        } else {
            console.log(`🟩[Matched Transfer Event]✅😀: \nFrom:${from} \nTo:${to} \nAmount:${amount} \nBlockNo:#${blockNumber} \nBlockHash(${blockHash})`);
        }

        // Notify users
        for (const telegramId of matchedUsers) {
            bot.telegram.sendMessage(
                telegramId,
                `🔔 Chain Alert: Paseo AssetHub! ⛓️\n` +
                `\n` +
                `🚨 **Event: Balance.Transfer** \n` +
                `\n` +
                `💸 From: **${from}**\n` +
                `\n` +
                `🎯 To: **${to}**\n` +
                `\n` +
                `💰 Amount: **${amount}** (PAS)\n` +
                `\n` +
                `🗳️ Block: #${blockNumber}\n` +
                `Stay in the loop with your wallet activity! 🔍`
            );
        }

    });
}


// Start everything
async function main() {
    await loadSubscriptions();
    await startListener();
    bot.launch(() => {
        console.log('🌫️ Bot launched. 🚀');
    });

    // Express server (minimal)
    app.get('/', (req, res) => res.send('🟩 -> Wallet Peep Bot Service Is Running. 🚀'));
    app.listen(PORT, () => console.log(`🟩 -> Express listening on port ${PORT} 🚀`));
}

main().catch(console.error);

// Handle shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));