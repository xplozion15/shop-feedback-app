import argon2 from "argon2";
import jwt from "jsonwebtoken";

import { env } from "../../config/env.js";
import { prisma } from "../../../lib/prisma.js";

const employeeSelect = {
  id: true,
  name: true,
  email: true,
};

function signToken(employeeId) {
  return jwt.sign({ employeeId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

async function registerUser({ name, email, password }) {
  const existingEmployee = await prisma.employee.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingEmployee) {
    return null;
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  try {
    const employee = await prisma.employee.create({
      data: { name, email, passwordHash },
      select: employeeSelect,
    });

    return { employee, token: signToken(employee.id) };
  } catch (error) {
    if (error.code === "P2002") {
      return null;
    }

    throw error;
  }
}

async function loginUser({ email, password }) {
  const employee = await prisma.employee.findUnique({
    where: { email },
  });

  if (!employee || !(await argon2.verify(employee.passwordHash, password))) {
    return null;
  }

  return {
    employee: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
    },
    token: signToken(employee.id),
  };
}

async function getEmployeeById(employeeId) {
  return prisma.employee.findUnique({
    where: { id: employeeId },
    select: employeeSelect,
  });
}

export { getEmployeeById, loginUser, registerUser };
