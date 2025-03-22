"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const telegraf_1 = require("telegraf");
const filters_1 = require("telegraf/filters");
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const web3_js_1 = require("@solana/web3.js");
dotenv_1.default.config();
const bot = new telegraf_1.Telegraf(process.env.CHAINRADAR_TOKEN);
// Solana connection (Mainnet for real transactions, change for devnet if testing)
const connection = new web3_js_1.Connection('https://api.mainnet-beta.solana.com');
// Path to user data storage
const userFilePath = path_1.default.resolve('users.json');
// Helper: Load user data
function loadUserData() {
    if (!fs_1.default.existsSync(userFilePath))
        return {};
    return JSON.parse(fs_1.default.readFileSync(userFilePath, 'utf-8'));
}
// Helper: Save user data
function saveUserData(data) {
    fs_1.default.writeFileSync(userFilePath, JSON.stringify(data, null, 2));
}
// Helper: Generate a new Solana wallet
function generateSolanaWallet() {
    const keypair = web3_js_1.Keypair.generate();
    return {
        publicKey: keypair.publicKey.toBase58(),
        privateKey: Buffer.from(keypair.secretKey).toString('base64'),
    };
}
// Load users
const users = loadUserData();
// Helper: Check if the user has paid 0.20 SOL
async function checkPayment(publicKey) {
    try {
        const balance = await connection.getBalance(new web3_js_1.PublicKey(publicKey));
        const solAmount = balance / 1e9;
        return solAmount >= 0.20;
    }
    catch (error) {
        console.error('Error checking payment:', error);
        return false;
    }
}
// /start command - Welcome message
bot.start((ctx) => ctx.reply(`
🚀 Welcome to ChainRadar! 🚀

I help you launch your token on Pump.fun instantly – no hassle, no delays!

🔹 How It Works:
1️⃣ Send Your Token Details – Just tell me the name and symbol.
2️⃣ Automatic Launch – I’ll create your token on Pump.fun immediately.
3️⃣ Instant Buy – Secure your supply before sniper bots do!

💰 Subscription Cost: 0.20 SOL/week.

✅ Ready to launch and pump? Send /launch to get started!
`));
// /subscribe command - Request payment for subscription
bot.command('subscribe', async (ctx) => {
    const userId = ctx.from.id.toString();
    if (!users[userId]) {
        const wallet = generateSolanaWallet();
        users[userId] = {
            isSubscribed: false,
            joinedAt: new Date().toISOString(),
            publicKey: wallet.publicKey,
            privateKey: wallet.privateKey,
        };
        saveUserData(users);
        return ctx.reply(`
💼 To subscribe for 𝟭 𝘄𝗲𝗲𝗸, send 𝟬.𝟮𝟬 𝗦𝗢𝗟 to the following address:

📤 Public Key:
\`${wallet.publicKey}\`

Once youve sent the payment, send /verify to confirm.`, {
            parse_mode: 'Markdown'
        });
    }
    return ctx.reply('❗ You are already registered. Send /verify to check your payment status.');
});
// /verify command - Confirm subscription after payment
bot.command('verify', async (ctx) => {
    const userId = ctx.from.id.toString();
    const user = users[userId];
    if (!user) {
        return ctx.reply('❌ You are not registered. Send /subscribe to start.');
    }
    if (user.isSubscribed) {
        return ctx.reply('✅ You are already subscribed.');
    }
    // Check payment
    const isPaid = await checkPayment(user.publicKey);
    if (isPaid) {
        user.isSubscribed = true;
        saveUserData(users);
        return ctx.reply('✅ Subscription successful! You can now use /launch.');
    }
    return ctx.reply('❌ Payment not detected. Ensure you have sent 0.20 SOL and try again.');
});
// /launch command - Check user subscription
bot.command('launch', (ctx) => {
    const userId = ctx.from.id.toString();
    if (users[userId]?.isSubscribed) {
        return ctx.reply('🚀 Launching your token...');
    }
    return ctx.reply('❌ You must subscribe to use this feature. Send /subscribe.');
});
// Respond to all text messages
bot.on((0, filters_1.message)('text'), (ctx) => {
    ctx.reply(`You said: ${ctx.message.text}`);
});
// Start the bot
bot.launch();
console.log('🚀 Bot is running...');
// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
