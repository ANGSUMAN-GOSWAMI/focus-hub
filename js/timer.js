(function (global) {
  'use strict';

  class FocusTimer {
    constructor(store, audio) {
      this.store = store;
      this.audio = audio;
      this.mode = 'focus'; // 'focus' | 'shortBreak' | 'longBreak'
      this.linkedTaskId = null;
      this.running = false;
      this.endTimestamp = null;
      this.remainingSeconds = this._getModeDurationMinutes('focus') * 60;
      this._intervalId = null;
      this._listeners = new Set();
      this._baseTitle = 'FOCUS HUB';
    }

    _getModeDurationMinutes(mode) {
      const s = this.store.getState().settings;
      if (mode === 'shortBreak') return Math.max(1, Number(s.shortBreakMinutes) || 5);
      if (mode === 'longBreak') return Math.max(1, Number(s.longBreakMinutes) || 15);
      return Math.max(1, Number(s.focusMinutes) || 25);
    }

    getTotalSeconds() {
      return this._getModeDurationMinutes(this.mode) * 60;
    }

    getFormattedTime() {
      const secs = Math.max(0, Math.ceil(this.remainingSeconds));
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    getProgressRatio() {
      const total = this.getTotalSeconds();
      if (total <= 0) return 0;
      return Math.min(1, Math.max(0, 1 - this.remainingSeconds / total));
    }

    getSnapshot() {
      return {
        mode: this.mode,
        running: this.running,
        remainingSeconds: this.remainingSeconds,
        totalSeconds: this.getTotalSeconds(),
        formatted: this.getFormattedTime(),
        progress: this.getProgressRatio(),
        linkedTaskId: this.linkedTaskId,
      };
    }

    subscribe(fn) {
      this._listeners.add(fn);
      return () => this._listeners.delete(fn);
    }

    _emit() {
      this._updateDocumentTitle();
      const snap = this.getSnapshot();
      this._listeners.forEach((fn) => {
        try {
          fn(snap);
        } catch (err) {
          console.error('Timer listener error:', err);
        }
      });
    }

    _updateDocumentTitle() {
      if (this.running) {
        document.title = `${this.getFormattedTime()} • ${this._baseTitle}`;
      } else {
        document.title = 'FOCUS HUB — Productivity Dashboard';
      }
    }

    setMode(mode) {
      this.pause();
      this.mode = mode;
      this.remainingSeconds = this._getModeDurationMinutes(mode) * 60;
      this._emit();
    }

    setLinkedTask(taskId) {
      this.linkedTaskId = taskId || null;
      this._emit();
    }

    syncDurationsFromSettings() {
      if (!this.running) {
        this.remainingSeconds = this._getModeDurationMinutes(this.mode) * 60;
        this._emit();
      }
    }

    toggle() {
      if (this.running) {
        this.pause();
      } else {
        this.start();
      }
    }

    start() {
      if (this.running) return;
      if (this.remainingSeconds <= 0) {
        this.remainingSeconds = this.getTotalSeconds();
      }
      this.running = true;
      this.endTimestamp = Date.now() + this.remainingSeconds * 1000;
      this._intervalId = global.setInterval(() => this._tick(), 250);
      this._emit();
    }

    pause() {
      if (!this.running) return;
      this.running = false;
      if (this._intervalId) {
        global.clearInterval(this._intervalId);
        this._intervalId = null;
      }
      if (this.endTimestamp) {
        this.remainingSeconds = Math.max(0, Math.ceil((this.endTimestamp - Date.now()) / 1000));
      }
      this.endTimestamp = null;
      this._emit();
    }

    reset() {
      this.pause();
      this.remainingSeconds = this.getTotalSeconds();
      this._emit();
    }

    _tick() {
      if (!this.running || !this.endTimestamp) return;
      const secsLeft = Math.ceil((this.endTimestamp - Date.now()) / 1000);
      if (secsLeft <= 0) {
        this._complete();
        return;
      }
      if (secsLeft !== this.remainingSeconds) {
        this.remainingSeconds = secsLeft;
        this._emit();
      }
    }

    completeNow() {
      this._complete();
    }

    _complete() {
      const completedMode = this.mode;
      const durationMin = this._getModeDurationMinutes(completedMode);
      this.pause();
      this.remainingSeconds = 0;

      const settings = this.store.getState().settings;
      if (settings.soundEnabled && this.audio) {
        this.audio.playSessionComplete();
      }

      if (
        settings.desktopNotifications &&
        'Notification' in global &&
        global.Notification.permission === 'granted'
      ) {
        try {
          new global.Notification('Focus Hub', {
            body:
              completedMode === 'focus'
                ? `Focus session (${durationMin}m) finished! Time for a break.`
                : 'Break finished! Ready to focus.',
          });
        } catch (e) {}
      }

      const nextMode = completedMode === 'focus' ? 'shortBreak' : 'focus';
      const linkedTaskId = this.linkedTaskId;
      this.mode = nextMode;
      this.remainingSeconds = this._getModeDurationMinutes(nextMode) * 60;

      this.store.logCompletedSession({
        mode: completedMode,
        durationMin,
        taskId: linkedTaskId,
      });

      this._emit();

      if (settings.autoStartBreaks && nextMode !== 'focus') {
        this.start();
      }
    }
  }

  global.FocusHub = global.FocusHub || {};
  global.FocusHub.timer = new FocusTimer(global.FocusHub.store, global.FocusHub.audio);
})(window);
