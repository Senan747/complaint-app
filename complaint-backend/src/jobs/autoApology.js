const cron = require("node-cron");
const { prisma } = require("../config/database");
const logger = require("../config/logger");

const APOLOGY_MESSAGE =
  "We sincerely apologize for the delay in addressing your complaint. " +
  "Our team has been notified and will respond as soon as possible. " +
  "Thank you for your patience.";

const runAutoApologyJob = async () => {
  logger.info("[cron] Auto-apology job started");

  // Auto-reply to open complaints older than 24 hours.
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  try {
    const stale = await prisma.complaint.findMany({
      where: {
        status: "Open",
        autoReplySent: false,
        deletedAt: null,
        submittedAt: { lt: cutoff },
      },
      select: { id: true, email: true, title: true },
    });

    if (stale.length === 0) {
      logger.info("[cron] No stale complaints — job complete");
      return;
    }

    logger.info(`[cron] Found ${stale.length} stale complaint(s)`);

    let processed = 0;
    let errors = 0;

    for (const complaint of stale) {
      try {
        // Prevent duplicate replies if the process fails mid-operation.
        await prisma.$transaction([
          prisma.complaintReply.create({
            data: {
              complaintId: complaint.id,
              isAuto: true,
              message: APOLOGY_MESSAGE,
            },
          }),
          prisma.complaint.update({
            where: { id: complaint.id },
            data: { autoReplySent: true },
          }),
        ]);

        logger.info(`[cron] Auto-apology sent for complaint #${complaint.id}`);

        processed++;
      } catch (err) {
        logger.error(
          `[cron] Failed for complaint #${complaint.id}: ${err.message}`,
        );

        errors++;
      }
    }

    logger.info(`[cron] Done — processed: ${processed}, errors: ${errors}`);
  } catch (err) {
    logger.error(`[cron] Unexpected error: ${err.message}`);
  }
};

const registerJobs = () => {
  // Run hourly by default; override via environment variable
  const schedule = process.env.CRON_AUTO_REPLY_SCHEDULE || "0 * * * *";

  cron.schedule(schedule, runAutoApologyJob, {
    scheduled: true,
    timezone: "UTC",
  });

  logger.info(`[cron] Auto-apology job registered — schedule: "${schedule}"`);
};

module.exports = { registerJobs, runAutoApologyJob };
