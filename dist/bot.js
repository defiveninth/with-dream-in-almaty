"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const telegraf_1 = require("telegraf");
const filters_1 = require("telegraf/filters");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const bot = new telegraf_1.Telegraf(process.env.CHAINRADAR_TOKEN);
bot.start((ctx) => ctx.reply(`
🚀 Welcome to [Your Bot Name]! 🚀

I help you launch your token on Pump.fun instantly – no hassle, no delays!

🔹 How It Works:
1️⃣ Send Your Token Details – Just tell me the name and symbol.
2️⃣ Automatic Launch – I’ll create your token on Pump.fun immediately.
3️⃣ Instant Buy – Secure your supply before sniper bots do!

✅ Ready to launch and pump? Send /launch to get started!
`));
bot.on((0, filters_1.message)('text'), (ctx) => {
    ctx.reply(`You said: ${ctx.message.text}`);
});
bot.launch();
console.log('🚀 Bot is running...');
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
