import mongoose from "mongoose";

const petsSchema = new mongoose.Schema({
  name: String,
  category: String,
  breed: String,
  price: Number,
  image: String,
  description: String,
});

const Pets = mongoose.models.Pets || mongoose.model("Pets", petsSchema, "pets");
export default Pets;
