class Transaction {
    constructor({ id, groupId, from, to, amountCents, createdBy = null, timestamp = new Date().toISOString() }) {
      this.id = id;
      this.groupId = groupId;
      this.from = from;
      this.to = to;
      this.amountCents = amountCents;
      this.createdBy = createdBy;
      this.timestamp = timestamp;
    }
  }
  
  module.exports = Transaction;
  