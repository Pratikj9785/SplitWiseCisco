const express = require('express');
const router = express.Router();
const ExpenseService = require('../services/ExpenseService');

// POST /api/groups/:groupId/expenses
router.post('/:groupId/expenses', (req, res) => {
  try {
    const groupId = req.params.groupId;
    const actingUserId = req.header('X-User-Id') || null;
    const expense = ExpenseService.addExpense(groupId, req.body, actingUserId);
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/groups/:groupId/expenses
router.get('/:groupId/expenses', (req, res) => {
  try {
    const list = ExpenseService.listExpenses(req.params.groupId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/groups/:groupId/expenses/:expenseId
router.delete('/:groupId/expenses/:expenseId', (req, res) => {
  try {
    const groupId = req.params.groupId;
    const expenseId = req.params.expenseId;
    ExpenseService.deleteExpense(groupId, expenseId);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
