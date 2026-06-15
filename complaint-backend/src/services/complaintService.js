const { prisma } = require("../config/database");
const logger = require("../config/logger");
const AppError = require("../errors/AppError");

const VALID_STATUSES = ["Open", "In_Progress", "Completed"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

// reused in several mutations — avoids repeating the same findFirst + 404 check
const ensureExists = async (id) => {
  const record = await prisma.complaint.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (!record) throw new AppError("Complaint not found", 404);
  return record;
};

const buildPagination = (page, limit) => {
  const p = Math.max(1, parseInt(page) || 1);
  // Double-clamped: min 1 to avoid empty takes, max 100 so nobody pulls the whole table
  const l = Math.min(100, Math.max(1, parseInt(limit) || 10));
  return { skip: (p - 1) * l, take: l, page: p };
};

const submit = async (
  { title, description, location, involvedPersons, incidentDate },
  user,
  files = [],
) => {
  // copy user fields onto the complaint so the record stays readable even if the user account is deleted later
  const complaint = await prisma.complaint.create({
    data: {
      title,
      description,
      location: location || null,
      involvedPersons: involvedPersons || null,
      incidentDate: incidentDate ? new Date(incidentDate) : null,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || null,
      ...(files.length > 0 && {
        media: {
          create: files.map((f) => ({
            filename: f.filename,
            originalName: f.originalname,
            mimeType: f.mimetype,
            size: f.size,
          })),
        },
      }),
    },
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      involvedPersons: true,
      incidentDate: true,
      status: true,
      priority: true,
      submittedAt: true,
      media: {
        select: {
          id: true,
          filename: true,
          originalName: true,
          mimeType: true,
          size: true,
        },
      },
    },
  });
  logger.info(
    `New complaint submitted — id: ${complaint.id}, email: ${user.email}, files: ${files.length}`,
  );
  return complaint;
};

const getMyComplaints = async (email, page, limit) => {
  const { skip, take, page: pg } = buildPagination(page, limit);
  // Run count and data fetch in a single transaction so the pagination total
  // reflects the exact same snapshot as the returned rows
  const [data, total] = await prisma.$transaction([
    prisma.complaint.findMany({
      where: { email, deletedAt: null },
      skip,
      take,
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        involvedPersons: true,
        incidentDate: true,
        status: true,
        priority: true,
        rating: true,
        resolutionFeedback: true,
        submittedAt: true,
        updatedAt: true,
        replies: {
          orderBy: { createdAt: "asc" },
          select: {
            message: true,
            isAuto: true,
            createdAt: true,
            agent: { select: { fullName: true } },
          },
        },
        media: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            mimeType: true,
            size: true,
          },
        },
      },
    }),
    prisma.complaint.count({ where: { email, deletedAt: null } }),
  ]);
  return {
    data,
    pagination: {
      page: pg,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
};

const getAll = async (
  { email, title, fullName, phone, status, priority },
  page,
  limit,
) => {
  const { skip, take, page: pg } = buildPagination(page, limit);
  const where = {
    deletedAt: null,
    // partial, case-insensitive match for text fields so agents don't need to type exact values
    ...(email && { email: { contains: email, mode: "insensitive" } }),
    ...(title && { title: { contains: title, mode: "insensitive" } }),
    ...(fullName && { fullName: { contains: fullName, mode: "insensitive" } }),
    ...(phone && { phone: { contains: phone } }),
    ...(status && { status }),
    ...(priority && { priority }),
  };
  const [data, total] = await prisma.$transaction([
    prisma.complaint.findMany({
      where,
      skip,
      take,
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        involvedPersons: true,
        incidentDate: true,
        fullName: true,
        email: true,
        phone: true,
        rating: true,
        status: true,
        priority: true,
        resolutionFeedback: true,
        autoReplySent: true,
        submittedAt: true,
        updatedAt: true,
        inProgressAgent: { select: { fullName: true, agentCode: true } },
        _count: { select: { replies: true } },
      },
    }),
    prisma.complaint.count({ where }),
  ]);
  return {
    data,
    pagination: {
      page: pg,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
};

const getById = async (id) => {
  const complaint = await prisma.complaint.findFirst({
    where: { id, deletedAt: null },
    include: {
      inProgressAgent: { select: { fullName: true, agentCode: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          agent: { select: { id: true, fullName: true, agentCode: true } },
        },
      },
      statusLog: {
        orderBy: { changedAt: "asc" },
        include: { agent: { select: { fullName: true, agentCode: true } } },
      },
      media: {
        select: {
          id: true,
          filename: true,
          originalName: true,
          mimeType: true,
          size: true,
        },
      },
    },
  });
  if (!complaint) throw new AppError("Complaint not found", 404);
  return complaint;
};

const rate = async (id, rating, user) => {
  // filter by email so a user can't rate someone else's complaint
  const complaint = await prisma.complaint.findFirst({
    where: { id, email: user.email, deletedAt: null },
    select: { id: true, rating: true },
  });
  if (!complaint) throw new AppError("Complaint not found", 404);
  if (complaint.rating !== null)
    throw new AppError("Complaint already rated", 409); // one rating per complaint, no updates

  return prisma.complaint.update({
    where: { id },
    data: { rating: parseInt(rating) },
    select: { id: true, rating: true },
  });
};

const updateStatus = async (id, status, agent) => {
  if (!VALID_STATUSES.includes(status)) {
    throw new AppError(
      `status must be one of: ${VALID_STATUSES.join(", ")}`,
      400,
    );
  }
  const current = await prisma.complaint.findFirst({
    where: { id, deletedAt: null },
    select: { status: true },
  });
  if (!current) throw new AppError("Complaint not found", 404);
  if (current.status === status)
    throw new AppError("Already in that status", 400);

  const [updated] = await prisma.$transaction([
    prisma.complaint.update({
      where: { id },
      data: {
        status,
        // track which agent moved it to In_Progress — required by spec, cleared on other transitions
        inProgressAgentId: status === "In_Progress" ? agent.id : null,
      },
    }),
    prisma.statusChangeLog.create({
      data: {
        complaintId: id,
        agentId: agent.id,
        fromStatus: current.status,
        toStatus: status,
      },
    }),
  ]);
  logger.info(
    `Complaint #${id} status: ${current.status} → ${status} (agent: ${agent.agentCode})`,
  );
  return updated;
};

const updatePriority = async (id, priority) => {
  if (!VALID_PRIORITIES.includes(priority)) {
    throw new AppError(
      `priority must be one of: ${VALID_PRIORITIES.join(", ")}`,
      400,
    );
  }
  await ensureExists(id);

  return prisma.complaint.update({
    where: { id },
    data: { priority },
    select: { id: true, priority: true },
  });
};

const updateFeedback = async (id, feedback) => {
  await ensureExists(id);

  return prisma.complaint.update({
    where: { id },
    data: { resolutionFeedback: feedback.trim() },
    select: { id: true, resolutionFeedback: true },
  });
};

const addReply = async (id, message, agent) => {
  await ensureExists(id);

  const reply = await prisma.complaintReply.create({
    data: { complaintId: id, agentId: agent.id, message: message.trim() },
    select: {
      id: true,
      complaintId: true,
      message: true,
      isAuto: true,
      createdAt: true,
    },
  });
  logger.info(`Reply added to complaint #${id} by agent ${agent.agentCode}`);
  return reply;
};

const getStats = async () => {
  const [byStatus, byPriority, ratingAgg, topTopics, completedLogs] =
    await prisma.$transaction([
      prisma.complaint.groupBy({
        by: ["status"],
        _count: true,
        where: { deletedAt: null },
      }),
      prisma.complaint.groupBy({
        by: ["priority"],
        _count: true,
        where: { deletedAt: null },
      }),
      prisma.complaint.aggregate({
        _avg: { rating: true },
        _count: { rating: true },
        where: { rating: { not: null }, deletedAt: null },
      }),
      // top 10 most common complaint topics
      prisma.complaint.groupBy({
        by: ["title"],
        _count: true,
        orderBy: { _count: { title: "desc" } },
        take: 10,
        where: { deletedAt: null },
      }),
      // need submittedAt to calculate how long each complaint took to resolve
      prisma.statusChangeLog.findMany({
        where: { toStatus: "Completed" },
        select: {
          changedAt: true,
          complaint: { select: { submittedAt: true } },
        },
      }),
    ]);

  // Guard against division by zero — avgResponseTimeHours stays null if nothing has been resolved yet,
  // which the frontend can display as "N/A" rather than 0.
  let avgResponseTimeHours = null;
  if (completedLogs.length > 0) {
    const total = completedLogs.reduce(
      (sum, log) =>
        sum + (log.changedAt - log.complaint.submittedAt) / (1000 * 60 * 60),
      0,
    );
    avgResponseTimeHours = parseFloat(
      (total / completedLogs.length).toFixed(2),
    );
  }

  return {
    byStatus: byStatus.map((r) => ({ status: r.status, count: r._count })),
    byPriority: byPriority.map((r) => ({
      priority: r.priority,
      count: r._count,
    })),
    rating: {
      avgRating: ratingAgg._avg.rating,
      ratedCount: ratingAgg._count.rating,
    },
    topTopics: topTopics.map((r) => ({ title: r.title, count: r._count })),
    responseTime: {
      avgHours: avgResponseTimeHours,
      resolvedCount: completedLogs.length,
    },
  };
};

const softDelete = async (id, agentCode) => {
  await ensureExists(id);

  // soft delete — keep the record for audit purposes, just hide it from all queries
  await prisma.complaint.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  logger.info(`Complaint #${id} soft-deleted by agent ${agentCode}`);
};

module.exports = {
  submit,
  getMyComplaints,
  getAll,
  getById,
  updateStatus,
  updatePriority,
  updateFeedback,
  addReply,
  getStats,
  softDelete,
  rate,
};
