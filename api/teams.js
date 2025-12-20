import { MongoClient } from "mongodb";

// MongoDB ulanish va "teams" kolleksiyasidan ma'lumot olish
async function getTeams() {
  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;

  // Environment variables tekshiruvi
  if (!uri || !dbName) {
    const error = new Error(
      "MONGO_URI va DB_NAME environment variables topilmadi. Vercel dashboard da o'rnatilishi kerak."
    );
    console.error("Environment variables topilmadi:", {
      MONGO_URI: uri ? "mavjud" : "yo'q",
      DB_NAME: dbName ? "mavjud" : "yo'q",
    });
    throw error;
  }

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

    const teams = await getTeams();
    console.log("API /api/teams chaqirildi, teams soni:", teams.length);
    if (teams.length > 0) {
      console.log(
        "Birinchi jamoa lastFiveMatch:",
        teams[0].lastFiveMatch?.length || 0
      );
    }
    res.status(200).json(teams); // Teams ma'lumotini qaytarish
  } catch (error) {
    console.error("API /api/teams xatolik:", error);
    res.status(500).json({
      message: "Teams ma'lumotlarini yuklashda xatolik yuz berdi",
      error: error.message,
    });
  }
}
