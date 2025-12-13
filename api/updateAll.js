// api/updateAll.js

import { MongoClient } from 'mongodb';
import dotenv from "dotenv";

dotenv.config();

export default async function handler(req, res) {
  const { matches } = req.body; // Barcha o'yinlar
  const uri = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME;

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection('leagues');

    const updatePromises = matches.map((match) => {
      const { homeTeam, awayTeam, homeGoals, awayGoals } = match;

      return collection.updateOne(
        { "teams.name": { $in: [homeTeam, awayTeam] } },
        {
          $inc: {
            "teams.$[home].goalsFor": homeGoals,
            "teams.$[away].goalsFor": awayGoals,
            "teams.$[home].goalsAgainst": awayGoals,
            "teams.$[away].goalsAgainst": homeGoals,
            "teams.$[home].played": 1,
            "teams.$[away].played": 1,
            "teams.$[home].wins": homeGoals > awayGoals ? 1 : 0,
            "teams.$[away].wins": awayGoals > homeGoals ? 1 : 0,
            "teams.$[home].draws": homeGoals === awayGoals ? 1 : 0,
            "teams.$[away].draws": homeGoals === awayGoals ? 1 : 0,
            "teams.$[home].losses": homeGoals < awayGoals ? 1 : 0,
            "teams.$[away].losses": homeGoals > awayGoals ? 1 : 0,
            "teams.$[home].points": homeGoals > awayGoals ? 3 : (homeGoals === awayGoals ? 1 : 0),
            "teams.$[away].points": awayGoals > homeGoals ? 3 : (homeGoals === awayGoals ? 1 : 0)
          },
          $set: {
            "teams.$[home].goalDifference": { $subtract: ["$teams.$[home].goalsFor", "$teams.$[home].goalsAgainst"] },
            "teams.$[away].goalDifference": { $subtract: ["$teams.$[away].goalsFor", "$teams.$[away].goalsAgainst"] }
          }
        },
        {
          arrayFilters: [
            { "home.name": homeTeam },
            { "away.name": awayTeam }
          ]
        }
      );
    });

    // Barcha o'yinlarni yangilash uchun so'rovlarni yuborish
    await Promise.all(updatePromises);

    res.status(200).json({ message: "Barcha o'yinlar yangilandi!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
}
