const express = require('express');
const router = express.Router();
const BalanceService = require('../services/BalanceService');

// GET /api/groups/:groupId/balances
router.get('/:groupId/balances', (req, res) => {
  try {
    const balances = BalanceService.getBalancesForGroup(req.params.groupId);
    res.json(balances);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/groups/:groupId/settlements
router.get('/:groupId/settlements', (req, res) => {
  try {
    const settlements = BalanceService.getSettlementsForGroup(req.params.groupId);
    res.json(settlements);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/groups/:groupId/settlements
router.post('/:groupId/settlements', (req, res) => {
  try {
    const txs = BalanceService.applySettlements(req.params.groupId, req.body.payments || [], req.header('X-User-Id') || null);
    res.status(201).json({ transactions: txs });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
