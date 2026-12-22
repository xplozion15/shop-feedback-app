import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { ratedCustomers, summary } from "./dashboard.controller.js";

const dashboardRouter = Router();

dashboardRouter.use(authMiddleware);
dashboardRouter.get("/summary", summary);
dashboardRouter.get("/customers", ratedCustomers);

export { dashboardRouter };
