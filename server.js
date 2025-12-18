import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

const app = express();
const port = process.env.PORT || 5100;

app.use(cors());
app.use(express.json());

// MongoDB ulanishi
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

// Statik fayllarni xizmat ko'rsatish
app.use(express.static("public")); // public papkasini statik fayllar uchun ulash

// Jamoalarni olish (home va away statistikalar bilan)
app.get("/api/teams", async (req, res) => {
  console.log("Request body:", req.body);
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection("teams");
    const teams = await collection.find({}).toArray();
    res.status(200).json(teams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
});

// Jamoaning 'lastMatchesFive' ma'lumotlarini yangilash
app.put("/api/updateTeam/:teamID", async (req, res) => {
  const { teamID } = req.params;
  const { lastMatchesFive } = req.body; // Yangi o'yinlar

  if (!Array.isArray(lastMatchesFive) || lastMatchesFive.length === 0) {
    return res
      .status(400)
      .send("lastMatchesFive bo'sh yoki noto'g'ri formatda");
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection("teams");

    // Jamoani topish
    const team = await collection.findOne({ teamID: parseInt(teamID) }); // teamID int bo'lishi kerak

    if (!team) {
      return res.status(404).send("Jamoa topilmadi");
    }

    if (!Array.isArray(team.playersTop)) {
      team.playersTop = [];
    }
    if (!Array.isArray(team.lastMatchesFive)) {
      team.lastMatchesFive = [];
    }

    // O'yinlarni yangilash
    lastMatchesFive.forEach((match) => {
      // Gol urgan o'yinchilarni yangilash
      (match.golHomePlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.scores = (player.scores || 0) + 1;
        }
      });
      (match.golawayPlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.scores = (player.scores || 0) + 1;
        }
      });

      // Assistlarni yangilash
      (match.golAsestHomePlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.assists = (player.assists || 0) + 1;
        }
      });
      (match.golAsestAwayPlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.assists = (player.assists || 0) + 1;
        }
      });

      // Kartochkalarni yangilash
      (match.yellowCardHomePlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.yellowCard = (player.yellowCard || 0) + 1;
        }
      });
      (match.yellowCardAwayPlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.yellowCard = (player.yellowCard || 0) + 1;
        }
      });

      // Jarohatni yangilash
      (match.InjuryHomePlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.Injury = true;
        }
      });
      (match.InjuryAwayPlayerTop || []).forEach((playerName) => {
        const player = team.playersTop.find((p) => p.name === playerName);
        if (player) {
          player.Injury = true;
        }
      });
    });

    // O'yinlarni lastMatchesFive ga qo'shish
    team.lastMatchesFive.push(...lastMatchesFive);

    // Yangilangan jamoani saqlash
    await collection.updateOne(
      { teamID: parseInt(teamID) }, // Jamoani topish
      {
        $set: {
          playersTop: team.playersTop,
          lastMatchesFive: team.lastMatchesFive,
        },
      } // Yangilangan ma'lumotlarni saqlash
    );

    res.status(200).send("Jamoa va o'yinchilar yangilandi");
  } catch (error) {
    console.error("Xatolik yuz berdi:", error);
    res.status(500).send("Jamoa yangilashda xatolik");
  } finally {
    await client.close();
  }
});

// Serverni ishga tushurish
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
