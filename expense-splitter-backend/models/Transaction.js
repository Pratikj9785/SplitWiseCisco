class Transaction {
    constructor({ id, groupId, from, to, amount, createdBy = null, timestamp = new Date().toISOString() }) {
      this.id = id;
      this.groupId = groupId;
      this.from = from;
      this.to = to;
      this.amount = Number(amount);
      this.createdBy = createdBy;
      this.timestamp = timestamp;
    }
  }
  
  module.exports = Transaction;
  