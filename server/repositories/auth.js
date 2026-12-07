const sql = require('mssql/msnodesqlv8');
const getPool = require('../db.js');

async function registerNewUser(username, password) {
    const pool = await getPool();
    return pool.request()
        .input('Username', sql.NVarChar(100), username)
        .input('Password', sql.NVarChar(128), password)
        .execute('RegisterUser');
}

async function validateUser(username, password) {
    const pool = await getPool();
    const result = await pool.request()
        .input('Username', sql.NVarChar(100), username)
        .input('Password', sql.NVarChar(128), password)
        .execute('ValidateUser');
    return result.recordset[0];
}

async function getUserChats(userId) {
    const pool = await getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .execute('GetChats');
    return result.recordset;
}

module.exports = {registerNewUser, validateUser, getUserChats};
