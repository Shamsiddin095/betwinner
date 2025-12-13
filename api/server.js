import express from "express";
import { MongoClient } from "mongodb";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.static("public"));
const port = process.env.PORT || 5100;
const uri = process.env.MONGO_URI;
const dbName = process.env.DB_NAME;

app.get("/api/leagues", async (req, res) => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection("leagues");

    const leagues = await collection.find({}).toArray();
    res.json(leagues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.close();
  }
});

app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
