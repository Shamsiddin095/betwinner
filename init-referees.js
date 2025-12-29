import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

async function initReferees() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("✅ MongoDB ga ulandi");

    const db = client.db(dbName);
    const refereesCollection = db.collection("referees");

    // Hozirgi collection ni tozalash
    const existingDoc = await refereesCollection.findOne({});
    if (
      existingDoc &&
      existingDoc.referees &&
      existingDoc.referees.length > 0
    ) {
      console.log(
        `⚠️ Referees collection allaqachon mavjud (${existingDoc.referees.length} ta referi)`
      );
      console.log("Eski ma'lumotlar tozalanmoqda...");
      await refereesCollection.deleteMany({});
      console.log("✅ Eski ma'lumotlar tozalandi");
    }

    // referees.json faylini o'qish
    const refereesJsonPath = path.join(__dirname, "public", "referees.json");
    const refereesData = await fs.readFile(refereesJsonPath, "utf-8");
    const refereesJson = JSON.parse(refereesData);

    if (!refereesJson.referees || !Array.isArray(refereesJson.referees)) {
      console.error("❌ referees.json faylida 'referees' array topilmadi");
      return;
    }

    // MongoDB ga yozish
    const refereesDoc = {
      referees: refereesJson.referees,
    };

    // Yangi ma'lumotlarni yuklash
    await refereesCollection.insertOne(refereesDoc);
    console.log(
      `✅ ${refereesJson.referees.length} ta referi MongoDB ga yuklandi`
    );

    // Natijani ko'rsatish
    const updatedDoc = await refereesCollection.findOne({});
    console.log("\n📋 MongoDB dagi referelar:");
    updatedDoc.referees.forEach((referee, index) => {
      console.log(
        `${index + 1}. ${referee.name} - matches: ${referee.matches}, yellow: ${
          referee.yellow
        }, red: ${referee.red}`
      );
    });

    console.log("\n✅ Referees MongoDB ga muvaffaqiyatli yuklandi!");
  } catch (error) {
    console.error("❌ Xatolik:", error);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌 MongoDB ulanishi yopildi");
  }
}

// Script ni ishga tushirish
initReferees();
