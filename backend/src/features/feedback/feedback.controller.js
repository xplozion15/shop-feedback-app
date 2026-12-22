import { createFeedbackSchema } from "./feedback.schema.js";
import { createFeedbackSubmission, getQuestions } from "./feedback.service.js";
import { validationMessage } from "../../utils/validation.js";

async function listQuestions(req, res) {
  const questions = await getQuestions();
  return res.json({ questions });
}

async function createFeedback(req, res) {
  const result = createFeedbackSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ message: validationMessage(result) });
  }

  const submissionResult = await createFeedbackSubmission(result.data);

  if (submissionResult.type === "invalid") {
    return res.status(400).json({ message: "Invalid request" });
  }

  if (submissionResult.type === "customer-not-found") {
    return res.status(404).json({ message: "Customer not found" });
  }

  if (submissionResult.type === "duplicate") {
    return res.status(409).json({ message: "Feedback already submitted" });
  }

  return res.status(201).json({ submission: submissionResult.submission });
}

export { createFeedback, listQuestions };
