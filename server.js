import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config();

const app = express();
const port = process.env.PORT || 5100;

app.use(cors());
app.use(express.json());

// Statik fayllarni xizmat ko'rsatish
app.use(express.static('public')); // public papkasini statik fayllar uchun ulash

// MongoDB ulanishi
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

app.get('/api/leagues', async (req, res) => {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection('leagues');
    const leagues = await collection.find({}).toArray();
    res.status(200).json(leagues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
});

app.post('/api/update', async (req, res) => {
  const { homeTeam, awayTeam, homeGoals, awayGoals } = req.body;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection('leagues');

    const result = await collection.updateOne(
      { "teams.name": { $in: [homeTeam, awayTeam] } },
      {
        $inc: {
          "teams.$[home].goalsFor": homeGoals,
          "teams.$[away].goalsFor": awayGoals,
          "teams.$[home].goalsAgainst": awayGoals,
          "teams.$[away].goalsAgainst": homeGoals,
        }
      },
      {
        arrayFilters: [
          { "home.name": homeTeam },
          { "away.name": awayTeam }
        ]
      }
    );

    res.status(200).json({ message: "O'yin yangilandi", result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
});

// Serverni ishga tushurish
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
