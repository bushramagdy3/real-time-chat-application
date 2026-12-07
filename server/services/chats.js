const {getUserChats, getUserChat} = require('../repositories/chats.js');

async function getChats(req, res) {
    try {
        const chats = await getUserChats(req.session.userId);
        return res.status(200).json({chats});
    } catch (error) {
        return res.status(500).json({message: 'Unable to get chats'});
    }
}

async function getChat(req, res) {
    const chatId = Number(req.params.chatId);
    if (!/^\d+$/.test(req.params.chatId) || !Number.isInteger(chatId) || chatId < 1 || chatId > 2147483647) {
        return res.status(400).json({message: 'Invalid chat ID'});
    }

    try {
        const chat = await getUserChat(chatId, req.session.userId);
        if (!chat) return res.status(404).json({message: 'Chat not found'});
        return res.status(200).json({chat});
    } catch (error) {
        return res.status(500).json({message: 'Unable to get chat'});
    }
}

module.exports = {getChats, getChat};
