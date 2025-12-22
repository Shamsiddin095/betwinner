import { MongoClient } from "mongodb";

// Liga aniqlash funksiyasi (logo path dan yoki league maydonidan)
function getLeagueFromTeam(team) {
  if (team.league) return team.league;
  // Logo path dan extract qilish: "./primer-liga/logos/arsenal.png" -> "primer-liga"
  if (team.logo) {
    const match = team.logo.match(/\.\/([^\/]+)\//);
    if (match) return match[1];
  }
  return "unknown";
}

// Avtomatik unblock funksiyasi: avvalgi round dagi kartochkalar tekshiriladi
function autoUnblockPlayers(team, currentRound) {
  if (!team.tp || !Array.isArray(team.tp)) {
    return;
  }

  if (!team.l5m || team.l5m.length === 0) {
    return;
  }

  // Avvalgi round ni topish (joriy round dan 1 kam)
  const previousRound = currentRound - 1;

  // Avvalgi round dagi o'yinni topish
  const previousMatch = team.l5m.find(
    (match) => match.matchDay === previousRound
  );

  if (!previousMatch) {
    return; // Avvalgi round topilmadi
  }

  // Agar jamoa mehmon bo'lsa, away kartochkalarni ham tekshirish
  const isHomeTeam = previousMatch.home === team.name;
  const yellowCardsToCheck = isHomeTeam
    ? previousMatch.homeYellowCards || []
    : previousMatch.awayYellowCards || [];
  const redCardsToCheck = isHomeTeam
    ? previousMatch.homeRedCards || []
    : previousMatch.awayRedCards || [];

  team.tp.forEach((player) => {
    // Faqat kartochka sababli block bo'lganlar uchun (injury uchun emas)
    if (player.injury) {
      return; // Jarohat olgan o'yinchilar avtomatik unblock qilinmaydi
    }

    // Avvalgi matchday da sariq yoki qizil olgan bo'lsa, avtomatik unblock
    const hadYellowInPrevious = yellowCardsToCheck.some(
      (y) => y.playerID === player.PlayerID && y.yellowCard === true
    );
    const hadRedInPrevious = redCardsToCheck.some(
      (r) => r.playerID === player.PlayerID && r.redCard === true
    );

    if (hadYellowInPrevious || hadRedInPrevious) {
      // Avtomatik unblock: nextMatch: true
      player.nextMatch = true;
      console.log(
        `✅ Avtomatik unblock: ${team.name} - ${player.name} (round ${previousRound} dagi kartochka)`
      );
    }
  });
}

// Cross-league o'yinlar uchun o'yinchilar statistikalarini yangilash funksiyasi
// Faqat goals, assists va injuries yangilanadi (kartochkalar yangilanmaydi)
function updatePlayersStatsInTeamCrossLeague(team, matchData, teamType) {
  if (!team.tp || !Array.isArray(team.tp)) {
    return;
  }

  const goalScorers =
    teamType === "home" ? matchData.homeGoalScorers : matchData.awayGoalScorers;
  const assists =
    teamType === "home" ? matchData.homeAssists : matchData.awayAssists;
  const injuries =
    teamType === "home" ? matchData.homeInjuries : matchData.awayInjuries;

  team.tp.forEach((player) => {
    // Gollar
    const playerGoals = goalScorers.filter(
      (g) => g.playerID === player.PlayerID
    ).length;
    if (playerGoals > 0) {
      player.gols = (player.gols || 0) + playerGoals;
    }

    // Assistlar
    const playerAssists = assists.filter(
      (a) => a.playerID === player.PlayerID
    ).length;
    if (playerAssists > 0) {
      player.assists = (player.assists || 0) + playerAssists;
    }

    // Jarohat (faqat injury yangilanadi, kartochkalar yangilanmaydi)
    const hasInjury = injuries.some((i) => i.playerID === player.PlayerID);
    if (hasInjury) {
      player.injury = true;
    }
  });
}

// O'yinchilar statistikalarini yangilash funksiyasi
function updatePlayersStatsInTeam(team, matchData, teamType) {
  if (!team.tp || !Array.isArray(team.tp)) {
    return;
  }

  const goalScorers =
    teamType === "home" ? matchData.homeGoalScorers : matchData.awayGoalScorers;
  const assists =
    teamType === "home" ? matchData.homeAssists : matchData.awayAssists;
  const yellowCards =
    teamType === "home" ? matchData.homeYellowCards : matchData.awayYellowCards;
  const redCards =
    teamType === "home" ? matchData.homeRedCards : matchData.awayRedCards;
  const injuries =
    teamType === "home" ? matchData.homeInjuries : matchData.awayInjuries;

  team.tp.forEach((player) => {
    // Gollar
    const playerGoals = goalScorers.filter(
      (g) => g.playerID === player.PlayerID
    ).length;
    if (playerGoals > 0) {
      player.gols = (player.gols || 0) + playerGoals;
    }

    // Assistlar
    const playerAssists = assists.filter(
      (a) => a.playerID === player.PlayerID
    ).length;
    if (playerAssists > 0) {
      player.assists = (player.assists || 0) + playerAssists;
    }

    // Sariq kartochka - ketma-ket 2 ta sariq kartochka tekshiruvi
    const hasYellow = yellowCards.some(
      (y) => y.playerID === player.PlayerID && y.yellowCard === true
    );
    if (hasYellow) {
      // Ketma-ket 2 ta sariq kartochka tekshiruvi (l5m da)
      const consecutiveYellows = checkConsecutiveYellowCards(
        team,
        player.PlayerID
      );
      if (consecutiveYellows) {
        player.nextMatch = false;
        console.log(
          `⚠️ ${team.name} - ${player.name}: Ketma-ket 2 ta sariq kartochka - nextMatch: false`
        );
      }
    }

    // Qizil kartochka
    const hasRed = redCards.some(
      (r) => r.playerID === player.PlayerID && r.redCard === true
    );
    if (hasRed) {
      player.nextMatch = false; // Qizil olgan o'yinchi keyingi o'yinda maydonga tushmaydi
      console.log(
        `🔴 ${team.name} - ${player.name}: Qizil kartochka - nextMatch: false`
      );
    }

    // Jarohat
    const hasInjury = injuries.some((i) => i.playerID === player.PlayerID);
    if (hasInjury) {
      player.injury = true;
    }
  });
}

// Ketma-ket 2 ta sariq kartochka tekshiruvi
function checkConsecutiveYellowCards(team, playerID) {
  if (!team.l5m || team.l5m.length < 2) {
    return false;
  }

  // Oxirgi 2 ta o'yinni tekshirish
  const lastTwoMatches = team.l5m.slice(0, 2);

  for (let i = 0; i < lastTwoMatches.length; i++) {
    const match = lastTwoMatches[i];
    const isHomeTeam = match.home === team.name;
    const yellowCards = isHomeTeam
      ? match.homeYellowCards || []
      : match.awayYellowCards || [];

    const hasYellow = yellowCards.some(
      (y) => y.playerID === playerID && y.yellowCard === true
    );
    if (!hasYellow) {
      return false; // Ketma-ket emas
    }
  }

  return true; // Ketma-ket 2 ta sariq kartochka
}

// Kuponlarni tekshirish va natijalarni yangilash
async function checkCouponsForMatches(updatedMatches, db) {
  try {
    const usersCollection = db.collection("users");
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

    // Barcha foydalanuvchilarni olish
    const users = await usersCollection.find({}).toArray();

    for (const user of users) {
      if (!user.coupons || user.coupons.length === 0) continue;

      for (const coupon of user.coupons) {
        if (coupon.status === "won" || coupon.status === "lost") continue;

        // Har bir match uchun tekshirish
        for (
          let matchIndex = 0;
          matchIndex < coupon.matches.length;
          matchIndex++
        ) {
          const couponMatch = coupon.matches[matchIndex];

          // Agar match natijasi allaqachon aniqlangan bo'lsa, o'tkazib yuborish
          if (couponMatch.result !== null) continue;

          // Yangilangan matchlardan mos keladiganini topish
          const updatedMatch = updatedMatches.find(
            (m) =>
              m.homeTeam === couponMatch.homeTeam &&
              m.awayTeam === couponMatch.awayTeam
          );

          if (updatedMatch) {
            // Natijani tekshirish
            const predictedHome = couponMatch.predictedScore.home;
            const predictedAway = couponMatch.predictedScore.away;
            const actualHome = updatedMatch.homeGoals;
            const actualAway = updatedMatch.awayGoals;

            const isWin =
              predictedHome === actualHome && predictedAway === actualAway;
            const result = isWin ? "win" : "loss";

            // Match natijasini yangilash
            couponMatch.result = result;
            couponMatch.updatedAt = new Date();

            // Kupon statusini tekshirish
            const allMatchesFinished = coupon.matches.every(
              (m) => m.result !== null
            );
            const allMatchesWon = coupon.matches.every(
              (m) => m.result === "win"
            );

            if (allMatchesFinished) {
              coupon.status = allMatchesWon ? "won" : "lost";
              coupon.completedAt = new Date();
            }

            // Agar barcha matchlar tugagan bo'lsa, kuponni MongoDB'dan o'chirish
            if (allMatchesFinished) {
              // Avval Telegram xabarni yangilash
              if (BOT_TOKEN && user.chatId && coupon.telegramMessageId) {
                try {
                  const updatedCouponMessage = formatCouponMessage(
                    coupon,
                    coupon.createdAt,
                    updatedMatches
                  );
                  await editTelegramMessage(
                    BOT_TOKEN,
                    user.chatId,
                    coupon.telegramMessageId,
                    updatedCouponMessage
                  );
                  console.log(
                    `Kupon xabari yangilandi: ${coupon.couponId} - Message ID: ${coupon.telegramMessageId}`
                  );

                  // Xabar yangilangandan keyin kichik bildirish xabari yuborish (zvuk uchun)
                  let notificationText = "";
                  if (isWin) {
                    notificationText = `🔔 ${couponMatch.homeTeam} vs ${couponMatch.awayTeam} - ✅ WIN!`;
                  } else {
                    notificationText = `🔔 ${couponMatch.homeTeam} vs ${couponMatch.awayTeam} - ❌ LOSS`;
                  }

                  // Kichik bildirish xabari yuborish (zvuk chiqadi)
                  await sendTelegramMessage(
                    BOT_TOKEN,
                    user.chatId,
                    notificationText
                  );
                } catch (error) {
                  console.error(
                    `Kupon xabarni yangilashda xatolik: ${coupon.couponId}`,
                    error
                  );
                }
              }

              // Kuponni MongoDB'dan o'chirish
              await usersCollection.updateOne(
                {
                  chatId: user.chatId,
                },
                {
                  $pull: {
                    coupons: { couponId: coupon.couponId },
                  },
                }
              );
              console.log(
                `Kupon MongoDB'dan o'chirildi: ${coupon.couponId} - Barcha matchlar tugadi`
              );
            } else {
              // Agar barcha matchlar tugamagan bo'lsa, faqat yangilash
              await usersCollection.updateOne(
                {
                  chatId: user.chatId,
                  "coupons.couponId": coupon.couponId,
                },
                {
                  $set: {
                    "coupons.$.matches": coupon.matches,
                    "coupons.$.status": coupon.status,
                    "coupons.$.completedAt": coupon.completedAt,
                  },
                }
              );

              // Telegram xabarni yangilash (agar message_id mavjud bo'lsa)
              if (BOT_TOKEN && user.chatId && coupon.telegramMessageId) {
                try {
                  const updatedCouponMessage = formatCouponMessage(
                    coupon,
                    coupon.createdAt,
                    updatedMatches
                  );
                  await editTelegramMessage(
                    BOT_TOKEN,
                    user.chatId,
                    coupon.telegramMessageId,
                    updatedCouponMessage
                  );
                  console.log(
                    `Kupon xabari yangilandi: ${coupon.couponId} - Message ID: ${coupon.telegramMessageId}`
                  );

                  // Xabar yangilangandan keyin kichik bildirish xabari yuborish (zvuk uchun)
                  let notificationText = "";
                  if (isWin) {
                    notificationText = `🔔 ${couponMatch.homeTeam} vs ${couponMatch.awayTeam} - ✅ WIN!`;
                  } else {
                    notificationText = `🔔 ${couponMatch.homeTeam} vs ${couponMatch.awayTeam} - ❌ LOSS`;
                  }

                  // Kichik bildirish xabari yuborish (zvuk chiqadi)
                  await sendTelegramMessage(
                    BOT_TOKEN,
                    user.chatId,
                    notificationText
                  );
                } catch (error) {
                  console.error(
                    `Kupon xabarni yangilashda xatolik: ${coupon.couponId}`,
                    error
                  );
                }
              }
            }
          }
        }
      }
    }
  } catch (error) {
    console.error("Kuponlarni tekshirishda xatolik:", error);
  }
}

// Telegram bot orqali xabar yuborish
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

// Vercel serverless function
export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // OPTIONS request uchun
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  // Faqat POST method qabul qilinadi
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;

  // Environment variables tekshiruvi
  if (!uri || !dbName) {
    console.error("Environment variables topilmadi:", {
      MONGO_URI: uri ? "mavjud" : "yo'q",
      DB_NAME: dbName ? "mavjud" : "yo'q",
    });
    return res.status(500).json({
      message:
        "Server konfiguratsiyasi noto'g'ri: MongoDB environment variables topilmadi",
      error:
        "MONGO_URI va DB_NAME environment variables Vercel dashboard da o'rnatilishi kerak",
    });
  }

  const client = new MongoClient(uri);

  try {
    const { matches } = req.body;

    if (!matches || !Array.isArray(matches) || matches.length === 0) {
      return res.status(400).json({ message: "O'yinlar ma'lumotlari kerak" });
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    // Teams hujjatini olish
    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      return res.status(404).json({ message: "Teams ma'lumotlari topilmadi" });
    }

    let updatedTeams = [...teamsDoc.teams];

    // Helper function to get total rounds for a league
    const getTotalRoundsForLeague = (league) => {
      const rounds = {
        "premier-liga": 38,
        "la-liga": 38,
        "serie-a": 38,
        bundesliga: 34,
        "ligue-1": 34,
      };
      return rounds[league] || 38;
    };

    // Barcha o'yinlar uchun bir xil round aniqlash
    // Eng katta round ni topish
    let maxRound = 0;
    updatedTeams.forEach((team) => {
      if (team.round !== undefined && team.round > maxRound) {
        maxRound = team.round;
      }
    });
    const newRound = maxRound + 1;

    // Sana - agar clientdan kelgan bo'lsa, uni ishlatish, aks holda joriy sana
    let matchDate;
    if (req.body.matchDate) {
      matchDate = req.body.matchDate;
    } else {
      // Fallback: joriy sana
      const today = new Date();
      matchDate = `${today.getDate().toString().padStart(2, "0")}.${(
        today.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}.${today.getFullYear()}`;
    }

    // Har bir o'yinni qayta ishlash
    for (const matchData of matches) {
      const {
        homeTeam,
        awayTeam,
        homeGoals,
        awayGoals,
        homeGoalScorers = [],
        awayGoalScorers = [],
        homeAssists = [],
        awayAssists = [],
        homeYellowCards = [],
        awayYellowCards = [],
        homeRedCards = [],
        awayRedCards = [],
        homeInjuries = [],
        awayInjuries = [],
        homeUnblockedPlayers = [], // Unblock qilingan o'yinchilar
        awayUnblockedPlayers = [], // Unblock qilingan o'yinchilar
      } = matchData;

      const homeTeamIndex = updatedTeams.findIndex((t) => t.name === homeTeam);
      const awayTeamIndex = updatedTeams.findIndex((t) => t.name === awayTeam);

      if (homeTeamIndex === -1 || awayTeamIndex === -1) {
        console.warn(`Jamoa topilmadi: ${homeTeam} yoki ${awayTeam}`);
        continue;
      }

      const homeTeamObj = updatedTeams[homeTeamIndex];
      const awayTeamObj = updatedTeams[awayTeamIndex];

      const homeLeague = getLeagueFromTeam(homeTeamObj);
      const awayLeague = getLeagueFromTeam(awayTeamObj);
      const isCrossLeague =
        homeLeague && awayLeague && homeLeague !== awayLeague;

      // Result
      let homeResult = "draw";
      let awayResult = "draw";
      if (homeGoals > awayGoals) {
        homeResult = "win";
        awayResult = "loss";
      } else if (homeGoals < awayGoals) {
        homeResult = "loss";
        awayResult = "win";
      }

      // Yangi o'yin ma'lumotlari - har bir jamoa uchun o'z resultini o'z ichiga oladi
      const baseMatchData = {
        matchDay: newRound,
        matchDate: matchDate,
        home: homeTeam,
        away: awayTeam,
        homeGol: homeGoals,
        awayGol: awayGoals,
        homeTeamID: homeTeamObj.id,
        awayTeamID: awayTeamObj.id,
        homeGoalScorers: homeGoalScorers,
        awayGoalScorers: awayGoalScorers,
        homeAssists: homeAssists,
        awayAssists: awayAssists,
        homeYellowCards: homeYellowCards,
        awayYellowCards: awayYellowCards,
        homeRedCards: homeRedCards,
        awayRedCards: awayRedCards,
        homeInjuries: homeInjuries,
        awayInjuries: awayInjuries,
      };

      // Uy jamoa uchun match (uy jamoa natijasi bilan)
      const homeTeamMatch = {
        ...baseMatchData,
        result: homeResult, // Uy jamoa uchun natija
      };

      // Mehmon jamoa uchun match (mehmon jamoa natijasi bilan)
      const awayTeamMatch = {
        ...baseMatchData,
        result: awayResult, // Mehmon jamoa uchun natija
      };

      // l5m ga qo'shish (har doim yangilanadi)
      if (!homeTeamObj.l5m) homeTeamObj.l5m = [];
      if (!awayTeamObj.l5m) awayTeamObj.l5m = [];

      homeTeamObj.l5m.unshift(homeTeamMatch);
      awayTeamObj.l5m.unshift(awayTeamMatch);

      // Faqat 5 ta o'yinni saqlash
      if (homeTeamObj.l5m.length > 5) {
        homeTeamObj.l5m = homeTeamObj.l5m.slice(0, 5);
      }
      if (awayTeamObj.l5m.length > 5) {
        awayTeamObj.l5m = awayTeamObj.l5m.slice(0, 5);
      }

      // Cross-league o'yinlar uchun maxsus logika
      if (isCrossLeague) {
        console.log(
          `⚠️ Cross-league o'yin: ${homeTeam} (${homeLeague}) vs ${awayTeam} (${awayLeague})`
        );
        console.log(
          "   Faqat lastMatchesFive, player goals/assists/injuries yangilanadi"
        );

        // Faqat o'yinchilar statistikalarini yangilash (goals, assists, injuries)
        // Kartochkalar va boshqa statistikalar yangilanmaydi
        updatePlayersStatsInTeamCrossLeague(homeTeamObj, matchData, "home");
        updatePlayersStatsInTeamCrossLeague(awayTeamObj, matchData, "away");

        // Unblock qilingan o'yinchilar uchun nextMatch: true va injury: false qilish
        if (homeUnblockedPlayers && homeUnblockedPlayers.length > 0) {
          homeUnblockedPlayers.forEach((unblockedPlayer) => {
            const player = homeTeamObj.tp?.find(
              (p) => p.PlayerID === unblockedPlayer.playerID
            );
            if (player) {
              player.nextMatch = true;
              player.injury = false;
              console.log(
                `O'yinchi ${unblockedPlayer.playerName} unblock qilindi (home) - nextMatch: true, injury: false`
              );
            }
          });
        }

        if (awayUnblockedPlayers && awayUnblockedPlayers.length > 0) {
          awayUnblockedPlayers.forEach((unblockedPlayer) => {
            const player = awayTeamObj.tp?.find(
              (p) => p.PlayerID === unblockedPlayer.playerID
            );
            if (player) {
              player.nextMatch = true;
              player.injury = false;
              console.log(
                `O'yinchi ${unblockedPlayer.playerName} unblock qilindi (away) - nextMatch: true, injury: false`
              );
            }
          });
        }

        // Cross-league o'yinlar uchun boshqa statistikalar yangilanmaydi
        continue; // Keyingi o'yinga o'tish
      }

      // Same league o'yinlar uchun to'liq yangilash
      console.log(
        `✅ Same league o'yin: ${homeTeam} (${homeLeague}) vs ${awayTeam} (${awayLeague})`
      );

      // Home team stats yangilash (uy o'yini)
      if (!homeTeamObj.h) {
        homeTeamObj.h = {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
        };
      }
      homeTeamObj.h.played += 1;
      homeTeamObj.h.gf += homeGoals;
      homeTeamObj.h.ga += awayGoals;
      homeTeamObj.h.gd = homeTeamObj.h.gf - homeTeamObj.h.ga;

      if (homeResult === "win") {
        homeTeamObj.h.wins += 1;
        homeTeamObj.points = (homeTeamObj.points || 0) + 3;
      } else if (homeResult === "draw") {
        homeTeamObj.h.draws += 1;
        homeTeamObj.points = (homeTeamObj.points || 0) + 1;
      } else {
        homeTeamObj.h.losses += 1;
      }

      // Away team stats yangilash (mehmon o'yini)
      if (!awayTeamObj.a) {
        awayTeamObj.a = {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
        };
      }
      awayTeamObj.a.played += 1;
      awayTeamObj.a.gf += awayGoals;
      awayTeamObj.a.ga += homeGoals;
      awayTeamObj.a.gd = awayTeamObj.a.gf - awayTeamObj.a.ga;

      if (awayResult === "win") {
        awayTeamObj.a.wins += 1;
        awayTeamObj.points = (awayTeamObj.points || 0) + 3;
      } else if (awayResult === "draw") {
        awayTeamObj.a.draws += 1;
        awayTeamObj.points = (awayTeamObj.points || 0) + 1;
      } else {
        awayTeamObj.a.losses += 1;
      }

      // Round yangilash va roundsLeft hisoblash
      homeTeamObj.round = newRound;
      awayTeamObj.round = newRound;
      // Reuse homeLeague and awayLeague already declared above
      const homeTotalRounds = getTotalRoundsForLeague(homeLeague);
      const awayTotalRounds = getTotalRoundsForLeague(awayLeague);
      homeTeamObj.roundsLeft = homeTotalRounds - newRound;
      awayTeamObj.roundsLeft = awayTotalRounds - newRound;

      // Avtomatik unblock: avvalgi round dagi kartochkalar tekshiriladi
      // Agar o'yinchi avvalgi round da kartochka olgan bo'lsa va keyingi round update bo'lsa, nextMatch: true bo'ladi
      autoUnblockPlayers(homeTeamObj, newRound);
      autoUnblockPlayers(awayTeamObj, newRound);

      // TopPlayers statistikalarini yangilash (to'liq - kartochkalar bilan)
      updatePlayersStatsInTeam(homeTeamObj, matchData, "home");
      updatePlayersStatsInTeam(awayTeamObj, matchData, "away");

      // Unblock qilingan o'yinchilar uchun nextMatch: true va injury: false qilish
      if (homeUnblockedPlayers && homeUnblockedPlayers.length > 0) {
        homeUnblockedPlayers.forEach((unblockedPlayer) => {
          const player = homeTeamObj.tp?.find(
            (p) => p.PlayerID === unblockedPlayer.playerID
          );
          if (player) {
            player.nextMatch = true;
            player.injury = false; // Jarohatni ham olib tashlash
            console.log(
              `O'yinchi ${unblockedPlayer.playerName} unblock qilindi (home) - nextMatch: true, injury: false`
            );
          }
        });
      }

      if (awayUnblockedPlayers && awayUnblockedPlayers.length > 0) {
        awayUnblockedPlayers.forEach((unblockedPlayer) => {
          const player = awayTeamObj.tp?.find(
            (p) => p.PlayerID === unblockedPlayer.playerID
          );
          if (player) {
            player.nextMatch = true;
            player.injury = false; // Jarohatni ham olib tashlash
            console.log(
              `O'yinchi ${unblockedPlayer.playerName} unblock qilindi (away) - nextMatch: true, injury: false`
            );
          }
        });
      }
    }

    // Position yangilash (liga bo'yicha alohida)
    // Har bir liga uchun alohida position yangilanadi
    // Ligalar bo'yicha guruhlash
    const teamsByLeague = {};
    updatedTeams.forEach((team) => {
      const league = getLeagueFromTeam(team);
      if (!teamsByLeague[league]) {
        teamsByLeague[league] = [];
      }
      teamsByLeague[league].push(team);
    });

    // Har bir liga uchun alohida position yangilash
    Object.keys(teamsByLeague).forEach((league) => {
      const leagueTeams = teamsByLeague[league];

      // Tartib: 1) Points, 2) Goal Difference, 3) Goals For
      leagueTeams.sort((a, b) => {
        const aPoints = a.points || 0;
        const bPoints = b.points || 0;

        // 1. Points bo'yicha
        if (bPoints !== aPoints) {
          return bPoints - aPoints;
        }

        // 2. Goal Difference bo'yicha (uy + mehmon)
        const aGD = (a.h?.gd || 0) + (a.a?.gd || 0);
        const bGD = (b.h?.gd || 0) + (b.a?.gd || 0);

        if (bGD !== aGD) {
          return bGD - aGD;
        }

        // 3. Goals For bo'yicha (uy + mehmon)
        const aGF = (a.h?.gf || 0) + (a.a?.gf || 0);
        const bGF = (b.h?.gf || 0) + (b.a?.gf || 0);

        return bGF - aGF;
      });

      // Position raqamlarini yangilash (har bir liga uchun 1 dan boshlanadi)
      leagueTeams.forEach((team, index) => {
        team.position = index + 1;
      });
    });

    // MongoDB ga yangilangan ma'lumotlarni saqlash
    await teamsCollection.updateOne({}, { $set: { teams: updatedTeams } });

    // Kuponlarni tekshirish va natijalarni yangilash
    await checkCouponsForMatches(matches, db);

    res.status(200).json({
      message: `${matches.length} ta o'yin muvaffaqiyatli yangilandi!`,
    });
  } catch (error) {
    console.error("UpdateAll xatolik:", error);
    res.status(500).json({
      message: "O'yinlarni yangilashda xatolik yuz berdi",
      error: error.message,
    });
  } finally {
    await client.close();
  }
}
