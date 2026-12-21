import { Router } from "express";

import { createFeedback } from "./feedback.controller.js";

export const feedbackRouter = Router();

feedbackRouter.post("/", createFeedback);
