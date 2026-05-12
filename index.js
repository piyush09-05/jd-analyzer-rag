import express from "express";
import dotenv from "dotenv";
import analyzeRoute from "./routes/analyze-route.js";
import { initDB } from "./db/index-db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/analyze", analyzeRoute);

initDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to initialize DB:", err.message);
    process.exit(1);
  });