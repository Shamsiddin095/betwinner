import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Teams.json faylini o'qish
const teamsFilePath = path.join(__dirname, "public", "teams.json");
const teamsData = JSON.parse(fs.readFileSync(teamsFilePath, "utf8"));

let totalUpdated = 0;
let totalPlayers = 0;

// Har bir jamoa uchun
teamsData.teams.forEach((team, teamIndex) => {
  if (!team.tp || !Array.isArray(team.tp)) {
    console.log(`⚠️ ${team.name}: O'yinchilar mavjud emas`);
    return;
  }

  // Barcha o'yinchilarga nextMatch: true va starter: false qo'shish
  team.tp.forEach((player) => {
    player.nextMatch = true;
    player.starter = false;
    totalPlayers++;
  });

  // O'yinchilarni pozitsiyaga ko'ra guruhlash
  const goalkeepers = team.tp.filter((p) => p.position === "goalkeeper");
  const defenders = team.tp.filter((p) => p.position === "defender");
  const midfielders = team.tp.filter((p) => p.position === "midfielder");
  const forwards = team.tp.filter((p) => p.position === "forward");

  // Starter o'yinchilarni tanlash
  // 1 darvozabon
  if (goalkeepers.length > 0) {
    goalkeepers[0].starter = true;
  }

  // 4 himoyachi
  const selectedDefenders = defenders.slice(0, 4);
  selectedDefenders.forEach((def) => (def.starter = true));

  // 4 yarim himoyachi
  const selectedMidfielders = midfielders.slice(0, 4);
  selectedMidfielders.forEach((mid) => (mid.starter = true));

  // 2 hujumchi
  const selectedForwards = forwards.slice(0, 2);
  selectedForwards.forEach((fwd) => (fwd.starter = true));

  // Starter sonini tekshirish
  const starterCount = team.tp.filter((p) => p.starter === true).length;
  console.log(
    `✅ ${team.name}: ${starterCount} ta starter o'yinchi (${goalkeepers.length} GK, ${defenders.length} DEF, ${midfielders.length} MID, ${forwards.length} FW)`
  );

  if (starterCount !== 11) {
    console.warn(`⚠️ ${team.name}: Starter soni 11 emas! (${starterCount})`);
  }

  totalUpdated++;
});

// Yangilangan ma'lumotlarni saqlash
fs.writeFileSync(teamsFilePath, JSON.stringify(teamsData, null, 2), "utf8");

console.log(`\n✅ Barcha jamoalar yangilandi!`);
console.log(`📊 Jami jamoalar: ${totalUpdated}`);
console.log(`👥 Jami o'yinchilar: ${totalPlayers}`);
console.log(`💾 Ma'lumotlar saqlandi: ${teamsFilePath}`);
