const express = require('express');
const requireLogin = require('../middleware/auth.js');
const {getChats, getChat, sendMessage} = require('../services/chats.js');

const router = express.Router();

router.get('/', requireLogin, getChats);
router.get('/:chatId', requireLogin, getChat);
router.post('/:chatId/messages', requireLogin, sendMessage);

module.exports = router;
