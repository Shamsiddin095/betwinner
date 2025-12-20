import { MongoClient } from "mongodb";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

async function loadJSON() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection("teams");

    // JSON faylni o'qish va to'g'ri formatda olish
    const data = JSON.parse(fs.readFileSync("./public/teams.json", "utf-8"));

    // Jamoalar massivini bitta hujjatga joylash
    const leagueData = {
      teams: data.teams // teams massivini bitta hujjat sifatida saqlaymiz
    };

    // Hozirgi ma'lumotlarni o'chirib, yangi ma'lumotni joylash
    await collection.deleteMany({});
    await collection.insertOne(leagueData); // Insert bitta hujjat

    console.log("teams JSON MongoDB ga yuklandi!");
  } catch (err) {
    console.error("Xatolik yuz berdi:", err);
  } finally {
    await client.close();
  }
}

loadJSON();
