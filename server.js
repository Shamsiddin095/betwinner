import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const port = process.env.PORT || 5500;

app.use(cors());
app.use(express.json());

// MongoDB ulanishi
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

// API routes must be defined BEFORE static middleware
// (They will be defined later in the file, but Express will handle them correctly)
// Statik fayllarni xizmat ko'rsatish (API route'lardan keyin)
// API route'lar avval tekshiriladi, keyin static fayllar
// Note: Static middleware moved to end of file to ensure API routes are checked first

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
      console.log("Birinchi jamoa l5m:", teams[0].l5m?.length || 0);
    }
    res.json(teams); // Teams ma'lumotini qaytarish
  } catch (error) {
    console.error("API /api/teams xatolik:", error);
    res
      .status(500)
      .json({ message: "Teams ma'lumotlarini yuklashda xatolik yuz berdi" });
  }
});

// API endpoint: Referees ma'lumotlarini olish
app.get("/api/referees", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const refereesCollection = db.collection("referees");

    const refereesDoc = await refereesCollection.findOne({});
    if (refereesDoc && refereesDoc.referees) {
      res.json(refereesDoc.referees);
    } else {
      // MongoDB dan ma'lumot bo'lmasa, JSON fayldan yuklash
      try {
        const refereesJsonPath = path.join(
          __dirname,
          "public",
          "referees.json"
        );
        const refereesData = await fs.readFile(refereesJsonPath, "utf-8");
        const refereesJson = JSON.parse(refereesData);
        res.json(refereesJson.referees || []);
      } catch (fileError) {
        console.error("Referees JSON faylini o'qishda xatolik:", fileError);
        res.json([]);
      }
    }
  } catch (error) {
    console.error("API /api/referees xatolik:", error);
    res
      .status(500)
      .json({ message: "Referees ma'lumotlarini yuklashda xatolik yuz berdi" });
  } finally {
    await client.close();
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

    // Referee character va goalModifier ni hisoblash funksiyasi
    const calculateRefereeStats = (referee) => {
      // Agar matches < 3 bo'lsa, default qiymatlar
      if (referee.matches < 3) {
        referee.character = 1.0;
        referee.goalModifier = 1.0;
        return;
      }

      // Constants
      const L_Y = 3.2; // Yellow cards limit
      const L_R = 0.2; // Red cards limit
      const L_G = 2.6; // Liga o'rtacha gol konstantasi

      // O'rtacha kartochkalar
      const yAvg = referee.yellow / referee.matches;
      const rAvg = referee.red / referee.matches;

      // Character hisoblash (o'zgartirilmadi)
      let character = 1 + (yAvg / L_Y - 1) * 0.7 + (rAvg / L_R - 1) * 0.3;

      // Character clamp: 0.85 – 1.30
      character = Math.max(0.85, Math.min(1.3, character));

      // Refere boshqargan o'yinlar uchun o'rtacha golni hisoblash
      const refGoalAvg = referee.totalGoals / referee.matches;

      // Refere gol tendensiyasini hisoblash
      const goalTendency = refGoalAvg / L_G;
      // goalTendency < 1 → golni siqadigan, goalTendency > 1 → golga ochiq

      // Yakuniy goalModifier ni qayta hisoblash (YANGI FORMULA)
      // Formula: 1 - ((character - 1) * 0.30) - ((1 - goalTendency) * 0.25)
      let goalModifier = 1 - (character - 1) * 0.3 - (1 - goalTendency) * 0.25;

      // GoalModifier clamp: 0.85 – 1.05
      goalModifier = Math.max(0.85, Math.min(1.05, goalModifier));

      // Yangilash
      referee.character = Math.round(character * 100) / 100; // 2 decimal places
      referee.goalModifier = Math.round(goalModifier * 100) / 100; // 2 decimal places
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

    // Har bir o'yinni qayta ishlash
    for (const matchData of matches) {
      const {
        homeTeam,
        awayTeam,
        homeGoals,
        awayGoals,
        matchDate, // Har bir match uchun alohida sana
        referee = "", // Referi ismi (backward compatibility)
        refereeId = "", // Yangi: Referee ID
        refereeName = "", // Yangi: Referee name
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
        homeStarterSubstitutionsAdded = [], // Modalda zamena qilingan home o'yinchilar (reserve -> starter) - winrate yoziladi
        awayStarterSubstitutionsAdded = [], // Modalda zamena qilingan away o'yinchilar (reserve -> starter) - winrate yoziladi
        homeStarterSubstitutionsRemoved = [], // Modalda zamena qilingan home o'yinchilar (starter -> reserve) - winrate yozilmaydi
        awayStarterSubstitutionsRemoved = [], // Modalda zamena qilingan away o'yinchilar (starter -> reserve) - winrate yozilmaydi
      } = matchData;

      // Sana - agar matchData dan kelgan bo'lsa, uni ishlatish, aks holda joriy sana
      let finalMatchDate;
      if (matchDate && matchDate.trim() !== "") {
        finalMatchDate = matchDate.trim();
        console.log(
          `📅 MatchDate qabul qilindi: ${homeTeam} vs ${awayTeam} - ${finalMatchDate}`
        );
      } else {
        // Fallback: joriy sana
        const today = new Date();
        finalMatchDate = `${today.getDate().toString().padStart(2, "0")}.${(
          today.getMonth() + 1
        )
          .toString()
          .padStart(2, "0")}.${today.getFullYear()}`;
        console.log(
          `⚠️ MatchDate bo'sh, fallback sana ishlatildi: ${homeTeam} vs ${awayTeam} - ${finalMatchDate}`
        );
      }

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
        matchDate: finalMatchDate,
        referee: refereeName || referee || "", // Referi ismi (backward compatibility)
        refereeId: refereeId || "", // Yangi: Referee ID
        refereeName: refereeName || referee || "", // Yangi: Referee name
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

      // l5m ga qo'shish (har doim yangilanadi) - barcha matchlar saqlanib boradi
      if (!homeTeamObj.l5m) homeTeamObj.l5m = [];
      if (!awayTeamObj.l5m) awayTeamObj.l5m = [];

      // Debug: homeTeamMatch va awayTeamMatch ma'lumotlarini tekshirish
      console.log(`[DEBUG] homeTeamMatch for ${homeTeam}:`, {
        homeGoalScorers: homeTeamMatch.homeGoalScorers,
        homeYellowCards: homeTeamMatch.homeYellowCards,
        homeRedCards: homeTeamMatch.homeRedCards,
        homeInjuries: homeTeamMatch.homeInjuries,
      });
      console.log(`[DEBUG] awayTeamMatch for ${awayTeam}:`, {
        awayGoalScorers: awayTeamMatch.awayGoalScorers,
        awayYellowCards: awayTeamMatch.awayYellowCards,
        awayRedCards: awayTeamMatch.awayRedCards,
        awayInjuries: awayTeamMatch.awayInjuries,
      });

      homeTeamObj.l5m.unshift(homeTeamMatch);
      awayTeamObj.l5m.unshift(awayTeamMatch);

      // Barcha matchlar saqlanib boradi, faqat ko'rsatishda oxirgi 5 tasi olinadi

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

      // Modalda zamena qilingan o'yinchilar uchun starter holatini yangilash
      // Zamena qilingan o'yinchilar (reserve -> starter) uchun starter: true
      if (
        homeStarterSubstitutionsAdded &&
        homeStarterSubstitutionsAdded.length > 0
      ) {
        homeStarterSubstitutionsAdded.forEach((playerID) => {
          const player = homeTeamObj.tp?.find((p) => p.PlayerID === playerID);
          if (player) {
            player.starter = true;
            console.log(
              `⭐ ${homeTeam} - ${player.name}: Starter: true qilindi (Modalda zamena qilingan)`
            );
          }
        });
      }

      if (
        awayStarterSubstitutionsAdded &&
        awayStarterSubstitutionsAdded.length > 0
      ) {
        awayStarterSubstitutionsAdded.forEach((playerID) => {
          const player = awayTeamObj.tp?.find((p) => p.PlayerID === playerID);
          if (player) {
            player.starter = true;
            console.log(
              `⭐ ${awayTeam} - ${player.name}: Starter: true qilindi (Modalda zamena qilingan)`
            );
          }
        });
      }

      // Zamena qilingan o'yinchilar (starter -> reserve) uchun starter: false
      if (
        homeStarterSubstitutionsRemoved &&
        homeStarterSubstitutionsRemoved.length > 0
      ) {
        homeStarterSubstitutionsRemoved.forEach((playerID) => {
          const player = homeTeamObj.tp?.find((p) => p.PlayerID === playerID);
          if (player) {
            player.starter = false;
            console.log(
              `🔄 ${homeTeam} - ${player.name}: Starter: false qilindi (Modalda zamena qilingan)`
            );
          }
        });
      }

      if (
        awayStarterSubstitutionsRemoved &&
        awayStarterSubstitutionsRemoved.length > 0
      ) {
        awayStarterSubstitutionsRemoved.forEach((playerID) => {
          const player = awayTeamObj.tp?.find((p) => p.PlayerID === playerID);
          if (player) {
            player.starter = false;
            console.log(
              `🔄 ${awayTeam} - ${player.name}: Starter: false qilindi (Modalda zamena qilingan)`
            );
          }
        });
      }

      // TopPlayers statistikalarini yangilash (to'liq - kartochkalar bilan)
      // updatePlayersStatsInTeam ichida jamoa winrate ham yangilanadi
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

    // Referees statistikalarini yangilash
    const refereesCollection = db.collection("referees");
    let refereesUpdated = false;
    for (const matchData of matches) {
      const {
        referee = "", // Backward compatibility uchun
        refereeId = "",
        refereeName = "",
        isNewReferee = false,
        homeYellowCards = [],
        awayYellowCards = [],
        homeRedCards = [],
        awayRedCards = [],
      } = matchData;

      // RefereeId yoki refereeName ishlatish (refereeId ustuvor)
      const currentRefereeId = refereeId || null;
      const currentRefereeName = refereeName || referee;

      if (currentRefereeName && currentRefereeName.trim() !== "") {
        const { homeGoals = 0, awayGoals = 0 } = matchData;
        const totalMatchGoals = homeGoals + awayGoals;

        let refereesDoc = await refereesCollection.findOne({});

        if (!refereesDoc) {
          // MongoDB da referees collection yo'q, yaratish
          const newRefereeId =
            currentRefereeId || `ref_${String(Date.now()).slice(-6)}`; // Yangi ID yaratish
          const newReferee = {
            refereeId: newRefereeId,
            name: currentRefereeName,
            matches: 1,
            yellow:
              (homeYellowCards?.length || 0) + (awayYellowCards?.length || 0),
            red: (homeRedCards?.length || 0) + (awayRedCards?.length || 0),
            character: 1.0,
            goalModifier: 1.0,
            totalGoals: totalMatchGoals, // Yangi field
          };

          // Character va goalModifier ni avtomatik hisoblash
          calculateRefereeStats(newReferee);

          const newRefereesDoc = {
            referees: [newReferee],
          };
          await refereesCollection.insertOne(newRefereesDoc);
          console.log(
            `✅ Referi collection yaratildi va referi qo'shildi: ${currentRefereeName} (ID: ${newRefereeId}) - character: ${newReferee.character}, goalModifier: ${newReferee.goalModifier}`
          );
          refereesUpdated = true;
          continue;
        }

        if (!refereesDoc.referees || !Array.isArray(refereesDoc.referees)) {
          refereesDoc.referees = [];
        }

        // Referee ni topish: avval refereeId bo'yicha, keyin name bo'yicha
        let refereeIndex = -1;
        if (currentRefereeId) {
          const searchId =
            typeof currentRefereeId === "number"
              ? currentRefereeId
              : parseInt(currentRefereeId);
          refereeIndex = refereesDoc.referees.findIndex((r) => {
            if (r.refereeId === undefined || r.refereeId === null) return false;
            const rId =
              typeof r.refereeId === "number"
                ? r.refereeId
                : parseInt(r.refereeId);
            return rId === searchId;
          });
        }
        if (refereeIndex === -1) {
          refereeIndex = refereesDoc.referees.findIndex(
            (r) => r.name === currentRefereeName
          );
        }

        if (refereeIndex !== -1) {
          // Referi topildi, statistikalarini yangilash
          const refereeObj = refereesDoc.referees[refereeIndex];
          refereeObj.matches = (refereeObj.matches || 0) + 1;
          // Barcha sariq kartochkalar
          const totalYellowCards =
            (homeYellowCards?.length || 0) + (awayYellowCards?.length || 0);
          refereeObj.yellow = (refereeObj.yellow || 0) + totalYellowCards;
          // Barcha qizil kartochkalar
          const totalRedCards =
            (homeRedCards?.length || 0) + (awayRedCards?.length || 0);
          refereeObj.red = (refereeObj.red || 0) + totalRedCards;
          // Total goals yangilash (YANGI)
          refereeObj.totalGoals =
            (refereeObj.totalGoals || 0) + totalMatchGoals;

          // RefereeId ni yangilash (agar yo'q bo'lsa)
          if (!refereeObj.refereeId && currentRefereeId) {
            refereeObj.refereeId = currentRefereeId;
          }

          // Character va goalModifier ni avtomatik hisoblash
          calculateRefereeStats(refereeObj);

          await refereesCollection.updateOne(
            {},
            { $set: { referees: refereesDoc.referees } }
          );

          console.log(
            `✅ Referi statistikasi yangilandi: ${currentRefereeName} (ID: ${
              refereeObj.refereeId || "N/A"
            }) - matches: ${refereeObj.matches}, yellow: ${
              refereeObj.yellow
            }, red: ${refereeObj.red}, character: ${
              refereeObj.character
            }, goalModifier: ${refereeObj.goalModifier}`
          );
        } else {
          // Yangi referi yaratish (isNewReferee yoki yo'q bo'lsa ham)
          // Yangi refereeId yaratish (number formatida)
          let newRefereeId;
          if (currentRefereeId) {
            newRefereeId =
              typeof currentRefereeId === "number"
                ? currentRefereeId
                : parseInt(currentRefereeId) || null;
          }
          if (!newRefereeId) {
            // Mavjud refereelardan eng katta ID ni topish va +1 qilish
            const existingReferees = refereesDoc.referees || [];
            const maxId = existingReferees.reduce((max, r) => {
              if (r.refereeId !== undefined && r.refereeId !== null) {
                const num =
                  typeof r.refereeId === "number"
                    ? r.refereeId
                    : parseInt(r.refereeId) || 0;
                return Math.max(max, num);
              }
              return max;
            }, 0);
            newRefereeId = maxId + 1;
          }
          const newReferee = {
            refereeId: newRefereeId,
            name: currentRefereeName,
            matches: 1,
            yellow:
              (homeYellowCards?.length || 0) + (awayYellowCards?.length || 0),
            red: (homeRedCards?.length || 0) + (awayRedCards?.length || 0),
            character: 1.0,
            goalModifier: 1.0,
            totalGoals: totalMatchGoals, // Yangi field
          };

          // Character va goalModifier ni avtomatik hisoblash
          calculateRefereeStats(newReferee);

          refereesDoc.referees.push(newReferee);
          await refereesCollection.updateOne(
            {},
            { $set: { referees: refereesDoc.referees } }
          );
          console.log(
            `✅ Yangi referi yaratildi: ${currentRefereeName} (ID: ${newRefereeId}) - character: ${newReferee.character}, goalModifier: ${newReferee.goalModifier}`
          );
        }
        refereesUpdated = true;
      }
    }

    // Local referees.json faylini ham yangilash (agar refereelar yangilangan bo'lsa)
    if (refereesUpdated) {
      try {
        const finalRefereesDoc = await refereesCollection.findOne({});
        if (finalRefereesDoc && finalRefereesDoc.referees) {
          const refereesJsonPath = path.join(
            __dirname,
            "public",
            "referees.json"
          );
          const refereesJsonData = {
            referees: finalRefereesDoc.referees,
          };
          await fs.writeFile(
            refereesJsonPath,
            JSON.stringify(refereesJsonData, null, 2),
            "utf-8"
          );
          console.log("✅ Local referees.json fayli yangilandi");
        }
      } catch (fileError) {
        console.error(
          "⚠️ Local referees.json faylini yangilashda xatolik:",
          fileError
        );
        // Fayl xatoligi MongoDB update ni to'xtatmaydi
      }
    }

    // Local teams.json faylini ham yangilash
    try {
      const teamsJsonPath = path.join(__dirname, "public", "teams.json");
      const teamsJsonData = {
        teams: updatedTeams,
      };
      await fs.writeFile(
        teamsJsonPath,
        JSON.stringify(teamsJsonData, null, 2),
        "utf-8"
      );
      console.log("✅ Local teams.json fayli yangilandi");
    } catch (fileError) {
      console.error(
        "⚠️ Local teams.json faylini yangilashda xatolik:",
        fileError
      );
      // Fayl xatoligi MongoDB update ni to'xtatmaydi
    }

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

  // Modalda zamena qilingan o'yinchilarni olish
  const starterSubstitutionsAdded =
    teamType === "home"
      ? matchData.homeStarterSubstitutionsAdded || []
      : matchData.awayStarterSubstitutionsAdded || [];
  const starterSubstitutionsRemoved =
    teamType === "home"
      ? matchData.homeStarterSubstitutionsRemoved || []
      : matchData.awayStarterSubstitutionsRemoved || [];

  team.tp.forEach((player) => {
    // O'yin boshida starter holatini saqlash (winrate update uchun - lekin cross-league da winrate yangilanmaydi)
    const wasStarterAtStart = player.starter === true;

    // Modalda zamena qilingan o'yinchilarni tekshirish
    const wasAddedInModal = starterSubstitutionsAdded.includes(player.PlayerID); // Reserve -> Starter
    const wasRemovedInModal = starterSubstitutionsRemoved.includes(
      player.PlayerID
    ); // Starter -> Reserve

    // Update jarayonida starter holatini yangilash (modalda qilingan zamenalar asosida)
    if (wasAddedInModal) {
      player.starter = true;
      console.log(
        `⭐ ${team.name} - ${player.name}: Modalda zamena qilingan (reserve -> starter) [Cross-League]`
      );
    } else if (wasRemovedInModal) {
      player.starter = false;
      console.log(
        `🔄 ${team.name} - ${player.name}: Modalda zamena qilingan (starter -> reserve) [Cross-League]`
      );
    }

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
      player.nextMatch = false; // Jarohat olgan o'yinchi keyingi o'yinda maydonga tushmaydi
      console.log(
        `🏥 ${team.name} - ${player.name}: Jarohat - nextMatch: false [Cross-League]`
      );
      // Agar starter bo'lsa, reserve ga o'tkazish va o'rniga yangi starter qo'yish
      // Cross-league o'yinlarda winrate yangilanmaydi, shuning uchun faqat starter holatini yangilaymiz
      if (player.starter) {
        // Starter o'yinchini reserve ga o'tkazish
        player.starter = false;
        console.log(
          `🔄 ${team.name} - ${player.name}: Starter dan olib tashlandi (nextMatch: false) [Cross-League]`
        );
        // O'rniga yangi starter qo'yish (pozitsiyasiga mos)
        const position = player.position;
        const replacementPlayer = team.tp.find(
          (p) =>
            p.PlayerID !== player.PlayerID &&
            p.position === position &&
            p.nextMatch === true &&
            p.starter === false
        );
        if (replacementPlayer) {
          replacementPlayer.starter = true;
          console.log(
            `⭐ ${team.name} - ${replacementPlayer.name}: Starter ga qo'shildi (${player.name} o'rniga, pozitsiya: ${position}) [Cross-League]`
          );
        } else {
          console.log(
            `⚠️ ${team.name}: ${position} pozitsiyasida almashtiruvchi o'yinchi topilmadi (${player.name} o'rniga) [Cross-League]`
          );
        }
      }
    }

    // Cross-league o'yinlarda winrate yangilanmaydi, lekin agar o'yinchi starter: false bo'lsa va maydonga tushgan bo'lsa, starter: true qilish
    const playerPlayed = playerGoals > 0 || playerAssists > 0 || hasInjury;
    if (playerPlayed && !player.starter && !wasAddedInModal) {
      // Boshqa bir starter o'yinchini starter: false qilish (11 ta starter saqlash uchun)
      const currentStarters = team.tp.filter(
        (p) => p.starter === true && p.PlayerID !== player.PlayerID
      );
      if (currentStarters.length >= 11) {
        // Birinchi topilgan starter o'yinchini olib tashlash
        const playerToRemove = currentStarters[0];
        playerToRemove.starter = false;
        console.log(
          `🔄 ${team.name} - ${playerToRemove.name}: Starter dan olib tashlandi (${player.name} o'rniga) [Cross-League]`
        );
      }
      player.starter = true;
      console.log(
        `⭐ ${team.name} - ${player.name}: Starter ga qo'shildi (maydonga tushdi) [Cross-League]`
      );
    }
  });
}

// O'yinchilar statistikalarini yangilash funksiyasi
// Player winrate update uchun pozitsiyaga qarab delta
const POSITION_DELTAS = {
  forward: {
    goal: 10,
    assist: 5,
    yellow: -2,
    red: -5,
    win: 5,
    draw: 2,
    loss: -3,
    yirikWin: 8,
    yirikLoss: -5,
  },
  midfielder: {
    goal: 7,
    assist: 5,
    yellow: -2,
    red: -5,
    win: 5,
    draw: 2,
    loss: -3,
    yirikWin: 6,
    yirikLoss: -5,
  },
  defender: {
    goal: 5,
    assist: 3,
    yellow: -2,
    red: -5,
    win: 5,
    draw: 2,
    loss: -3,
    yirikWin: 4,
    yirikLoss: -5,
  },
  goalkeeper: {
    goal: 2,
    assist: 0,
    yellow: -2,
    red: -5,
    win: 5,
    draw: 2,
    loss: -3,
    yirikWin: 3,
    yirikLoss: -5,
  },
};

// Player winrate yangilash funksiyasi
function updatePlayerWinrate(
  player,
  matchData,
  teamType,
  teamResult,
  goalDifference,
  wasStarterAtStart = false,
  wasAddedInModal = false,
  wasRemovedInModal = false
) {
  if (!player || !player.position) return;

  // Boshlang'ich winrate (0 dan pastga tushmaydi)
  let currentWinrate = player.winrate || 0;
  const position = player.position.toLowerCase();
  const deltas = POSITION_DELTAS[position] || POSITION_DELTAS.midfielder;

  // Faqat maydonga tushgan o'yinchilar va gol/assist qilgan zahira o'yinchilar update qilinadi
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

  const playerGoals = goalScorers.filter(
    (g) => g.playerID === player.PlayerID
  ).length;
  const playerAssists = assists.filter(
    (a) => a.playerID === player.PlayerID
  ).length;
  const hasYellow = yellowCards.some(
    (y) => y.playerID === player.PlayerID && y.yellowCard === true
  );
  const hasRed = redCards.some(
    (r) => r.playerID === player.PlayerID && r.redCard === true
  );
  const hasInjury = injuries.some((i) => i.playerID === player.PlayerID);

  // Reserve o'yinchi uchun winrate yangilanishi - faqat gol/assist/jarohat/sariq/qizil olgan bo'lsa
  const isReservePlayer =
    !wasStarterAtStart && !wasAddedInModal && !wasRemovedInModal;
  const reservePlayerHasStats =
    playerGoals > 0 || playerAssists > 0 || hasYellow || hasRed || hasInjury;

  // Winrate yangilanishi quyidagi holatlarda:
  // 1. O'yin boshida starter: true bo'lgan va modalda zamena qilinmagan (removed) o'yinchilar
  // 2. Modalda zamena qilingan (added) o'yinchilar (reserve -> starter)
  // 3. Reserve o'yinchilar - faqat gol/assist/jarohat/sariq/qizil olgan bo'lsa
  // Zamena qilingan (removed) o'yinchilar uchun winrate yozilmaydi
  const shouldUpdateWinrate =
    (wasStarterAtStart && !wasRemovedInModal) ||
    wasAddedInModal ||
    (isReservePlayer && reservePlayerHasStats);

  if (!shouldUpdateWinrate) {
    return;
  }

  // Agar o'yinchi maydonga tushgan yoki gol/assist qilgan bo'lsa, update qilish
  // Reserve o'yinchilar uchun faqat gol/assist/jarohat/sariq/qizil bo'lsa update qilish
  const playedInMatch =
    wasStarterAtStart || wasAddedInModal
      ? playerGoals > 0 || playerAssists > 0 || !player.injury
      : reservePlayerHasStats; // Reserve o'yinchilar uchun faqat statistikalar bo'lsa

  if (playedInMatch) {
    // Gol va assist uchun delta
    if (playerGoals > 0) {
      currentWinrate += deltas.goal * playerGoals;
    }
    if (playerAssists > 0) {
      currentWinrate += deltas.assist * playerAssists;
    }

    // Kartochkalar uchun delta
    if (hasYellow) {
      currentWinrate += deltas.yellow;
    }
    if (hasRed) {
      currentWinrate += deltas.red;
    }

    // Jamoa natijasi uchun delta - faqat starter o'yinchilar uchun (reserve o'yinchilar uchun emas)
    // Reserve o'yinchilar uchun faqat gol/assist/jarohat/sariq/qizil winratega ta'sir qiladi
    if (!isReservePlayer) {
      if (teamResult === "win") {
        if (goalDifference >= 3) {
          // Yirik g'alaba
          currentWinrate += deltas.yirikWin;
        } else {
          // Normal g'alaba
          currentWinrate += deltas.win;
        }
      } else if (teamResult === "draw") {
        currentWinrate += deltas.draw;
      } else if (teamResult === "loss") {
        if (goalDifference >= 2) {
          // Yirik yutqazish
          currentWinrate += deltas.yirikLoss;
        } else {
          // Normal yutqazish
          currentWinrate += deltas.loss;
        }
      }
    }

    // Winrate 0-100% oralig'ida saqlash
    currentWinrate = Math.max(0, Math.min(100, currentWinrate));
    player.winrate = currentWinrate;

    // Reserve o'yinchi uchun log
    if (isReservePlayer && reservePlayerHasStats) {
      console.log(
        `📊 Reserve o'yinchi ${
          player.name
        } (${teamType}) winrate yangilandi: ${currentWinrate.toFixed(
          1
        )}% (gol: ${playerGoals}, assist: ${playerAssists}, sariq: ${hasYellow}, qizil: ${hasRed}, jarohat: ${hasInjury})`
      );
    }
  }
}

// Jamoa winrate ni yangilash funksiyasi
// Playerlarning winrate o'zgarishlaridan kelib chiqib jamoa winrate ga qo'shish yoki ayirish
function updateTeamWinrateFromPlayers(team) {
  if (!team || !team.tp || !Array.isArray(team.tp)) {
    return;
  }

  // Barcha playerlarning winrate yig'indisini hisoblash
  let totalPlayersWinrate = 0;
  let playersCount = 0;

  team.tp.forEach((player) => {
    if (player.winrate !== undefined && player.winrate !== null) {
      totalPlayersWinrate += player.winrate;
      playersCount++;
    }
  });

  // Agar hech qanday player winrate mavjud bo'lmasa, jamoa winrate ni o'zgartirmaymiz
  if (playersCount === 0) {
    return;
  }

  // O'rtacha player winrate
  const averagePlayerWinrate = totalPlayersWinrate / playersCount;

  // Jamoa winrate ni yangilash
  // Agar jamoa winrate yo'q bo'lsa, o'rtacha player winrate dan boshlash
  if (team.winrate === undefined || team.winrate === null) {
    team.winrate = Math.round(averagePlayerWinrate);
  } else {
    // Mavjud jamoa winrate bilan o'rtacha player winrate orasidagi farq
    // Bu farqni 30% ishlatish (mantiqiy - playerlar ta'siri cheklangan)
    const difference = averagePlayerWinrate - team.winrate;
    team.winrate += difference * 0.3; // 30% ta'sir
    team.winrate = Math.max(30, Math.min(70, Math.round(team.winrate))); // 30-70% oralig'ida saqlash
  }

  console.log(
    `📊 ${team.name} - Jamoa winrate yangilandi: ${
      team.winrate
    }% (playerlar o'rtacha: ${Math.round(averagePlayerWinrate)}%)`
  );
}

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

  // Jamoa natijasini aniqlash
  const homeGoals = matchData.homeGoals || 0;
  const awayGoals = matchData.awayGoals || 0;
  const goalDifference =
    teamType === "home" ? homeGoals - awayGoals : awayGoals - homeGoals;

  let teamResult = "draw";
  if (teamType === "home") {
    if (homeGoals > awayGoals) teamResult = "win";
    else if (homeGoals < awayGoals) teamResult = "loss";
  } else {
    if (awayGoals > homeGoals) teamResult = "win";
    else if (awayGoals < homeGoals) teamResult = "loss";
  }

  // Modalda zamena qilingan o'yinchilarni olish
  const starterSubstitutionsAdded =
    teamType === "home"
      ? matchData.homeStarterSubstitutionsAdded || []
      : matchData.awayStarterSubstitutionsAdded || [];
  const starterSubstitutionsRemoved =
    teamType === "home"
      ? matchData.homeStarterSubstitutionsRemoved || []
      : matchData.awayStarterSubstitutionsRemoved || [];

  team.tp.forEach((player) => {
    // O'yin boshida starter holatini saqlash (winrate update uchun)
    const wasStarterAtStart = player.starter === true;

    // Modalda zamena qilingan o'yinchilarni tekshirish (o'yin boshidagi holatni saqlashdan oldin)
    const wasAddedInModal = starterSubstitutionsAdded.includes(player.PlayerID); // Reserve -> Starter (winrate yoziladi)
    const wasRemovedInModal = starterSubstitutionsRemoved.includes(
      player.PlayerID
    ); // Starter -> Reserve (winrate yozilmaydi)

    // Update jarayonida starter holatini yangilash (modalda qilingan zamenalar asosida)
    // Bu qism o'yin boshidagi holatni saqlashdan keyin, lekin winrate hisoblashdan oldin bo'lishi kerak
    if (wasAddedInModal) {
      player.starter = true;
      console.log(
        `⭐ ${team.name} - ${player.name}: Modalda zamena qilingan (reserve -> starter)`
      );
    } else if (wasRemovedInModal) {
      player.starter = false;
      console.log(
        `🔄 ${team.name} - ${player.name}: Modalda zamena qilingan (starter -> reserve)`
      );
    }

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
        // Agar starter bo'lsa, reserve ga o'tkazish va o'rniga yangi starter qo'yish
        if (player.starter) {
          replaceStarterPlayer(team, player, teamResult);
        }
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
      // Agar starter bo'lsa, reserve ga o'tkazish va o'rniga yangi starter qo'yish
      if (player.starter) {
        replaceStarterPlayer(team, player, teamResult);
      }
    }

    // Jarohat
    const hasInjury = injuries.some((i) => i.playerID === player.PlayerID);
    if (hasInjury) {
      player.injury = true;
      player.nextMatch = false; // Jarohat olgan o'yinchi keyingi o'yinda maydonga tushmaydi
      console.log(
        `🏥 ${team.name} - ${player.name}: Jarohat - nextMatch: false`
      );
      // Agar starter bo'lsa, reserve ga o'tkazish va o'rniga yangi starter qo'yish
      if (player.starter) {
        replaceStarterPlayer(team, player, teamResult);
      }
    }

    // Player winrate yangilash (faqat o'yin boshida starter: true bo'lgan yoki modalda zamena qilingan o'yinchilar uchun)
    updatePlayerWinrate(
      player,
      matchData,
      teamType,
      teamResult,
      Math.abs(goalDifference),
      wasStarterAtStart,
      wasAddedInModal,
      wasRemovedInModal
    );
  });

  // Jamoa winrate ni yangilash (playerlarning winrate o'zgarishlaridan kelib chiqib)
  updateTeamWinrateFromPlayers(team);
}

// Starter o'yinchini reserve ga o'tkazish va o'rniga yangi starter qo'yish
function replaceStarterPlayer(team, removedPlayer, matchResult) {
  if (!removedPlayer || !removedPlayer.starter) {
    return null; // Agar o'yinchi starter bo'lmasa, hech narsa qilmaymiz
  }

  // Starter o'yinchini reserve ga o'tkazish
  removedPlayer.starter = false;
  console.log(
    `🔄 ${team.name} - ${removedPlayer.name}: Starter dan olib tashlandi (nextMatch: false)`
  );

  // Winrate ayirish (o'yinda qatnashmaganligi uchun)
  if (removedPlayer.winrate !== undefined && matchResult) {
    if (!removedPlayer.winrate) {
      removedPlayer.winrate = 50; // Default 50%
    }

    // O'yinda qatnashmaganligi uchun winrate ayirish
    if (matchResult === "win") {
      removedPlayer.winrate = Math.max(0, removedPlayer.winrate - 1); // -1
    } else if (matchResult === "loss") {
      removedPlayer.winrate = Math.min(100, removedPlayer.winrate + 1); // +1 (mag'lubiyatdan qutulgan)
    } else if (matchResult === "draw") {
      removedPlayer.winrate = Math.min(
        100,
        Math.max(0, removedPlayer.winrate - 0.5)
      ); // -0.5
    }

    console.log(
      `📉 ${team.name} - ${
        removedPlayer.name
      }: Winrate ayirildi (qatnashmadi) -> ${removedPlayer.winrate.toFixed(1)}%`
    );
  }

  // O'rniga yangi starter qo'yish (pozitsiyasiga mos)
  const position = removedPlayer.position;
  const replacementPlayer = team.tp.find(
    (p) =>
      p.PlayerID !== removedPlayer.PlayerID &&
      p.position === position &&
      p.nextMatch === true &&
      p.starter === false
  );

  if (replacementPlayer) {
    replacementPlayer.starter = true;
    console.log(
      `⭐ ${team.name} - ${replacementPlayer.name}: Starter ga qo'shildi (${removedPlayer.name} o'rniga, pozitsiya: ${position})`
    );
    return replacementPlayer;
  } else {
    console.log(
      `⚠️ ${team.name}: ${position} pozitsiyasida almashtiruvchi o'yinchi topilmadi (${removedPlayer.name} o'rniga)`
    );
    return null;
  }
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

// ================= UPDATE PLAYERS & DELETE PLAYERS API =================
// GET - Team players
app.get("/api/team/:teamId/players", async (req, res) => {
  console.log(
    `[API] GET /api/team/:teamId/players - teamId: ${req.params.teamId}`
  );
  const client = new MongoClient(uri);
  try {
    const teamId = parseInt(req.params.teamId);
    console.log(`[API] Parsed teamId: ${teamId}`);

    if (!teamId) {
      return res.status(400).json({ message: "Team ID kerak" });
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      return res.status(404).json({ message: "Teams ma'lumotlari topilmadi" });
    }

    const team = teamsDoc.teams.find((t) => t.id === teamId);
    if (!team) {
      return res.status(404).json({ message: "Jamoa topilmadi" });
    }

    const players = team.tp || [];

    return res.status(200).json({
      teamId: teamId,
      teamName: team.name,
      players: players,
    });
  } catch (error) {
    console.error("Get team players xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// GET /api/getService - Universal endpoint for players (GET and POST)
app.get("/api/getService", async (req, res) => {
  console.log(`[API] GET /api/getService - teamId: ${req.query.teamId}`);
  const client = new MongoClient(uri);
  try {
    const teamId = parseInt(req.query.teamId || req.query.teamid);

    if (!teamId) {
      return res.status(400).json({ message: "Team ID kerak" });
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      return res.status(404).json({ message: "Teams ma'lumotlari topilmadi" });
    }

    const team = teamsDoc.teams.find((t) => t.id === teamId);
    if (!team) {
      return res.status(404).json({ message: "Jamoa topilmadi" });
    }

    const players = team.tp || [];

    return res.status(200).json({
      teamId: teamId,
      teamName: team.name,
      players: players,
    });
  } catch (error) {
    console.error("Get team players xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

app.post("/api/getService", async (req, res) => {
  console.log(`[API] POST /api/getService - body:`, req.body);
  const client = new MongoClient(uri);
  try {
    const {
      teamId,
      action,
      newPlayers = [],
      deletePlayerIds = [],
      starterUpdates = [],
      playerUpdates = [],
    } = req.body;

    if (!teamId) {
      return res.status(400).json({ message: "Team ID kerak" });
    }

    if (action !== "update" && action !== "delete") {
      return res.status(400).json({ message: "Noto'g'ri action" });
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      return res.status(404).json({ message: "Teams ma'lumotlari topilmadi" });
    }

    const teamIndex = teamsDoc.teams.findIndex((t) => t.id === teamId);
    if (teamIndex === -1) {
      return res.status(404).json({ message: "Jamoa topilmadi" });
    }

    const team = teamsDoc.teams[teamIndex];
    if (!team.tp) {
      team.tp = [];
    }

    // Delete players
    if (deletePlayerIds && deletePlayerIds.length > 0) {
      const beforeCount = team.tp.length;
      console.log(`[DELETE] O'chirishdan oldin: ${beforeCount} ta o'yinchi`);
      console.log(`[DELETE] O'chiriladigan PlayerIDlar:`, deletePlayerIds);

      const deleteIds = deletePlayerIds.map((id) =>
        typeof id === "string" ? parseInt(id) : id
      );
      console.log(`[DELETE] Converted IDs:`, deleteIds);

      team.tp = team.tp.filter((p) => {
        const playerId =
          typeof p.PlayerID === "string" ? parseInt(p.PlayerID) : p.PlayerID;
        const shouldKeep = !deleteIds.includes(playerId);
        if (!shouldKeep) {
          console.log(
            `[DELETE] O'yinchi o'chirildi: ${p.name} (ID: ${
              p.PlayerID
            }, type: ${typeof p.PlayerID})`
          );
        }
        return shouldKeep;
      });

      const afterCount = team.tp.length;
      const deletedCount = beforeCount - afterCount;
      console.log(`[DELETE] O'chirishdan keyin: ${afterCount} ta o'yinchi`);
      console.log(
        `${deletedCount} ta o'yinchi o'chirildi: ${team.name} (${beforeCount} -> ${afterCount})`
      );
    }

    // Add new players
    if (newPlayers && newPlayers.length > 0) {
      newPlayers.forEach((newPlayer) => {
        const existingPlayerIds = team.tp
          .map((p) => p.PlayerID)
          .filter((id) => Math.floor(id / 10000) === teamId);
        const maxId =
          existingPlayerIds.length > 0
            ? Math.max(...existingPlayerIds)
            : teamId * 10000;
        const nextPlayerId = maxId + 1;

        const player = {
          PlayerID: nextPlayerId,
          name: newPlayer.name,
          shirtNumber: newPlayer.shirtNumber,
          position: newPlayer.position,
          goals: newPlayer.goals || 0,
          assists: newPlayer.assists || 0,
          injury: newPlayer.injury !== undefined ? newPlayer.injury : false,
          winrate: newPlayer.winrate || 50,
          nextMatch:
            newPlayer.nextMatch !== undefined ? newPlayer.nextMatch : true,
          starter: newPlayer.starter !== undefined ? newPlayer.starter : false,
        };

        team.tp.push(player);
        console.log(
          `Yangi o'yinchi qo'shildi: ${player.name} (ID: ${player.PlayerID}) - ${team.name}`
        );
      });
    }

    // Update starter status for players
    if (starterUpdates && starterUpdates.length > 0) {
      console.log(
        `[STARTER UPDATE] ${starterUpdates.length} ta o'yinchi starter holati yangilanadi`
      );
      starterUpdates.forEach((update) => {
        const player = team.tp.find((p) => p.PlayerID === update.playerID);
        if (player) {
          const oldStarter = player.starter;
          player.starter = update.starter === true;
          console.log(
            `[STARTER UPDATE] ${player.name} (ID: ${update.playerID}): ${oldStarter} -> ${player.starter}`
          );
        } else {
          console.warn(
            `[STARTER UPDATE] O'yinchi topilmadi: ID ${update.playerID}`
          );
        }
      });

      const starterCount = team.tp.filter((p) => p.starter === true).length;
      console.log(
        `[STARTER UPDATE] Yakuniy starterlar soni: ${starterCount}/11`
      );
      if (starterCount !== 11) {
        console.warn(
          `[STARTER UPDATE] ⚠️ Starterlar soni 11 ta emas: ${starterCount} ta`
        );
      }
    }

    // Update player info (name and shirtNumber)
    if (playerUpdates && playerUpdates.length > 0) {
      console.log(
        `[PLAYER UPDATE] ${playerUpdates.length} ta o'yinchi ma'lumotlari yangilanadi`
      );
      playerUpdates.forEach((update) => {
        const player = team.tp.find((p) => p.PlayerID === update.playerID);
        if (player) {
          const oldName = player.name;
          const oldShirtNumber = player.shirtNumber;

          if (update.name !== undefined) {
            player.name = update.name;
          }
          if (update.shirtNumber !== undefined) {
            player.shirtNumber = update.shirtNumber;
          }

          console.log(
            `[PLAYER UPDATE] ${oldName} (ID: ${update.playerID}): name "${oldName}" -> "${player.name}", shirtNumber ${oldShirtNumber} -> ${player.shirtNumber}`
          );
        } else {
          console.warn(
            `[PLAYER UPDATE] O'yinchi topilmadi: ID ${update.playerID}`
          );
        }
      });
    }

    // Update MongoDB
    teamsDoc.teams[teamIndex] = team;
    await teamsCollection.updateOne({}, { $set: { teams: teamsDoc.teams } });

    // Local teams.json faylini yangilash
    try {
      const teamsJsonPath = path.join(__dirname, "public/teams.json");
      await fs.writeFile(
        teamsJsonPath,
        JSON.stringify({ teams: teamsDoc.teams }, null, 2),
        "utf8"
      );
      console.log(
        "✅ Local teams.json fayli yangilandi (players update/delete)"
      );
    } catch (fileError) {
      console.error(
        "⚠️ Local teams.json faylini yangilashda xatolik:",
        fileError
      );
    }

    let message = "";
    const parts = [];

    if (deletePlayerIds && deletePlayerIds.length > 0) {
      parts.push(`${deletePlayerIds.length} ta o'yinchi o'chirildi`);
    }
    if (newPlayers && newPlayers.length > 0) {
      parts.push(`${newPlayers.length} ta yangi o'yinchi qo'shildi`);
    }
    if (playerUpdates && playerUpdates.length > 0) {
      parts.push(`${playerUpdates.length} ta o'yinchi ma'lumotlari yangilandi`);
    }
    if (starterUpdates && starterUpdates.length > 0) {
      parts.push(
        `${starterUpdates.length} ta o'yinchi starter holati yangilandi`
      );
    }

    if (parts.length > 0) {
      message = parts.join(", ") + "!";
    } else {
      message = "O'yinchilar yangilandi!";
    }

    return res.status(200).json({
      message: message,
      teamId: teamId,
      teamName: team.name,
      deletedCount: deletePlayerIds ? deletePlayerIds.length : 0,
      addedCount: newPlayers ? newPlayers.length : 0,
      updatedCount: playerUpdates ? playerUpdates.length : 0,
    });
  } catch (error) {
    console.error("Update/Delete players xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// POST - Update/Delete players (backward compatibility - eski endpoint)
app.post("/api/updatePlayersAndDeletePlayer", async (req, res) => {
  console.log(`[API] POST /api/updatePlayersAndDeletePlayer - body:`, req.body);
  const client = new MongoClient(uri);
  try {
    const {
      teamId,
      action,
      newPlayers = [],
      deletePlayerIds = [],
      starterUpdates = [],
    } = req.body;

    if (!teamId) {
      return res.status(400).json({ message: "Team ID kerak" });
    }

    if (action !== "update" && action !== "delete") {
      return res.status(400).json({ message: "Noto'g'ri action" });
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      return res.status(404).json({ message: "Teams ma'lumotlari topilmadi" });
    }

    const teamIndex = teamsDoc.teams.findIndex((t) => t.id === teamId);
    if (teamIndex === -1) {
      return res.status(404).json({ message: "Jamoa topilmadi" });
    }

    const team = teamsDoc.teams[teamIndex];
    if (!team.tp) {
      team.tp = [];
    }

    // Delete players
    if (deletePlayerIds && deletePlayerIds.length > 0) {
      const beforeCount = team.tp.length;
      console.log(`[DELETE] O'chirishdan oldin: ${beforeCount} ta o'yinchi`);
      console.log(`[DELETE] O'chiriladigan PlayerIDlar:`, deletePlayerIds);

      // Ensure all IDs are numbers for proper comparison
      const deleteIds = deletePlayerIds.map((id) =>
        typeof id === "string" ? parseInt(id) : id
      );
      console.log(`[DELETE] Converted IDs:`, deleteIds);

      team.tp = team.tp.filter((p) => {
        // Ensure PlayerID is number for comparison
        const playerId =
          typeof p.PlayerID === "string" ? parseInt(p.PlayerID) : p.PlayerID;
        const shouldKeep = !deleteIds.includes(playerId);
        if (!shouldKeep) {
          console.log(
            `[DELETE] O'yinchi o'chirildi: ${p.name} (ID: ${
              p.PlayerID
            }, type: ${typeof p.PlayerID})`
          );
        }
        return shouldKeep;
      });

      const afterCount = team.tp.length;
      const deletedCount = beforeCount - afterCount;
      console.log(`[DELETE] O'chirishdan keyin: ${afterCount} ta o'yinchi`);
      console.log(
        `${deletedCount} ta o'yinchi o'chirildi: ${team.name} (${beforeCount} -> ${afterCount})`
      );
    }

    // Add new players
    if (newPlayers && newPlayers.length > 0) {
      newPlayers.forEach((newPlayer) => {
        // Generate new PlayerID (teamId * 10000 + next number)
        const existingPlayerIds = team.tp
          .map((p) => p.PlayerID)
          .filter((id) => Math.floor(id / 10000) === teamId);
        const maxId =
          existingPlayerIds.length > 0
            ? Math.max(...existingPlayerIds)
            : teamId * 10000;
        const nextPlayerId = maxId + 1;

        const player = {
          PlayerID: nextPlayerId,
          name: newPlayer.name,
          shirtNumber: newPlayer.shirtNumber,
          position: newPlayer.position,
          goals: newPlayer.goals || 0,
          assists: newPlayer.assists || 0,
          injury: newPlayer.injury !== undefined ? newPlayer.injury : false,
          winrate: newPlayer.winrate || 50,
          nextMatch:
            newPlayer.nextMatch !== undefined ? newPlayer.nextMatch : true,
          starter: newPlayer.starter !== undefined ? newPlayer.starter : false,
        };

        team.tp.push(player);
        console.log(
          `Yangi o'yinchi qo'shildi: ${player.name} (ID: ${player.PlayerID}) - ${team.name}`
        );
      });
    }

    // Update starter status for players
    if (starterUpdates && starterUpdates.length > 0) {
      console.log(
        `[STARTER UPDATE] ${starterUpdates.length} ta o'yinchi starter holati yangilanadi`
      );
      starterUpdates.forEach((update) => {
        const player = team.tp.find((p) => p.PlayerID === update.playerID);
        if (player) {
          const oldStarter = player.starter;
          player.starter = update.starter === true;
          console.log(
            `[STARTER UPDATE] ${player.name} (ID: ${update.playerID}): ${oldStarter} -> ${player.starter}`
          );
        } else {
          console.warn(
            `[STARTER UPDATE] O'yinchi topilmadi: ID ${update.playerID}`
          );
        }
      });

      // Verify we have exactly 11 starters
      const starterCount = team.tp.filter((p) => p.starter === true).length;
      console.log(
        `[STARTER UPDATE] Yakuniy starterlar soni: ${starterCount}/11`
      );
      if (starterCount !== 11) {
        console.warn(
          `[STARTER UPDATE] ⚠️ Starterlar soni 11 ta emas: ${starterCount} ta`
        );
      }
    }

    // Update MongoDB
    teamsDoc.teams[teamIndex] = team;
    await teamsCollection.updateOne({}, { $set: { teams: teamsDoc.teams } });

    // Update local teams.json
    try {
      const teamsJsonPath = path.join(__dirname, "public", "teams.json");
      const teamsJsonData = {
        teams: teamsDoc.teams,
      };
      await fs.writeFile(
        teamsJsonPath,
        JSON.stringify(teamsJsonData, null, 2),
        "utf-8"
      );
      console.log(
        "✅ Local teams.json fayli yangilandi (players update/delete)"
      );
    } catch (fileError) {
      console.error(
        "⚠️ Local teams.json faylini yangilashda xatolik:",
        fileError
      );
    }

    let message = "";
    if (
      deletePlayerIds &&
      deletePlayerIds.length > 0 &&
      newPlayers &&
      newPlayers.length > 0
    ) {
      message = `${deletePlayerIds.length} ta o'yinchi o'chirildi va ${newPlayers.length} ta yangi o'yinchi qo'shildi!`;
    } else if (deletePlayerIds && deletePlayerIds.length > 0) {
      message = `${deletePlayerIds.length} ta o'yinchi muvaffaqiyatli o'chirildi!`;
    } else if (newPlayers && newPlayers.length > 0) {
      message = `${newPlayers.length} ta yangi o'yinchi muvaffaqiyatli qo'shildi!`;
    } else {
      message = "O'yinchilar yangilandi!";
    }

    return res.status(200).json({
      message: message,
      teamId: teamId,
      teamName: team.name,
      deletedCount: deletePlayerIds ? deletePlayerIds.length : 0,
      addedCount: newPlayers ? newPlayers.length : 0,
    });
  } catch (error) {
    console.error("Update/Delete players xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
});

// Statik fayllarni xizmat ko'rsatish (barcha API route'lardan keyin)
app.use(express.static("public"));

// Serverni ishga tushurish
app.listen(port, () => {
  console.log(`Server ${port} portda ishga tushdi`);
});
