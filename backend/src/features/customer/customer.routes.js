import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { createCustomer, searchCustomer } from "./customer.controller.js";

export const customerRouter = Router();

customerRouter.use(authMiddleware);
customerRouter.post("/", createCustomer);
customerRouter.get("/", searchCustomer);
