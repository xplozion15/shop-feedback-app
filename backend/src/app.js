import "dotenv/config";
import express from "express";

import { env } from "./config/env.js";
import { authRouter } from "./features/auth/auth.routes.js";
import { feedbackRouter } from "./features/feedback/feedback.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

export const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/feedback", feedbackRouter);
app.use(errorMiddleware);

if (process.env.NODE_ENV !== "test") {
  app.listen(env.PORT, () => {
    console.log(`Backend listening on port ${env.PORT}`);
  });
}
