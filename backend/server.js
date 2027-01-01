const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const {rateLimit} = require("express-rate-limit");

require("dotenv").config();

const db = require("./config/db");

// Import student routes
const studentRoutes = require("./routes/studentRoutes");

// Import error middleware
const errorMiddleware = require("./middleware/errorMiddleware");

const app = express();

// Security middleware
app.use(helmet());
// CORS configuration
const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://student-registration-snowy.vercel.app"
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("Not allowed by CORS"));
        }
    }
}));

// JSON request middleware
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", limiter);

// Welcome route
app.get("/", (req, res) => {
  res.send("StudentHub Backend is running!");
});

// Health-check API
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "StudentHub API is working successfully!",
  });
});

// Connect student routes
app.use("/api/students", studentRoutes);

// Centralized error handling
app.use(errorMiddleware);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`StudentHub server running on port ${PORT}`);
});
