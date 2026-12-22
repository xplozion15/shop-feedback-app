import jwt from "jsonwebtoken";

import { env } from "../config/env.js";

function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof payload !== "object" ||
      !payload ||
      typeof payload.employeeId !== "string"
    ) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    req.user = { employeeId: payload.employeeId };
    return next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
}

export { authMiddleware };
