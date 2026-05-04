require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Telegraf, Markup, session } = require("telegraf");

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_USERNAMES = (process.env.ADMIN_USERNAMES || process.env.ADMIN_USERNAME || "Sanjarbe01,liderlar41")
  .split(",")
  .map((name) => name.replace("@", "").trim().toLowerCase())
  .filter(Boolean);
const ADMIN_ID = process.env.ADMIN_ID ? Number(process.env.ADMIN_ID) : null;
const ADMIN_IDS = (process.env.ADMIN_IDS || "")
  .split(",")
  .map((id) => Number(id.trim()))
  .filter((id) => Number.isFinite(id));
const SCHOOL_NAME = process.env.SCHOOL_NAME || "41-maktab";
const PORT = Number(process.env.PORT || 3000);
const WEBHOOK_URL = process.env.WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL || "";
const ADMIN_CACHE_FILE = path.join(__dirname, ".admin-id");

if (!BOT_TOKEN) {
  throw new Error("BOT_TOKEN topilmadi. .env faylga token qo'shing.");
}

const bot = new Telegraf(BOT_TOKEN);
bot.use(session());

function readCachedAdminId() {
  try {
    const raw = fs.readFileSync(ADMIN_CACHE_FILE, "utf8").trim();
    const id = Number(raw);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

function saveCachedAdminId(id) {
  try {
    fs.writeFileSync(ADMIN_CACHE_FILE, String(id), "utf8");
  } catch {
    // cache yozilmasa ham bot ishlashda davom etadi
  }
}

let runtimeAdminId = Number.isFinite(ADMIN_ID) ? ADMIN_ID : readCachedAdminId();

const sections = [
  "Murojaat",
  "Shikoyat",
  "Taklif",
  "Dars sifati",
  "O'qituvchi haqida",
  "Texnik muammo",
  "Boshqa",
];
const sectionInlineKeyboard = Markup.inlineKeyboard(
  sections.map((item, index) => [Markup.button.callback(item, `section:${index}`)])
);

function isAdmin(ctx) {
  const username = (ctx.from?.username || "").toLowerCase();
  const byUsername = ADMIN_USERNAMES.includes(username);
  const byId = runtimeAdminId && ctx.from?.id === runtimeAdminId;
  return byUsername || byId;
}

function getAdminTargetId() {
  const targets = new Set();
  if (Number.isFinite(runtimeAdminId)) targets.add(runtimeAdminId);
  if (Number.isFinite(ADMIN_ID)) targets.add(ADMIN_ID);
  for (const id of ADMIN_IDS) targets.add(id);
  return Array.from(targets);
}

function ensureSession(ctx) {
  if (!ctx.session) ctx.session = {};
  if (!ctx.session.mode) ctx.session.mode = "idle";
  return ctx.session;
}

bot.start(async (ctx) => {
  const s = ensureSession(ctx);
  s.mode = "idle";
  s.selectedSection = null;
  s.replyTarget = null;

  if (isAdmin(ctx)) {
    runtimeAdminId = ctx.from.id;
    saveCachedAdminId(ctx.from.id);
    await ctx.reply(
      `Admin tanlandi.\n\n` +
        `Siz ${SCHOOL_NAME} murojaat botining admin rejimidasiz.\n` +
        `Foydalanuvchilar yuborgan murojaatlar shu yerga keladi.`
    );
    return;
  }

  await ctx.reply(
    `Assalomu alaykum!\n\n` +
      `Siz ${SCHOOL_NAME} murojaat botiga xush kelibsiz.\n` +
      `Ushbu bot orqali maktab faoliyati bo'yicha fikr, taklif va muammolaringizni tezkor yuborishingiz mumkin.\n\n` +
      `Iltimos, quyidagi bo'limlardan birini tanlang:`,
    sectionInlineKeyboard
  );
});

bot.action(/^section:(\d+)$/, async (ctx) => {
  const s = ensureSession(ctx);
  const index = Number(ctx.match[1]);
  const selected = sections[index];
  if (!selected) {
    await ctx.answerCbQuery("Noto'g'ri bo'lim.");
    return;
  }

  await ctx.answerCbQuery("Bo'lim tanlandi.");
  s.mode = "awaiting_appeal";
  s.selectedSection = selected;

  await ctx.reply(
    `Bo'lim tanlandi: ${s.selectedSection}\n\n` +
      `Endi murojaatingiz matnini yozing.\n` +
      `Qancha aniq yozsangiz, javob berish shuncha tez va sifatli bo'ladi.`
  );
});

bot.action(/^reply:(\d+)$/, async (ctx) => {
  const s = ensureSession(ctx);
  if (!isAdmin(ctx)) {
    await ctx.answerCbQuery("Bu tugma faqat admin uchun.");
    return;
  }

  const userId = Number(ctx.match[1]);
  s.mode = "awaiting_admin_reply";
  s.replyTarget = userId;

  await ctx.answerCbQuery("Javob yozishingiz mumkin.");
  await ctx.reply(
    `Foydalanuvchi ID: ${userId}\n\n` +
      `Javob matnini yuboring. Yuborgan xabaringiz foydalanuvchiga bot orqali yetkaziladi.`
  );
});

bot.on("text", async (ctx) => {
  const s = ensureSession(ctx);
  const text = ctx.message.text.trim();

  if (text === "/start") return;

  if (isAdmin(ctx) && s.mode === "awaiting_admin_reply" && s.replyTarget) {
    const targetUserId = s.replyTarget;
    s.mode = "idle";
    s.replyTarget = null;

    try {
      await bot.telegram.sendMessage(
        targetUserId,
        `Sizning murojaatingiz bo'yicha ${SCHOOL_NAME} mas'ullaridan javob:\n\n${text}`
      );
      await ctx.reply("Javob foydalanuvchiga yuborildi.");
    } catch (err) {
      console.error("Admin javobini yuborishda xato:", err);
      await ctx.reply(
        `Javob yuborilmadi. Sabab: foydalanuvchi botni bloklagan yoki chat topilmadi.\n` +
          `Iltimos, foydalanuvchi bilan to'g'ridan-to'g'ri bog'laning.`
      );
    }
    return;
  }

  if (isAdmin(ctx) && s.mode !== "awaiting_admin_reply") {
    await ctx.reply(
      `Siz admin rejimidasiz.\n` +
        `Foydalanuvchi murojaatini kuting yoki "Javob berish" tugmasi orqali javob yuboring.`
    );
    return;
  }

  if (s.mode !== "awaiting_appeal" || !s.selectedSection) {
    await ctx.reply(
      `Iltimos, avval bo'lim tanlang. Quyidagi tugmalardan birini bosing:`,
      sectionInlineKeyboard
    );
    return;
  }

  const selectedSection = s.selectedSection;
  s.mode = "idle";
  s.selectedSection = null;

  await ctx.reply(
    `Murojaatingiz qabul qilindi.\n\n` +
      `Rahmat! Siz yuborgan ma'lumot ${SCHOOL_NAME} ma'muriyati tomonidan ko'rib chiqiladi va imkon qadar tez javob beriladi.`
  );

  const adminTargetIds = getAdminTargetId();
  if (!adminTargetIds.length) {
    await ctx.reply(
      `Admin ID topilmadi. .env faylga ADMIN_ID yozilsa, adminga /start bosmasdan ham murojaatlar yetib boradi.`
    );
    return;
  }

  const userLink = ctx.from.username
    ? `@${ctx.from.username}`
    : `${ctx.from.first_name || "Foydalanuvchi"} (ID: ${ctx.from.id})`;

  let delivered = 0;
  for (const adminId of adminTargetIds) {
    try {
      await bot.telegram.sendMessage(
        adminId,
        `Yangi murojaat kelib tushdi!\n\n` +
          `Bo'lim: ${selectedSection}\n` +
          `Foydalanuvchi: ${userLink}\n` +
          `User ID: ${ctx.from.id}\n\n` +
          `Murojaat matni:\n${text}`,
        Markup.inlineKeyboard([
          Markup.button.callback("Javob berish", `reply:${ctx.from.id}`),
        ])
      );
      delivered += 1;
    } catch (err) {
      console.error(`Admin ${adminId} ga xabar yuborishda xato:`, err);
    }
  }

  if (!delivered) {
    await ctx.reply(
      `Murojaat qabul qilindi, lekin adminlarga Telegram orqali yuborilmadi.\n` +
        `Sabab odatda: noto'g'ri ADMIN_ID/ADMIN_IDS, admin botni bloklagan yoki admin bilan hali /start qilinmagan.\n\n` +
        `Iltimos, adminlar botga /start yuborib qayta urinib ko'ring yoki Render env ichida ADMIN_IDS ni to'g'rilang.`
    );
  }
});

bot.catch((err, ctx) => {
  console.error("Bot error:", err);
});

async function startBot() {
  if (WEBHOOK_URL) {
    const hookPath = "/telegram-webhook";
    await bot.telegram.setWebhook(`${WEBHOOK_URL}${hookPath}`);
    bot.startWebhook(hookPath, null, PORT);
    console.log(`${SCHOOL_NAME} murojaat boti webhook rejimida ishga tushdi...`);
    return;
  }

  await bot.launch();
  console.log(`${SCHOOL_NAME} murojaat boti polling rejimida ishga tushdi...`);
}

startBot().catch((err) => {
  console.error("Bot start xatosi:", err);
  process.exit(1);
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
