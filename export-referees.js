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

async function exportReferees() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("✅ MongoDB ga ulandi");

    const db = client.db(dbName);
    const refereesCollection = db.collection("referees");

    // MongoDB dan refereelarni olish
    const refereesDoc = await refereesCollection.findOne({});

    if (
      !refereesDoc ||
      !refereesDoc.referees ||
      !Array.isArray(refereesDoc.referees)
    ) {
      console.error("❌ MongoDB da referees collection topilmadi yoki bo'sh");
      console.log("Iltimos, avval init-referees.js scriptini ishga tushiring");
      return;
    }

    // JSON formatiga o'tkazish
    const refereesJsonData = {
      referees: refereesDoc.referees,
    };

    // JSON faylga yozish
    const outputPath = path.join(__dirname, "public", "mongo-referees.json");
    await fs.writeFile(
      outputPath,
      JSON.stringify(refereesJsonData, null, 2),
      "utf-8"
    );

    console.log(
      `✅ ${refereesDoc.referees.length} ta referi MongoDB dan yuklab olindi`
    );
    console.log(`📁 Fayl saqlandi: ${outputPath}`);

    // Natijani ko'rsatish
    console.log("\n📋 MongoDB dagi referelar:");
    refereesDoc.referees.forEach((referee, index) => {
      console.log(
        `${index + 1}. ${referee.name} - matches: ${referee.matches}, yellow: ${
          referee.yellow
        }, red: ${referee.red}`
      );
    });

    console.log("\n✅ Referees MongoDB dan muvaffaqiyatli yuklab olindi!");
  } catch (error) {
    console.error("❌ Xatolik:", error);
    process.exit(1);
  } finally {
    await client.close();
    console.log("🔌 MongoDB ulanishi yopildi");
  }
}

// Script ni ishga tushirish
exportReferees();
