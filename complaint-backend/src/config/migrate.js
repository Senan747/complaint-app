require("dotenv").config();
const { pool } = require("./database");
const logger = require("./logger");

const createTables = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // ENUMS
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE complaint_status AS ENUM ('Open', 'In Progress', 'Completed');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE complaint_priority AS ENUM ('Low', 'Medium', 'High');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    // AGENTS (admin users)
    await client.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id          SERIAL        PRIMARY KEY,
        agent_code  VARCHAR(50)   NOT NULL UNIQUE,
        full_name   VARCHAR(150)  NOT NULL,
        email       VARCHAR(255)  NOT NULL UNIQUE,
        password    VARCHAR(255)  NOT NULL,
        is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
        created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
      );
    `);

    // COMPLAINTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id                  SERIAL              PRIMARY KEY,
        title               VARCHAR(255)        NOT NULL,
        full_name           VARCHAR(150)        NOT NULL,
        email               VARCHAR(255)        NOT NULL,
        phone               VARCHAR(30),
        address             TEXT,
        rating              SMALLINT            CHECK (rating BETWEEN 1 AND 5),
        status              complaint_status    NOT NULL DEFAULT 'Open',
        priority            complaint_priority  NOT NULL DEFAULT 'Low',
        resolution_feedback TEXT,
        in_progress_agent_id INT               REFERENCES agents(id) ON DELETE SET NULL,
        auto_reply_sent     BOOLEAN             NOT NULL DEFAULT FALSE,
        submitted_at        TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
        updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
      );
    `);

    // index for email look-ups (My Complaints dashboard)
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_complaints_email
        ON complaints (email);
    `);

    // index for status-based queries (cron job)
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_complaints_status_submitted
        ON complaints (status, submitted_at);
    `);

    // COMPLAINT REPLIES (thread)
    await client.query(`
      CREATE TABLE IF NOT EXISTS complaint_replies (
        id            SERIAL        PRIMARY KEY,
        complaint_id  INT           NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        agent_id      INT           REFERENCES agents(id) ON DELETE SET NULL,
        is_auto       BOOLEAN       NOT NULL DEFAULT FALSE,
        message       TEXT          NOT NULL,
        created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_replies_complaint
        ON complaint_replies (complaint_id);
    `);

    // STATUS CHANGE LOG
    await client.query(`
      CREATE TABLE IF NOT EXISTS status_change_log (
        id            SERIAL              PRIMARY KEY,
        complaint_id  INT                 NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        agent_id      INT                 REFERENCES agents(id) ON DELETE SET NULL,
        from_status   complaint_status,
        to_status     complaint_status    NOT NULL,
        changed_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_log_complaint
        ON status_change_log (complaint_id);
    `);

    // updated_at TRIGGER FUNCTION
    await client.query(`
      CREATE OR REPLACE FUNCTION set_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    for (const table of ["agents", "complaints"]) {
      await client.query(`
        DROP TRIGGER IF EXISTS trg_${table}_updated_at ON ${table};
        CREATE TRIGGER trg_${table}_updated_at
          BEFORE UPDATE ON ${table}
          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      `);
    }

    await client.query("COMMIT");
    logger.info("All tables created");
  } catch (err) {
    await client.query("ROLLBACK");
    logger.error("Migration failed — rolled back", err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

createTables().catch(() => process.exit(1));
