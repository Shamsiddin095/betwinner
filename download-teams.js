import { MongoClient } from "mongodb";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

async function downloadTeams() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    console.log("MongoDB ga ulandi...");

    const db = client.db(dbName);
    const collection = db.collection("teams");

    // Teams collectiondan ma'lumotlarni olish
    const result = await collection.find({}).toArray();

    if (result && result.length > 0) {
      // teams arrayini olish
      const teamsData = result[0].teams || [];

      // JSON formatda saqlash
      const jsonData = {
        teams: teamsData,
      };

      // JSON fayl sifatida saqlash
      const outputPath = "./public/teams-downloaded.json";
      fs.writeFileSync(outputPath, JSON.stringify(jsonData, null, 2), "utf-8");

      console.log(`✅ Teams ma'lumotlari ${outputPath} fayliga yuklandi!`);
      console.log(`📊 Jami ${teamsData.length} ta jamoa yuklandi.`);
    } else {
      console.log("⚠️ MongoDB'da teams ma'lumotlari topilmadi!");
    }
  } catch (err) {
    console.error("❌ Xatolik yuz berdi:", err);
  } finally {
    await client.close();
    console.log("MongoDB ulanishi yopildi.");
  }
}

downloadTeams();
