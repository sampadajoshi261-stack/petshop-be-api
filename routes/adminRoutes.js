import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs"; // ✅ ADD THIS
import verifyToken from "../middleware/auth.js";
import Admin from "../models/Admin.js";

const router = express.Router();

const JWT_SECRET = "your_secret_key_here";

/* =========================
   LOGIN ROUTE
========================= */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // ✅ FIND BY EMAIL ONLY
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(401).json({
        message: "Invalid credentials ❌",
      });
    }

    // ✅ COMPARE HASHED PASSWORD
    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials ❌",
      });
    }

    // ✅ CREATE TOKEN
    const token = jwt.sign(
      {
        adminId: admin._id,
        email: admin.email,
      },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    return res.json({
      message: "Login successful ✅",
      token,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Server error ❌",
      error: err.message,
    });
  }
});

/* =========================
   PROTECTED ROUTE
========================= */
router.get("/profile", verifyToken, (req, res) => {
  return res.json({
    message: "Admin profile ✅",
    admin: req.admin,
  });
});

export default router;
