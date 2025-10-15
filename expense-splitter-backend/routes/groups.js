const express = require('express');
const router = express.Router();
const GroupService = require('../services/GroupService');
const { store } = require('../dataStore');

// POST /api/groups
router.post('/', (req, res) => {
  try {
    const { name, ownerId, members, currency, defaultSplitType } = req.body;
    const g = GroupService.createGroup({ name, ownerId, members, currency, defaultSplitType });
    res.status(201).json(g);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/groups/:groupId
router.get('/:groupId', (req, res) => {
  try {
    const g = GroupService.getGroup(req.params.groupId);
    if (!g) return res.status(404).json({ error: 'group not found' });
    res.json(g);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/groups/:groupId/members
router.post('/:groupId/members', (req, res) => {
  try {
    const { userId } = req.body;
    const g = GroupService.addMember(req.params.groupId, userId);
    res.json(g);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/groups/:groupId/members/:userId
router.delete('/:groupId/members/:userId', (req, res) => {
  try {
    const g = GroupService.removeMember(req.params.groupId, req.params.userId);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
