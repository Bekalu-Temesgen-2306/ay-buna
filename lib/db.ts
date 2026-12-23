import { Pool } from 'pg';

const url = process.env.DATABASE_URL;
const isLocal = url ? /localhost|127\.0\.0\.1/.test(url) : true;

export const db = url
  ? new Pool({
      connectionString: url,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    })
  : null;
