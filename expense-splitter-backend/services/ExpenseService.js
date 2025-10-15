const { v4: uuidv4 } = require('uuid');
const Expense = require('../models/Expense');
const { store } = require('../dataStore');
const { computeSharesInCents } = require('../utils/splitUtils');

class ExpenseService {
  static validateExpensePayload(group, payload) {
    if (!payload) throw new Error('payload required');
    const { payerId, amountCents, participants, splitType } = payload;
    if (!payerId) throw new Error('payerId required');
    if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('amountCents must be positive integer');
    if (!Array.isArray(participants) || participants.length === 0) throw new Error('participants required');
    // validate group membership
    for (const p of participants) {
      if (!group.members.includes(p.memberId)) throw new Error(`participant ${p.memberId} not member of group ${group.id}`);
    }
    if (!['equal','percentage','fixed','weight'].includes(splitType)) throw new Error('invalid splitType');
    // percentage sum check if applicable
    if (splitType === 'percentage') {
      const total = participants.reduce((s,p) => s + (p.value || 0), 0);
      if (Math.abs(total - 100) > 0.01) throw new Error('percentages must sum to 100');
    }
    if (splitType === 'fixed') {
      const totalFixed = participants.reduce((s,p) => s + (p.value || 0), 0);
      if (totalFixed > amountCents) throw new Error('fixed shares exceed amount');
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
      amountCents: payload.amountCents,
      currency: payload.currency || group.currency,
      timestamp: payload.timestamp || new Date().toISOString(),
      note: payload.note || '',
      participants: payload.participants,
      splitType: payload.splitType || group.defaultSplitType,
      createdBy: actingUserId
    });
    // compute shares and attach
    e.computedShares = computeSharesInCents(e);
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
