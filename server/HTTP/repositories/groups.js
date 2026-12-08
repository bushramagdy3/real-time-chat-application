const sql = require('mssql/msnodesqlv8');
const getPool = require('../../db.js');

async function addChatMember(chatId, userId, newUserId) {
    const pool = await getPool();
    const result = await pool.request()
        .input('ChatId', sql.Int, chatId)
        .input('UserId', sql.Int, userId)
        .input('NewUserId', sql.Int, newUserId)
        .execute('AddChatMember');
    return result.returnValue;
}

module.exports = {addChatMember};
