import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

export default async function handler(req, res) {
  if (req.method === "POST") {
    const { homeTeam, awayTeam, homeGoals, awayGoals } = req.body;

    const client = new MongoClient(uri);

    try {
      await client.connect();
      const db = client.db(dbName);
      const collection = db.collection("leagues");

      // O'yin natijalarini yangilash
      const result = await collection.updateOne(
        { "teams.name": homeTeam, "teams.name": awayTeam }, 
        {
          $inc: {
            "teams.$[homeTeam].goalsFor": homeGoals,
            "teams.$[awayTeam].goalsFor": awayGoals,
            "teams.$[homeTeam].goalsAgainst": awayGoals,
            "teams.$[awayTeam].goalsAgainst": homeGoals,
          }
        },
        { arrayFilters: [{ "homeTeam.name": homeTeam }, { "awayTeam.name": awayTeam }] }
      );

      res.status(200).json({ message: "O'yin yangilandi", result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    } finally {
      await client.close();
    }
  } else {
    res.status(405).json({ message: "Method not allowed" });
  }
}
