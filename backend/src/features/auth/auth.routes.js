import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import { login, me, register } from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.get("/me", authMiddleware, me);

export { authRouter };
