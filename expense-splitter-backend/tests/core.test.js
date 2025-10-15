const { loadSampleData, store, resetStore } = require('../dataStore');
const ExpenseService = require('../services/ExpenseService');
const BalanceService = require('../services/BalanceService');
const GroupService = require('../services/GroupService');

beforeEach(() => {
  // fresh data for each test
  loadSampleData();
});

test('Expense with single participant (payer only) nets zero change', () => {
  const g = store.groups.get('g1');
  const before = BalanceService.getBalancesForGroup(g.id).balances;

  // Add expense where payer is the only participant
  const payload = {
    payerId: 'u-alice',
    amount: 30.0,
    currency: 'USD',
    note: 'Solo',
    splitType: 'equal',
    participants: [{ memberId: 'u-alice' }]
  };
  ExpenseService.addExpense(g.id, payload, 'u-alice');

  const after = BalanceService.getBalancesForGroup(g.id).balances;
  // All members balances unchanged (payer credited and debited equally)
  for (const mid of g.members) {
    expect(after[mid]).toBeCloseTo(before[mid] || 0, 2);
  }
});

test('Participant duplicates are deduped in shares (equal split)', () => {
  const g = store.groups.get('g1');
  const payload = {
    payerId: 'u-alice',
    amount: 30.0,
    currency: 'USD',
    note: 'Dup participants',
    splitType: 'equal',
    participants: [
      { memberId: 'u-alice' },
      { memberId: 'u-bob' },
      { memberId: 'u-bob' } // duplicate
    ]
  };
  const exp = ExpenseService.addExpense(g.id, payload, 'u-alice');
  // Deduped set should be alice and bob only
  expect(Object.keys(exp.computedShares).sort()).toEqual(['u-alice', 'u-bob']);
  // 30 split equally between 2 -> 15 each
  expect(exp.computedShares['u-alice']).toBeCloseTo(15.0, 2);
  expect(exp.computedShares['u-bob']).toBeCloseTo(15.0, 2);
  // sum matches amount
  const sum = Object.values(exp.computedShares).reduce((s,v) => s+v, 0);
  expect(sum).toBeCloseTo(30.0, 2);
});

test('Invalid participant memberId is rejected', () => {
  const g = store.groups.get('g1');
  const payload = {
    payerId: 'u-alice',
    amount: 10,
    currency: 'USD',
    note: 'Invalid member',
    splitType: 'equal',
    participants: [ { memberId: 'does-not-exist' } ]
  };
  expect(() => ExpenseService.addExpense(g.id, payload, 'u-alice')).toThrow('participant does-not-exist not member of group');
});

test('Floating division rounding: 100 / 3 equal split sums to total', () => {
  const g = store.groups.get('g1');
  const payload = {
    payerId: 'u-alice',
    amount: 100.0,
    currency: 'USD',
    note: 'Rounding test',
    splitType: 'equal',
    participants: [ { memberId: 'u-alice' }, { memberId: 'u-bob' }, { memberId: 'u-carol' } ]
  };
  const exp = ExpenseService.addExpense(g.id, payload, 'u-alice');
  const shares = exp.computedShares;
  // each around 33.33, one adjusted by 0.01 to sum to 100
  const sum = Object.values(shares).reduce((s,v) => s+v, 0);
  expect(sum).toBeCloseTo(100.0, 2);
  // values are 2-decimal numbers
  Object.values(shares).forEach(v => {
    expect(Number(v.toFixed(2))).toBeCloseTo(v, 2);
  });
});

test('All-zero balances -> no settlements', () => {
  // Create a fresh group with no expenses
  resetStore();
  // Seed minimal users
  const u1 = 'u-a', u2 = 'u-b';
  store.users.set(u1, { id: u1, name: 'A' });
  store.users.set(u2, { id: u2, name: 'B' });
  const g = GroupService.createGroup({ name: 'Zero', ownerId: u1, members: [u2], currency: 'USD', defaultSplitType: 'equal' });

  const balances = BalanceService.getBalancesForGroup(g.id);
  Object.values(balances.balances).forEach(v => expect(v).toBeCloseTo(0, 2));

  const settlements = BalanceService.getSettlementsForGroup(g.id);
  expect(settlements.payments).toEqual([]);
});

test('Large group (>3 participants) balances and settlements work correctly', () => {
  // Create a fresh group with 5 members
  resetStore();
  const members = ['u-a', 'u-b', 'u-c', 'u-d', 'u-e'];
  members.forEach(id => store.users.set(id, { id, name: id.toUpperCase() }));
  
  const g = GroupService.createGroup({ 
    name: 'Large Group', 
    ownerId: 'u-a', 
    members: members.slice(1), // u-b through u-e
    currency: 'USD', 
    defaultSplitType: 'equal' 
  });

  // Add multiple expenses with different payers and participants
  const expenses = [
    {
      payerId: 'u-a',
      amount: 100.0,
      currency: 'USD',
      note: 'Dinner',
      splitType: 'equal',
      participants: [
        { memberId: 'u-a' }, { memberId: 'u-b' }, { memberId: 'u-c' }, { memberId: 'u-d' }
      ]
    },
    {
      payerId: 'u-b',
      amount: 60.0,
      currency: 'USD',
      note: 'Gas',
      splitType: 'equal',
      participants: [
        { memberId: 'u-b' }, { memberId: 'u-c' }, { memberId: 'u-e' }
      ]
    },
    {
      payerId: 'u-c',
      amount: 45.0,
      currency: 'USD',
      note: 'Groceries',
      splitType: 'equal',
      participants: [
        { memberId: 'u-a' }, { memberId: 'u-b' }, { memberId: 'u-c' }, { memberId: 'u-d' }, { memberId: 'u-e' }
      ]
    }
  ];

  // Add all expenses
  expenses.forEach(exp => ExpenseService.addExpense(g.id, exp, exp.payerId));

  // Check balances
  const balances = BalanceService.getBalancesForGroup(g.id);
  
  // Verify balance sum is approximately zero (conservation of money)
  const balanceSum = Object.values(balances.balances).reduce((s,v) => s+v, 0);
  expect(Math.abs(balanceSum)).toBeLessThan(0.01);

  // Check settlements
  const settlements = BalanceService.getSettlementsForGroup(g.id);
  expect(settlements.payments).toBeDefined();
  expect(Array.isArray(settlements.payments)).toBe(true);

  // Verify settlements actually settle the balances
  if (settlements.payments.length > 0) {
    // Apply settlements to balances
    const testBalances = { ...balances.balances };
    settlements.payments.forEach(payment => {
      testBalances[payment.from] += payment.amount; // debtor pays -> balance increases
      testBalances[payment.to] -= payment.amount;   // creditor receives -> balance decreases
    });

    // All balances should be close to zero after settlements
    Object.values(testBalances).forEach(balance => {
      expect(Math.abs(balance)).toBeLessThan(0.01);
    });
  }

  // Verify no duplicate payments (same from->to pair)
  const paymentPairs = settlements.payments.map(p => `${p.from}->${p.to}`);
  const uniquePairs = new Set(paymentPairs);
  expect(paymentPairs.length).toBe(uniquePairs.size);
});
