import { Pool, types } from "pg";
import dotenv from "dotenv";

dotenv.config();

// PostgreSQL DATE columns have type OID 1082. By default `pg` converts them to
// a JS Date (at local midnight), which can shift the day across timezones.
// Returning the raw "YYYY-MM-DD" string instead keeps dates exactly as stored.
types.setTypeParser(1082, (value) => value);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
