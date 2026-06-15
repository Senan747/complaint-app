require("dotenv").config();
const bcrypt = require("bcryptjs");
const { prisma } = require("./database");
const logger = require("./logger");

const seed = async () => {
  try {
    const agents = [
      {
        agentCode: "AGT-001",
        fullName: "System Admin",
        email: process.env.SEED_ADMIN_EMAIL,
        password: await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12),
        isAdmin: true,
      },
      {
        agentCode: "AGT-002",
        fullName: "Sanan Mammadov",
        email: process.env.SEED_AGENT_EMAIL,
        password: await bcrypt.hash(process.env.SEED_AGENT_PASSWORD, 12),
      },
    ];

    for (const { password, ...agent } of agents) {
      // Make seeding safe to run multiple times
      await prisma.agent.upsert({
        where: { email: agent.email },

        // Preserve manually updated passwords
        update: { isAdmin: agent.isAdmin ?? false },

        create: { ...agent, password },
      });
    }

    logger.info("Seed completed");

    // Show generated login credentials
    logger.info(
      `${process.env.SEED_ADMIN_EMAIL} / ${process.env.SEED_ADMIN_PASSWORD}`,
    );

    logger.info(
      `${process.env.SEED_AGENT_EMAIL} / ${process.env.SEED_AGENT_PASSWORD}`,
    );
  } catch (err) {
    logger.error("Seed failed", err);
    throw err;
  } finally {
    // Close the database connection before exit
    await prisma.$disconnect();
  }
};

seed().catch(() => process.exit(1));
