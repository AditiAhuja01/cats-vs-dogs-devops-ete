const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL || "mongodb://mongo:27017";
const DB_NAME = "devops_ete";

app.use(express.json());

let db = null;

async function connectMongo() {
  try {
    const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 3000 });
    await client.connect();
    db = client.db(DB_NAME);
    console.log("Connected to MongoDB at", MONGO_URL);
  } catch (err) {
    console.warn("MongoDB connection pending/unavailable:", err.message);
  }
}

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    mongoConnected: Boolean(db),
  });
});

app.get("/", async (req, res) => {
  let visits = 1;
  if (db) {
    const col = db.collection("visits");
    await col.insertOne({ timestamp: new Date() });
    visits = await col.countDocuments();
  }
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Node.js + MongoDB App (Task 3)</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f8fafc; display: flex; justify-content: center; padding: 3rem; }
    .box { background: #fff; padding: 2rem 2.5rem; border-radius: 14px; box-shadow: 0 8px 20px rgba(0,0,0,0.08); max-width: 480px; width: 100%; }
    h1 { margin-top: 0; color: #0f172a; }
    .status { padding: 0.75rem 1rem; border-radius: 8px; background: #dcfce7; color: #166534; font-weight: 600; margin: 1rem 0; }
    .meta { color: #475569; font-size: 0.95rem; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Node.js + MongoDB App</h1>
    <div class="status">MongoDB Status: ${db ? "Connected" : "Disconnected"}</div>
    <p class="meta"><strong>Persisted Visit Count:</strong> ${visits}</p>
    <p class="meta"><strong>Mongo URL:</strong> ${MONGO_URL}</p>
  </div>
</body>
</html>`);
});

connectMongo().finally(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
