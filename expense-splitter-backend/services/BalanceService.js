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
    return { groupId, balances: Object.fromEntries(balancesMap) };
  }

  static getSettlementsForGroup(groupId) {
    const { balances } = this.getBalancesForGroup(groupId);
    const balancesMap = new Map(Object.entries(balances));
    for (const [k,v] of balancesMap.entries()) balancesMap.set(k, Number(v));
    const payments = suggestSettlements(balancesMap);
    return { groupId, payments };
  }

  static applySettlements(groupId, payments = [], appliedBy = null) {
    const { balances } = this.getBalancesForGroup(groupId);
    for (const p of payments) {
      if (!balances.hasOwnProperty(p.from) || !balances.hasOwnProperty(p.to)) throw new Error('invalid user in payment');
      const owes = -Number(balances[p.from]);
      if (owes + 0.01 < Number(p.amount)) throw new Error('payment exceeds debt for user ' + p.from);
    }
    const txs = [];
    for (const p of payments) {
      const id = uuidv4();
      const tx = new Transaction({ id, groupId, from: p.from, to: p.to, amount: Number(p.amount), createdBy: appliedBy });
      store.transactions.set(id, tx);
      txs.push(tx);
    }
    return txs;
  }
}

module.exports = BalanceService;
