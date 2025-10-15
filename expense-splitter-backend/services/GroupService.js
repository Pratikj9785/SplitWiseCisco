const { v4: uuidv4 } = require('uuid');
const Group = require('../models/Group');
const { store } = require('../dataStore');

class GroupService {
  static createGroup({ name, ownerId, members = [], currency = 'USD', defaultSplitType = 'equal' }) {
    const id = uuidv4();
    if (!name || !ownerId) throw new Error('name and ownerId required');
    const allMembers = Array.from(new Set([ownerId, ...members]));
    const g = new Group({ id, name, ownerId, members: allMembers, currency, defaultSplitType });
    store.groups.set(id, g);
    return g;
  }

  static getGroup(groupId) {
    return store.groups.get(groupId) || null;
  }

  static addMember(groupId, userId) {
    const group = this.getGroup(groupId);
    if (!group) throw new Error('group not found');
    if (group.members.includes(userId)) throw new Error('user already member');
    group.members.push(userId);
    store.groups.set(groupId, group);
    return group;
  }

  static removeMember(groupId, userId) {
    const group = this.getGroup(groupId);
    if (!group) throw new Error('group not found');
    group.members = group.members.filter(m => m !== userId);
    store.groups.set(groupId, group);
    return group;
  }
}

module.exports = GroupService;
