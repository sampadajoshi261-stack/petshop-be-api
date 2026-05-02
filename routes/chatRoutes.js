import express from "express";
import OpenAI from "openai";
import Pet from "../models/Chatbot.js";

const router = express.Router();
router.post("/chat", async (req, res) => {
  console.log("ENV KEY:", process.env.OPENAI_API_KEY);
  console.log("Chat route hit");
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  try {
    const { query } = req.body;

    console.log("👤 Query:", query);

    let extracted = {
      category: null,
      maxPrice: null,
      breed: null,
    };

    // ================= AI =================
    try {
      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Return JSON only" },
          { role: "user", content: query || "" },
        ],
      });

      const content = aiResponse?.choices?.[0]?.message?.content;

      console.log("AI RAW:", content);

      if (content) {
        try {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            extracted = JSON.parse(jsonMatch[0]);
          }
        } catch (e) {
          console.log("JSON parse failed");
        }
      }
    } catch (err) {
      console.log(" AI ERROR:", err.message);
    }

    // ================= FALLBACK =================
    const q = (query || "").toLowerCase();

    if (q.includes("dog")) extracted.category = "dog";
    if (q.includes("cat")) extracted.category = "cat";
    if (q.includes("bird")) extracted.category = "bird";
    if (q.includes("cheap")) extracted.maxPrice = 100000;

    console.log("Filters:", extracted);

    // ================= DB QUERY =================
    let dbFilter = {};

    if (extracted.category) {
      dbFilter.category = new RegExp(extracted.category, "i");
    }

    if (extracted.maxPrice) {
      dbFilter.price = { $lte: extracted.maxPrice };
    }

    if (extracted.breed) {
      dbFilter.breed = new RegExp(extracted.breed, "i");
    }

    console.log("📊 DB Filter:", dbFilter);

    const pets = await Pet.find(dbFilter).limit(6);

    console.log("Pets found:", pets.length);

    let reply = pets.length
      ? "Here are some pets "
      : "No pets found Try simpler query like 'dog' or 'cat'";

    res.json({ reply, pets });
  } catch (error) {
    console.error(" FINAL ERROR:", error);
    res.status(500).json({
      reply: "Server crashed",
      pets: [],
    });
  }
});

export default router;
