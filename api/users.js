import { MongoClient } from "mongodb";

// Environment variables tekshiruvi
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

// Telegram botga xabar yuborish funksiyasi
async function sendTelegramMessage(botToken, chatId, message) {
  if (!botToken) {
    console.error("TELEGRAM_BOT_TOKEN topilmadi");
    return null;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
        }),
      }
    );

    if (!response.ok) {
      console.error(
        "Telegram xabar yuborishda xatolik:",
        await response.text()
      );
      return null;
    }

    const data = await response.json();
    return data.result?.message_id || null;
  } catch (error) {
    console.error("Telegram xabar yuborishda xatolik:", error);
    return null;
  }
}

// Telegram xabarni yangilash funksiyasi
async function editTelegramMessage(botToken, chatId, messageId, message) {
  if (!botToken || !messageId) {
    console.error("TELEGRAM_BOT_TOKEN yoki messageId topilmadi");
    return false;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/editMessageText`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          text: message,
          parse_mode: "HTML",
        }),
      }
    );

    if (!response.ok) {
      console.error(
        "Telegram xabarni yangilashda xatolik:",
        await response.text()
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error("Telegram xabarni yangilashda xatolik:", error);
    return false;
  }
}

// Kupon ma'lumotlarini chiroyli formatlangan xabar sifatida tayyorlash
function formatCouponMessage(coupon, savedDate, updatedMatches = null) {
  const dateStr = new Date(savedDate).toLocaleString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Kupon statusini aniqlash
  const allMatchesFinished = coupon.matches.every((m) => m.result !== null);
  const allMatchesWon = coupon.matches.every((m) => m.result === "win");
  let statusText = "⏳ Kutilmoqda";
  if (allMatchesFinished) {
    statusText = allMatchesWon ? "✅ G'OLIB" : "❌ YUTQAZDI";
  }

  let message = `🎫 <b>SIZNING SAQLAGAN KUPONINGIZ</b>\n`;
  message += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  message += `📅 <i>Saqlangan sana:</i> <b>${dateStr}</b>\n`;
  message += `🆔 <i>Kupon ID:</i> <code>${coupon.couponId}</code>\n`;
  message += `📊 <i>Matchlar soni:</i> <b>${coupon.matches.length}</b>\n`;
  message += `📈 <i>Status:</i> <b>${statusText}</b>\n\n`;
  message += `━━━━━━━━━━━━━━━━━━━━\n\n`;

  coupon.matches.forEach((match, index) => {
    message += `⚽ <b>Match ${index + 1}</b>\n`;
    message += `\n`;
    message += `<b>${match.homeTeam}</b>\n`;
    message += `🆚\n`;
    message += `<b>${match.awayTeam}</b>\n`;
    message += `\n`;
    message += `📊 Taxminiy hisob: <b>${match.predictedScore.home} : ${match.predictedScore.away}</b>\n`;

    // Agar match natijasi chiqqan bo'lsa
    if (match.result !== null && updatedMatches) {
      const updatedMatch = updatedMatches.find(
        (um) => um.homeTeam === match.homeTeam && um.awayTeam === match.awayTeam
      );
      if (updatedMatch) {
        message += `🎯 Aniq hisob: <b>${updatedMatch.homeGoals} : ${updatedMatch.awayGoals}</b>\n`;
        if (match.result === "win") {
          message += `✅ <b>WIN</b>\n`;
        } else {
          message += `❌ <b>LOSS</b>\n`;
        }
      }
    } else {
      message += `⏳ Status: <i>Kutilmoqda</i>\n`;
    }
    message += `\n`;
    message += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  });

  message += `━━━━━━━━━━━━━━━━━━━━\n`;
  if (allMatchesFinished && allMatchesWon) {
    message += `🎉 <b>TABRIKLAYMIZ! KUPONINGIZ G'OLIB BO'LDI!</b> 🍀\n`;
  } else if (allMatchesFinished) {
    message += `❌ <b>Kuponingiz yutqazdi</b>\n`;
  } else {
    message += `💪 <b>Omad tilaymiz!</b> 🍀\n\n`;
    message += `Natijalar chiqganda xabar yangilanadi.`;
  }

  return message;
}

if (!uri || !dbName) {
  console.error("Environment variables topilmadi:", {
    MONGO_URI: uri ? "mavjud" : "yo'q",
    DB_NAME: dbName ? "mavjud" : "yo'q",
  });
}

// Vercel serverless function
export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // OPTIONS request uchun
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (!uri || !dbName) {
    return res.status(500).json({
      message:
        "Server konfiguratsiyasi noto'g'ri: MongoDB environment variables topilmadi",
    });
  }

  let client;
  try {
    client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

    // GET - Foydalanuvchi ma'lumotlarini olish
    if (req.method === "GET") {
      const { chatId } = req.query;

      if (!chatId) {
        return res.status(400).json({ message: "chatId kerak" });
      }

      const user = await usersCollection.findOne({ chatId: chatId.toString() });

      if (!user) {
        return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
      }

      return res.status(200).json(user);
    }

    // POST - Yangi foydalanuvchi yaratish yoki kupon qo'shish
    if (req.method === "POST") {
      const { chatId, username, action, couponData } = req.body;

      if (!chatId) {
        return res.status(400).json({ message: "chatId kerak" });
      }

      if (action === "register") {
        // Ro'yxatdan o'tish
        const existingUser = await usersCollection.findOne({
          chatId: chatId.toString(),
        });

        if (existingUser) {
          return res.status(200).json({
            message: "Foydalanuvchi allaqachon ro'yxatdan o'tgan",
            user: existingUser,
          });
        }

        const newUser = {
          chatId: chatId.toString(),
          username: username || null,
          registeredAt: new Date(),
          coupons: [],
        };

        await usersCollection.insertOne(newUser);

        return res.status(201).json({
          message: "Foydalanuvchi muvaffaqiyatli ro'yxatdan o'tdi",
          user: newUser,
        });
      } else if (action === "addCoupon") {
        // Kupon qo'shish
        if (!couponData) {
          return res.status(400).json({ message: "couponData kerak" });
        }

        const user = await usersCollection.findOne({
          chatId: chatId.toString(),
        });

        if (!user) {
          return res.status(404).json({
            message: "Foydalanuvchi topilmadi. Avval ro'yxatdan o'ting",
          });
        }

        // Kupon allaqachon mavjudligini tekshirish
        const existingCoupon = user.coupons.find(
          (c) => c.couponId === couponData.couponId
        );

        if (existingCoupon) {
          return res.status(200).json({
            message: "Kupon allaqachon qo'shilgan",
            user: user,
          });
        }

        // Yangi kupon yaratish
        const newCoupon = {
          couponId: couponData.couponId,
          matches: couponData.matches.map((m) => ({
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            homeLogo: m.homeLogo || null,
            awayLogo: m.awayLogo || null,
            predictedScore: {
              home: m.predictedScore.home,
              away: m.predictedScore.away,
            },
            result: null, // win, loss, pending
            createdAt: new Date(),
          })),
          status: "pending", // pending, won, lost
          createdAt: new Date(),
        };

        await usersCollection.updateOne(
          { chatId: chatId.toString() },
          { $push: { coupons: newCoupon } }
        );

        const updatedUser = await usersCollection.findOne({
          chatId: chatId.toString(),
        });

        // Kupon saqlangandan keyin botga chiroyli formatlangan xabar yuborish
        if (BOT_TOKEN && chatId) {
          try {
            const couponMessage = formatCouponMessage(
              newCoupon,
              newCoupon.createdAt
            );
            const messageId = await sendTelegramMessage(
              BOT_TOKEN,
              chatId.toString(),
              couponMessage
            );

            if (messageId) {
              // Message ID ni kupon obyektiga qo'shish
              newCoupon.telegramMessageId = messageId;
              await usersCollection.updateOne(
                {
                  chatId: chatId.toString(),
                  "coupons.couponId": newCoupon.couponId,
                },
                { $set: { "coupons.$.telegramMessageId": messageId } }
              );
              console.log(
                `Botga xabar yuborildi: ${chatId} - ${newCoupon.couponId} - Message ID: ${messageId}`
              );
            } else {
              console.error(
                `Botga xabar yuborilmadi: ${chatId} - ${newCoupon.couponId}`
              );
            }
          } catch (error) {
            console.error("Botga xabar yuborishda xatolik:", error);
            // Xabar yuborilmagan bo'lsa ham, kupon saqlangan bo'lgani uchun xatolikni e'tiborsiz qoldiramiz
          }
        } else {
          console.warn("BOT_TOKEN yoki chatId mavjud emas:", {
            BOT_TOKEN: BOT_TOKEN ? "mavjud" : "yo'q",
            chatId: chatId || "yo'q",
          });
        }

        return res.status(200).json({
          message: "Kupon muvaffaqiyatli qo'shildi",
          user: updatedUser,
        });
      }
    }

    // PUT - Kupon natijalarini yangilash
    if (req.method === "PUT") {
      const { chatId, couponId, matchIndex, result } = req.body;

      if (!chatId || !couponId || matchIndex === undefined || !result) {
        return res.status(400).json({
          message: "chatId, couponId, matchIndex va result kerak",
        });
      }

      const user = await usersCollection.findOne({
        chatId: chatId.toString(),
      });

      if (!user) {
        return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
      }

      const coupon = user.coupons.find((c) => c.couponId === couponId);

      if (!coupon) {
        return res.status(404).json({ message: "Kupon topilmadi" });
      }

      // Match natijasini yangilash
      coupon.matches[matchIndex].result = result;
      coupon.matches[matchIndex].updatedAt = new Date();

      // Kupon statusini tekshirish
      const allMatchesFinished = coupon.matches.every((m) => m.result !== null);
      const allMatchesWon = coupon.matches.every((m) => m.result === "win");

      if (allMatchesFinished) {
        coupon.status = allMatchesWon ? "won" : "lost";
        coupon.completedAt = new Date();
      }

      await usersCollection.updateOne(
        { chatId: chatId.toString(), "coupons.couponId": couponId },
        {
          $set: {
            "coupons.$.matches": coupon.matches,
            "coupons.$.status": coupon.status,
            "coupons.$.completedAt": coupon.completedAt,
          },
        }
      );

      const updatedUser = await usersCollection.findOne({
        chatId: chatId.toString(),
      });

      return res.status(200).json({
        message: "Kupon natijasi yangilandi",
        user: updatedUser,
        coupon: coupon,
      });
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("Users API xatolik:", error);
    // Har doim JSON formatida javob qaytarish
    if (!res.headersSent) {
      return res.status(500).json({
        message: "Server xatolik",
        error: error.message || "Noma'lum xatolik",
      });
    }
  } finally {
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        console.error("MongoDB client yopishda xatolik:", closeError);
      }
    }
  }
}
