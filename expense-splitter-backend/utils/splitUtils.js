const { round2 } = require('./currency');

/**
 * computeSharesInCents(expense)
 * returns object memberId -> shareCents (integers). Throws on invalid percentages/fixed sums.
 * Residue (due to integer division) is assigned deterministically to payer (if participant) else first participant.
 */
function computeSharesInCents(expense) {
  const amount = Number(expense.amountCents);
  const participants = Array.from(new Map(expense.participants.map(p => [p.memberId, p])).values());
  if (participants.length === 0) return {};

  const shares = {};
  if (expense.splitType === 'equal') {
    const base = Math.floor(amount / participants.length);
    participants.forEach(p => shares[p.memberId] = base);
    const sumShares = Object.values(shares).reduce((a,b) => a+b, 0);
    const residue = amount - sumShares;
    const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
    shares[target] += residue;
    return shares;
  }

  if (expense.splitType === 'percentage') {
    const totalPct = participants.reduce((s,p) => s + (p.value || 0), 0);
    if (Math.abs(totalPct - 100) > 0.01) throw new Error('percentage values must sum to 100');
    participants.forEach(p => {
      const cents = Math.round(amount * ((p.value || 0) / 100));
      shares[p.memberId] = cents;
    });
    // fix residue
    const sumShares = Object.values(shares).reduce((a,b) => a+b, 0);
    const residue = amount - sumShares;
    if (residue !== 0) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] += residue;
    }
    return shares;
  }

  if (expense.splitType === 'fixed') {
    const withVal = participants.filter(p => Number.isFinite(p.value));
    const withoutVal = participants.filter(p => !Number.isFinite(p.value));
    const sumFixed = withVal.reduce((s,p) => s + (p.value || 0), 0);
    if (sumFixed > amount) throw new Error('fixed shares exceed total amount');
    withVal.forEach(p => shares[p.memberId] = Math.round(p.value || 0));
    const remainder = amount - sumFixed;
    const per = withoutVal.length ? Math.floor(remainder / withoutVal.length) : 0;
    withoutVal.forEach(p => shares[p.memberId] = per);
    // fix residue
    const sumShares = Object.values(shares).reduce((a,b) => a+b, 0);
    const residue = amount - sumShares;
    if (residue !== 0) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] += residue;
    }
    return shares;
  }

  if (expense.splitType === 'weight') {
    const totalW = participants.reduce((s,p) => s + (p.value || 1), 0);
    participants.forEach(p => {
      const cents = Math.round(amount * ((p.value || 1) / totalW));
      shares[p.memberId] = cents;
    });
    const sumShares = Object.values(shares).reduce((a,b) => a+b, 0);
    const residue = amount - sumShares;
    if (residue !== 0) {
      const target = expense.payerId && shares.hasOwnProperty(expense.payerId) ? expense.payerId : participants[0].memberId;
      shares[target] += residue;
    }
    return shares;
  }

  throw new Error('unsupported splitType');
}

/**
 * computeBalances(expensesArray, memberIds)
 * returns Map memberId -> balanceCents (positive -> owed to user)
 */
function computeBalances(expensesArray = [], memberIds = []) {
  const balances = new Map(memberIds.map(m => [m, 0]));
  for (const exp of expensesArray) {
    const shares = exp.computedShares || computeSharesInCents(exp);
    // payer receives full amount
    balances.set(exp.payerId, (balances.get(exp.payerId) || 0) + Number(exp.amountCents));
    // participants pay their share
    for (const [mid, share] of Object.entries(shares)) {
      balances.set(mid, (balances.get(mid) || 0) - Number(share));
    }
  }
  // round is integer cents so no FP rounding here
  return balances;
}

/**
 * suggestSettlements(balancesMap)
 * greedy matching: creditors (positive) sorted desc, debtors (negative) sorted asc (most negative first)
 * returns array of { from, to, amountCents }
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
    const payRounded = Math.round(pay);
    payments.push({ from: debtor.id, to: creditor.id, amountCents: payRounded });
    debtor.amt += payRounded;
    creditor.amt -= payRounded;
    if (Math.abs(debtor.amt) < 1) i++;
    if (Math.abs(creditor.amt) < 1) j++;
  }
  return payments;
}

module.exports = { computeSharesInCents, computeBalances, suggestSettlements };
