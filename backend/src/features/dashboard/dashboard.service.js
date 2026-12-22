import { prisma } from "../../../lib/prisma.js";

const ratingAnswerFilter = {
  question: { is: { type: "RATING" } },
  rating: { not: null },
};

async function getDashboardSummary() {
  const [totalCustomers, completedFeedback, ratingAggregate, ratingGroups] =
    await prisma.$transaction([
      prisma.customer.count(),
      prisma.feedbackSubmission.count(),
      prisma.answer.aggregate({
        where: ratingAnswerFilter,
        _avg: { rating: true },
      }),
      prisma.answer.groupBy({
        by: ["rating"],
        where: ratingAnswerFilter,
        _count: { _all: true },
      }),
    ]);

  const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const group of ratingGroups) {
    if (group.rating !== null) {
      ratingCounts[group.rating] = group._count._all;
    }
  }

  return {
    totalCustomers,
    completedFeedback,
    notCompletedFeedback: totalCustomers - completedFeedback,
    averageRating: ratingAggregate._avg.rating,
    ratingCounts,
  };
}

async function getRatedCustomers({ rating, status, sort, page, limit }) {
  const answerFilter = {
    question: { is: { type: "RATING" } },
    ...(rating ? { rating } : {}),
  };
  const where = {
    ...(status === "submitted"
      ? { checkOutAt: { not: null } }
      : status === "pending"
        ? { checkOutAt: null }
        : {}),
    ...(rating
      ? { submission: { is: { answers: { some: answerFilter } } } }
      : {}),
  };
  const orderDirection = sort === "newest" ? "desc" : "asc";

  const [total, customers] = await prisma.$transaction([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        checkInAt: true,
        checkOutAt: true,
        submission: {
          select: {
            answers: {
              where: { question: { is: { type: "RATING" } } },
              select: { rating: true },
            },
          },
        },
      },
      orderBy: { checkOutAt: { sort: orderDirection, nulls: "last" } },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    customers: customers.map((customer) => ({
      ...customer,
      rating: customer.submission?.answers[0]?.rating ?? null,
      submission: undefined,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export { getDashboardSummary, getRatedCustomers };
