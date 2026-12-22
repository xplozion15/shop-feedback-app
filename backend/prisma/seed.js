import "dotenv/config";
import argon2 from "argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const passwordHash = await argon2.hash("abhilash1", {
    type: argon2.argon2id,
  });

  await prisma.$transaction(async (tx) => {
    await tx.employee.upsert({
      where: { email: "abhilash@gmail.com" },
      update: { name: "Abhilash", passwordHash },
      create: { name: "Abhilash", email: "abhilash@gmail.com", passwordHash },
    });
    await tx.answer.deleteMany();
    await tx.feedbackSubmission.deleteMany();
    await tx.customer.deleteMany();
    await tx.questionOption.deleteMany();
    await tx.question.deleteMany();
    const mcqs = [
      [
        "How satisfied are you with our service?",
        ["Very satisfied", "Satisfied", "Neutral", "Dissatisfied"],
      ],
      [
        "How would you rate our staff friendliness?",
        ["Excellent", "Good", "Average", "Poor"],
      ],
      [
        "How would you rate our store cleanliness?",
        ["Excellent", "Good", "Average", "Poor"],
      ],
      [
        "How would you rate our product selection?",
        ["Excellent", "Good", "Average", "Poor", "Very poor"],
      ],
      [
        "How likely are you to recommend us?",
        ["Very likely", "Likely", "Not sure", "Unlikely", "Very unlikely"],
      ],
    ];
    for (const [index, [text, options]] of mcqs.entries()) {
      await tx.question.create({
        data: {
          text,
          type: "MCQ",
          order: index + 1,
          options: {
            create: options.map((option, optionIndex) => ({
              text: option,
              order: optionIndex + 1,
            })),
          },
        },
      });
    }
    await tx.question.createMany({
      data: [
        {
          text: "What did you enjoy most about your visit?",
          type: "TEXT",
          order: 6,
        },
        {
          text: "How could we improve your next visit?",
          type: "TEXT",
          order: 7,
        },
      ],
    });
    await tx.question.create({
      data: { text: "How was your overall rating?", type: "RATING", order: 8 },
    });

    const questions = await tx.question.findMany({
      include: { options: { orderBy: { order: "asc" } } },
      orderBy: { order: "asc" },
    });
    const now = Date.now();
    for (let index = 0; index < 100; index += 1) {
      const completed = index < 78;
      const checkOutAt = completed ? new Date(now - index * 86_400_000) : null;
      const customer = await tx.customer.create({
        data: {
          name: `Customer ${String(index + 1).padStart(2, "0")}`,
          phone: `900000${String(index + 1000).slice(-4)}`,
          email: `customer${index + 1}@example.com`,
          checkInAt: new Date(now - index * 86_400_000 - 300_000),
          checkOutAt,
        },
      });
      if (completed) {
        await tx.feedbackSubmission.create({
          data: {
            customerId: customer.id,
            answers: {
              create: questions.map((question, questionIndex) => {
                if (question.type === "RATING")
                  return { questionId: question.id, rating: (index % 5) + 1 };
                if (question.type === "TEXT")
                  return {
                    questionId: question.id,
                    text: "Thank you for your feedback.",
                  };
                return {
                  questionId: question.id,
                  selectedOptionId:
                    question.options[
                      (index + questionIndex) % question.options.length
                    ].id,
                };
              }),
            },
          },
        });
      }
    }
  }, { maxWait: 15_000, timeout: 180_000 });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
