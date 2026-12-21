import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await prisma.question.upsert({
    where: { order: 1 },
    update: {},
    create: {
      text: "How satisfied are you with our service?",
      type: "MCQ",
      order: 1,
      options: {
        create: [
          { text: "Very satisfied", order: 1 },
          { text: "Satisfied", order: 2 },
          { text: "Neutral", order: 3 },
          { text: "Dissatisfied", order: 4 },
        ],
      },
    },
  });

  await prisma.question.upsert({
    where: { order: 2 },
    update: {},
    create: {
      text: "How would you rate your overall experience?",
      type: "RATING",
      order: 2,
    },
  });

  await prisma.question.upsert({
    where: { order: 3 },
    update: {},
    create: {
      text: "What can we improve?",
      type: "TEXT",
      order: 3,
      required: false,
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
