import mongoose from "mongoose";

const chatbotSchema = new mongoose.Schema({
  name: String,
  category: String,
  breed: String,
  price: Number,
  image: String,
  description: String,
});

const Chatbot =
  mongoose.models.Chatbot ||
  mongoose.model("Chatbot", chatbotSchema, "chatbot");

export default Chatbot;
