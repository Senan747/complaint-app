const { PrismaClient } = require("@prisma/client");
const logger = require("./logger");

// Route Prisma logs through Winston
const prisma = new PrismaClient({
  log: [
    { emit: "event", level: "query" },
    { emit: "event", level: "error" },
    { emit: "event", level: "warn" },
  ],
});

// Log SQL queries only in development
if (process.env.NODE_ENV === "development") {
  prisma.$on("query", (e) => {
    logger.debug(`Prisma query (${e.duration}ms): ${e.query}`);
  });
}

prisma.$on("error", (e) => {
  logger.error(`Prisma error: ${e.message}`);
});

prisma.$on("warn", (e) => {
  logger.warn(`Prisma warn: ${e.message}`);
});

const testConnection = async () => {
  // Fail fast if the database connection is invalid
  await prisma.$connect();

  logger.info("PostgreSQL connected via Prisma");
};

module.exports = { prisma, testConnection };
