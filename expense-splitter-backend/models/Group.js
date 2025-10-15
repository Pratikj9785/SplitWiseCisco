class Group {
    constructor({ id, name, ownerId, members = [], currency = 'USD', defaultSplitType = 'equal', createdAt = new Date().toISOString() }) {
      this.id = id;
      this.name = name;
      this.ownerId = ownerId;
      this.members = Array.from(new Set(members));
      this.currency = currency;
      this.defaultSplitType = defaultSplitType;
      this.createdAt = createdAt;
    }
  }
  
  module.exports = Group;
  