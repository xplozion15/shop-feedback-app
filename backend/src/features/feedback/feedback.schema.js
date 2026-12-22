import { z } from "zod";

const answerSchema = z
  .object({
    questionId: z.uuid(),
    selectedOptionId: z.uuid().optional(),
    rating: z
      .number()
      .int("Select a rating from 1 to 5.")
      .min(1, "Select a rating from 1 to 5.")
      .max(5, "Select a rating from 1 to 5.")
      .optional(),
    text: z
      .string()
      .trim()
      .min(1, "Feedback is required.")
      .max(1_000, "Feedback must be 1,000 characters or fewer.")
      .optional(),
  })
  .superRefine((answer, context) => {
    const values = [answer.selectedOptionId, answer.rating, answer.text].filter(
      (value) => value !== undefined,
    );

    if (values.length !== 1) {
      context.addIssue({
        code: "custom",
        message: "Each answer needs exactly one value",
      });
    }
  });

const createFeedbackSchema = z
  .object({
    customerId: z.uuid(),
    answers: z.array(answerSchema).min(1),
  })
  .superRefine((submission, context) => {
    const questionIds = submission.answers.map((answer) => answer.questionId);

    if (new Set(questionIds).size !== questionIds.length) {
      context.addIssue({
        code: "custom",
        message: "Questions can only be answered once",
      });
    }
  });

export { createFeedbackSchema };
