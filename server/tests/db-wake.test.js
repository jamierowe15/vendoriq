// The database sleeps when idle, including after the API has already connected to it.
// These tests use the real connection pool with a fake database that can be put to sleep.
import { jest } from '@jest/globals';

jest.mock('@azure/identity', () => ({})); // not used here, and Jest can't load it
const { default: sql } = await import('mssql');

let asleepFor = 0;  // how many more connection attempts will be refused
let failWith = null;
let attempts = 0;

const asleepError = () => Object.assign(
  new Error("Database 'VendorIQ' on server 'test' is not currently available. Please retry the connection later."),
  { code: 'ELOGIN', number: 40613 }
);

sql.ConnectionPool.prototype._poolCreate = async () => {
  attempts += 1;
  if (failWith) throw failWith;
  if (asleepFor > 0) { asleepFor -= 1; throw asleepError(); }
  return {};
};
sql.ConnectionPool.prototype._poolValidate = () => true;
sql.ConnectionPool.prototype._poolDestroy = async () => {};
sql.Request.prototype._query = function (command, done) {
  this.parent.acquire(this, (err, connection) => {
    if (err) return done(err);
    this.parent.release(connection);
    done(null, [[{ ok: 1 }]], {}, [1]);
  });
};

let getPool;
const query = async () => (await (await getPool()).request().query('SELECT 1 AS ok')).recordset;
const minutes = n => n * 60_000;

beforeEach(async () => {
  jest.useFakeTimers();
  asleepFor = 0; failWith = null; attempts = 0;
  // a fresh copy of the module for each test
  ({ getPool } = await import(`../src/db.js?run=${Math.random()}`));
});
afterEach(async () => {
  jest.useRealTimers();
  await sql.close();
});

test('waits for a database that is asleep when the API starts', async () => {
  asleepFor = 3;
  const result = query();
  await jest.advanceTimersByTimeAsync(minutes(2));
  expect(await result).toEqual([{ ok: 1 }]);
});

test('waits for a database that fell asleep after the API had connected', async () => {
  const first = query();
  await jest.advanceTimersByTimeAsync(1000);
  expect(await first).toEqual([{ ok: 1 }]);

  await jest.advanceTimersByTimeAsync(minutes(70)); // idle: the pool drops its connections, then the database pauses
  asleepFor = 3;
  const second = query().catch(err => err);
  await jest.advanceTimersByTimeAsync(minutes(2));
  expect(await second).toEqual([{ ok: 1 }]);
});

test('reports 503 with a clear message if the database never wakes', async () => {
  asleepFor = Infinity;
  const result = query().catch(err => err);
  await jest.advanceTimersByTimeAsync(minutes(4));
  expect(await result).toMatchObject({ status: 503, message: expect.stringMatching(/waking up/i) });
});

test('other errors, such as a wrong password, fail straight away', async () => {
  failWith = Object.assign(new Error("Login failed for user 'x'."), { code: 'ELOGIN', number: 18456 });
  const result = query().catch(err => err);
  await jest.advanceTimersByTimeAsync(1000);
  expect((await result).message).toMatch(/Login failed/);
  expect(attempts).toBe(1);
});
