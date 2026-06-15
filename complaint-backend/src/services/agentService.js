const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { prisma } = require("../config/database");
const logger = require("../config/logger");
const AppError = require("../errors/AppError");

const login = async (email, password) => {
  const agent = await prisma.agent.findUnique({
    where: { email },
  });

  // Don't reveal whether the email exists
  if (!agent || !(await bcrypt.compare(password, agent.password))) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!agent.isActive) {
    throw new AppError("Account is inactive", 403);
  }

  // Include admin status in the JWT
  const token = jwt.sign(
    {
      sub: agent.id,
      agentCode: agent.agentCode,
      isAdmin: agent.isAdmin,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    },
  );

  logger.info(`Agent login: ${agent.agentCode} (${agent.email})`);

  return {
    token,
    agent: {
      id: agent.id,
      agentCode: agent.agentCode,
      fullName: agent.fullName,
      email: agent.email,
    },
  };
};

const listAll = async () => {
  return prisma.agent.findMany({
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      agentCode: true,
      fullName: true,
      email: true,
      isActive: true,
      isAdmin: true,
      createdAt: true,
    },
  });
};

const create = async ({
  agentCode,
  fullName,
  email,
  password,
  isAdmin = false,
}) => {
  // Ensure email and agent code are unique
  const exists = await prisma.agent.findFirst({
    where: {
      OR: [{ email }, { agentCode }],
    },
  });

  if (exists) {
    throw new AppError("Email or agent code already in use", 409);
  }

  // Use a stronger hash for agent accounts
  const hashed = await bcrypt.hash(password, 12);

  return prisma.agent.create({
    data: {
      agentCode,
      fullName,
      email,
      password: hashed,
      isAdmin,
    },
    select: {
      id: true,
      agentCode: true,
      fullName: true,
      email: true,
      isActive: true,
      isAdmin: true,
      createdAt: true,
    },
  });
};

const update = async (id, { fullName, email, isActive, isAdmin }) => {
  const agent = await prisma.agent.findUnique({
    where: { id },
  });

  if (!agent) {
    throw new AppError("Agent not found", 404);
  }

  // Update only provided fields
  return prisma.agent.update({
    where: { id },
    data: {
      ...(fullName !== undefined && { fullName }),
      ...(email !== undefined && { email }),
      ...(isActive !== undefined && { isActive }),
      ...(isAdmin !== undefined && { isAdmin }),
    },
    select: {
      id: true,
      agentCode: true,
      fullName: true,
      email: true,
      isActive: true,
      isAdmin: true,
      createdAt: true,
    },
  });
};

const remove = async (id) => {
  const agent = await prisma.agent.findUnique({
    where: { id },
  });

  if (!agent) {
    throw new AppError("Agent not found", 404);
  }

  // Agents are permanently deleted
  await prisma.agent.delete({
    where: { id },
  });
};

module.exports = {
  login,
  listAll,
  create,
  update,
  remove,
};
