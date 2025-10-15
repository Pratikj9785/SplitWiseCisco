const { round2 } = require('./currency');

/**
 * computeShares(expense)
 * returns object memberId -> share (number, 2-decimal safe)
 */
function computeShares(expense) {
  const amount = Number(expense.amount);
  const participants = Array.from(new Map(expense.participants.map(p => [p.memberId, p])).values());
  if (participants.length === 0) return {};

  const shares = {};
  if (expense.splitType === 'equal') {
    const base = round2(amount / participants.length);
    participants.forEach(p => shares[p.memberId] = base);
    const sumShares = round2(Object.values(shares).reduce((a,b) => a+b, 0));
    const residue = round2(amount - sumShares);
    if (Math.abs(residue) >= 0.01) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] = round2((shares[target] || 0) + residue);
    }
    return shares;
  }

  if (expense.splitType === 'percentage') {
    const totalPct = participants.reduce((s,p) => s + (p.value || 0), 0);
    if (Math.abs(totalPct - 100) > 0.01) throw new Error('percentage values must sum to 100');
    participants.forEach(p => {
      shares[p.memberId] = round2(amount * ((p.value || 0) / 100));
    });
    const sumShares = round2(Object.values(shares).reduce((a,b) => a+b, 0));
    const residue = round2(amount - sumShares);
    if (Math.abs(residue) >= 0.01) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] = round2((shares[target] || 0) + residue);
    }
    return shares;
  }

  if (expense.splitType === 'fixed') {
    const withVal = participants.filter(p => Number.isFinite(p.value));
    const withoutVal = participants.filter(p => !Number.isFinite(p.value));
    const sumFixed = withVal.reduce((s,p) => s + (p.value || 0), 0);
    if (sumFixed > amount) throw new Error('fixed shares exceed total amount');
    withVal.forEach(p => shares[p.memberId] = round2(p.value || 0));
    const remainder = round2(amount - sumFixed);
    const per = withoutVal.length ? round2(remainder / withoutVal.length) : 0;
    withoutVal.forEach(p => shares[p.memberId] = per);
    const sumShares = round2(Object.values(shares).reduce((a,b) => a+b, 0));
    const residue = round2(amount - sumShares);
    if (Math.abs(residue) >= 0.01) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] = round2((shares[target] || 0) + residue);
    }
    return shares;
  }

  if (expense.splitType === 'weight') {
    const totalW = participants.reduce((s,p) => s + (p.value || 1), 0);
    participants.forEach(p => {
      shares[p.memberId] = round2(amount * ((p.value || 1) / totalW));
    });
    const sumShares = round2(Object.values(shares).reduce((a,b) => a+b, 0));
    const residue = round2(amount - sumShares);
    if (Math.abs(residue) >= 0.01) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] = round2((shares[target] || 0) + residue);
    }
    return shares;
  }

  throw new Error('unsupported splitType');
}

/**
 * computeBalances(expensesArray, memberIds)
 * returns Map memberId -> balance (number, positive -> owed to user)
 */
function computeBalances(expensesArray = [], memberIds = []) {
  const balances = new Map(memberIds.map(m => [m, 0]));
  for (const exp of expensesArray) {
    const shares = exp.computedShares || computeShares(exp);
    balances.set(exp.payerId, round2((balances.get(exp.payerId) || 0) + Number(exp.amount)));
    for (const [mid, share] of Object.entries(shares)) {
      balances.set(mid, round2((balances.get(mid) || 0) - Number(share)));
    }
  }
  return balances;
}

/**
 * suggestSettlements(balancesMap)
 * greedy matching: creditors (positive) sorted desc, debtors (negative) sorted asc (most negative first)
 * returns array of { from, to, amount }
 */
function suggestSettlements(balancesMap) {
  const creditors = [];
  const debtors = [];
  for (const [id, bal] of balancesMap.entries()) {
    if (bal > 0) creditors.push({ id, amt: bal });
    else if (bal < 0) debtors.push({ id, amt: bal });
  }
  creditors.sort((a,b) => b.amt - a.amt);
  debtors.sort((a,b) => a.amt - b.amt);

  const payments = [];
  let i=0, j=0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const pay = Math.min(creditor.amt, -debtor.amt);
    const payRounded = round2(pay);
    payments.push({ from: debtor.id, to: creditor.id, amount: payRounded });
    debtor.amt = round2(debtor.amt + payRounded);
    creditor.amt = round2(creditor.amt - payRounded);
    if (Math.abs(debtor.amt) < 0.01) i++;
    if (Math.abs(creditor.amt) < 0.01) j++;
  }
  return payments;
}

module.exports = { computeShares, computeBalances, suggestSettlements };
