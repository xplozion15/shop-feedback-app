import {
  createCustomerSchema,
  customerSearchSchema,
} from "./customer.schema.js";
import {
  createOrFindCustomer,
  findCustomerByPhone,
} from "./customer.service.js";
import { validationMessage } from "../../utils/validation.js";

async function createCustomer(req, res) {
  const result = createCustomerSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ message: validationMessage(result) });
  }

  const { customer, created } = await createOrFindCustomer(result.data);
  return res.status(created ? 201 : 200).json({ customer });
}

async function searchCustomer(req, res) {
  const result = customerSearchSchema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({ message: validationMessage(result) });
  }

  const customer = await findCustomerByPhone(result.data.phone);

  if (!customer) {
    return res.status(404).json({ message: "Customer not found" });
  }

  return res.json({ customer });
}

export { createCustomer, searchCustomer };
