import { ratedCustomersQuerySchema } from "./dashboard.schema.js";
import { getDashboardSummary, getRatedCustomers } from "./dashboard.service.js";

async function summary(req, res) {
  const dashboardSummary = await getDashboardSummary();
  return res.json(dashboardSummary);
}

async function ratedCustomers(req, res) {
  const result = ratedCustomersQuerySchema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({ message: "Invalid request" });
  }

  return res.json(await getRatedCustomers(result.data));
}

export { ratedCustomers, summary };
