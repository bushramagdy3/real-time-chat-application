const express = require('express');
const requireLogin = require('../middleware/auth.js');
const {createUserChat, getChats, getChat, sendMessage} = require('../services/chats.js');
const {createGroup, addMember} = require('../services/groups.js');

const router = express.Router();

router.get('/', requireLogin, getChats);
router.post('/', requireLogin, createUserChat);
router.post('/groups', requireLogin, createGroup);
router.post('/:chatId/members', requireLogin, addMember);
router.get('/:chatId', requireLogin, getChat);
router.post('/:chatId/messages', requireLogin, sendMessage);

module.exports = router;
