import { z } from "zod";

const answerSchema = z
  .object({
    questionId: z.uuid(),
    selectedOptionId: z.uuid().optional(),
    rating: z.number().int().min(1).max(5).optional(),
    text: z.string().trim().min(1).max(1_000).optional(),
  })
  .superRefine((answer, context) => {
    const values = [answer.selectedOptionId, answer.rating, answer.text].filter(
      (value) => value !== undefined,
    );

    if (values.length !== 1) {
      context.addIssue({ code: "custom", message: "Each answer needs exactly one value" });
    }
  });

export const createFeedbackSchema = z
  .object({
    customerId: z.uuid(),
    answers: z.array(answerSchema).min(1),
  })
  .superRefine((submission, context) => {
    const questionIds = submission.answers.map((answer) => answer.questionId);

    if (new Set(questionIds).size !== questionIds.length) {
      context.addIssue({ code: "custom", message: "Questions can only be answered once" });
    }
  });

export function requiredAnswersSchema(requiredQuestionIds) {
  return z.array(answerSchema).refine(
    (answers) => {
      const answeredQuestionIds = new Set(answers.map((answer) => answer.questionId));
      return requiredQuestionIds.every((questionId) => answeredQuestionIds.has(questionId));
    },
    { message: "All required questions must be answered" },
  );
}
