import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { createFeedback, listQuestions } from "./feedback.controller.js";

const feedbackRouter = Router();
const questionRouter = Router();

feedbackRouter.use(authMiddleware);
feedbackRouter.post("/", createFeedback);

questionRouter.use(authMiddleware);
questionRouter.get("/", listQuestions);

export { feedbackRouter, questionRouter };
