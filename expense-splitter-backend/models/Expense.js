class Expense {
    constructor({ id, groupId, payerId, amountCents, currency='USD', timestamp = new Date().toISOString(), note = '', participants = [], splitType = 'equal', createdBy = null, createdAt = new Date().toISOString() }) {
      this.id = id;
      this.groupId = groupId;
      this.payerId = payerId;
      this.amountCents = Number(amountCents);
      this.currency = currency;
      this.timestamp = timestamp;
      this.note = note;
      this.participants = participants; // [{memberId, shareType?, value?}]
      this.splitType = splitType;
      this.createdBy = createdBy;
      this.createdAt = createdAt;
      this.computedShares = null; // to be filled by ExpenseService after validation
    }
  }
  
  module.exports = Expense;
  