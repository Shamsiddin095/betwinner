import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

const app = express();
const port = process.env.PORT || 5500;

app.use(cors());
app.use(express.json());

// MongoDB ulanishi
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

// Statik fayllarni xizmat ko'rsatish
app.use(express.static("public"));

// MongoDB ulanish va "teams" kolleksiyasidan ma'lumot olish
async function getTeams() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");
    const result = await teamsCollection.find({}).toArray(); // Kolleksiyadagi barcha jamoalarni olish

    if (result && result.length > 0) {
      return result[0].teams || []; // teams arrayi borligini tekshiradi
    } else {
      return [];
    }
  } catch (error) {
    console.error("MongoDB bilan ulanishda xatolik:", error);
    throw error;
  } finally {
    await client.close();
  }
}

// API endpoint: Teams ma'lumotlarini olish
app.get("/api/teams", async (req, res) => {
  try {
    // Cache control headers
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const teams = await getTeams();
    console.log("API /api/teams chaqirildi, teams soni:", teams.length);
    if (teams.length > 0) {
      console.log(
        "Birinchi jamoa lastFiveMatch:",
        teams[0].lastFiveMatch?.length || 0
      );
    }
    res.json(teams); // Teams ma'lumotini qaytarish
  } catch (error) {
    console.error("API /api/teams xatolik:", error);
    res
      .status(500)
      .json({ message: "Teams ma'lumotlarini yuklashda xatolik yuz berdi" });
  }
});

// API endpoint: Barcha o'yinlarni yangilash
app.post("/api/updateAll", async (req, res) => {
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

    // Liga aniqlash funksiyasi (logo path dan yoki league maydonidan)
    const getLeagueFromTeam = (team) => {
      if (team.league) return team.league;
      // Logo path dan extract qilish: "./primer-liga/logos/arsenal.png" -> "primer-liga"
      if (team.logo) {
        const match = team.logo.match(/\.\/([^\/]+)\//);
        if (match) return match[1];
      }
      return "unknown";
    };

    // Barcha o'yinlar uchun bir xil matchday aniqlash
    // Eng katta matchday ni topish
    let maxMatchday = 1;
    updatedTeams.forEach((team) => {
      if (team.matchday && team.matchday > maxMatchday) {
        maxMatchday = team.matchday;
      }
    });
    const newMatchday = maxMatchday + 1;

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

      // Yangi o'yin ma'lumotlari
      const newMatch = {
        matchDay: newMatchday,
        matchDate: matchDate,
        home: homeTeam,
        away: awayTeam,
        result: homeResult,
        homeGol: homeGoals,
        awayGol: awayGoals,
        homeTeamID: homeTeamObj.teamID,
        awayTeamID: awayTeamObj.teamID,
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

      // lastFiveMatch ga qo'shish (har doim yangilanadi)
      if (!homeTeamObj.lastFiveMatch) homeTeamObj.lastFiveMatch = [];
      if (!awayTeamObj.lastFiveMatch) awayTeamObj.lastFiveMatch = [];

      homeTeamObj.lastFiveMatch.unshift(newMatch);
      awayTeamObj.lastFiveMatch.unshift(newMatch);

      // Faqat 5 ta o'yinni saqlash
      if (homeTeamObj.lastFiveMatch.length > 5) {
        homeTeamObj.lastFiveMatch = homeTeamObj.lastFiveMatch.slice(0, 5);
      }
      if (awayTeamObj.lastFiveMatch.length > 5) {
        awayTeamObj.lastFiveMatch = awayTeamObj.lastFiveMatch.slice(0, 5);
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
            const player = homeTeamObj.TopPlayers?.find(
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
            const player = awayTeamObj.TopPlayers?.find(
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
      if (!homeTeamObj.homeStats) {
        homeTeamObj.homeStats = {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          goalDifference: 0,
        };
      }
      homeTeamObj.homeStats.played += 1;
      homeTeamObj.homeStats.goalsFor += homeGoals;
      homeTeamObj.homeStats.goalsAgainst += awayGoals;
      homeTeamObj.homeStats.goalDifference =
        homeTeamObj.homeStats.goalsFor - homeTeamObj.homeStats.goalsAgainst;

      if (homeResult === "win") {
        homeTeamObj.homeStats.wins += 1;
        homeTeamObj.points = (homeTeamObj.points || 0) + 3;
      } else if (homeResult === "draw") {
        homeTeamObj.homeStats.draws += 1;
        homeTeamObj.points = (homeTeamObj.points || 0) + 1;
      } else {
        homeTeamObj.homeStats.losses += 1;
      }

      // Away team stats yangilash (mehmon o'yini)
      if (!awayTeamObj.awayStats) {
        awayTeamObj.awayStats = {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          goalDifference: 0,
        };
      }
      awayTeamObj.awayStats.played += 1;
      awayTeamObj.awayStats.goalsFor += awayGoals;
      awayTeamObj.awayStats.goalsAgainst += homeGoals;
      awayTeamObj.awayStats.goalDifference =
        awayTeamObj.awayStats.goalsFor - awayTeamObj.awayStats.goalsAgainst;

      if (awayResult === "win") {
        awayTeamObj.awayStats.wins += 1;
        awayTeamObj.points = (awayTeamObj.points || 0) + 3;
      } else if (awayResult === "draw") {
        awayTeamObj.awayStats.draws += 1;
        awayTeamObj.points = (awayTeamObj.points || 0) + 1;
      } else {
        awayTeamObj.awayStats.losses += 1;
      }

      // Matchday yangilash
      homeTeamObj.matchday = newMatchday;
      awayTeamObj.matchday = newMatchday;
      if (homeTeamObj.remainingMatchdays > 0) {
        homeTeamObj.remainingMatchdays -= 1;
      }
      if (awayTeamObj.remainingMatchdays > 0) {
        awayTeamObj.remainingMatchdays -= 1;
      }

      // Avtomatik unblock: avvalgi matchday dagi kartochkalar tekshiriladi
      // Agar o'yinchi avvalgi matchday da kartochka olgan bo'lsa va keyingi matchday update bo'lsa, nextMatch: true bo'ladi
      autoUnblockPlayers(homeTeamObj, newMatchday);
      autoUnblockPlayers(awayTeamObj, newMatchday);

      // TopPlayers statistikalarini yangilash (to'liq - kartochkalar bilan)
      updatePlayersStatsInTeam(homeTeamObj, matchData, "home");
      updatePlayersStatsInTeam(awayTeamObj, matchData, "away");

      // Unblock qilingan o'yinchilar uchun nextMatch: true va injury: false qilish
      if (homeUnblockedPlayers && homeUnblockedPlayers.length > 0) {
        homeUnblockedPlayers.forEach((unblockedPlayer) => {
          const player = homeTeamObj.TopPlayers?.find(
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
          const player = awayTeamObj.TopPlayers?.find(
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
        const aGD =
          (a.homeStats?.goalDifference || 0) +
          (a.awayStats?.goalDifference || 0);
        const bGD =
          (b.homeStats?.goalDifference || 0) +
          (b.awayStats?.goalDifference || 0);

        if (bGD !== aGD) {
          return bGD - aGD;
        }

        // 3. Goals For bo'yicha (uy + mehmon)
        const aGF = (a.homeStats?.goalsFor || 0) + (a.awayStats?.goalsFor || 0);
        const bGF = (b.homeStats?.goalsFor || 0) + (b.awayStats?.goalsFor || 0);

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
});

// Avtomatik unblock funksiyasi: avvalgi matchday dagi kartochkalar tekshiriladi
function autoUnblockPlayers(team, currentMatchday) {
  if (!team.TopPlayers || !Array.isArray(team.TopPlayers)) {
    return;
  }

  if (!team.lastFiveMatch || team.lastFiveMatch.length === 0) {
    return;
  }

  // Avvalgi matchday ni topish (joriy matchday dan 1 kam)
  const previousMatchday = currentMatchday - 1;

  // Avvalgi matchday dagi o'yinni topish
  const previousMatch = team.lastFiveMatch.find(
    (match) => match.matchDay === previousMatchday
  );

  if (!previousMatch) {
    return; // Avvalgi matchday topilmadi
  }

  // Agar jamoa mehmon bo'lsa, away kartochkalarni ham tekshirish
  const isHomeTeam = previousMatch.home === team.name;
  const yellowCardsToCheck = isHomeTeam
    ? previousMatch.homeYellowCards || []
    : previousMatch.awayYellowCards || [];
  const redCardsToCheck = isHomeTeam
    ? previousMatch.homeRedCards || []
    : previousMatch.awayRedCards || [];

  team.TopPlayers.forEach((player) => {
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
        `✅ Avtomatik unblock: ${team.name} - ${player.name} (matchday ${previousMatchday} dagi kartochka)`
      );
    }
  });
}

// Cross-league o'yinlar uchun o'yinchilar statistikalarini yangilash funksiyasi
// Faqat goals, assists va injuries yangilanadi (kartochkalar yangilanmaydi)
function updatePlayersStatsInTeamCrossLeague(team, matchData, teamType) {
  if (!team.TopPlayers || !Array.isArray(team.TopPlayers)) {
    return;
  }

  const goalScorers =
    teamType === "home" ? matchData.homeGoalScorers : matchData.awayGoalScorers;
  const assists =
    teamType === "home" ? matchData.homeAssists : matchData.awayAssists;
  const injuries =
    teamType === "home" ? matchData.homeInjuries : matchData.awayInjuries;

  team.TopPlayers.forEach((player) => {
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
  if (!team.TopPlayers || !Array.isArray(team.TopPlayers)) {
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

  team.TopPlayers.forEach((player) => {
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
      // Ketma-ket 2 ta sariq kartochka tekshiruvi (lastFiveMatch da)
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
  if (!team.lastFiveMatch || team.lastFiveMatch.length < 2) {
    return false;
  }

  // Oxirgi 2 ta o'yinni tekshirish
  const lastTwoMatches = team.lastFiveMatch.slice(0, 2);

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

// Kuponlarni tekshirish va natijalarni yangilash
async function checkCouponsForMatches(updatedMatches, db) {
  try {
    const usersCollection = db.collection("users");
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

    if (!usersCollection) {
      console.log("Users collection topilmadi, kupon tekshiruvi o'tkazilmaydi");
      return;
    }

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

// ================= ADMIN PASSWORD API =================
app.post("/api/checkAdminPassword", (req, res) => {
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "infox1";
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ message: "Parol kerak", success: false });
  }

  if (password === ADMIN_PASSWORD) {
    return res.status(200).json({ message: "Parol to'g'ri", success: true });
  } else {
    return res.status(401).json({ message: "Noto'g'ri parol", success: false });
  }
});

// ================= USERS API =================
// GET - Foydalanuvchi ma'lumotlarini olish
app.get("/api/users", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    const { chatId } = req.query;

    if (!chatId) {
      return res.status(400).json({ message: "chatId kerak" });
    }

    if (!uri || !dbName) {
      return res.status(500).json({
        message:
          "Server konfiguratsiyasi noto'g'ri: MongoDB environment variables topilmadi",
      });
    }

    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

    const user = await usersCollection.findOne({ chatId: chatId.toString() });

    if (!user) {
      return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
    }

    return res.status(200).json(user);
  } catch (error) {
    console.error("Users API GET xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// POST - Yangi foydalanuvchi yaratish yoki kupon qo'shish
app.post("/api/users", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    const { chatId, username, action, couponData } = req.body;

    if (!chatId) {
      return res.status(400).json({ message: "chatId kerak" });
    }

    if (!uri || !dbName) {
      return res.status(500).json({
        message:
          "Server konfiguratsiyasi noto'g'ri: MongoDB environment variables topilmadi",
      });
    }

    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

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
      const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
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

    return res.status(400).json({ message: "Noto'g'ri action" });
  } catch (error) {
    console.error("Users API POST xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// PUT - Kupon natijalarini yangilash
app.put("/api/users", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    const { chatId, couponId, matchIndex, result } = req.body;

    if (!chatId || !couponId || matchIndex === undefined || !result) {
      return res.status(400).json({
        message: "chatId, couponId, matchIndex va result kerak",
      });
    }

    if (!uri || !dbName) {
      return res.status(500).json({
        message:
          "Server konfiguratsiyasi noto'g'ri: MongoDB environment variables topilmadi",
      });
    }

    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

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
  } catch (error) {
    console.error("Users API PUT xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// ================= TELEGRAM API =================
app.post("/api/telegram", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    if (!uri || !dbName) {
      return res.status(500).json({
        message: "Server konfiguratsiyasi noto'g'ri",
      });
    }

    const { telegramAuthData } = req.body;

    if (!telegramAuthData || !telegramAuthData.id) {
      return res.status(400).json({
        message: "Telegram auth data kerak",
      });
    }

    // Telegram foydalanuvchi ma'lumotlarini olish
    const telegramUser = {
      chatId: telegramAuthData.id?.toString(),
      username: telegramAuthData.username || null,
      firstName: telegramAuthData.first_name || null,
      lastName: telegramAuthData.last_name || null,
    };

    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection("users");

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
});

// Serverni ishga tushurish
app.listen(port, () => {
  console.log(`Server ${port} portda ishga tushdi`);
});
