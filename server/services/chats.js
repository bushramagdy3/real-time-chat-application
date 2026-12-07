const {getUserChats, getUserChat, saveMessage} = require('../repositories/chats.js');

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
        return res.status(200).json({chat, userId: req.session.userId});
    } catch (error) {
        return res.status(500).json({message: 'Unable to get chat'});
    }
}

async function sendMessage(req, res) {
    const chatId = Number(req.params.chatId);
    if (!/^\d+$/.test(req.params.chatId) || !Number.isInteger(chatId) || chatId < 1 || chatId > 2147483647) {
        return res.status(400).json({message: 'Invalid chat ID'});
    }

    const {content} = req.body || {};
    if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({message: 'Message content is required'});
    }

    try {
        const result = await saveMessage(chatId, req.session.userId, content);
        if (result === -1) return res.status(404).json({message: 'Chat not found'});
        if (result !== 0) throw new Error('Unable to send message');
        let chat = null;
        try {
            chat = await getUserChat(chatId, req.session.userId);
        } catch (error) {
            // The message was saved even if the updated chat cannot be loaded.
        }
        return res.status(201).json({message: 'Message sent successfully', chat, userId: req.session.userId});
    } catch (error) {
        return res.status(500).json({message: 'Unable to send message'});
    }
}

module.exports = {getChats, getChat, sendMessage};
