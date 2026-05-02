import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "./models/Admin.js";

mongoose
  .connect("mongodb://127.0.0.1:27017/petshop_db")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.log("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  });

const createAdmin = async () => {
  try {
    const hashedPassword = await bcrypt.hash("1234", 10);

    await Admin.create({
      email: "admin@gmail.com",
      password: hashedPassword,
    });

    console.log("Admin created ✅");

    process.exit();
  } catch (error) {
    console.log(error);
  }
};

createAdmin();
