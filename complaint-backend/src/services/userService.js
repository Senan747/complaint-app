const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { prisma } = require("../config/database");
const logger = require("../config/logger");
const AppError = require("../errors/AppError");

// 12 rounds is the recommended balance between security and hashing time (~250ms on modern hardware)
const SALT_ROUNDS = 12;

const makeToken = (user) =>
  jwt.sign(
    { sub: user.id, type: "user" }, // type field separates user tokens from agent tokens
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" },
  );

const register = async (fullName, email, password, phone) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError("Email already registered", 409);

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { fullName, email, password: hashed, phone: phone || null },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      createdAt: true,
    },
  });

  logger.info(`User registered: ${email}`);
  // return token right away so the frontend can skip a separate login step
  return { token: makeToken(user), user };
};

const login = async (email, password) => {
  const user = await prisma.user.findUnique({ where: { email } });
  // single error message for both cases — don't reveal whether the email exists
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError("Invalid credentials", 401);
  }

  logger.info(`User login: ${email}`);
  return {
    token: makeToken(user),
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
    },
  };
};

module.exports = { register, login };
