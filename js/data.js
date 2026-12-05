(function (global) {
  'use strict';

  const STORAGE_KEY = 'focushub.state.v1';
  const THEME_KEY = 'focushub-theme';

  /**
   * Returns local date string in YYYY-MM-DD format.
   * @param {Date} [d]
   * @returns {string}
   */
  function getLocalDateKey(d) {
    const date = d || new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Formats minutes into compact human-readable duration (e.g., "2h 30m").
   * @param {number} totalMinutes
   * @returns {string}
   */
  function formatDuration(totalMinutes) {
    const mins = Math.max(0, Math.round(totalMinutes || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  /**
   * Normalizes user-entered URLs so they open reliably in new tabs.
   * @param {string} rawUrl
   * @returns {string}
   */
  function normalizeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return 'https://';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  /**
   * Built-in brand SVG icons preserved from the prototype + curated Material icon options.
   */
  const BRAND_SVGS = {
    youtube:
      '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"></path></svg>',
    github:
      '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"></path></svg>',
    chatgpt:
      '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"></path></svg>',
    notion:
      '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z"></path></svg>',
    spotify:
      '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"></path></svg>',
  };

  const ICON_CHOICES = [
    { id: 'terminal', label: 'Terminal' },
    { id: 'code', label: 'Code' },
    { id: 'smart_toy', label: 'AI' },
    { id: 'description', label: 'Docs' },
    { id: 'mail', label: 'Mail' },
    { id: 'calendar_today', label: 'Calendar' },
    { id: 'headphones', label: 'Audio' },
    { id: 'play_circle', label: 'Video' },
    { id: 'design_services', label: 'Design' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'forum', label: 'Chat' },
    { id: 'rocket_launch', label: 'Launch' },
  ];

  const TONE_STYLES = {
    primary: 'bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container',
    success: 'bg-success-container dark:bg-dark-success-container text-on-success-container dark:text-dark-on-success-container',
    warning: 'bg-warning-container dark:bg-dark-warning-container text-on-warning-container dark:text-dark-on-warning-container',
    error: 'bg-error-container dark:bg-dark-error-container text-on-error-container dark:text-dark-on-error-container',
    neutral: 'bg-surface-container-highest dark:bg-dark-surface-container-highest text-on-surface dark:text-dark-on-surface',
  };

  const CATEGORIES = [
    { id: 'all', label: 'All', icon: 'apps' },
    { id: 'dev', label: 'Dev', icon: 'terminal' },
    { id: 'work', label: 'Work', icon: 'work' },
    { id: 'media', label: 'Media', icon: 'headphones' },
  ];

  const AVATAR_COLORS = [
    '#4F46E5',
    '#059669',
    '#D97706',
    '#DC2626',
    '#0EA5E9',
    '#9333EA',
  ];

  const AVATAR_ICONS = ['bolt', 'terminal', 'rocket_launch', 'auto_awesome', 'headphones', 'palette'];

  function createInitialState() {
    const today = getLocalDateKey();
    return {
      version: 1,
      settings: {
        headline: 'Focus on what matters.',
        userName: 'Alex',
        avatar: {
          type: 'default',
          value: 'assets/avatar.png',
          color: '#4F46E5',
        },
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        soundEnabled: true,
        desktopNotifications: false,
        autoStartBreaks: false,
      },
      apps: [
        {
          id: 'app-youtube',
          name: 'YouTube',
          subtitle: 'Video • Media',
          url: 'https://youtube.com',
          category: 'media',
          iconType: 'brand',
          iconValue: 'youtube',
          tone: 'error',
          pinned: true,
          launches: 4,
        },
        {
          id: 'app-github',
          name: 'GitHub',
          subtitle: 'Code • Dev',
          url: 'https://github.com',
          category: 'dev',
          iconType: 'brand',
          iconValue: 'github',
          tone: 'neutral',
          pinned: true,
          launches: 9,
        },
        {
          id: 'app-chatgpt',
          name: 'ChatGPT',
          subtitle: 'AI • Work',
          url: 'https://chatgpt.com',
          category: 'work',
          iconType: 'brand',
          iconValue: 'chatgpt',
          tone: 'success',
          pinned: true,
          launches: 7,
        },
        {
          id: 'app-notion',
          name: 'Notion',
          subtitle: 'Docs • Work',
          url: 'https://notion.so',
          category: 'work',
          iconType: 'brand',
          iconValue: 'notion',
          tone: 'primary',
          pinned: true,
          launches: 5,
        },
        {
          id: 'app-spotify',
          name: 'Spotify',
          subtitle: 'Audio • Media',
          url: 'https://open.spotify.com',
          category: 'media',
          iconType: 'brand',
          iconValue: 'spotify',
          tone: 'success',
          pinned: false,
          launches: 3,
        },
        {
          id: 'app-vscode',
          name: 'VS Code',
          subtitle: 'Editor • Dev',
          url: 'https://vscode.dev',
          category: 'dev',
          iconType: 'material',
          iconValue: 'terminal',
          tone: 'primary',
          pinned: true,
          launches: 12,
        },
      ],
      tasks: [
        {
          id: 'task-1',
          title: 'Finalize Q4 roadmap',
          priority: 'high',
          category: 'Work',
          dueDate: today,
          completed: false,
          pomodorosTarget: 2,
          pomodorosDone: 1,
          createdAt: Date.now() - 3600 * 1000 * 5,
        },
        {
          id: 'task-2',
          title: 'Review GitHub PRs',
          priority: 'med',
          category: 'Dev',
          dueDate: today,
          completed: false,
          pomodorosTarget: 1,
          pomodorosDone: 0,
          createdAt: Date.now() - 3600 * 1000 * 4,
        },
        {
          id: 'task-3',
          title: 'Sync design tokens with mobile layout',
          priority: 'med',
          category: 'Dev',
          dueDate: today,
          completed: true,
          pomodorosTarget: 1,
          pomodorosDone: 1,
          createdAt: Date.now() - 3600 * 1000 * 6,
        },
        {
          id: 'task-4',
          title: 'Draft sprint retrospective notes',
          priority: 'low',
          category: 'Work',
          dueDate: today,
          completed: true,
          pomodorosTarget: 1,
          pomodorosDone: 1,
          createdAt: Date.now() - 3600 * 1000 * 7,
        },
        {
          id: 'task-5',
          title: 'Clear inbox & triage notifications',
          priority: 'low',
          category: 'Work',
          dueDate: today,
          completed: true,
          pomodorosTarget: 1,
          pomodorosDone: 1,
          createdAt: Date.now() - 3600 * 1000 * 8,
        },
      ],
      sessions: [
        {
          id: 'sess-1',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: 'task-3',
          taskTitle: 'Sync design tokens with mobile layout',
          completedAt: '09:40',
        },
        {
          id: 'sess-2',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: 'task-4',
          taskTitle: 'Draft sprint retrospective notes',
          completedAt: '10:35',
        },
        {
          id: 'sess-3',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: 'task-1',
          taskTitle: 'Finalize Q4 roadmap',
          completedAt: '11:20',
        },
        {
          id: 'sess-4',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: 'task-5',
          taskTitle: 'Clear inbox & triage notifications',
          completedAt: '14:15',
        },
        {
          id: 'sess-5',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: null,
          taskTitle: 'Deep work sprint',
          completedAt: '15:10',
        },
        {
          id: 'sess-6',
          date: today,
          mode: 'focus',
          durationMin: 25,
          taskId: null,
          taskTitle: 'Architecture review',
          completedAt: '16:05',
        },
      ],
      notifications: [
        {
          id: 'notif-1',
          title: '6 focus sessions completed today',
          detail: 'You hit 2h 30m of deep work. Keep the streak going!',
          time: 'Just now',
          unread: true,
          type: 'success',
        },
        {
          id: 'notif-2',
          title: 'High priority task due today',
          detail: 'Finalize Q4 roadmap is still open.',
          time: '1h ago',
          unread: true,
          type: 'warning',
        },
      ],
    };
  }

  class FocusHubStore {
    constructor() {
      this._listeners = new Set();
      this.state = this._load();
    }

    _load() {
      const defaults = createInitialState();
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return defaults;
        return {
          version: 1,
          settings: Object.assign({}, defaults.settings, parsed.settings || {}),
          apps: Array.isArray(parsed.apps) ? parsed.apps : defaults.apps,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : defaults.sessions,
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
        };
      } catch (err) {
        return defaults;
      }
    }

    _save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        // Ignore storage quota errors gracefully
      }
      this._emit();
    }

    _emit() {
      this._listeners.forEach((fn) => {
        try {
          fn(this.state);
        } catch (err) {
          console.error('Store subscriber error:', err);
        }
      });
    }

    subscribe(fn) {
      this._listeners.add(fn);
      return () => this._listeners.delete(fn);
    }

    getState() {
      return this.state;
    }

    getTodayStats() {
      const today = getLocalDateKey();
      const todayTasks = this.state.tasks.filter((t) => !t.dueDate || t.dueDate === today);
      const doneTasks = todayTasks.filter((t) => t.completed).length;
      const totalTasks = todayTasks.length;

      const todaySessions = this.state.sessions.filter(
        (s) => s.date === today && s.mode === 'focus'
      );
      const focusMinutes = todaySessions.reduce((sum, s) => sum + (s.durationMin || 0), 0);

      return {
        today,
        doneTasks,
        totalTasks,
        focusMinutes,
        sessionCount: todaySessions.length,
        todaySessions,
      };
    }

    // Apps CRUD
    addApp(appInput) {
      const id = `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const app = {
        id,
        name: String(appInput.name || '').trim(),
        subtitle: String(appInput.subtitle || '').trim() || `${appInput.category.toUpperCase()} • App`,
        url: normalizeUrl(appInput.url),
        category: appInput.category || 'work',
        iconType: appInput.iconType || 'material',
        iconValue: appInput.iconValue || 'rocket_launch',
        tone: appInput.tone || 'primary',
        pinned: Boolean(appInput.pinned),
        launches: 0,
      };
      this.state.apps = [app, ...this.state.apps];
      this._save();
      return app;
    }

    updateApp(id, patch) {
      this.state.apps = this.state.apps.map((app) => {
        if (app.id !== id) return app;
        const next = Object.assign({}, app, patch);
        if (patch.url !== undefined) next.url = normalizeUrl(patch.url);
        return next;
      });
      this._save();
    }

    deleteApp(id) {
      this.state.apps = this.state.apps.filter((app) => app.id !== id);
      this._save();
    }

    recordAppLaunch(id) {
      this.state.apps = this.state.apps.map((app) =>
        app.id === id ? Object.assign({}, app, { launches: (app.launches || 0) + 1 }) : app
      );
      this._save();
    }

    // Tasks CRUD
    addTask(taskInput) {
      const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const task = {
        id,
        title: String(taskInput.title || '').trim(),
        priority: taskInput.priority || 'med',
        category: String(taskInput.category || 'Work').trim() || 'Work',
        dueDate: taskInput.dueDate || getLocalDateKey(),
        completed: false,
        pomodorosTarget: Math.max(1, Number(taskInput.pomodorosTarget) || 1),
        pomodorosDone: 0,
        createdAt: Date.now(),
      };
      this.state.tasks = [task, ...this.state.tasks];
      this._save();
      return task;
    }

    updateTask(id, patch) {
      this.state.tasks = this.state.tasks.map((task) =>
        task.id === id ? Object.assign({}, task, patch) : task
      );
      this._save();
    }

    toggleTask(id) {
      this.state.tasks = this.state.tasks.map((task) =>
        task.id === id ? Object.assign({}, task, { completed: !task.completed }) : task
      );
      this._save();
    }

    deleteTask(id) {
      this.state.tasks = this.state.tasks.filter((task) => task.id !== id);
      this._save();
    }

    clearCompletedTasks() {
      this.state.tasks = this.state.tasks.filter((task) => !task.completed);
      this._save();
    }

    // Sessions & Notifications
    logCompletedSession({ mode, durationMin, taskId }) {
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const linkedTask = taskId ? this.state.tasks.find((t) => t.id === taskId) : null;

      if (mode === 'focus') {
        const entry = {
          id: `sess-${Date.now()}`,
          date: getLocalDateKey(now),
          mode,
          durationMin,
          taskId: linkedTask ? linkedTask.id : null,
          taskTitle: linkedTask ? linkedTask.title : 'Free Focus Session',
          completedAt: timeLabel,
        };
        this.state.sessions = [entry, ...this.state.sessions];

        if (linkedTask) {
          this.state.tasks = this.state.tasks.map((t) =>
            t.id === linkedTask.id
              ? Object.assign({}, t, { pomodorosDone: (t.pomodorosDone || 0) + 1 })
              : t
          );
        }
      }

      const modeLabel =
        mode === 'focus'
          ? `Focus session (${durationMin}m) complete`
          : mode === 'shortBreak'
            ? 'Short break finished'
            : 'Long break finished';

      this.addNotification({
        title: modeLabel,
        detail: linkedTask ? `Linked task: ${linkedTask.title}` : 'Ready for your next block.',
        type: mode === 'focus' ? 'success' : 'primary',
      });
      this._save();
    }

    addNotification({ title, detail, type }) {
      const notif = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        detail,
        time: 'Just now',
        unread: true,
        type: type || 'primary',
      };
      this.state.notifications = [notif, ...this.state.notifications].slice(0, 20);
      this._save();
    }

    markAllNotificationsRead() {
      const hasUnread = this.state.notifications.some((n) => n.unread);
      if (!hasUnread) return;
      this.state.notifications = this.state.notifications.map((n) =>
        Object.assign({}, n, { unread: false })
      );
      this._save();
    }

    clearNotifications() {
      this.state.notifications = [];
      this._save();
    }

    updateSettings(patch) {
      this.state.settings = Object.assign({}, this.state.settings, patch);
      this._save();
    }

    exportJson() {
      return JSON.stringify(this.state, null, 2);
    }

    importJson(jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.apps) || !Array.isArray(parsed.tasks)) {
        throw new Error('Invalid Focus Hub backup file.');
      }
      const defaults = createInitialState();
      this.state = {
        version: 1,
        settings: Object.assign({}, defaults.settings, parsed.settings || {}),
        apps: parsed.apps,
        tasks: parsed.tasks,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
      this._save();
    }

    resetToDefaults() {
      this.state = createInitialState();
      this._save();
    }
  }

  // Theme helper synced with prototype's `focushub-theme` key
  const ThemeManager = {
    isDark() {
      return document.documentElement.classList.contains('dark');
    },
    apply(mode) {
      const isDark = mode === 'dark';
      document.documentElement.classList.toggle('dark', isDark);
      try {
        global.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
      } catch (e) {}
    },
    toggle() {
      const next = !this.isDark();
      this.apply(next ? 'dark' : 'light');
      return next;
    },
    init() {
      try {
        const saved = global.localStorage.getItem(THEME_KEY);
        if (saved === 'dark') {
          document.documentElement.classList.add('dark');
        } else if (saved === 'light') {
          document.documentElement.classList.remove('dark');
        } else if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
    },
  };

  global.FocusHub = global.FocusHub || {};
  global.FocusHub.BRAND_SVGS = BRAND_SVGS;
  global.FocusHub.ICON_CHOICES = ICON_CHOICES;
  global.FocusHub.TONE_STYLES = TONE_STYLES;
  global.FocusHub.CATEGORIES = CATEGORIES;
  global.FocusHub.AVATAR_COLORS = AVATAR_COLORS;
  global.FocusHub.AVATAR_ICONS = AVATAR_ICONS;
  global.FocusHub.getLocalDateKey = getLocalDateKey;
  global.FocusHub.formatDuration = formatDuration;
  global.FocusHub.normalizeUrl = normalizeUrl;
  global.FocusHub.store = new FocusHubStore();
  global.FocusHub.theme = ThemeManager;
})(window);
