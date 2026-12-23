// One shared SQL Server connection pool for the whole app.
import sql from 'mssql';
import 'dotenv/config';

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME || 'VendorIQ',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    instanceName: process.env.DB_INSTANCE || undefined, // e.g. SQLEXPRESS locally; empty on Azure
    encrypt: process.env.DB_ENCRYPT === 'true',          // true on Azure SQL
    trustServerCertificate: process.env.DB_ENCRYPT !== 'true'
  },
  connectionTimeout: 30000,
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 }
};

// Without a listener, Node treats a dropped idle connection as a fatal error.
sql.on('error', err => console.error('Database connection error:', err.message));

// Azure SQL serverless pauses when idle and refuses connections while it resumes, which takes a minute or two.
// It can pause long after this app first connected, so getPool() checks again after any quiet spell.
const WAKE_LIMIT_MS = 150_000; // stay under App Service's 230-second request limit
const RETRY_EVERY_MS = 5_000;
const RECHECK_AFTER_MS = 60_000;

// Other errors, such as a wrong password, still fail straight away.
const isWaking = err =>
  err.number === 40613 || err.code === 'ETIMEOUT' || err.name === 'TimeoutError' ||
  /not currently available/i.test(err.message || '');

async function openPool() {
  const pool = await sql.connect(config); // returns the existing pool if there is one
  await pool.request().query('SELECT 1'); // proves the database is awake, not just that a pool exists
  return pool;
}

async function waitForDatabase() {
  const deadline = Date.now() + WAKE_LIMIT_MS;
  for (;;) {
    try {
      return await openPool();
    } catch (err) {
      if (!isWaking(err)) throw err;
      if (Date.now() + RETRY_EVERY_MS > deadline) {
        throw Object.assign(new Error('The database is still waking up. Please try again in a minute.'), { status: 503, cause: err });
      }
      await new Promise(resolve => setTimeout(resolve, RETRY_EVERY_MS));
    }
  }
}

let current;       // the last pool that passed the check
let checkedAt = 0;
let pending;       // shared, so simultaneous requests wait on one check

export function getPool() {
  if (current && Date.now() - checkedAt < RECHECK_AFTER_MS) return Promise.resolve(current);
  pending ??= waitForDatabase()
    .then(pool => { current = pool; checkedAt = Date.now(); return pool; })
    .finally(() => { pending = undefined; });
  return pending;
}

export { sql };
