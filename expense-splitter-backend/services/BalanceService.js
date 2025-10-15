const { v4: uuidv4 } = require('uuid');
const { store } = require('../dataStore');
const { computeBalances, suggestSettlements } = require('../utils/splitUtils');
const Transaction = require('../models/Transaction');

class BalanceService {
  static getBalancesForGroup(groupId) {
    const group = store.groups.get(groupId);
    if (!group) throw new Error('group not found');
    const expenses = Array.from(store.expenses.values()).filter(e => e.groupId === groupId);
    const balancesMap = computeBalances(expenses, group.members);
    return { groupId, balancesCents: Object.fromEntries(balancesMap), balances: Object.fromEntries(Array.from(balancesMap.entries()).map(([k,v]) => [k, (v/100)])) };
  }

  static getSettlementsForGroup(groupId) {
    const { balancesCents } = this.getBalancesForGroup(groupId);
    const balancesMap = new Map(Object.entries(balancesCents));
    // ensure values are numbers
    for (const [k,v] of balancesMap.entries()) balancesMap.set(k, Number(v));
    const payments = suggestSettlements(balancesMap);
    return { groupId, payments, paymentsPretty: payments.map(p => ({ ...p, amount: (p.amountCents/100) })) };
  }

  static applySettlements(groupId, payments = [], appliedBy = null) {
    const { balancesCents } = this.getBalancesForGroup(groupId);
    // validate payments
    for (const p of payments) {
      if (!balancesCents.hasOwnProperty(p.from) || !balancesCents.hasOwnProperty(p.to)) throw new Error('invalid user in payment');
      const owes = -balancesCents[p.from];
      if (owes + 1 < p.amountCents) throw new Error('payment exceeds debt for user ' + p.from);
    }
    // create transactions and record them
    const txs = [];
    for (const p of payments) {
      const id = uuidv4();
      const tx = new Transaction({ id, groupId, from: p.from, to: p.to, amountCents: p.amountCents, createdBy: appliedBy });
      store.transactions.set(id, tx);
      txs.push(tx);
    }
    return txs;
  }
}

module.exports = BalanceService;
