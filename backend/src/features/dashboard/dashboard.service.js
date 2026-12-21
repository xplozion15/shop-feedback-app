import { prisma } from "../../../lib/prisma.js";

const ratingAnswerFilter = {
  question: { is: { type: "RATING" } },
  rating: { not: null },
};

export async function getDashboardSummary() {
  const [totalCustomers, completedFeedback, ratingAggregate, ratingGroups] = await prisma.$transaction([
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

export async function getRatedCustomers({ rating, sort, page, limit }) {
  const answerFilter = {
    question: { is: { type: "RATING" } },
    rating,
  };
  const where = { answers: { some: answerFilter } };
  const orderDirection = sort === "newest" ? "desc" : "asc";

  const [total, submissions] = await prisma.$transaction([
    prisma.feedbackSubmission.count({ where }),
    prisma.feedbackSubmission.findMany({
      where,
      select: {
        submittedAt: true,
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            checkInAt: true,
            checkOutAt: true,
          },
        },
        answers: {
          where: answerFilter,
          select: { rating: true },
        },
      },
      orderBy: { submittedAt: orderDirection },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    customers: submissions.map((submission) => ({
      ...submission.customer,
      rating: submission.answers[0].rating,
      submittedAt: submission.submittedAt,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
