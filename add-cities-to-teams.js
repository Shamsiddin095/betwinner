import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Jamoalar shaharlari xaritasi
const teamCities = {
  // Premier League
  Arsenal: "London",
  "Aston Villa": "Birmingham",
  Bournemouth: "Bournemouth",
  Brentford: "London",
  Brighton: "Brighton",
  Burnley: "Burnley",
  Chelsea: "London",
  "Crystal Palace": "London",
  Everton: "Liverpool",
  Fulham: "London",
  Liverpool: "Liverpool",
  "Luton Town": "Luton",
  "Manchester City": "Manchester",
  "Manchester United": "Manchester",
  "Newcastle United": "Newcastle",
  "Nottingham Forest": "Nottingham",
  "Sheffield United": "Sheffield",
  Tottenham: "London",
  "Tottenham Hotspur": "London",
  "West Ham": "London",
  "West Ham United": "London",
  Wolves: "Wolverhampton",
  "Wolverhampton Wanderers": "Wolverhampton",
  "Leeds United": "Leeds",
  Sunderland: "Sunderland",
  "Brighton & Hove Albion": "Brighton",

  // La Liga
  "Real Madrid": "Madrid",
  Barcelona: "Barcelona",
  "Atletico Madrid": "Madrid",
  Sevilla: "Seville",
  Valencia: "Valencia",
  "Real Sociedad": "San Sebastian",
  Villarreal: "Villarreal",
  "Athletic Bilbao": "Bilbao",
  "Real Betis": "Seville",
  Osasuna: "Pamplona",
  Getafe: "Madrid",
  Girona: "Girona",
  "Las Palmas": "Las Palmas",
  Mallorca: "Palma",
  "Rayo Vallecano": "Madrid",
  "Celta Vigo": "Vigo",
  Cadiz: "Cadiz",
  Alaves: "Vitoria-Gasteiz",
  Granada: "Granada",
  Almeria: "Almeria",
  Espanyol: "Barcelona",
  Alavés: "Vitoria-Gasteiz",
  Levante: "Valencia",
  Elche: "Elche",

  // Serie A
  Inter: "Milan",
  "AC Milan": "Milan",
  Juventus: "Turin",
  Napoli: "Naples",
  Roma: "Rome",
  Lazio: "Rome",
  Atalanta: "Bergamo",
  Fiorentina: "Florence",
  Bologna: "Bologna",
  Torino: "Turin",
  Monza: "Monza",
  Genoa: "Genoa",
  Lecce: "Lecce",
  Sassuolo: "Sassuolo",
  Frosinone: "Frosinone",
  Udinese: "Udine",
  Cagliari: "Cagliari",
  Verona: "Verona",
  Empoli: "Empoli",
  Salernitana: "Salerno",
  Parma: "Parma",
  Como: "Como",
  Cremonese: "Cremona",
  Pisa: "Pisa",

  // Bundesliga
  "Bayern Munich": "Munich",
  "Borussia Dortmund": "Dortmund",
  "RB Leipzig": "Leipzig",
  "Bayer Leverkusen": "Leverkusen",
  "Eintracht Frankfurt": "Frankfurt",
  Wolfsburg: "Wolfsburg",
  "Union Berlin": "Berlin",
  Freiburg: "Freiburg",
  Mainz: "Mainz",
  "Borussia Monchengladbach": "Monchengladbach",
  Hoffenheim: "Sinsheim",
  "Werder Bremen": "Bremen",
  Bochum: "Bochum",
  Augsburg: "Augsburg",
  Stuttgart: "Stuttgart",
  Heidenheim: "Heidenheim",
  Darmstadt: "Darmstadt",
  Cologne: "Cologne",
  Köln: "Cologne",
  Hamburg: "Hamburg",
  "FC St. Pauli": "Hamburg",

  // Ligue 1
  PSG: "Paris",
  Monaco: "Monaco",
  Marseille: "Marseille",
  Lyon: "Lyon",
  Lille: "Lille",
  Nice: "Nice",
  Rennes: "Rennes",
  Lens: "Lens",
  Reims: "Reims",
  Montpellier: "Montpellier",
  Toulouse: "Toulouse",
  Brest: "Brest",
  Strasbourg: "Strasbourg",
  Nantes: "Nantes",
  "Le Havre": "Le Havre",
  Metz: "Metz",
  Lorient: "Lorient",
  Clermont: "Clermont",
  Troyes: "Troyes",
  Angers: "Angers",
  "Paris Saint-Germain": "Paris",
  Paris: "Paris",
  Auxerre: "Auxerre",
};

// Jamoalar nomini teamCities da topish (qisman moslik bilan)
function findCityForTeam(teamName) {
  if (!teamName) return null;

  // 1. Avval to'g'ridan-to'g'ri qidirish
  if (teamCities[teamName]) {
    return teamCities[teamName];
  }

  // 2. Keyin qisman moslik qidirish
  const teamNameLower = teamName.toLowerCase().trim();
  const teamFirstWord = teamNameLower.split(/\s+/)[0];

  for (const [key, city] of Object.entries(teamCities)) {
    const keyLower = key.toLowerCase().trim();
    const keyFirstWord = keyLower.split(/\s+/)[0];

    // To'liq moslik (case-insensitive)
    if (keyLower === teamNameLower) {
      return city;
    }

    // Birinchi so'z mos keladi
    if (teamFirstWord === keyFirstWord && teamFirstWord.length >= 3) {
      return city;
    }

    // Key ichida team name bor
    if (
      keyFirstWord &&
      teamNameLower.includes(keyFirstWord) &&
      keyFirstWord.length >= 3
    ) {
      return city;
    }

    // Team name key ichida bor
    if (
      teamFirstWord &&
      keyLower.includes(teamFirstWord) &&
      teamFirstWord.length >= 3
    ) {
      return city;
    }
  }

  return null;
}

// teams.json faylini o'qish va city qo'shish
const teamsFilePath = path.join(__dirname, "public", "teams.json");

try {
  console.log("📖 teams.json faylini o'qilmoqda...");
  const teamsData = JSON.parse(fs.readFileSync(teamsFilePath, "utf8"));

  if (!teamsData.teams || !Array.isArray(teamsData.teams)) {
    throw new Error("teams.json struktura noto'g'ri");
  }

  console.log(`📊 Jami ${teamsData.teams.length} ta jamoa topildi`);

  let addedCount = 0;
  let notFoundCount = 0;
  const notFoundTeams = [];

  // Har bir jamoa uchun city qo'shish
  teamsData.teams.forEach((team, index) => {
    if (!team.city) {
      const city = findCityForTeam(team.name);
      if (city) {
        team.city = city;
        addedCount++;
        if (addedCount <= 10) {
          console.log(`✅ ${team.name} -> ${city}`);
        }
      } else {
        notFoundCount++;
        notFoundTeams.push(team.name);
        console.warn(`⚠️ ${team.name} uchun shahar topilmadi`);
      }
    } else {
      console.log(`ℹ️ ${team.name} uchun city allaqachon mavjud: ${team.city}`);
    }
  });

  // Yangilangan faylni saqlash
  console.log("\n💾 Yangilangan teams.json faylini saqlanmoqda...");
  fs.writeFileSync(teamsFilePath, JSON.stringify(teamsData, null, 2), "utf8");

  console.log("\n✅ Muvaffaqiyatli yakunlandi!");
  console.log(`📈 Qo'shilgan: ${addedCount} ta`);
  console.log(`⚠️ Topilmagan: ${notFoundCount} ta`);

  if (notFoundTeams.length > 0) {
    console.log("\n❌ Shahar topilmagan jamoalar:");
    notFoundTeams.forEach((name) => console.log(`   - ${name}`));
  }
} catch (error) {
  console.error("❌ Xatolik:", error.message);
  process.exit(1);
}
