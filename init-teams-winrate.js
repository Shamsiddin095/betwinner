import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Liga bo'yicha max va min narxlar
const leagueMaxMinValues = {
  "premier-liga": { max: 1330, min: 229.65 },
  "la-liga": { max: 1400, min: 61 },
  "serie-a": { max: 1000, min: 100 },
  bundesliga: { max: 900, min: 150 },
  "ligue-1": { max: 800, min: 120 },
  unknown: { max: 1330, min: 100 },
};

// Winrate hisoblash funksiyasi (marketValue ga ko'ra)
function calculateWinrateFromMarketValue(marketValue, league) {
  const { max, min } = leagueMaxMinValues[league] || leagueMaxMinValues.unknown;

  // Normalizatsiya: 0 dan 1 gacha
  const normalizedValue = (marketValue - min) / (max - min);

  // Winrate: 30% dan 70% gacha (o'rtacha 50%)
  // Qimmatroq jamoalar 50%+ dan boshlanadi
  // Formula: 30 + (normalizedValue * 40)
  const winrate = 30 + normalizedValue * 40;

  // 30 dan 70 gacha cheklash
  return Math.max(30, Math.min(70, Math.round(winrate)));
}

async function initTeamsWinrate() {
  try {
    const teamsJsonPath = path.join(__dirname, "public", "teams.json");
    console.log("📖 teams.json faylini o'qiyapman...");

    const fileContent = readFileSync(teamsJsonPath, "utf-8");
    const data = JSON.parse(fileContent);
    const teams = data.teams || data;

    if (!Array.isArray(teams)) {
      console.error("❌ teams.json faylida 'teams' array topilmadi");
      return;
    }

    console.log(`📊 ${teams.length} ta jamoa topildi`);

    let updatedCount = 0;

    // Har bir jamoa uchun winrate qo'shish
    teams.forEach((team) => {
      // Agar allaqachon winrate mavjud bo'lsa, o'zgartirmaymiz
      if (team.winrate !== undefined && team.winrate !== null) {
        return;
      }

      const marketValue = team.marketValue || team.tprice || 300;
      const league = team.league || "unknown";

      // MarketValue ga ko'ra winrate hisoblash
      const winrate = calculateWinrateFromMarketValue(marketValue, league);

      team.winrate = winrate;
      updatedCount++;

      console.log(
        `✅ ${team.name} (${league}): marketValue=${marketValue}, winrate=${winrate}%`
      );
    });

    // Yangilangan faylni saqlash
    const outputData = Array.isArray(data) ? teams : { teams };
    writeFileSync(teamsJsonPath, JSON.stringify(outputData, null, 2), "utf-8");

    console.log(
      `\n✅ ${updatedCount} ta jamoaga winrate qo'shildi va fayl yangilandi!`
    );
  } catch (error) {
    console.error("❌ Xatolik:", error);
    process.exit(1);
  }
}

initTeamsWinrate();
