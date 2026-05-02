import jwt from "jsonwebtoken";

const JWT_SECRET = "your_secret_key_here";

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided ❌" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded; // ✅ IMPORTANT LINE
    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid token ❌" });
  }
};

export default verifyToken;