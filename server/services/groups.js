const {findUserByUsername, createChat, getUserChat} = require('../repositories/chats.js');
const {addChatMember} = require('../repositories/groups.js');

async function createGroup(req, res) {
    const {usernames, chatName} = req.body || {};
    if (!Array.isArray(usernames) || usernames.length < 2) {
        return res.status(400).json({message: 'Enter at least two usernames'});
    }
    if (chatName != null && (typeof chatName !== 'string' || chatName.trim().length > 100)) {
        return res.status(400).json({message: 'Enter a valid chat name'});
    }
    for (let i = 0; i < usernames.length; i++) {
        if (typeof usernames[i] !== 'string' || !usernames[i].trim() || usernames[i].trim().length > 100) {
            return res.status(400).json({message: 'Enter valid usernames'});
        }
    }

    let chat = null;
    try {
        const userIds = [];
        for (let i = 0; i < usernames.length; i++) {
            const user = await findUserByUsername(usernames[i].trim());
            if (!user) return res.status(404).json({message: 'User not found: ' + usernames[i].trim()});
            if (user.UserId === req.session.userId) {
                return res.status(400).json({message: 'You are already included in the group'});
            }
            if (userIds.some((userId) => userId === user.UserId)) {
                return res.status(400).json({message: 'Each group member must be unique'});
            }
            userIds.push(user.UserId);
        }

        chat = await createChat(req.session.userId, userIds[0], chatName?.trim() || null);
        if (!chat) return res.status(400).json({message: 'Unable to create this group'});
        for (let i = 1; i < userIds.length; i++) {
            const result = await addChatMember(chat.ChatId, req.session.userId, userIds[i]);
            if (result !== 0) {
                return res.status(500).json({message: 'The chat was created, but not all members could be added. Open the chat to add the remaining members.'});
            }
        }
        return res.status(201).json({chat});
    } catch (error) {
        if (chat) {
            return res.status(500).json({message: 'The chat was created, but not all members could be added. Open the chat to add the remaining members.'});
        }
        return res.status(500).json({message: 'Unable to create this group'});
    }
}

async function addMember(req, res) {
    const chatId = Number(req.params.chatId);
    if (!/^\d+$/.test(req.params.chatId) || !Number.isInteger(chatId) || chatId < 1 || chatId > 2147483647) {
        return res.status(400).json({message: 'Invalid chat ID'});
    }
    const {username} = req.body || {};
    if (typeof username !== 'string' || !username.trim() || username.trim().length > 100) {
        return res.status(400).json({message: 'Enter a valid username'});
    }
    try {
        const chat = await getUserChat(chatId, req.session.userId);
        if (!chat) return res.status(404).json({message: 'Chat not found'});
        const user = await findUserByUsername(username.trim());
        if (!user) return res.status(404).json({message: 'User not found'});
        const result = await addChatMember(chatId, req.session.userId, user.UserId);
        if (result === -2) return res.status(409).json({message: 'This user is already a member of the chat'});
        if (result !== 0) return res.status(404).json({message: 'Chat or user not found'});
        return res.status(201).json({message: 'Member added successfully'});
    } catch (error) {
        if (error.number === 2601 || error.number === 2627) {
            return res.status(409).json({message: 'This user is already a member of the chat'});
        }
        return res.status(500).json({message: 'Unable to add this member'});
    }
}

module.exports = {createGroup, addMember};
