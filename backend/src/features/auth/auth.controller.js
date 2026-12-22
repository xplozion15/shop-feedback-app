import { getEmployeeById, loginUser, registerUser } from "./auth.service.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import { validationMessage } from "../../utils/validation.js";

async function register(req, res) {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ message: validationMessage(result) });
  }

  const authentication = await registerUser(result.data);

  if (!authentication) {
    return res.status(409).json({ message: "Email already registered" });
  }

  return res.status(201).json(authentication);
}

async function login(req, res) {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ message: validationMessage(result) });
  }

  const authentication = await loginUser(result.data);

  if (!authentication) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  return res.json(authentication);
}

async function me(req, res) {
  const employee = await getEmployeeById(req.user.employeeId);

  if (!employee) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  return res.json({ employee });
}

export { login, me, register };
