export class DialogueSystem {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this.subtitlesEnabled = true;

    // Active NPC-initiated conversation (ends when player walks away)
    this.activeConversation = null; // { npc, speaker, text, tone, timer }

    // Skippable Story Cutscene (Prologue / Epilogue only)
    this.cutscene = null; // { title, lines: [{speaker, text}], index, timer, onComplete }
  }

  toggleSubtitles() {
    this.subtitlesEnabled = !this.subtitlesEnabled;
    return this.subtitlesEnabled;
  }

  startCutscene(title, lines, onComplete) {
    this.activeConversation = null;
    this.cutscene = {
      title,
      lines,
      index: 0,
      timer: 4.5,
      onComplete,
    };
    this.audio?.playBlip(440, 0.05);
  }

  advanceCutscene() {
    if (!this.cutscene) return;
    this.cutscene.index++;
    if (this.cutscene.index >= this.cutscene.lines.length) {
      this.finishCutscene();
    } else {
      this.cutscene.timer = 4.5;
      this.audio?.playBlip(480, 0.04);
    }
  }

  skipCutscene() {
    if (!this.cutscene) return;
    this.finishCutscene();
  }

  finishCutscene() {
    if (!this.cutscene) return;
    const cb = this.cutscene.onComplete;
    this.cutscene = null;
    this.audio?.playBlip(560, 0.05);
    cb?.();
  }

  // Player-initiated NPC conversation (no auto popups during exploration/combat!)
  startNpcConversation(npc, speaker, text, tone = 'npc') {
    this.activeConversation = {
      npc,
      speaker,
      text,
      tone,
      timer: 5.5,
    };
    this.audio?.playBlip(tone === 'nemesis' ? 280 : 420, 0.05);
  }

  endConversation() {
    if (this.activeConversation?.npc) {
      this.activeConversation.npc.talking = false;
    }
    this.activeConversation = null;
  }

  // No-op during free exploration/combat unless explicitly requested by player interaction
  say() {}

  update(dt, playerPos) {
    if (this.cutscene) {
      this.cutscene.timer -= dt;
      if (this.cutscene.timer <= 0) {
        this.advanceCutscene();
      }
      return;
    }

    if (this.activeConversation) {
      const conv = this.activeConversation;
      conv.timer -= dt;
      if (conv.npc && playerPos) {
        const dist = conv.npc.position.distanceTo(playerPos);
        if (dist > 6.5) {
          this.endConversation();
          return;
        }
      }
      if (conv.timer <= 0) {
        this.endConversation();
      }
    }
  }
}
