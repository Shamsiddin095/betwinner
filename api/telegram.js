import { MongoClient } from "mongodb";

const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

// Telegram Bot API orqali foydalanuvchi ma'lumotlarini olish
async function getTelegramUser(telegramAuthData) {
  if (!BOT_TOKEN) {
    throw new Error("TELEGRAM_BOT_TOKEN environment variable topilmadi");
  }

  // Telegram Web App auth data tekshiruvi
  // Bu yerda Telegram Web App orqali kelgan auth_data ni tekshirish kerak
  // Hozircha oddiy versiya - keyinroq to'liq implementatsiya qilamiz

  return {
    chatId: telegramAuthData.id?.toString(),
    username: telegramAuthData.username || null,
    firstName: telegramAuthData.first_name || null,
    lastName: telegramAuthData.last_name || null,
  };
}

// Vercel serverless function
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  if (!uri || !dbName) {
    return res.status(500).json({
      message: "Server konfiguratsiyasi noto'g'ri",
    });
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

    const { telegramAuthData } = req.body;

    if (!telegramAuthData || !telegramAuthData.id) {
      return res.status(400).json({
        message: "Telegram auth data kerak",
      });
    }

    // Telegram foydalanuvchi ma'lumotlarini olish
    const telegramUser = await getTelegramUser(telegramAuthData);

    // MongoDB da foydalanuvchini qidirish yoki yaratish
    let user = await usersCollection.findOne({
      chatId: telegramUser.chatId,
    });

    if (!user) {
      // Yangi foydalanuvchi yaratish
      user = {
        chatId: telegramUser.chatId,
        username: telegramUser.username,
        firstName: telegramUser.firstName,
        lastName: telegramUser.lastName,
        registeredAt: new Date(),
        coupons: [],
      };

      await usersCollection.insertOne(user);
    } else {
      // Foydalanuvchi ma'lumotlarini yangilash
      await usersCollection.updateOne(
        { chatId: telegramUser.chatId },
        {
          $set: {
            username: telegramUser.username,
            firstName: telegramUser.firstName,
            lastName: telegramUser.lastName,
          },
        }
      );

      user = await usersCollection.findOne({
        chatId: telegramUser.chatId,
      });
    }

    return res.status(200).json({
      message: "Foydalanuvchi muvaffaqiyatli ro'yxatdan o'tdi",
      user: {
        chatId: user.chatId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    });
  } catch (error) {
    console.error("Telegram API xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
}
