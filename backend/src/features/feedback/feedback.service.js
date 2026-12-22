import { prisma } from "../../../lib/prisma.js";

async function getQuestions() {
  return prisma.question.findMany({
    select: {
      id: true,
      text: true,
      type: true,
      order: true,
      options: {
        select: { id: true, text: true, order: true },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });
}

function submissionIsValid({ questions, answers }) {
  const questionsById = new Map(
    questions.map((question) => [question.id, question]),
  );

  if (questionsById.size !== answers.length) {
    return false;
  }

  return answers.every((answer) => {
    const question = questionsById.get(answer.questionId);

    if (!question) {
      return false;
    }

    if (question.type === "MCQ") {
      return question.options.some(
        (option) => option.id === answer.selectedOptionId,
      );
    }

    if (question.type === "RATING") {
      return (
        typeof answer.rating === "number" &&
        answer.rating >= 1 &&
        answer.rating <= 5
      );
    }

    return typeof answer.text === "string" && answer.text.trim().length > 0;
  });
}

async function createFeedbackSubmission({ customerId, answers }) {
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
        select: {
          id: true,
          type: true,
          options: { select: { id: true } },
        },
      });
      if (!submissionIsValid({ questions, answers })) {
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

export { createFeedbackSubmission, getQuestions };
