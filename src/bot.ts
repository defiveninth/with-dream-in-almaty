import { Telegraf } from 'telegraf'
import { message } from 'telegraf/filters'

import dotenv from 'dotenv'

dotenv.config()
const bot = new Telegraf(process.env.CHAINRADAR_TOKEN as string)


bot.start((ctx) =>
	ctx.reply(`
🚀 Welcome to ChainRadar! 🚀

I help you launch your token on Pump.fun instantly – no hassle, no delays!

🔹 How It Works:
1️⃣ Send Your Token Details – Just tell me the name and symbol.
2️⃣ Automatic Launch – I’ll create your token on Pump.fun immediately.
3️⃣ Instant Buy – Secure your supply before sniper bots do!

✅ Ready to launch and pump? Send /launch to get started!
`)
)

bot.on(message('text'), (ctx) => {
	ctx.reply(`You said: ${ctx.message.text}`)
})

bot.launch()
console.log('🚀 Bot is running...')

process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))
