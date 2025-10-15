class Expense {
    constructor({ id, groupId, payerId, amount, currency='USD', timestamp = new Date().toISOString(), note = '', participants = [], splitType = 'equal', createdBy = null, createdAt = new Date().toISOString() }) {
      this.id = id;
      this.groupId = groupId;
      this.payerId = payerId;
      this.amount = Number(amount);
      this.currency = currency;
      this.timestamp = timestamp;
      this.note = note;
      this.participants = participants; // [{memberId, value?}]
      this.splitType = splitType;
      this.createdBy = createdBy;
      this.createdAt = createdAt;
      this.computedShares = null; // to be filled by ExpenseService after validation (amounts)
    }
  }
  
  module.exports = Expense;
  