const sql = require('mssql/msnodesqlv8');
const getPool = require('../db.js');

/** Insert a chat message and return the exact row created by this request. */
async function insertMessage(chatId, senderId, content) {
  const pool = await getPool();
  const result = await pool.request()
    .input('ChatId', sql.Int, chatId)
    .input('SenderId', sql.Int, senderId)
    .input('Content', sql.NVarChar(sql.MAX), content)
    .query(`
      DECLARE @Inserted TABLE (
        MessageId INT NOT NULL,
        SenderId INT NOT NULL,
        Content NVARCHAR(MAX) NOT NULL,
        SentAt DATETIME2 NOT NULL
      );

      INSERT INTO Messages (ChatId, SenderId, Content)
      OUTPUT INSERTED.MessageId, INSERTED.SenderId, INSERTED.Content, INSERTED.SentAt
        INTO @Inserted (MessageId, SenderId, Content, SentAt)
      SELECT @ChatId, @SenderId, @Content
      WHERE EXISTS (
        SELECT 1 FROM ChatMembers WHERE ChatId = @ChatId AND UserId = @SenderId
      );

      SELECT MessageId, SenderId, Content, SentAt FROM @Inserted;
    `);

  return result.recordset?.[0] || null;
}

module.exports = { insertMessage };
