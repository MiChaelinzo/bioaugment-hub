import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { invokeNova } from "./nova-service.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

/**
 * POST /api/nova/generate
 * Body: { prompt: string, jsonMode?: boolean }
 * Returns: { response: string }
 */
app.post("/api/nova/generate", async (req, res) => {
  const { prompt, jsonMode } = req.body;

  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt is required and must be a string" });
  }

  try {
    const response = await invokeNova(prompt, !!jsonMode);
    res.json({ response });
  } catch (err) {
    console.error("Nova API error:", err);
    res.status(502).json({ error: "Failed to get response from Amazon Nova" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", model: process.env.NOVA_MODEL_ID || "amazon.nova-lite-v1:0" });
});

app.listen(PORT, () => {
  console.log(`BioAugment API server running on http://localhost:${PORT}`);
  console.log(`Using Nova model: ${process.env.NOVA_MODEL_ID || "amazon.nova-lite-v1:0"}`);
});
