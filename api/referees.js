import { MongoClient } from "mongodb";

// MongoDB ulanish va "referees" kolleksiyasidan ma'lumot olish
async function getReferees() {
  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const refereesCollection = db.collection("referees");
    const result = await refereesCollection.find({}).toArray(); // Kolleksiyadagi barcha referelarni olish

    if (result && result.length > 0) {
      return result[0].referees || []; // referees arrayi borligini tekshiradi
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

    const referees = await getReferees();
    console.log(
      "API /api/referees chaqirildi, referees soni:",
      referees.length
    );
    res.status(200).json(referees); // Referees ma'lumotini qaytarish
  } catch (error) {
    console.error("API /api/referees xatolik:", error);
    res.status(500).json({
      message: "Referees ma'lumotlarini yuklashda xatolik yuz berdi",
      error: error.message,
    });
  }
}
