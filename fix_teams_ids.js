import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// teams.json faylini o'qish
const teamsFilePath = path.join(__dirname, "public", "teams.json");
const teamsData = JSON.parse(fs.readFileSync(teamsFilePath, "utf8"));

// Liga bo'yicha jamoa IDlari ketma-ketligini aniqlash
// Premier League: 101-120
// La Liga: 201-220
// Serie A: 301-320
// Bundesliga: 401-420
// Ligue 1: 501-520

const leagueRanges = {
  "premier-liga": { start: 101, end: 120 },
  "la-liga": { start: 201, end: 220 },
  "serie-a": { start: 301, end: 320 },
  bundesliga: { start: 401, end: 420 },
  "ligue-1": { start: 501, end: 520 },
};

// Liga bo'yicha jamoalarni guruhlash
const teamsByLeague = {};

teamsData.teams.forEach((team) => {
  const league = team.league || "premier-liga";
  if (!teamsByLeague[league]) {
    teamsByLeague[league] = [];
  }
  teamsByLeague[league].push(team);
});

// Har bir liga uchun IDlarni to'g'irlash
let newTeamId = 0;
const idMapping = {}; // Eski ID -> Yangi ID mapping

Object.keys(leagueRanges).forEach((league) => {
  const range = leagueRanges[league];
  const teams = teamsByLeague[league] || [];

  if (teams.length === 0) return;

  // Liga bo'yicha jamoalarni tartiblash (hozirgi ID bo'yicha)
  teams.sort((a, b) => a.id - b.id);

  // Yangi IDlar berish
  teams.forEach((team, index) => {
    const oldId = team.id;
    const newId = range.start + index;

    if (oldId !== newId) {
      idMapping[oldId] = newId;
      team.id = newId;
      console.log(
        `Jamoa ID o'zgardi: ${oldId} -> ${newId} (${team.name}, ${league})`
      );
    }
  });
});

// Player IDlarni yangilash
let totalPlayersUpdated = 0;

teamsData.teams.forEach((team) => {
  if (!team.tp || !Array.isArray(team.tp)) {
    return;
  }

  // Agar tp nested array bo'lsa ([[...]])
  let players = team.tp;
  if (Array.isArray(team.tp[0]) && Array.isArray(team.tp[0][0])) {
    players = team.tp.flat();
    team.tp = players;
  }

  const teamId = team.id;
  let playerIndex = 1;

  // Har bir o'yinchi uchun yangi PlayerID yaratish
  players.forEach((player) => {
    const oldPlayerId = player.PlayerID;
    const newPlayerId = teamId * 10000 + playerIndex;

    if (oldPlayerId !== newPlayerId) {
      player.PlayerID = newPlayerId;
      totalPlayersUpdated++;
    }

    playerIndex++;
  });
});

// Yangilangan ma'lumotlarni saqlash
fs.writeFileSync(teamsFilePath, JSON.stringify(teamsData, null, 2), "utf8");

console.log("\n✅ teams.json yangilandi:");
console.log(`   - Jami jamoalar: ${teamsData.teams.length}`);
console.log(`   - ID o'zgargan jamoalar: ${Object.keys(idMapping).length}`);
console.log(`   - Player IDlar yangilandi: ${totalPlayersUpdated}`);
console.log("\n📋 ID mapping:");
Object.keys(idMapping)
  .sort((a, b) => a - b)
  .forEach((oldId) => {
    console.log(`   ${oldId} -> ${idMapping[oldId]}`);
  });
