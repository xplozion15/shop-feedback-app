import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.answer.deleteMany();
    await tx.feedbackSubmission.deleteMany();
    await tx.customer.deleteMany();
    await tx.questionOption.deleteMany();
    await tx.question.deleteMany();
    const mcqs = [
      ["How satisfied are you with our service?", ["Very satisfied", "Satisfied", "Neutral", "Dissatisfied"]],
      ["How would you rate our staff friendliness?", ["Excellent", "Good", "Average", "Poor"]],
      ["How would you rate our store cleanliness?", ["Excellent", "Good", "Average", "Poor"]],
      ["How would you rate our product selection?", ["Excellent", "Good", "Average", "Poor", "Very poor"]],
      ["How likely are you to recommend us?", ["Very likely", "Likely", "Not sure", "Unlikely", "Very unlikely"]],
    ];
    for (const [index, [text, options]] of mcqs.entries()) {
      await tx.question.create({ data: { text, type: "MCQ", order: index + 1, options: { create: options.map((option, optionIndex) => ({ text: option, order: optionIndex + 1 })) } } });
    }
    await tx.question.create({ data: { text: "How was your overall rating?", type: "RATING", order: 6 } });
  });
}

main().then(() => prisma.$disconnect()).catch(async (error) => { console.error(error); await prisma.$disconnect(); process.exit(1); });
