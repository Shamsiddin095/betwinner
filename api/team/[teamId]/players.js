import { MongoClient } from "mongodb";

// MongoDB ulanish va team players ma'lumotlarini olish
async function getTeamPlayers(teamId) {
  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;
  const client = new MongoClient(uri);

  try {
    const parsedTeamId = parseInt(teamId);
    console.log(
      `[API] GET /api/team/${parsedTeamId}/players - teamId: ${parsedTeamId}`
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
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // OPTIONS request uchun
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  // Faqat GET method qabul qilinadi
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // Cache control headers
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    // teamId ni query parametridan olish (Vercel dynamic route)
    // Vercel'da [teamId] formatida folder yaratilsa, req.query.teamId orqali olinadi
    const teamId = req.query.teamId || req.query.teamid;

    console.log("[API] Request query:", req.query);
    console.log("[API] TeamId from query:", teamId);

    if (!teamId) {
      return res.status(400).json({
        message: "Team ID kerak",
        query: req.query,
        url: req.url,
      });
    }

    const data = await getTeamPlayers(teamId);
    res.status(200).json(data);
  } catch (error) {
    console.error("API /api/team/:teamId/players xatolik:", error);

    // Xatolik turiga qarab status code
    if (error.message.includes("topilmadi")) {
      return res.status(404).json({
        message: error.message,
        error: error.message,
      });
    }

    if (error.message.includes("kerak")) {
      return res.status(400).json({
        message: error.message,
        error: error.message,
      });
    }

    res.status(500).json({
      message: "Players ma'lumotlarini yuklashda xatolik yuz berdi",
      error: error.message,
    });
  }
}
