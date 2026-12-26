/**
 * Shared Combat Initiation Gate (Single Source of Truth).
 * Rule: No NPC (police, rivals, mission enemies, reinforcements, or grudge-holders)
 * may initiate an attack on Wilhelm. Retaliation for a group opens ONLY after
 * Wilhelm deliberately attacks a member of that group in the current encounter.
 * Suspicion, warnings, pursuit, armed standoffs, and calling backup remain allowed.
 */
export class CombatInitiationGate {
  constructor() {
    this.openGroups = new Set(); // Group IDs currently authorized to retaliate ('safehouse_crew', 'police', 'nemesis')
    this.rivalMemory = new Map(); // rivalId -> { fights: number, lastEncounterTime: number }
  }

  /**
   * Called ONLY when Wilhelm deliberately lands or fires an attack against a target/group.
   * Proximity, dialogue, aiming, and accidental bumps must NEVER call this.
   */
  registerDeliberatePlayerAttack(groupId, rivalId = null) {
    if (!groupId) return;
    this.openGroups.add(groupId);
    if (rivalId) {
      const prev = this.rivalMemory.get(rivalId) || { fights: 0, lastEncounterTime: 0 };
      this.rivalMemory.set(rivalId, {
        fights: prev.fights + 1,
        lastEncounterTime: Date.now(),
      });
    }
  }

  canRetaliate(groupId) {
    return this.openGroups.has(groupId);
  }

  hasRivalGrudge(rivalId) {
    const rec = this.rivalMemory.get(rivalId);
    return Boolean(rec && rec.fights > 0);
  }

  /**
   * Closes the attack gate for a group when an encounter ends.
   * Rival memory/grudges are preserved, but the next encounter starts peaceful until Wilhelm attacks.
   */
  closeGroupGate(groupId) {
    this.openGroups.delete(groupId);
  }

  resetAllEncounters() {
    this.openGroups.clear();
  }

  serialize() {
    return {
      openGroups: Array.from(this.openGroups),
      rivalMemory: Array.from(this.rivalMemory.entries()),
    };
  }

  restore(data) {
    this.openGroups.clear();
    this.rivalMemory.clear();
    if (!data) return;
    if (Array.isArray(data.openGroups)) {
      for (const g of data.openGroups) this.openGroups.add(g);
    }
    if (Array.isArray(data.rivalMemory)) {
      for (const [k, v] of data.rivalMemory) this.rivalMemory.set(k, v);
    }
  }
}
