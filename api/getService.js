import { MongoClient } from "mongodb";

// MongoDB ulanish va team players ma'lumotlarini olish
async function getTeamPlayers(teamId) {
  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;
  const client = new MongoClient(uri);

  try {
    const parsedTeamId = parseInt(teamId);
    console.log(
      `[API] GET /api/getService - getTeamPlayers - teamId: ${parsedTeamId}`
    );

    if (!parsedTeamId || isNaN(parsedTeamId)) {
      throw new Error("Team ID kerak va raqam bo'lishi kerak");
    }

    await client.connect();
    const db = client.db(dbName);
    const teamsCollection = db.collection("teams");

    const teamsDoc = await teamsCollection.findOne({});
    if (!teamsDoc || !teamsDoc.teams) {
      throw new Error("Teams ma'lumotlari topilmadi");
    }

    const team = teamsDoc.teams.find((t) => t.id === parsedTeamId);
    if (!team) {
      throw new Error(`Team ID ${parsedTeamId} topilmadi`);
    }

    const players = team.tp || [];
    console.log(
      `[API] Team ${parsedTeamId} (${team.name}) uchun ${players.length} ta player topildi`
    );

    return {
      teamId: parsedTeamId,
      teamName: team.name,
      players: players,
    };
  } catch (error) {
    console.error("Get team players xatolik:", error);
    throw error;
  } finally {
    await client.close();
  }
}

// Vercel serverless function
export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // OPTIONS request uchun
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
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
    // GET - Team players
    if (req.method === "GET") {
      const teamId = parseInt(req.query.teamId || req.query.teamid);

      if (!teamId) {
        return res.status(400).json({ message: "Team ID kerak" });
      }

      const data = await getTeamPlayers(teamId);
      return res.status(200).json(data);
    }

    // POST - Update/Delete players
    if (req.method === "POST") {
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
        return res
          .status(404)
          .json({ message: "Teams ma'lumotlari topilmadi" });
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
            starter:
              newPlayer.starter !== undefined ? newPlayer.starter : false,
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

      // Local teams.json faylini yangilash (agar mavjud bo'lsa)
      try {
        const fs = await import("fs/promises");
        const path = await import("path");
        const { fileURLToPath } = await import("url");
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        const teamsJsonPath = path.join(__dirname, "../public/teams.json");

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
        parts.push(
          `${playerUpdates.length} ta o'yinchi ma'lumotlari yangilandi`
        );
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
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("API /api/getService xatolik:", error);
    return res.status(500).json({
      message: "Server xatolik",
      error: error.message,
    });
  } finally {
    await client.close();
  }
}
