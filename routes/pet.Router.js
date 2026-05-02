import express from "express";
import mongoose from "mongoose";

const router = express.Router();

const petSchema = new mongoose.Schema({
  id: Number,
  name: String,
  price: String,
  age: String,
  gender: String,
  image: String,
});

const Pet = mongoose.model("Pet", petSchema, "pets");

router.get("/", async (req, res) => {
  try {
    const pets = await Pet.find();
    res.json(pets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
