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
    name: "Employee One",
    email: "employee@example.com",
    password: "password1",
  });

  return response.body.token;
}

async function createForm() {
  const serviceQuestion = await prisma.question.create({
    data: {
      text: "How was our service?",
      type: "MCQ",
      order: 1,
      options: {
        create: [
          { text: "Good", order: 1 },
          { text: "Bad", order: 2 },
        ],
      },
    },
    include: { options: { orderBy: { order: "asc" } } },
  });

  const ratingQuestion = await prisma.question.create({
    data: {
      text: "Rate your experience",
      type: "RATING",
      order: 2,
    },
  });

  const textQuestion = await prisma.question.create({
    data: {
      text: "Anything else?",
      type: "TEXT",
      order: 3,
    },
  });

  const otherQuestion = await prisma.question.create({
    data: {
      text: "Would you return?",
      type: "MCQ",
      order: 4,
      options: { create: [{ text: "Yes", order: 1 }] },
    },
    include: { options: true },
  });

  return { serviceQuestion, ratingQuestion, textQuestion, otherQuestion };
}

async function createCustomer(token, phone = "9876543210") {
  return request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "Customer One", phone, email: "customer@example.com" });
}

describe("customers and feedback form", () => {
  beforeEach(clearDatabase);

  afterAll(async () => {
    await clearDatabase();
    await prisma.$disconnect();
  });

  it("creates a checked-in customer and returns an existing customer for the same phone", async () => {
    const token = await authenticate();
    const created = await createCustomer(token);
    const existing = await createCustomer(token);

    expect(created.status).toBe(201);
    expect(created.body.customer).toMatchObject({
      id: expect.any(String),
      name: "Customer One",
      phone: "9876543210",
      email: "customer@example.com",
      checkInAt: expect.any(String),
      checkOutAt: null,
    });
    expect(existing.status).toBe(200);
    expect(existing.body.customer.id).toBe(created.body.customer.id);
  });

  it("searches an existing customer by phone and rejects invalid customer requests", async () => {
    const token = await authenticate();
    const created = await createCustomer(token);
    const found = await request(app)
      .get("/api/customers?phone=9876543210")
      .set("Authorization", `Bearer ${token}`);
    const invalid = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "", phone: "", email: "not-an-email" });
    const missing = await request(app)
      .get("/api/customers?phone=9000000000")
      .set("Authorization", `Bearer ${token}`);

    expect(found.status).toBe(200);
    expect(found.body.customer.id).toBe(created.body.customer.id);
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ message: "Invalid request" });
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: "Customer not found" });
  });

  it("requires authentication for customer and feedback operations", async () => {
    const createCustomer = await request(app).post("/api/customers").send({
      name: "Customer One",
      phone: "9876543210",
      email: "customer@example.com",
    });
    const searchCustomer = await request(app).get("/api/customers?phone=9876543210");
    const questions = await request(app).get("/api/questions");
    const submission = await request(app).post("/api/feedback-submissions").send({});

    for (const response of [createCustomer, searchCustomer, questions, submission]) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized" });
    }
  });

  it("returns fixed questions with their MCQ options in display order", async () => {
    const token = await authenticate();
    await createForm();

    const response = await request(app)
      .get("/api/questions")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.questions.map((question) => question.order)).toEqual([1, 2, 3, 4]);
    expect(response.body.questions[0]).toMatchObject({
      type: "MCQ",
      options: [
        { text: "Good", order: 1 },
        { text: "Bad", order: 2 },
      ],
    });
  });

  it("submits every question answer atomically and checks the customer out", async () => {
    const token = await authenticate();
    const form = await createForm();
    const customer = await createCustomer(token);

    const response = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [
          {
            questionId: form.serviceQuestion.id,
            selectedOptionId: form.serviceQuestion.options[0].id,
          },
          { questionId: form.ratingQuestion.id, rating: 5 },
          { questionId: form.textQuestion.id, text: "Great service" },
          { questionId: form.otherQuestion.id, selectedOptionId: form.otherQuestion.options[0].id },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.submission).toMatchObject({
      id: expect.any(String),
      customerId: customer.body.customer.id,
    });

    const [savedSubmission, checkedOutCustomer] = await Promise.all([
      prisma.feedbackSubmission.findUnique({
        where: { customerId: customer.body.customer.id },
        include: { answers: true },
      }),
      prisma.customer.findUnique({ where: { id: customer.body.customer.id } }),
    ]);

    expect(savedSubmission.answers).toHaveLength(4);
    expect(checkedOutCustomer.checkOutAt).not.toBeNull();
  });

  it("rejects incomplete answers, invalid ratings, blank text, and options from another question", async () => {
    const token = await authenticate();
    const form = await createForm();
    const customer = await createCustomer(token);

    const missingRequired = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [{ questionId: form.ratingQuestion.id, rating: 5 }],
      });
    const invalidRating = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [
          { questionId: form.serviceQuestion.id, selectedOptionId: form.serviceQuestion.options[0].id },
          { questionId: form.ratingQuestion.id, rating: 6 },
        ],
      });
    const mismatchedOption = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [
          { questionId: form.serviceQuestion.id, selectedOptionId: form.otherQuestion.options[0].id },
          { questionId: form.ratingQuestion.id, rating: 5 },
        ],
      });
    const blankText = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [
          { questionId: form.serviceQuestion.id, selectedOptionId: form.serviceQuestion.options[0].id },
          { questionId: form.ratingQuestion.id, rating: 5 },
          { questionId: form.textQuestion.id, text: "   " },
          { questionId: form.otherQuestion.id, selectedOptionId: form.otherQuestion.options[0].id },
        ],
      });

    for (const response of [missingRequired, invalidRating, mismatchedOption, blankText]) {
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid request" });
    }

    const unchangedCustomer = await prisma.customer.findUnique({ where: { id: customer.body.customer.id } });
    expect(unchangedCustomer.checkOutAt).toBeNull();
  });

  it("rejects duplicate questions and answers with multiple value types", async () => {
    const token = await authenticate();
    const form = await createForm();
    const customer = await createCustomer(token);
    const duplicateQuestion = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [
          { questionId: form.serviceQuestion.id, selectedOptionId: form.serviceQuestion.options[0].id },
          { questionId: form.serviceQuestion.id, selectedOptionId: form.serviceQuestion.options[1].id },
        ],
      });
    const multipleValues = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerId: customer.body.customer.id,
        answers: [{ questionId: form.ratingQuestion.id, rating: 5, text: "Great" }],
      });

    for (const response of [duplicateQuestion, multipleValues]) {
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid request" });
    }
  });

  it("returns 409 when feedback has already been submitted for a customer", async () => {
    const token = await authenticate();
    const form = await createForm();
    const customer = await createCustomer(token);
    const payload = {
      customerId: customer.body.customer.id,
      answers: [
        { questionId: form.serviceQuestion.id, selectedOptionId: form.serviceQuestion.options[0].id },
        { questionId: form.ratingQuestion.id, rating: 5 },
        { questionId: form.textQuestion.id, text: "Great service" },
        { questionId: form.otherQuestion.id, selectedOptionId: form.otherQuestion.options[0].id },
      ],
    };

    const first = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);
    const duplicate = await request(app)
      .post("/api/feedback-submissions")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ message: "Feedback already submitted" });
  });
});
