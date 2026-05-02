import dotenv from "dotenv";
dotenv.config({ path: "./.env", quiet: true });
dotenv.config({ path: "./.env.local", override: true, quiet: true });

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import petRoutes from "./routes/pet.Router.js";
import adminRoutes from "./routes/adminRoutes.js";
import chatRoute from "./routes/chatRoutes.js";
import Chatbot from "./models/Chatbot.js";
import Pets from "./models/Pets.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);

app.use("/api/pets", petRoutes);
app.use("/admin", adminRoutes);
app.use("/api", chatRoute);

mongoose
  .connect("mongodb://localhost:27017/petshop_db")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

const adminSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, default: "admin" },
});

const adminSignup =
  mongoose.models.Admin || mongoose.model("Admin", adminSchema);

const productSchema = new mongoose.Schema({
  id: Number,
  name: String,
  category: String,
  brand: String,
  price: Number,
  rating: Number,
  image: String,
});

const Product = mongoose.model("Product", productSchema, "pet-products");

const orderSchema = new mongoose.Schema({
  orderId: String,
  items: [
    {
      name: String,
      image: String,
      price: Number,
      qty: Number,
    },
  ],
  location: String,
  contactNo: String,
  status: { type: String, default: "Order Placed" },
  orderedOn: { type: Date, default: Date.now },
});

const Order = mongoose.model("Order", orderSchema);

const signupSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
});

const signupCollection =
  mongoose.models.User || mongoose.model("User", signupSchema);

const cartSchema = new mongoose.Schema({
  userEmail: String,
  items: [
    {
      productId: Number,
      name: String,
      price: Number,
      image: String,
      quantity: Number,
    },
  ],
});

const Cart = mongoose.model("Cart", cartSchema);

app.post("/admin/signup", async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await adminSignup.findOne({ email });
  if (exists) return res.status(400).json({ message: "exists" });

  const hashed = await bcrypt.hash(password, 10);

  const admin = await adminSignup.create({
    name,
    email,
    password: hashed,
  });

  res.json(admin);
});

import jwt from "jsonwebtoken";

app.post("/admin/login", async (req, res) => {
  const { email, password } = req.body;

  const admin = await Admin.findOne({ email });
  if (!admin)
    return res.status(404).json({ success: false, message: "not found" });

  const match = await bcrypt.compare(password, admin.password);
  if (!match)
    return res.status(401).json({ success: false, message: "wrong password" });

  // ✅ Generate JWT token
  const token = jwt.sign(
    { id: admin._id, role: admin.role },
    process.env.JWT_SECRET || "secretkey",
    { expiresIn: "1h" },
  );

  res.json({
    success: true,
    message: "login success",
    token,
    role: admin.role,
    name: admin.name,
  });
});

app.post("/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = (req.body.password || "").trim();

  const user = await signupCollection.findOne({ email });

  if (!user) return res.status(401).json({ message: "Unauthorized" });

  if ((user.password || "").trim() !== password) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  res.json({ message: "Authorized", user });
});

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();

  const isPresent = await signupCollection.findOne({
    email: normalizedEmail,
  });

  if (isPresent) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const newAccount = new signupCollection({
    name,
    email: normalizedEmail,
    password,
  });

  await newAccount.save();

  res.json({ message: "Account created" });
});

app.get("/api/user", async (req, res) => {
  try {
    const user = await signupCollection.findOne();
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/user/update", async (req, res) => {
  try {
    const updatedUser = await signupCollection.findOneAndUpdate({}, req.body, {
      new: true,
      upsert: true,
    });
    res.json({ message: "User Profile Updated ✅", user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 8080;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`),
);

app.get("/pet-products", async (req, res) => {
  const products = await Product.find();
  res.json(products);
});

app.get("/pet-products/search", async (req, res) => {
  const key = req.query.q || "";

  const products = await Product.find({
    $or: [
      { name: { $regex: key, $options: "i" } },
      { brand: { $regex: key, $options: "i" } },
    ],
  });

  res.json(products);
});

app.get("/my-orders", async (req, res) => {
  const orders = await Order.find();

  const formattedOrders = [];

  orders.forEach((order) => {
    order.items.forEach((item, index) => {
      formattedOrders.push({
        _id: order._id + "-" + index,
        orderId: order.orderId,
        orderName: item.name,
        quantity: item.qty,
        price: item.price,
        location: order.location,
        contactNo: order.contactNo,
        status: order.status,
        orderedOn: order.orderedOn,
      });
    });
  });

  res.json(formattedOrders);
});

app.post("/place-orders", async (req, res) => {
  try {
    const count = await Order.countDocuments();
    const orderId = "ORD" + (1000 + count + 1);

    const newOrder = new Order({
      orderId,
      items: req.body.items,
      location: req.body.location,
      contactNo: req.body.contactNo,
      status: "Order Placed",
      orderedOn: new Date(),
    });

    await newOrder.save();
    res.json(newOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/track/:orderId", async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/order/status/:orderId", async (req, res) => {
  const { status } = req.body;

  const order = await Order.findOneAndUpdate(
    { orderId: req.params.orderId },
    { status },
    { new: true },
  );

  res.json(order);
});

// ✅ Admin: Get all orders
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// ✅ Admin: Cancel an order by ID
app.put("/api/orders/:orderId/cancel", async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status: "Cancelled" },
      { new: true },
    );
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: "Failed to cancel order" });
  }
});

app.post("/cart/add", async (req, res) => {
  const { userEmail, productId, name, price, image, quantity } = req.body;

  const email = (userEmail || "").trim().toLowerCase();

  let cart = await Cart.findOne({ userEmail: email });

  if (!cart) {
    cart = new Cart({
      userEmail: email,
      items: [{ productId, name, price, image, quantity }],
    });
  } else {
    const itemIndex = cart.items.findIndex(
      (item) => item.productId === productId,
    );

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity += quantity;
    } else {
      cart.items.push({ productId, name, price, image, quantity });
    }
  }

  await cart.save();
  res.json({ message: "Item added", cart });
});

app.get("/cart/:email", async (req, res) => {
  const email = (req.params.email || "").trim().toLowerCase();

  const cart = await Cart.findOne({ userEmail: email });

  res.json(cart || { items: [] });
});

app.delete("/cart/remove/:email/:productId", async (req, res) => {
  const email = (req.params.email || "").trim().toLowerCase();

  const cart = await Cart.findOne({ userEmail: email });

  if (cart) {
    cart.items = cart.items.filter(
      (item) => item.productId != req.params.productId,
    );

    await cart.save();
  }

  res.json({ message: "Removed", cart });
});

app.put("/cart/update", async (req, res) => {
  const { userEmail, productId, quantity } = req.body;

  const email = (userEmail || "").trim().toLowerCase();

  const cart = await Cart.findOne({ userEmail: email });

  if (cart) {
    const item = cart.items.find((item) => item.productId === productId);

    if (item) item.quantity = quantity;

    await cart.save();
  }

  res.json({ message: "Updated", cart });
});

app.get("/api/chatbot", async (req, res) => {
  try {
    const chatbot = await Chatbot.find();
    res.json(chatbot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/chat", async (req, res) => {
  const { query } = req.body;
  let results = [];

  if (query) {
    const regex = new RegExp(query, "i");
    results = await Chatbot.find({
      $or: [{ name: regex }, { category: regex }, { breed: regex }],
    });
  }

  res.json({
    reply: results.length
      ? "Here are some pets you might like!"
      : "No pets found. Try a simpler query like 'dog' or 'cat'.",
    pets: results,
  });
});

app.get("/api/adoptions", async (req, res) => {
  const adoptees = await Pets.find();
  res.json(adoptees);
});

app.post("/api/location", (req, res) => {
  const { latitude, longitude } = req.body;

  console.log("User location:", latitude, longitude);

  res.json({ message: "Location received successfully" });
});

app.listen(8080, () => {
  console.log("Server running on port 8080");
});

export default app;
