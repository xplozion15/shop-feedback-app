import "dotenv/config";
import express from "express";

import { env } from "./config/env.js";
import { authRouter } from "./features/auth/auth.routes.js";
import { customerRouter } from "./features/customer/customer.routes.js";
import { dashboardRouter } from "./features/dashboard/dashboard.routes.js";
import {
  feedbackRouter,
  questionRouter,
} from "./features/feedback/feedback.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/customers", customerRouter);
app.use("/api/questions", questionRouter);
app.use("/api/feedback-submissions", feedbackRouter);
app.use("/api/dashboard", dashboardRouter);
app.use(errorMiddleware);

if (process.env.NODE_ENV !== "test") {
  app.listen(env.PORT, () => {
    console.log(`Backend listening on port ${env.PORT}`);
  });
}

export { app };
