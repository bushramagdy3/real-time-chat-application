const express = require('express');
const requireLogin = require('../middleware/auth.js');
const {createUserChat, getChats, getChat, sendMessage} = require('../services/chats.js');

const router = express.Router();

router.get('/', requireLogin, getChats);
router.post('/', requireLogin, createUserChat);
router.get('/:chatId', requireLogin, getChat);
router.post('/:chatId/messages', requireLogin, sendMessage);

module.exports = router;
