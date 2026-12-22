import { prisma } from "../../../lib/prisma.js";

const customerSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  checkInAt: true,
  checkOutAt: true,
  createdAt: true,
  updatedAt: true,
};

async function createOrFindCustomer(data) {
  const existingCustomer = await prisma.customer.findUnique({
    where: { phone: data.phone },
    select: customerSelect,
  });

  if (existingCustomer) {
    return { customer: existingCustomer, created: false };
  }

  try {
    const customer = await prisma.customer.create({
      data,
      select: customerSelect,
    });

    return { customer, created: true };
  } catch (error) {
    if (error.code === "P2002") {
      const customer = await prisma.customer.findUnique({
        where: { phone: data.phone },
        select: customerSelect,
      });

      return { customer, created: false };
    }

    throw error;
  }
}

async function findCustomerByPhone(phone) {
  return prisma.customer.findUnique({
    where: { phone },
    select: customerSelect,
  });
}

export { createOrFindCustomer, findCustomerByPhone };
