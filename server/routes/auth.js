const express = require('express')
const {registerUser, loginUser, getChats, logOutUser} = require('../services/auth.js')

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/chats', getChats);
router.post('/logout', logOutUser);

module.exports = router;
