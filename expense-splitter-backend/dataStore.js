const { v4: uuidv4 } = require('uuid');

const store = {
  users: new Map(),       // userId -> user
  groups: new Map(),      // groupId -> group
  expenses: new Map(),    // expenseId -> expense
  transactions: new Map() // txId -> transaction
};

function resetStore() {
  store.users.clear();
  store.groups.clear();
  store.expenses.clear();
  store.transactions.clear();
}

function loadSampleData() {
  // create users
  resetStore();
  const alice = { id: 'u-alice', name: 'Alice', createdAt: new Date().toISOString() };
  const bob   = { id: 'u-bob',   name: 'Bob',   createdAt: new Date().toISOString() };
  const carol = { id: 'u-carol', name: 'Carol', createdAt: new Date().toISOString() };
  const dave  = { id: 'u-dave',  name: 'Dave',  createdAt: new Date().toISOString() };

  [alice, bob, carol, dave].forEach(u => store.users.set(u.id, u));

  const g1 = {
    id: 'g1',
    name: 'Roommates',
    ownerId: alice.id,
    members: [alice.id, bob.id, carol.id, dave.id],
    currency: 'USD',
    defaultSplitType: 'equal',
    createdAt: new Date().toISOString()
  };
  store.groups.set(g1.id, g1);

  // expenses: use amountCents
//   const e1 = {
//     id: 'e1',
//     groupId: g1.id,
//     payerId: alice.id,
//     amountCents: 10000,
//     currency: 'USD',
//     timestamp: new Date().toISOString(),
//     note: 'Groceries',
//     participants: [{ memberId: alice.id },{ memberId: bob.id },{ memberId: carol.id },{ memberId: dave.id }],
//     splitType: 'equal',
//     createdBy: alice.id,
//     createdAt: new Date().toISOString()
//   };
//   const e2 = {
//     id: 'e2',
//     groupId: g1.id,
//     payerId: bob.id,
//     amountCents: 6000,
//     currency: 'USD',
//     timestamp: new Date().toISOString(),
//     note: 'Utility',
//     participants: [{ memberId: bob.id },{ memberId: alice.id }],
//     splitType: 'equal',
//     createdBy: bob.id,
//     createdAt: new Date().toISOString()
//   };
//   const e3 = {
//     id: 'e3',
//     groupId: g1.id,
//     payerId: carol.id,
//     amountCents: 3000,
//     currency: 'USD',
//     timestamp: new Date().toISOString(),
//     note: 'Snacks',
//     participants: [{ memberId: bob.id },{ memberId: carol.id },{ memberId: dave.id }],
//     splitType: 'equal',
//     createdBy: carol.id,
//     createdAt: new Date().toISOString()
//   };

//   [e1, e2, e3].forEach(e => store.expenses.set(e.id, e));

  return {
    users: Array.from(store.users.values()),
    groups: Array.from(store.groups.values()),
    // expenses: Array.from(store.expenses.values())
  };
}

module.exports = { store, loadSampleData, resetStore };
