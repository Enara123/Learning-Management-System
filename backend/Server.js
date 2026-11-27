const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const userRoutes = require("./routes/UserRoute");
const moduleRoutes = require("./routes/ModuleRoute");
const lecturerRoutes = require("./routes/LecturerRoute");
const studentRoutes = require("./routes/StudentRoute");
const quizRoutes = require("./routes/QuizRoute");
const analyticsRoutes = require("./routes/AnalyticsRoute");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    dbState: mongoose.connection.readyState,
  });
});

app.use(
  "/api",
  userRoutes,
  moduleRoutes,
  lecturerRoutes,
  studentRoutes,
  quizRoutes,
  analyticsRoutes
);

if (!process.env.MONGO_URI) {
  console.error(
    "Missing MONGO_URI environment variable. Copy backend/.env.example to backend/.env and set your MongoDB URI."
  );
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected...");
    app.listen(PORT, () => console.log(`Listening at ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
