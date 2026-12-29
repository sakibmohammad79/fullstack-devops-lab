import "dotenv/config";
import express from "express";
import cors from "cors";
import taskRoutes from "./routes/task-route.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Full Stack Docker Backend is running!",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend is healthy",
  });
});

app.use("/api/tasks", taskRoutes);

const PORT = 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});
