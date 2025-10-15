class User {
    constructor({ id, name, phone = null, email = null, createdAt = new Date().toISOString() }) {
      this.id = id;
      this.name = name;
      this.phone = phone;
      this.email = email;
      this.createdAt = createdAt;
    }
  }
  
  module.exports = User;
  