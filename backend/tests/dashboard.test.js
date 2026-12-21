import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "../lib/prisma.js";
import { app } from "../src/app.js";

async function clearDatabase() {
  await prisma.answer.deleteMany();
  await prisma.feedbackSubmission.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.employee.deleteMany();
}

async function authenticate() {
  const response = await request(app).post("/api/auth/register").send({
    name: "Dashboard Employee",
    email: "dashboard@example.com",
    password: "password1",
  });

  return response.body.token;
}

async function createRatedCustomer({ name, phone, rating, submittedAt }) {
  const customer = await prisma.customer.create({
    data: {
      name,
      phone,
      email: `${phone}@example.com`,
      checkInAt: new Date(submittedAt.getTime() - 60_000),
      checkOutAt: submittedAt,
    },
  });

  await prisma.feedbackSubmission.create({
    data: {
      customerId: customer.id,
      submittedAt,
      answers: {
        create: {
          questionId: ratingQuestionId,
          rating,
        },
      },
    },
  });

  return customer;
}

let ratingQuestionId;

describe("dashboard", () => {
  beforeEach(async () => {
    await clearDatabase();

    const ratingQuestion = await prisma.question.create({
      data: {
        text: "Rate your experience",
        type: "RATING",
        order: 1,
        required: true,
      },
    });

    ratingQuestionId = ratingQuestion.id;
  });

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it("returns total, completed, uncompleted, average, and each star count", async () => {
    const token = await authenticate();
    await createRatedCustomer({
      name: "Five Star",
      phone: "9000000001",
      rating: 5,
      submittedAt: new Date("2026-01-03T10:00:00.000Z"),
    });
    await createRatedCustomer({
      name: "Four Star",
      phone: "9000000002",
      rating: 4,
      submittedAt: new Date("2026-01-02T10:00:00.000Z"),
    });
    await createRatedCustomer({
      name: "Five Star Again",
      phone: "9000000003",
      rating: 5,
      submittedAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    await prisma.customer.create({
      data: {
        name: "Not Submitted",
        phone: "9000000004",
        email: "not-submitted@example.com",
      },
    });

    const response = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      totalCustomers: 4,
      completedFeedback: 3,
      notCompletedFeedback: 1,
      ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 },
    });
    expect(response.body.averageRating).toBeCloseTo(14 / 3, 5);
  });

  it("filters customers by star rating and includes lifecycle timestamps", async () => {
    const token = await authenticate();
    await createRatedCustomer({
      name: "Older Five Star",
      phone: "9000000001",
      rating: 5,
      submittedAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    await createRatedCustomer({
      name: "Newer Five Star",
      phone: "9000000002",
      rating: 5,
      submittedAt: new Date("2026-01-03T10:00:00.000Z"),
    });
    await createRatedCustomer({
      name: "Four Star",
      phone: "9000000003",
      rating: 4,
      submittedAt: new Date("2026-01-02T10:00:00.000Z"),
    });

    const response = await request(app)
      .get("/api/dashboard/customers?rating=5&sort=newest&page=1&limit=1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    expect(response.body.customers).toEqual([
      expect.objectContaining({
        name: "Newer Five Star",
        rating: 5,
        checkInAt: expect.any(String),
        checkOutAt: expect.any(String),
        submittedAt: "2026-01-03T10:00:00.000Z",
      }),
    ]);
  });

  it("sorts rated customers from oldest submission first", async () => {
    const token = await authenticate();
    await createRatedCustomer({
      name: "Older Five Star",
      phone: "9000000001",
      rating: 5,
      submittedAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    await createRatedCustomer({
      name: "Newer Five Star",
      phone: "9000000002",
      rating: 5,
      submittedAt: new Date("2026-01-03T10:00:00.000Z"),
    });

    const response = await request(app)
      .get("/api/dashboard/customers?rating=5&sort=oldest")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.customers.map((customer) => customer.name)).toEqual([
      "Older Five Star",
      "Newer Five Star",
    ]);
  });

  it("rejects invalid dashboard filters and requires authentication", async () => {
    const token = await authenticate();
    const unauthenticated = await request(app).get("/api/dashboard/summary");
    const invalidRating = await request(app)
      .get("/api/dashboard/customers?rating=6")
      .set("Authorization", `Bearer ${token}`);
    const invalidSort = await request(app)
      .get("/api/dashboard/customers?rating=5&sort=random")
      .set("Authorization", `Bearer ${token}`);
    const invalidPage = await request(app)
      .get("/api/dashboard/customers?rating=5&page=0")
      .set("Authorization", `Bearer ${token}`);

    expect(unauthenticated.status).toBe(401);

    for (const response of [invalidRating, invalidSort, invalidPage]) {
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid request" });
    }
  });
});
