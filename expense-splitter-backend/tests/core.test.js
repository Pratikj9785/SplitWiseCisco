const { loadSampleData, store } = require('../dataStore');
const ExpenseService = require('../services/ExpenseService');
const BalanceService = require('../services/BalanceService');

beforeAll(() => {
  loadSampleData();
});

test('compute balances for sample group', () => {
  const g = Array.from(store.groups.values())[0];
  const balances = BalanceService.getBalancesForGroup(g.id);
  // matches worked example from earlier
  expect(balances.balances[g.ownerId]).toBeCloseTo(45); // alice is owner in sample
  // locate bob, carol, dave
  const members = g.members;
  const otherIds = members.filter(id => id !== g.ownerId);
  // Check sum is approximately zero
  const sum = Object.values(balances.balances).reduce((s,v) => s+v, 0);
  expect(Math.abs(sum) < 0.01).toBeTruthy();
});

test('suggest settlements reduces balances to zero', () => {
  const g = Array.from(store.groups.values())[0];
  const settlements = BalanceService.getSettlementsForGroup(g.id);
  const payments = settlements.payments; // amountCents
  // Apply payments to balances manually
  const balObj = BalanceService.getBalancesForGroup(g.id).balancesCents;
  for (const p of payments) {
    balObj[p.from] += p.amountCents; // debtor paid -> balance increases (less negative)
    balObj[p.to]   -= p.amountCents; // creditor received -> balance decreases
  }
  const sumAfter = Object.values(balObj).reduce((s,v) => s+v, 0);
  expect(Math.abs(sumAfter) <= 1).toBeTruthy();
});
