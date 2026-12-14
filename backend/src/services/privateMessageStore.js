import { randomUUID } from 'node:crypto';

/**
 * In-memory store for one room's private (1-to-1) messages.
 * Messages are grouped per pair of members, so a member can only ever be given
 * the conversations they are part of.
 */
export class PrivateMessageStore {
  constructor({ maxPerConversation = 100, now = () => Date.now() } = {}) {
    this.conversations = new Map(); // "idA|idB" (sorted) -> message[]
    this.maxPerConversation = maxPerConversation;
    this.now = now;
  }

  static key(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  /** `from` and `to` are public member shapes taken from server state, never from the client. */
  add({ from, to, text }) {
    const message = {
      id: randomUUID(),
      from: { id: from.id, username: from.username, color: from.color },
      to: { id: to.id, username: to.username, color: to.color },
      text,
      at: this.now(),
    };
    const key = PrivateMessageStore.key(from.id, to.id);
    const list = this.conversations.get(key) ?? [];
    list.push(message);
    if (list.length > this.maxPerConversation) list.splice(0, list.length - this.maxPerConversation);
    this.conversations.set(key, list);
    return message;
  }

  /** Every message the member sent or received, oldest first. */
  forMember(memberId) {
    const result = [];
    for (const [key, list] of this.conversations) {
      const [a, b] = key.split('|');
      if (a === memberId || b === memberId) result.push(...list);
    }
    return result.sort((x, y) => x.at - y.at);
  }

  get size() {
    let total = 0;
    for (const list of this.conversations.values()) total += list.length;
    return total;
  }
}
