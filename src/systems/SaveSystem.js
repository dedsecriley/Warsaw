const STORAGE_KEY = 'wilhelm_costarica_save_v1';

export class SaveSystem {
  constructor() {
    this.memoryFallback = null;
  }

  saveCheckpoint(label, state) {
    const payload = {
      version: 1,
      label,
      savedAt: Date.now(),
      player: {
        x: state.playerPos.x,
        y: state.playerPos.y,
        z: state.playerPos.z,
        yaw: state.playerYaw,
        health: Math.max(50, state.playerHealth),
        cash: state.playerCash,
      },
      mission: {
        step: state.missionStep,
        suppliesCollected: Boolean(state.suppliesCollected),
        attackCleared: Boolean(state.attackCleared),
        epilogueSeen: Boolean(state.epilogueSeen),
        freeExploreUnlocked: Boolean(state.freeExploreUnlocked),
        nextMissionUnlocked: Boolean(state.nextMissionUnlocked),
        rewardGranted: Boolean(state.rewardGranted),
      },
      discoveries: Array.isArray(state.discoveries) ? [...state.discoveries] : [],
      inventory: Array.isArray(state.inventory) ? state.inventory.map((a) => ({ mag: a.mag, reserve: a.reserve })) : null,
      combatGate: state.combatGate || null,
      tutorials: { ...state.tutorials },
      subtitlesEnabled: Boolean(state.subtitlesEnabled),
    };

    this.memoryFallback = payload;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    return payload;
  }

  loadCheckpoint() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback to in-memory
    }
    return this.memoryFallback;
  }

  clearSave() {
    this.memoryFallback = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}
