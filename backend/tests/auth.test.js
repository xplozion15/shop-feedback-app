import argon2 from "argon2";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { app } from "../src/app.js";
import { prisma } from "../lib/prisma.js";

const validRegistration = {
  name: "John Doe",
  email: "john@example.com",
  password: "password1",
};

async function createEmployee({
  name = "John Doe",
  email = "john@example.com",
  password = "password1",
} = {}) {
  return prisma.employee.create({
    data: {
      name,
      email,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
    },
  });
}

describe("authentication", () => {
  beforeEach(async () => {
    await prisma.employee.deleteMany();
  });

  afterEach(async () => {
    await prisma.employee.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/auth/register", () => {
    it("registers an employee, returns a JWT, and never exposes the password hash", async () => {
      const response = await request(app).post("/api/auth/register").send(validRegistration);

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.employee).toEqual({
        id: expect.any(String),
        name: "John Doe",
        email: "john@example.com",
      });
      expect(response.body.employee.passwordHash).toBeUndefined();

      const employee = await prisma.employee.findUnique({
        where: { email: "john@example.com" },
      });

      expect(employee.passwordHash).not.toBe(validRegistration.password);
      await expect(argon2.verify(employee.passwordHash, validRegistration.password)).resolves.toBe(true);
    });

    it("normalizes email before storing it", async () => {
      const response = await request(app).post("/api/auth/register").send({
        ...validRegistration,
        email: "  JOHN@EXAMPLE.COM  ",
      });

      expect(response.status).toBe(201);
      expect(response.body.employee.email).toBe("john@example.com");
    });

    it("returns 409 when the email is already registered", async () => {
      await createEmployee();

      const response = await request(app).post("/api/auth/register").send(validRegistration);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ message: "Email already registered" });
    });

    it("returns 400 for an invalid registration payload", async () => {
      const response = await request(app).post("/api/auth/register").send({
        name: " ",
        email: "not-an-email",
        password: "1234567",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid request" });
    });
  });

  describe("POST /api/auth/login", () => {
    it("logs in an employee and returns a JWT without passwordHash", async () => {
      const employee = await createEmployee();

      const response = await request(app).post("/api/auth/login").send({
        email: employee.email,
        password: "password1",
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.employee).toEqual({
        id: employee.id,
        name: employee.name,
        email: employee.email,
      });
      expect(response.body.employee.passwordHash).toBeUndefined();
    });

    it("returns a token that authenticates the employee", async () => {
      const employee = await createEmployee();
      const login = await request(app).post("/api/auth/login").send({
        email: employee.email,
        password: "password1",
      });
      const profile = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${login.body.token}`);

      expect(login.status).toBe(200);
      expect(profile.status).toBe(200);
      expect(profile.body.employee).toMatchObject({ id: employee.id, email: employee.email });
    });

    it("returns the same generic 401 response for an incorrect password or unknown email", async () => {
      await createEmployee();

      const incorrectPassword = await request(app).post("/api/auth/login").send({
        email: "john@example.com",
        password: "incorrect1",
      });
      const unknownEmail = await request(app).post("/api/auth/login").send({
        email: "missing@example.com",
        password: "password1",
      });

      expect(incorrectPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(incorrectPassword.body).toEqual({ message: "Invalid email or password" });
      expect(unknownEmail.body).toEqual({ message: "Invalid email or password" });
    });

    it("returns 400 for an invalid login payload", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "not-an-email",
        password: "",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid request" });
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the authenticated employee without passwordHash", async () => {
      const employee = await createEmployee();
      const token = jwt.sign({ employeeId: employee.id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN,
      });

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        employee: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
        },
      });
      expect(response.body.employee.passwordHash).toBeUndefined();
    });

    it.each([
      [undefined],
      ["Token not-a-bearer-token"],
      ["Bearer invalid-token"],
      ["Bearer expired-token"],
    ])("returns 401 for missing, malformed, invalid, or expired tokens", async (authorization) => {
      const employee = await createEmployee();
      const expiredToken = jwt.sign({ employeeId: employee.id }, process.env.JWT_SECRET, {
        expiresIn: "-1s",
      });
      const header = authorization === "Bearer expired-token" ? `Bearer ${expiredToken}` : authorization;
      const requestBuilder = request(app).get("/api/auth/me");

      if (header) {
        requestBuilder.set("Authorization", header);
      }

      const response = await requestBuilder;

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized" });
    });

    it("returns 401 when a valid token references a deleted employee", async () => {
      const token = jwt.sign({ employeeId: "09ee8d05-e424-4f6c-8f6a-fabd973f25d0" }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN,
      });

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Unauthorized" });
    });
  });
});
