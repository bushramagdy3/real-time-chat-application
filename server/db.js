import sql from 'mssql/msnodesqlv8.js' 
import dotenv from 'dotenv'

dotenv.config({path: '.env'})

const pool = await sql.connect({
  server: process.env.SQL_SERVER,
  database: process.env.SQL_DATABASE,
  options: { trustedConnection: true },
  driver: 'ODBC Driver 17 for SQL Server',
});

export default pool;