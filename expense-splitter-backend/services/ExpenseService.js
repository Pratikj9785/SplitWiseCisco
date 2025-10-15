const { v4: uuidv4 } = require('uuid');
const Expense = require('../models/Expense');
const { store } = require('../dataStore');
const { computeShares } = require('../utils/splitUtils');

class ExpenseService {
  static validateExpensePayload(group, payload) {
    if (!payload) throw new Error('payload required');
    const { payerId, amount, amountCents, participants, splitType } = payload;
    if (!payerId) throw new Error('payerId required');
    const amt = amount != null ? Number(amount) : Number((amountCents || 0) / 100);
    if (!Number.isFinite(amt) || amt <= 0) throw new Error('amount must be a positive number');
    if (!Array.isArray(participants) || participants.length === 0) throw new Error('participants required');
    // validate group membership
    if (!group.members.includes(payerId)) throw new Error(`payer ${payerId} not member of group ${group.id}`);
    for (const p of participants) {
      if (!p || typeof p.memberId !== 'string' || p.memberId.trim() === '') throw new Error('each participant must include memberId');
      if (!group.members.includes(p.memberId)) throw new Error(`participant ${p.memberId} not member of group ${group.id}`);
      if ((splitType === 'percentage' || splitType === 'fixed' || splitType === 'weight') && p.hasOwnProperty('value')) {
        const v = Number(p.value);
        if (!Number.isFinite(v) || v < 0) throw new Error('participant value must be a non-negative number');
      }
    }
    if (!['equal','percentage','fixed','weight'].includes(splitType)) throw new Error('invalid splitType');
    // percentage sum check if applicable
    if (splitType === 'percentage') {
      const total = participants.reduce((s,p) => s + (p.value || 0), 0);
      if (Math.abs(total - 100) > 0.01) throw new Error('percentages must sum to 100');
    }
    if (splitType === 'fixed') {
      const totalFixed = participants.reduce((s,p) => s + (p.value || 0), 0);
      if (totalFixed > amt) throw new Error('fixed shares exceed amount');
    }
    return true;
  }

  static addExpense(groupId, payload, actingUserId = null) {
    const group = store.groups.get(groupId);
    if (!group) throw new Error('group not found');
    this.validateExpensePayload(group, payload);
    const id = uuidv4();
    const e = new Expense({
      id,
      groupId,
      payerId: payload.payerId,
      amount: payload.amount != null ? Number(payload.amount) : Number((payload.amountCents || 0) / 100),
      currency: payload.currency || group.currency,
      timestamp: payload.timestamp || new Date().toISOString(),
      note: payload.note || '',
      participants: payload.participants,
      splitType: payload.splitType || group.defaultSplitType,
      createdBy: actingUserId
    });
    // compute shares and attach
    e.computedShares = computeShares(e);
    store.expenses.set(e.id, e);
    return e;
  }

  static listExpenses(groupId) {
    return Array.from(store.expenses.values()).filter(e => e.groupId === groupId);
  }

  static deleteExpense(groupId, expenseId) {
    const e = store.expenses.get(expenseId);
    if (!e || e.groupId !== groupId) throw new Error('expense not found');
    store.expenses.delete(expenseId);
    return true;
  }
}

module.exports = ExpenseService;
