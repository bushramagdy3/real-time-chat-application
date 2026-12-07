const sql = require('mssql/msnodesqlv8');
const dotenv = require('dotenv');

dotenv.config({path: '.env'})

function getPool() {
  return sql.connect({
  server: process.env.SQL_SERVER,
  database: process.env.SQL_DATABASE,
  options: { trustedConnection: true },
  driver: 'ODBC Driver 17 for SQL Server',
  });
}

module.exports = getPool;
