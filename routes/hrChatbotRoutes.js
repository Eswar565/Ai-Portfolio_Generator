const express = require('express');
const router = express.Router();
const { hrChatbot } = require('../controllers/chatController');

// HR Career Bot multi-turn conversation endpoint
router.post('/', hrChatbot);

module.exports = router;
