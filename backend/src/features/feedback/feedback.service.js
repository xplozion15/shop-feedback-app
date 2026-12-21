import { prisma } from "../../../lib/prisma.js";
import { requiredAnswersSchema } from "./feedback.schema.js";

export async function getQuestions() {
  return prisma.question.findMany({
    select: {
      id: true,
      text: true,
      type: true,
      order: true,
      required: true,
      options: {
        select: { id: true, text: true, order: true },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });
}

function submissionIsValid({ questions, answers }) {
  const questionsById = new Map(questions.map((question) => [question.id, question]));

  if (questionsById.size !== answers.length) {
    return false;
  }

  return answers.every((answer) => {
    const question = questionsById.get(answer.questionId);

    if (!question) {
      return false;
    }

    if (question.type === "MCQ") {
      return question.options.some((option) => option.id === answer.selectedOptionId);
    }

    if (question.type === "RATING") {
      return typeof answer.rating === "number" && answer.rating >= 1 && answer.rating <= 5;
    }

    return typeof answer.text === "string" && answer.text.trim().length > 0;
  });
}

export async function createFeedbackSubmission({ customerId, answers }) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const customer = await transaction.customer.findUnique({
        where: { id: customerId },
        select: { id: true, submission: { select: { id: true } } },
      });

      if (!customer) {
        return { type: "customer-not-found" };
      }

      if (customer.submission) {
        return { type: "duplicate" };
      }

      const questions = await transaction.question.findMany({
        where: { id: { in: answers.map((answer) => answer.questionId) } },
        select: {
          id: true,
          type: true,
          required: true,
          options: { select: { id: true } },
        },
      });
      const requiredQuestions = await transaction.question.findMany({
        where: { required: true },
        select: { id: true },
      });

      const requiredAnswerValidation = requiredAnswersSchema(requiredQuestions.map((question) => question.id));

      if (
        !requiredAnswerValidation.safeParse(answers).success ||
        !submissionIsValid({ questions, answers })
      ) {
        return { type: "invalid" };
      }

      const submission = await transaction.feedbackSubmission.create({
        data: {
          customerId,
          answers: {
            create: answers.map((answer) => ({
              questionId: answer.questionId,
              selectedOptionId: answer.selectedOptionId,
              rating: answer.rating,
              text: answer.text,
            })),
          },
        },
        select: {
          id: true,
          customerId: true,
          submittedAt: true,
        },
      });

      await transaction.customer.update({
        where: { id: customerId },
        data: { checkOutAt: new Date() },
      });

      return { type: "created", submission };
    });
  } catch (error) {
    if (error.code === "P2002") {
      return { type: "duplicate" };
    }

    throw error;
  }
}
