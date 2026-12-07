const express = require('express');
const requireLogin = require('../middleware/auth.js');
const {getChats, getChat} = require('../services/chats.js');

const router = express.Router();

router.get('/', requireLogin, getChats);
router.get('/:chatId', requireLogin, getChat);

module.exports = router;
