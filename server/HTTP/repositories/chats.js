const sql = require('mssql/msnodesqlv8');
const getPool = require('../../db.js');

async function findUserByUsername(username) {
    const pool = await getPool();
    const result = await pool.request()
        .input('Username', sql.NVarChar(100), username)
        .query('SELECT UserId FROM Users WHERE Username = @Username');
    return result.recordset[0];
}

async function createChat(userId, otherUserId, chatName) {
    const pool = await getPool();
    const result = await pool.request()
        .input('User1Id', sql.Int, userId)
        .input('User2Id', sql.Int, otherUserId)
        .input('ChatName', sql.NVarChar(100), chatName)
        .execute('CreateChat');
    return result.returnValue === 0 ? result.recordset[0] : null;
}

async function getUserChats(userId) {
    const pool = await getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .execute('GetChats');
    return result.recordset;
}

async function getUserChat(chatId, userId) {
    const pool = await getPool();
    const result = await pool.request()
        .input('ChatId', sql.Int, chatId)
        .input('UserId', sql.Int, userId)
        .execute('GetChat');
    if (!result.recordsets || result.recordsets.length < 3) {
        throw new Error('The GetChat procedure needs to be updated');
    }
    const chat = result.recordsets[0][0];
    if (!chat) return null;
    return {...chat, members: result.recordsets[1], messages: result.recordsets[2]};
}

async function saveMessage(chatId, senderId, content) {
    const pool = await getPool();
    const result = await pool.request()
        .input('ChatId', sql.Int, chatId)
        .input('SenderId', sql.Int, senderId)
        .input('Content', sql.NVarChar(sql.MAX), content)
        .execute('SendMessage');
    return result.returnValue;
}

module.exports = {findUserByUsername, createChat, getUserChats, getUserChat, saveMessage};
