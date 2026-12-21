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

let poolPromise;

// Azure SQL serverless pauses when idle and refuses connections while it resumes, so wait and try again.
// Other errors, such as a wrong password, still fail straight away.
const isWaking = err => err.code === 'ETIMEOUT' || /not currently available/i.test(err.message || '');

async function connect(attempt = 1) {
  try {
    return await sql.connect(config);
  } catch (err) {
    if (!isWaking(err) || attempt >= 6) throw err;
    await new Promise(resolve => setTimeout(resolve, 10_000));
    return connect(attempt + 1);
  }
}

export function getPool() {
  if (!poolPromise) {
    poolPromise = connect().catch(err => {
      poolPromise = undefined; // allow a retry on the next request
      throw err;
    });
  }
  return poolPromise;
}

export { sql };
