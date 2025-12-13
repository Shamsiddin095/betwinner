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
    const collection = db.collection("leagues");

    const data = JSON.parse(fs.readFileSync("./public/leagues.json", "utf-8"));

    await collection.deleteMany({});
    await collection.insertMany(data);

    console.log("Leagues JSON MongoDB ga yuklandi!");
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
}

loadJSON();
