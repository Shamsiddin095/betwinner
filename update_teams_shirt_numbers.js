import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// teams.json faylini o'qish
const teamsFilePath = path.join(__dirname, "public", "teams.json");
const teamsData = JSON.parse(fs.readFileSync(teamsFilePath, "utf8"));

let totalPlayers = 0;
let photoRemoved = 0;
let shirtNumberAdded = 0;
let shirtNumberUpdated = 0;

// Har bir jamoa uchun o'yinchilarni yangilash
teamsData.teams.forEach((team) => {
  if (!team.tp || !Array.isArray(team.tp)) {
    return;
  }

  // Agar tp nested array bo'lsa ([[...]])
  let players = team.tp;
  if (Array.isArray(team.tp[0]) && Array.isArray(team.tp[0][0])) {
    players = team.tp.flat(); // Nested arrayni tekislash
    team.tp = players;
  }

  // Har bir o'yinchi uchun
  players.forEach((player) => {
    totalPlayers++;

    // Photo key'ni olib tashlash
    if (player.photo !== undefined) {
      delete player.photo;
      photoRemoved++;
    }

    // Agar shirtNumber mavjud bo'lmasa, qo'shish
    if (
      !player.shirtNumber ||
      player.shirtNumber === null ||
      player.shirtNumber === undefined
    ) {
      // Default qiymat - PlayerID dan kelib chiqib (1-99 orasida)
      player.shirtNumber = (player.PlayerID % 99) + 1;
      if (player.shirtNumber === 0) player.shirtNumber = 1;
      shirtNumberAdded++;
    } else {
      shirtNumberUpdated++;
    }
  });
});

// Yangilangan ma'lumotlarni saqlash
fs.writeFileSync(teamsFilePath, JSON.stringify(teamsData, null, 2), "utf8");
console.log("✅ teams.json yangilandi:");
console.log(`   - Jami o'yinchilar: ${totalPlayers}`);
console.log(`   - Photo key olib tashlandi: ${photoRemoved}`);
console.log(`   - ShirtNumber qo'shildi: ${shirtNumberAdded}`);
console.log(`   - ShirtNumber mavjud edi: ${shirtNumberUpdated}`);
console.log(
  "\n⚠️  Eslatma: Default shirtNumberlar PlayerID dan kelib chiqib qo'shildi."
);
console.log(
  "   Real shirtNumberlarni qo'lda yoki API orqali yangilashingiz kerak."
);
