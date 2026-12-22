import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { createCustomer, searchCustomer } from "./customer.controller.js";

const customerRouter = Router();

customerRouter.use(authMiddleware);
customerRouter.post("/", createCustomer);
customerRouter.get("/", searchCustomer);

export { customerRouter };
