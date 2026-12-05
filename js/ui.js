(function (global) {
  'use strict';

  const FH = global.FocusHub;
  const store = FH.store;
  const timer = FH.timer;
  const theme = FH.theme;
  const audio = FH.audio;

  const uiState = {
    activeView: 'dashboard', // 'dashboard' | 'apps' | 'timer' | 'tasks' | 'settings'
    searchQuery: '',
    appCategory: 'all',
    taskStatusFilter: 'all', // 'all' | 'active' | 'completed'
    taskPriorityFilter: 'all', // 'all' | 'high' | 'med' | 'low'
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatHeaderDate(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }

  function showToast(message, tone) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    const bgClass =
      tone === 'error'
        ? 'bg-error-container dark:bg-dark-error-container text-on-error-container dark:text-dark-on-error-container border-error/30'
        : tone === 'success'
          ? 'bg-success-container dark:bg-dark-success-container text-on-success-container dark:text-dark-on-success-container border-success/30'
          : 'bg-surface-container dark:bg-dark-surface-container text-on-surface dark:text-dark-on-surface border-outline-variant dark:border-dark-outline-variant';
    el.className = `pointer-events-auto px-lg py-md rounded-lg border shadow-lg font-body text-body-md flex items-center gap-sm backdrop-enter ${bgClass}`;
    el.innerHTML = `<span class="material-symbols-outlined text-[18px]" aria-hidden="true">${
      tone === 'error' ? 'error' : tone === 'success' ? 'check_circle' : 'info'
    }</span><span>${escapeHtml(message)}</span>`;
    root.appendChild(el);
    global.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      global.setTimeout(() => el.remove(), 200);
    }, 2600);
  }

  function renderAppIcon(app) {
    if (app.iconType === 'brand' && FH.BRAND_SVGS[app.iconValue]) {
      return FH.BRAND_SVGS[app.iconValue];
    }
    return `<span class="material-symbols-outlined text-[24px]" aria-hidden="true">${escapeHtml(
      app.iconValue || 'rocket_launch'
    )}</span>`;
  }

  function getFilteredApps(apps, category, query) {
    const q = (query || '').trim().toLowerCase();
    return apps.filter((app) => {
      const catOk = category === 'all' || app.category === category;
      const qOk =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.subtitle.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }

  function getFilteredTasks(tasks, statusFilter, priorityFilter, query) {
    const q = (query || '').trim().toLowerCase();
    return tasks.filter((task) => {
      const statusOk =
        statusFilter === 'all' ||
        (statusFilter === 'active' && !task.completed) ||
        (statusFilter === 'completed' && task.completed);
      const priorityOk = priorityFilter === 'all' || task.priority === priorityFilter;
      const qOk =
        !q ||
        task.title.toLowerCase().includes(q) ||
        (task.category || '').toLowerCase().includes(q);
      return statusOk && priorityOk && qOk;
    });
  }

  function getPriorityBadge(priority) {
    if (priority === 'high') {
      return '<span class="px-sm py-xs rounded-full bg-error-container dark:bg-dark-error-container text-on-error-container dark:text-dark-on-error-container font-label text-label-sm shrink-0">High</span>';
    }
    if (priority === 'low') {
      return '<span class="px-sm py-xs rounded-full bg-success-container dark:bg-dark-success-container text-on-success-container dark:text-dark-on-success-container font-label text-label-sm shrink-0">Low</span>';
    }
    return '<span class="px-sm py-xs rounded-full bg-warning-container dark:bg-dark-warning-container text-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm shrink-0">Med</span>';
  }

  function renderCategoryPills(apps) {
    return FH.CATEGORIES.map((cat) => {
      const active = uiState.appCategory === cat.id;
      const count =
        cat.id === 'all' ? apps.length : apps.filter((a) => a.category === cat.id).length;
      const cls = active
        ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-semibold'
        : 'bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface';
      return `
        <button type="button" role="tab" aria-selected="${active}" data-cat="${cat.id}" class="mobile-cat-pill shrink-0 inline-flex items-center gap-xs px-lg py-sm rounded-full font-label text-label-md transition-colors duration-state-change ${cls}">
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">${cat.icon}</span>
          <span>${cat.label}</span>
          <span class="opacity-75 text-label-sm font-mono tabular-nums">${count}</span>
        </button>`;
    }).join('');
  }

  function renderAppTile(app, manageMode) {
    const toneCls = FH.TONE_STYLES[app.tone] || FH.TONE_STYLES.primary;
    if (manageMode) {
      return `
        <div data-app-id="${escapeHtml(app.id)}" class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg shadow-sm flex flex-col gap-md transition-colors duration-state-change">
          <div class="flex items-start justify-between gap-sm">
            <a href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer" data-launch-app="${escapeHtml(app.id)}" class="flex items-center gap-md min-w-0 group flex-1">
              <div class="w-11 h-11 rounded-md ${toneCls} flex items-center justify-center shrink-0">
                ${renderAppIcon(app)}
              </div>
              <div class="min-w-0">
                <p class="font-title text-title-md text-on-surface dark:text-dark-on-surface truncate group-hover:text-primary dark:group-hover:text-dark-primary">${escapeHtml(app.name)}</p>
                <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant truncate">${escapeHtml(app.subtitle)}</p>
              </div>
            </a>
            <button type="button" data-pin-app="${escapeHtml(app.id)}" aria-label="${app.pinned ? 'Unpin app' : 'Pin app'}" title="${app.pinned ? 'Pinned to Dashboard' : 'Pin to Dashboard'}" class="w-8 h-8 rounded-md flex items-center justify-center ${app.pinned ? 'text-primary dark:text-dark-primary bg-primary-container dark:bg-dark-primary-container' : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:bg-surface-container-high dark:hover:bg-dark-surface-container-high'}">
              <span class="material-symbols-outlined text-[18px] ${app.pinned ? 'icon-filled' : ''}" aria-hidden="true">push_pin</span>
            </button>
          </div>
          <div class="flex items-center justify-between pt-sm border-t border-outline-variant dark:border-dark-outline-variant">
            <span class="font-mono text-label-sm text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">${app.launches || 0} launches</span>
            <div class="flex items-center gap-xs">
              <button type="button" data-edit-app="${escapeHtml(app.id)}" class="px-sm py-xs rounded-sm font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant hover:bg-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-on-surface dark:hover:text-dark-on-surface">Edit</button>
              <button type="button" data-delete-app="${escapeHtml(app.id)}" class="px-sm py-xs rounded-sm font-label text-label-md text-error dark:text-dark-error hover:bg-error-container dark:hover:bg-dark-error-container">Delete</button>
            </div>
          </div>
        </div>`;
    }

    return `
      <a href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer" data-launch-app="${escapeHtml(app.id)}" data-app-cat="${escapeHtml(app.category)}" class="mobile-app-tile group bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg shadow-md flex flex-col gap-md transition-transform duration-state-change hover:-translate-y-0.5 hover:border-primary dark:hover:border-dark-primary active:scale-[0.98]">
        <div class="flex items-center justify-between">
          <div class="w-11 h-11 rounded-md ${toneCls} flex items-center justify-center shrink-0">
            ${renderAppIcon(app)}
          </div>
          <span class="material-symbols-outlined text-[18px] text-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-on-surface dark:group-hover:text-dark-on-surface transition-colors duration-state-change" aria-hidden="true">arrow_outward</span>
        </div>
        <div class="min-w-0">
          <p class="font-title text-title-md text-on-surface dark:text-dark-on-surface truncate">${escapeHtml(app.name)}</p>
          <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant truncate">${escapeHtml(app.subtitle)}</p>
        </div>
      </a>`;
  }

  function renderTaskRow(task, compact) {
    const textCls = task.completed
      ? 'line-through text-on-surface-variant dark:text-dark-on-surface-variant'
      : 'text-on-surface dark:text-dark-on-surface';
    return `
      <li class="flex items-center justify-between gap-sm p-md rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant">
        <label class="flex items-center gap-md min-w-0 flex-1 cursor-pointer">
          <input type="checkbox" data-toggle-task="${escapeHtml(task.id)}" ${task.completed ? 'checked' : ''} class="w-4 h-4 rounded border-outline dark:border-dark-outline bg-surface-container dark:bg-dark-surface-container text-primary dark:text-dark-primary focus:ring-primary cursor-pointer">
          <span class="min-w-0 flex-1">
            <span class="block font-body text-body-md ${textCls} truncate">${escapeHtml(task.title)}</span>
            ${
              compact
                ? ''
                : `<span class="block font-label text-label-sm text-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">${escapeHtml(
                    task.category || 'General'
                  )} • ${task.pomodorosDone || 0}/${task.pomodorosTarget || 1} focus blocks</span>`
            }
          </span>
        </label>
        <div class="flex items-center gap-xs shrink-0">
          ${getPriorityBadge(task.priority)}
          ${
            compact
              ? ''
              : `
                <button type="button" data-focus-task="${escapeHtml(task.id)}" title="Focus on this task" aria-label="Focus on this task" class="w-8 h-8 rounded-md hover:bg-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center justify-center text-on-surface-variant dark:text-dark-on-surface-variant hover:text-primary dark:hover:text-dark-primary">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">play_circle</span>
                </button>
                <button type="button" data-edit-task="${escapeHtml(task.id)}" title="Edit task" aria-label="Edit task" class="w-8 h-8 rounded-md hover:bg-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center justify-center text-on-surface-variant dark:text-dark-on-surface-variant">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
                </button>
                <button type="button" data-delete-task="${escapeHtml(task.id)}" title="Delete task" aria-label="Delete task" class="w-8 h-8 rounded-md hover:bg-error-container dark:hover:bg-dark-error-container flex items-center justify-center text-on-surface-variant dark:text-dark-on-surface-variant hover:text-error dark:hover:text-dark-error">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                </button>`
          }
        </div>
      </li>`;
  }

  function renderDashboardView(state, stats, timerSnap) {
    const filteredApps = getFilteredApps(state.apps, uiState.appCategory, uiState.searchQuery);
    const todayTasksAll = state.tasks.filter((t) => !t.dueDate || t.dueDate === stats.today);
    const filteredTasks = getFilteredTasks(todayTasksAll, 'all', 'all', uiState.searchQuery);

    // Prioritize open tasks first on the Dashboard preview while keeping total count accurate
    const sortedTasks = [...filteredTasks].sort((a, b) => Number(a.completed) - Number(b.completed));
    const previewTasks = uiState.searchQuery ? sortedTasks : sortedTasks.slice(0, 4);
    const taskPct = stats.totalTasks > 0 ? Math.round((stats.doneTasks / stats.totalTasks) * 100) : 0;

    const timerModeLabel =
      timerSnap.mode === 'shortBreak'
        ? 'Short Break'
        : timerSnap.mode === 'longBreak'
          ? 'Long Break'
          : 'Focus Session';

    return `
      <div class="view-enter flex flex-col gap-xl">
        <!-- Search Bar -->
        <label class="relative flex items-center w-full">
          <span class="sr-only">Search apps and tasks</span>
          <span class="material-symbols-outlined text-on-surface-variant dark:text-dark-on-surface-variant text-[20px] absolute left-lg pointer-events-none" aria-hidden="true">search</span>
          <input id="global-search-input" type="text" role="searchbox" inputmode="search" value="${escapeHtml(uiState.searchQuery)}" placeholder="Search apps or tasks... (Press /)" class="w-full pl-11 pr-10 py-md rounded-md bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface placeholder:text-on-surface-variant dark:placeholder:text-dark-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-primary">
          ${
            uiState.searchQuery
              ? '<button id="clear-search-btn" type="button" aria-label="Clear search" class="absolute right-md text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface"><span class="material-symbols-outlined text-[18px]">close</span></button>'
              : ''
          }
        </label>

        <!-- Responsive Two-Column Workspace on Desktop -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          <!-- Left / Primary Column: Quick Launch -->
          <section aria-label="App categories" class="lg:col-span-7 flex flex-col gap-md">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-sm">
                <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Quick Launch</h2>
                <span class="px-sm py-xs rounded-full bg-surface-container-high dark:bg-dark-surface-container-high text-on-surface-variant dark:text-dark-on-surface-variant font-mono text-label-sm tabular-nums">${filteredApps.length}</span>
              </div>
              <button type="button" data-open-add-app class="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md hover:opacity-90 transition-opacity duration-state-change">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                <span>Add App</span>
              </button>
            </div>

            <div class="flex items-center gap-sm overflow-x-auto pb-xs no-scrollbar" role="tablist" aria-label="App categories">
              ${renderCategoryPills(state.apps)}
            </div>

            ${
              filteredApps.length > 0
                ? `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-md">
                    ${filteredApps.map((app) => renderAppTile(app, false)).join('')}
                  </div>`
                : `<div class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-xl text-center flex flex-col items-center gap-sm">
                    <span class="material-symbols-outlined text-[32px] text-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">search_off</span>
                    <p class="font-title text-title-md text-on-surface dark:text-dark-on-surface">No matching apps</p>
                    <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">Try clearing filters or add a new app shortcut.</p>
                  </div>`
            }
          </section>

          <!-- Right Column: Timer + Tasks + Daily Progress -->
          <div class="lg:col-span-5 flex flex-col gap-xl">
            <!-- Compact Focus Timer Widget -->
            <section aria-label="Focus Timer" class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg flex items-center justify-between gap-md">
              <div class="flex flex-col gap-xs min-w-0">
                <div class="flex items-center gap-sm">
                  <span class="font-label text-label-sm text-on-primary-container dark:text-dark-on-primary-container uppercase">${timerModeLabel}</span>
                  ${
                    timerSnap.running
                      ? '<span class="w-2 h-2 rounded-full bg-success dark:bg-dark-success animate-pulse" aria-hidden="true"></span>'
                      : ''
                  }
                </div>
                <span id="compact-timer-display" class="font-mono text-display-lg-mobile text-on-surface dark:text-dark-on-surface tabular-nums">${timerSnap.formatted}</span>
                <button type="button" data-nav="timer" class="text-left font-label text-label-sm text-primary dark:text-dark-primary hover:underline">Open full timer →</button>
              </div>
              <div class="flex items-center gap-sm shrink-0">
                <button id="compact-timer-toggle" type="button" aria-label="${timerSnap.running ? 'Pause focus timer' : 'Start focus timer'}" class="w-12 h-12 rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary flex items-center justify-center hover:opacity-95 active:scale-95 transition-transform duration-state-change">
                  <span class="material-symbols-outlined text-[24px]" aria-hidden="true">${timerSnap.running ? 'pause' : 'play_arrow'}</span>
                </button>
                <button id="compact-timer-reset" type="button" aria-label="Reset timer" class="w-12 h-12 rounded-full bg-surface-container-high dark:bg-dark-surface-container-high border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface flex items-center justify-center hover:bg-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors duration-state-change">
                  <span class="material-symbols-outlined text-[20px]" aria-hidden="true">refresh</span>
                </button>
              </div>
            </section>

            <!-- Today's Tasks Preview -->
            <section aria-label="Today's tasks" class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg flex flex-col gap-md">
              <div class="flex items-center justify-between">
                <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Today's Tasks</h2>
                <div class="flex items-center gap-md">
                  <span class="font-mono text-label-md text-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">${stats.doneTasks} / ${stats.totalTasks}</span>
                  <button type="button" data-open-add-task aria-label="Add task" class="w-8 h-8 rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center hover:opacity-90">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                  </button>
                </div>
              </div>
              <div class="w-full h-2 rounded-full bg-surface-container-high dark:bg-dark-surface-container-high overflow-hidden" role="progressbar" aria-valuenow="${taskPct}" aria-valuemin="0" aria-valuemax="100">
                <div class="h-full rounded-full bg-primary dark:bg-dark-primary transition-all duration-300" style="width: ${taskPct}%"></div>
              </div>
              ${
                previewTasks.length > 0
                  ? `<ul class="flex flex-col gap-sm">${previewTasks.map((t) => renderTaskRow(t, true)).join('')}</ul>`
                  : `<p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant py-sm">No tasks match. Tap + to add one.</p>`
              }
              <form id="quick-task-form" class="flex items-center gap-sm pt-xs">
                <input id="quick-task-input" type="text" placeholder="Quick add a task..." class="flex-1 min-w-0 px-md py-sm rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface placeholder:text-on-surface-variant dark:placeholder:text-dark-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary dark:focus:border-dark-primary">
                <button type="submit" class="px-md py-sm rounded-md bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 shrink-0">Add</button>
              </form>
              <button type="button" data-nav="tasks" class="self-start font-label text-label-md text-primary dark:text-dark-primary hover:underline">Manage all tasks (${state.tasks.length}) →</button>
            </section>

            <!-- Daily Progress Summary -->
            <section aria-label="Daily progress" class="grid grid-cols-2 gap-md">
              <div class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg flex flex-col gap-xs">
                <span class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">Focus Time</span>
                <span class="font-mono text-mono-lg text-on-surface dark:text-dark-on-surface tabular-nums">${FH.formatDuration(stats.focusMinutes)}</span>
              </div>
              <div class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-lg flex flex-col gap-xs">
                <span class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">Sessions</span>
                <span class="font-mono text-mono-lg text-on-primary-container dark:text-dark-on-primary-container tabular-nums">${stats.sessionCount} Today</span>
              </div>
            </section>
          </div>
        </div>
      </div>`;
  }

  function renderAppsView(state) {
    const filteredApps = getFilteredApps(state.apps, uiState.appCategory, uiState.searchQuery);
    return `
      <div class="view-enter flex flex-col gap-xl">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div>
            <h2 class="font-headline text-headline-sm text-on-surface dark:text-dark-on-surface">App Launcher</h2>
            <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">Manage shortcuts, edit URLs, and pin favorites.</p>
          </div>
          <button type="button" data-open-add-app class="self-start sm:self-auto inline-flex items-center gap-xs px-lg py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>Add New App</span>
          </button>
        </div>

        <label class="relative flex items-center w-full">
          <span class="sr-only">Search apps</span>
          <span class="material-symbols-outlined text-on-surface-variant dark:text-dark-on-surface-variant text-[20px] absolute left-lg pointer-events-none" aria-hidden="true">search</span>
          <input id="global-search-input" type="text" role="searchbox" inputmode="search" value="${escapeHtml(uiState.searchQuery)}" placeholder="Filter apps by name or category..." class="w-full pl-11 pr-lg py-md rounded-md bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-primary dark:focus:border-dark-primary">
        </label>

        <div class="flex items-center gap-sm overflow-x-auto pb-xs no-scrollbar" role="tablist" aria-label="App categories">
          ${renderCategoryPills(state.apps)}
        </div>

        ${
          filteredApps.length > 0
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
                ${filteredApps.map((app) => renderAppTile(app, true)).join('')}
              </div>`
            : `<div class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-lg p-2xl text-center flex flex-col items-center gap-md">
                <span class="material-symbols-outlined text-[36px] text-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">apps</span>
                <p class="font-title text-title-md text-on-surface dark:text-dark-on-surface">No apps in this view</p>
                <button type="button" data-open-add-app class="px-lg py-sm rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">Add your first app</button>
              </div>`
        }
      </div>`;
  }

  function renderTimerView(state, stats, timerSnap) {
    const radius = 104;
    const circumference = 2 * Math.PI * radius;
    const strokeOffset = circumference * (1 - timerSnap.progress);
    const openTasks = state.tasks.filter((t) => !t.completed);

    const modes = [
      { id: 'focus', label: 'Focus', mins: state.settings.focusMinutes },
      { id: 'shortBreak', label: 'Short Break', mins: state.settings.shortBreakMinutes },
      { id: 'longBreak', label: 'Long Break', mins: state.settings.longBreakMinutes },
    ];

    return `
      <div class="view-enter grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <section class="lg:col-span-7 bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex flex-col items-center gap-xl">
          <!-- Mode Switcher -->
          <div class="inline-flex items-center p-xs rounded-full bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant">
            ${modes
              .map((m) => {
                const active = timerSnap.mode === m.id;
                return `<button type="button" data-timer-mode="${m.id}" class="px-lg py-sm rounded-full font-label text-label-md transition-colors duration-state-change ${
                  active
                    ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-semibold'
                    : 'text-on-surface-variant dark:text-dark-on-surface-variant hover:text-on-surface dark:hover:text-dark-on-surface'
                }">${m.label} (${m.mins}m)</button>`;
              })
              .join('')}
          </div>

          <!-- Circular Ring -->
          <div class="relative w-60 h-60 flex items-center justify-center">
            <svg class="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle cx="120" cy="120" r="${radius}" fill="none" stroke-width="10" class="stroke-surface-container-high dark:stroke-dark-surface-container-high"></circle>
              <circle id="full-timer-ring" cx="120" cy="120" r="${radius}" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${strokeOffset.toFixed(2)}" class="stroke-primary dark:stroke-dark-primary transition-[stroke-dashoffset] duration-300"></circle>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center gap-xs">
              <span class="font-label text-label-sm uppercase text-on-surface-variant dark:text-dark-on-surface-variant">${
                timerSnap.mode === 'focus' ? 'Deep Work' : timerSnap.mode === 'shortBreak' ? 'Short Break' : 'Long Break'
              }</span>
              <span id="full-timer-display" class="font-mono text-display-lg text-on-surface dark:text-dark-on-surface tabular-nums">${timerSnap.formatted}</span>
              <span class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">${
                timerSnap.running ? 'Session active' : 'Paused'
              }</span>
            </div>
          </div>

          <!-- Controls -->
          <div class="flex items-center gap-md">
            <button id="full-timer-reset" type="button" aria-label="Reset timer" class="w-12 h-12 rounded-full bg-surface-container-high dark:bg-dark-surface-container-high border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface flex items-center justify-center hover:opacity-90">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">refresh</span>
            </button>
            <button id="full-timer-toggle" type="button" class="px-2xl py-md rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-lg font-semibold inline-flex items-center gap-sm shadow-md hover:opacity-95 active:scale-95 transition-transform duration-state-change">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${timerSnap.running ? 'pause' : 'play_arrow'}</span>
              <span>${timerSnap.running ? 'Pause' : 'Start Focus'}</span>
            </button>
            <button id="full-timer-complete" type="button" title="Complete & log session now" aria-label="Complete session now" class="w-12 h-12 rounded-full bg-success-container dark:bg-dark-success-container text-on-success-container dark:text-dark-on-success-container flex items-center justify-center hover:opacity-90">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">done_all</span>
            </button>
          </div>

          <!-- Linked Task -->
          <div class="w-full max-w-sm flex flex-col gap-xs">
            <label for="timer-task-select" class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Linked Task</label>
            <select id="timer-task-select" class="w-full rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface font-body text-body-md py-sm px-md focus:border-primary dark:focus:border-dark-primary">
              <option value="">Free Focus Session (no task linked)</option>
              ${openTasks
                .map(
                  (t) =>
                    `<option value="${escapeHtml(t.id)}" ${
                      timerSnap.linkedTaskId === t.id ? 'selected' : ''
                    }>${escapeHtml(t.title)}</option>`
                )
                .join('')}
            </select>
          </div>
        </section>

        <!-- Session History -->
        <section class="lg:col-span-5 bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex flex-col gap-lg">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Today's Session Log</h2>
              <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">${stats.sessionCount} sessions • ${FH.formatDuration(stats.focusMinutes)} focused</p>
            </div>
            <span class="px-md py-xs rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-mono text-label-md tabular-nums">${stats.sessionCount}</span>
          </div>

          ${
            stats.todaySessions.length > 0
              ? `<ul class="flex flex-col gap-sm max-h-96 overflow-y-auto">
                  ${stats.todaySessions
                    .map(
                      (s) => `
                        <li class="p-md rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-sm">
                          <div class="min-w-0">
                            <p class="font-body text-body-md text-on-surface dark:text-dark-on-surface truncate">${escapeHtml(s.taskTitle)}</p>
                            <p class="font-label text-label-sm text-on-surface-variant dark:text-dark-on-surface-variant">Completed at ${escapeHtml(s.completedAt)}</p>
                          </div>
                          <span class="px-sm py-xs rounded-full bg-success-container dark:bg-dark-success-container text-on-success-container dark:text-dark-on-success-container font-mono text-label-sm tabular-nums shrink-0">+${s.durationMin}m</span>
                        </li>`
                    )
                    .join('')}
                </ul>`
              : `<p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">Complete a focus block to log it here.</p>`
          }
        </section>
      </div>`;
  }

  function renderTasksView(state) {
    const filtered = getFilteredTasks(
      state.tasks,
      uiState.taskStatusFilter,
      uiState.taskPriorityFilter,
      uiState.searchQuery
    );
    const doneCount = state.tasks.filter((t) => t.completed).length;

    return `
      <div class="view-enter flex flex-col gap-xl">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div>
            <h2 class="font-headline text-headline-sm text-on-surface dark:text-dark-on-surface">Tasks</h2>
            <p class="font-body text-body-md text-on-surface-variant dark:text-dark-on-surface-variant">${doneCount} of ${state.tasks.length} tasks completed</p>
          </div>
          <div class="flex items-center gap-sm">
            ${
              doneCount > 0
                ? '<button id="clear-completed-tasks-btn" type="button" class="px-md py-sm rounded-full bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant hover:text-error dark:hover:text-dark-error">Clear completed</button>'
                : ''
            }
            <button type="button" data-open-add-task class="inline-flex items-center gap-xs px-lg py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>New Task</span>
            </button>
          </div>
        </div>

        <!-- Filters & Search -->
        <div class="flex flex-col md:flex-row gap-md">
          <label class="relative flex items-center flex-1">
            <span class="sr-only">Search tasks</span>
            <span class="material-symbols-outlined text-on-surface-variant dark:text-dark-on-surface-variant text-[20px] absolute left-lg pointer-events-none" aria-hidden="true">search</span>
            <input id="global-search-input" type="text" role="searchbox" inputmode="search" value="${escapeHtml(uiState.searchQuery)}" placeholder="Search tasks..." class="w-full pl-11 pr-lg py-sm rounded-md bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-primary dark:focus:border-dark-primary">
          </label>
          <div class="flex items-center gap-sm flex-wrap">
            ${['all', 'active', 'completed']
              .map(
                (st) => `
                <button type="button" data-task-status="${st}" class="px-md py-sm rounded-full font-label text-label-md capitalize ${
                  uiState.taskStatusFilter === st
                    ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-semibold'
                    : 'bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant text-on-surface-variant dark:text-dark-on-surface-variant'
                }">${st}</button>`
              )
              .join('')}
            <select id="task-priority-filter" aria-label="Filter by priority" class="rounded-full px-md py-sm bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant font-label text-label-md text-on-surface dark:text-dark-on-surface">
              <option value="all" ${uiState.taskPriorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
              <option value="high" ${uiState.taskPriorityFilter === 'high' ? 'selected' : ''}>High Priority</option>
              <option value="med" ${uiState.taskPriorityFilter === 'med' ? 'selected' : ''}>Medium Priority</option>
              <option value="low" ${uiState.taskPriorityFilter === 'low' ? 'selected' : ''}>Low Priority</option>
            </select>
          </div>
        </div>

        <!-- Task List -->
        <section class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-lg flex flex-col gap-md">
          ${
            filtered.length > 0
              ? `<ul class="flex flex-col gap-sm">${filtered.map((t) => renderTaskRow(t, false)).join('')}</ul>`
              : `<div class="py-xl text-center flex flex-col items-center gap-sm">
                  <span class="material-symbols-outlined text-[36px] text-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">task_alt</span>
                  <p class="font-title text-title-md text-on-surface dark:text-dark-on-surface">No tasks match these filters</p>
                  <button type="button" data-open-add-task class="px-lg py-sm rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">Create a task</button>
                </div>`
          }
        </section>
      </div>`;
  }

  function getUserInitials(name) {
    const parts = String(name || 'Alex')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'A';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderAvatarMarkup(settings, sizeTextClass) {
    const av = (settings && settings.avatar) || { type: 'default', value: 'assets/avatar.png', color: '#4F46E5' };
    const color = av.color || '#4F46E5';
    const textCls = sizeTextClass || 'text-label-lg';

    if (av.type === 'initials') {
      return `<div class="w-full h-full flex items-center justify-center text-white font-headline font-semibold ${textCls}" style="background-color: ${escapeHtml(color)};">${escapeHtml(getUserInitials(settings && settings.userName))}</div>`;
    }
    if (av.type === 'icon') {
      return `<div class="w-full h-full flex items-center justify-center text-white" style="background-color: ${escapeHtml(color)};"><span class="material-symbols-outlined ${textCls} icon-filled" aria-hidden="true">${escapeHtml(av.value || 'bolt')}</span></div>`;
    }
    const src = av.type === 'upload' || av.type === 'url' ? av.value : 'assets/avatar.png';
    return `<img src="${escapeHtml(src || 'assets/avatar.png')}" alt="User avatar" onerror="this.onerror=null;this.src='assets/avatar.png';" class="w-full h-full object-cover">`;
  }

  function resizeImageToDataUrl(file, size) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/png', 0.9));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function renderSettingsView(state) {
    const s = state.settings;
    const isDark = theme.isDark();
    return `
      <div class="view-enter grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <div class="lg:col-span-7 flex flex-col gap-xl">
          <!-- Profile Avatar Card -->
          <section class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex items-center justify-between gap-lg flex-wrap">
            <div class="flex items-center gap-lg min-w-0">
              <div class="w-16 h-16 rounded-lg overflow-hidden border border-outline-variant dark:border-dark-outline-variant shrink-0">
                ${renderAvatarMarkup(s, 'text-headline-sm')}
              </div>
              <div class="min-w-0">
                <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Profile Avatar</h2>
                <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">Upload a photo, use an image URL, or pick a monogram/icon.</p>
              </div>
            </div>
            <div class="flex items-center gap-sm">
              <button type="button" data-open-avatar-modal class="inline-flex items-center gap-xs px-lg py-sm rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md font-semibold hover:opacity-90">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">photo_camera</span>
                <span>Change Avatar</span>
              </button>
            </div>
          </section>

          <form id="settings-form" class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex flex-col gap-lg">
          <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Workspace & Timer Preferences</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Display Name</span>
              <input name="userName" type="text" value="${escapeHtml(s.userName)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface px-md py-sm font-body text-body-md">
            </label>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Header Motto</span>
              <input name="headline" type="text" value="${escapeHtml(s.headline)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface px-md py-sm font-body text-body-md">
            </label>
          </div>

          <div class="grid grid-cols-3 gap-md">
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Focus (min)</span>
              <input name="focusMinutes" type="number" min="1" max="120" value="${Number(s.focusMinutes)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface px-md py-sm font-mono text-body-md">
            </label>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Short Break</span>
              <input name="shortBreakMinutes" type="number" min="1" max="60" value="${Number(s.shortBreakMinutes)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface px-md py-sm font-mono text-body-md">
            </label>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Long Break</span>
              <input name="longBreakMinutes" type="number" min="1" max="60" value="${Number(s.longBreakMinutes)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface px-md py-sm font-mono text-body-md">
            </label>
          </div>

          <div class="flex flex-col gap-sm pt-sm border-t border-outline-variant dark:border-dark-outline-variant">
            <label class="flex items-center justify-between gap-md cursor-pointer py-xs">
              <span class="font-body text-body-md text-on-surface dark:text-dark-on-surface">Sound effects on completion</span>
              <input name="soundEnabled" type="checkbox" ${s.soundEnabled ? 'checked' : ''} class="w-5 h-5 rounded text-primary dark:text-dark-primary">
            </label>
            <label class="flex items-center justify-between gap-md cursor-pointer py-xs">
              <span class="font-body text-body-md text-on-surface dark:text-dark-on-surface">Auto-start breaks after focus</span>
              <input name="autoStartBreaks" type="checkbox" ${s.autoStartBreaks ? 'checked' : ''} class="w-5 h-5 rounded text-primary dark:text-dark-primary">
            </label>
            <label class="flex items-center justify-between gap-md cursor-pointer py-xs">
              <span class="font-body text-body-md text-on-surface dark:text-dark-on-surface">Browser notifications</span>
              <input id="desktop-notif-toggle" name="desktopNotifications" type="checkbox" ${s.desktopNotifications ? 'checked' : ''} class="w-5 h-5 rounded text-primary dark:text-dark-primary">
            </label>
          </div>

          <div class="flex items-center justify-between pt-md border-t border-outline-variant dark:border-dark-outline-variant">
            <div class="flex items-center gap-sm">
              <button type="button" data-set-theme="light" class="px-md py-sm rounded-md font-label text-label-md border ${!isDark ? 'bg-primary-container text-on-primary-container border-primary' : 'border-outline-variant dark:border-dark-outline-variant text-on-surface-variant dark:text-dark-on-surface-variant'}">Light</button>
              <button type="button" data-set-theme="dark" class="px-md py-sm rounded-md font-label text-label-md border ${isDark ? 'bg-dark-primary-container text-dark-on-primary-container border-dark-primary' : 'border-outline-variant dark:border-dark-outline-variant text-on-surface-variant dark:text-dark-on-surface-variant'}">Dark</button>
            </div>
            <button type="submit" class="px-xl py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-lg font-semibold hover:opacity-95">Save Preferences</button>
          </div>
          </form>
        </div>

        <div class="lg:col-span-5 flex flex-col gap-xl">
          <!-- Data & Backup -->
          <section class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex flex-col gap-md">
            <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Data & Backup</h2>
            <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">All apps, tasks, and focus sessions are saved locally in your browser.</p>
            <div class="flex flex-wrap gap-sm">
              <button id="export-data-btn" type="button" class="inline-flex items-center gap-xs px-md py-sm rounded-md bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
                <span>Export JSON</span>
              </button>
              <label class="inline-flex items-center gap-xs px-md py-sm rounded-md bg-surface-container-high dark:bg-dark-surface-container-high border border-outline-variant dark:border-dark-outline-variant text-on-surface dark:text-dark-on-surface font-label text-label-md cursor-pointer">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload</span>
                <span>Import JSON</span>
                <input id="import-data-input" type="file" accept="application/json" class="sr-only">
              </label>
              <button id="reset-demo-btn" type="button" class="inline-flex items-center gap-xs px-md py-sm rounded-md bg-error-container dark:bg-dark-error-container text-on-error-container dark:text-dark-on-error-container font-label text-label-md">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">restart_alt</span>
                <span>Reset Demo Data</span>
              </button>
            </div>
          </section>

          <!-- Shortcuts -->
          <section class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex flex-col gap-md">
            <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Keyboard Shortcuts</h2>
            <ul class="flex flex-col gap-sm font-body text-body-sm">
              <li class="flex items-center justify-between"><span class="text-on-surface-variant dark:text-dark-on-surface-variant">Focus search bar</span><kbd class="px-sm py-xs rounded bg-surface-container-high dark:bg-dark-surface-container-high font-mono">/</kbd></li>
              <li class="flex items-center justify-between"><span class="text-on-surface-variant dark:text-dark-on-surface-variant">New task</span><kbd class="px-sm py-xs rounded bg-surface-container-high dark:bg-dark-surface-container-high font-mono">N</kbd></li>
              <li class="flex items-center justify-between"><span class="text-on-surface-variant dark:text-dark-on-surface-variant">New app shortcut</span><kbd class="px-sm py-xs rounded bg-surface-container-high dark:bg-dark-surface-container-high font-mono">A</kbd></li>
              <li class="flex items-center justify-between"><span class="text-on-surface-variant dark:text-dark-on-surface-variant">Toggle light/dark theme</span><kbd class="px-sm py-xs rounded bg-surface-container-high dark:bg-dark-surface-container-high font-mono">T</kbd></li>
            </ul>
          </section>

          <!-- About -->
          <section class="bg-surface-container dark:bg-dark-surface-container border border-outline-variant dark:border-dark-outline-variant rounded-xl p-xl flex items-center justify-between gap-md">
            <div>
              <h2 class="font-headline text-title-md text-on-surface dark:text-dark-on-surface">Developer</h2>
              <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant">Built by <span class="font-medium text-on-surface dark:text-dark-on-surface">Angsuman Goswami</span></p>
            </div>
            <span class="px-md py-xs rounded-full bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-mono text-label-sm">v1.0</span>
          </section>
        </div>
      </div>`;
  }

  function renderNavHighlights(stats, timerSnap) {
    const activeDesktop =
      'bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-semibold';
    const idleDesktop =
      'text-on-surface-variant dark:text-dark-on-surface-variant hover:bg-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-on-surface dark:hover:text-dark-on-surface';

    document.querySelectorAll('#desktop-nav .nav-item').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      btn.className = `nav-item w-full flex items-center justify-between gap-md px-md py-md rounded-md font-label text-label-lg transition-colors duration-state-change text-left ${
        target === uiState.activeView ? activeDesktop : idleDesktop
      }`;
    });

    document.querySelectorAll('#mobile-nav .mobile-nav-item').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      const isActive = target === uiState.activeView;
      btn.className = `mobile-nav-item relative flex flex-col items-center justify-center gap-xs py-xs rounded-md transition-colors duration-state-change ${
        isActive
          ? 'text-primary dark:text-dark-primary font-semibold'
          : 'text-on-surface-variant dark:text-dark-on-surface-variant'
      }`;
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) icon.classList.toggle('icon-filled', isActive);
    });

    const openTasksCount = store.getState().tasks.filter((t) => !t.completed).length;
    const tasksPill = document.getElementById('sidebar-tasks-pill');
    if (tasksPill) tasksPill.textContent = String(openTasksCount);

    const sidebarTimerPill = document.getElementById('sidebar-timer-pill');
    const mobileTimerDot = document.getElementById('mobile-timer-dot');
    if (sidebarTimerPill) {
      sidebarTimerPill.textContent = timerSnap.formatted;
      sidebarTimerPill.classList.toggle('hidden', !timerSnap.running);
    }
    if (mobileTimerDot) {
      mobileTimerDot.classList.toggle('hidden', !timerSnap.running);
    }

    const sidebarName = document.getElementById('sidebar-user-name');
    const sidebarSummary = document.getElementById('sidebar-focus-summary');
    if (sidebarName) sidebarName.textContent = store.getState().settings.userName || 'Alex';
    if (sidebarSummary) sidebarSummary.textContent = `${FH.formatDuration(stats.focusMinutes)} today`;
  }

  function renderNotifications(state) {
    const dot = document.getElementById('notifications-dot');
    const list = document.getElementById('notifications-list');
    const unreadCount = state.notifications.filter((n) => n.unread).length;
    if (dot) dot.classList.toggle('hidden', unreadCount === 0);
    if (!list) return;

    if (state.notifications.length === 0) {
      list.innerHTML =
        '<p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant py-md text-center">You are all caught up.</p>';
      return;
    }

    list.innerHTML = state.notifications
      .map(
        (n) => `
          <div class="p-md rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant">
            <div class="flex items-center justify-between gap-xs">
              <p class="font-label text-label-md text-on-surface dark:text-dark-on-surface">${escapeHtml(n.title)}</p>
              <span class="font-label text-label-sm text-on-surface-variant dark:text-dark-on-surface-variant shrink-0">${escapeHtml(n.time)}</span>
            </div>
            <p class="font-body text-body-sm text-on-surface-variant dark:text-dark-on-surface-variant mt-xs">${escapeHtml(n.detail)}</p>
          </div>`
      )
      .join('');
  }

  function renderAll() {
    const state = store.getState();
    const stats = store.getTodayStats();
    const timerSnap = timer.getSnapshot();

    const headlineEl = document.getElementById('header-headline');
    const sublineEl = document.getElementById('header-subline');
    if (headlineEl) headlineEl.textContent = state.settings.headline || 'Focus on what matters.';
    if (sublineEl) {
      sublineEl.textContent = `${formatHeaderDate(new Date())} • ${stats.doneTasks}/${stats.totalTasks} tasks done`;
    }

    const headerAvatarSlot = document.getElementById('header-avatar-slot');
    const sidebarAvatarSlot = document.getElementById('sidebar-avatar-slot');
    if (headerAvatarSlot) headerAvatarSlot.innerHTML = renderAvatarMarkup(state.settings, 'text-label-lg');
    if (sidebarAvatarSlot) sidebarAvatarSlot.innerHTML = renderAvatarMarkup(state.settings, 'text-label-lg');

    renderNavHighlights(stats, timerSnap);
    renderNotifications(state);

    const mainEl = document.getElementById('app-main');
    if (!mainEl) return;

    // Preserve search input cursor if currently focused
    const activeEl = document.activeElement;
    const wasSearchFocused = activeEl && activeEl.id === 'global-search-input';
    const selStart = wasSearchFocused ? activeEl.selectionStart : null;

    if (uiState.activeView === 'apps') {
      mainEl.innerHTML = renderAppsView(state);
    } else if (uiState.activeView === 'timer') {
      mainEl.innerHTML = renderTimerView(state, stats, timerSnap);
    } else if (uiState.activeView === 'tasks') {
      mainEl.innerHTML = renderTasksView(state);
    } else if (uiState.activeView === 'settings') {
      mainEl.innerHTML = renderSettingsView(state);
    } else {
      mainEl.innerHTML = renderDashboardView(state, stats, timerSnap);
    }

    if (wasSearchFocused) {
      const nextSearch = document.getElementById('global-search-input');
      if (nextSearch) {
        nextSearch.focus();
        if (selStart !== null) {
          nextSearch.setSelectionRange(selStart, selStart);
        }
      }
    }
  }

  // Smooth tick update without re-rendering full DOM every second
  function updateTimerDisplays(timerSnap) {
    const compact = document.getElementById('compact-timer-display');
    if (compact) compact.textContent = timerSnap.formatted;

    const full = document.getElementById('full-timer-display');
    if (full) full.textContent = timerSnap.formatted;

    const ring = document.getElementById('full-timer-ring');
    if (ring) {
      const circumference = 2 * Math.PI * 104;
      ring.setAttribute('stroke-dashoffset', (circumference * (1 - timerSnap.progress)).toFixed(2));
    }

    const sidebarPill = document.getElementById('sidebar-timer-pill');
    if (sidebarPill) {
      sidebarPill.textContent = timerSnap.formatted;
      sidebarPill.classList.toggle('hidden', !timerSnap.running);
    }
  }

  // Modals
  function openModal(title, bodyHtml) {
    const root = document.getElementById('modal-root');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    if (!root || !titleEl || !bodyEl) return;
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    root.classList.remove('hidden');
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.classList.add('hidden');
  }

  function openAppModal(existingApp) {
    const isEdit = Boolean(existingApp);
    const app = existingApp || {
      name: '',
      url: '',
      subtitle: '',
      category: 'work',
      iconType: 'material',
      iconValue: 'rocket_launch',
      tone: 'primary',
      pinned: true,
    };

    const html = `
      <form id="app-modal-form" class="flex flex-col gap-md">
        <input type="hidden" name="appId" value="${escapeHtml(app.id || '')}">
        <label class="flex flex-col gap-xs">
          <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">App Name *</span>
          <input name="name" type="text" required value="${escapeHtml(app.name)}" placeholder="e.g., Linear, Figma, Claude" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
        </label>
        <label class="flex flex-col gap-xs">
          <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Website URL *</span>
          <input name="url" type="text" required value="${escapeHtml(app.url)}" placeholder="https://linear.app" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
        </label>
        <div class="grid grid-cols-2 gap-md">
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Subtitle</span>
            <input name="subtitle" type="text" value="${escapeHtml(app.subtitle)}" placeholder="Issues • Work" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
          </label>
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Category</span>
            <select name="category" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
              <option value="dev" ${app.category === 'dev' ? 'selected' : ''}>Dev</option>
              <option value="work" ${app.category === 'work' ? 'selected' : ''}>Work</option>
              <option value="media" ${app.category === 'media' ? 'selected' : ''}>Media</option>
            </select>
          </label>
        </div>
        <div class="grid grid-cols-2 gap-md">
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Icon</span>
            <select name="iconValue" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
              ${
                app.iconType === 'brand'
                  ? `<option value="${escapeHtml(app.iconValue)}" selected>Brand Icon (${escapeHtml(app.iconValue)})</option>`
                  : ''
              }
              ${FH.ICON_CHOICES.map(
                (ic) =>
                  `<option value="${ic.id}" ${
                    app.iconType !== 'brand' && app.iconValue === ic.id ? 'selected' : ''
                  }>${ic.label}</option>`
              ).join('')}
            </select>
          </label>
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Badge Color</span>
            <select name="tone" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
              <option value="primary" ${app.tone === 'primary' ? 'selected' : ''}>Indigo</option>
              <option value="success" ${app.tone === 'success' ? 'selected' : ''}>Emerald</option>
              <option value="warning" ${app.tone === 'warning' ? 'selected' : ''}>Amber</option>
              <option value="error" ${app.tone === 'error' ? 'selected' : ''}>Crimson</option>
              <option value="neutral" ${app.tone === 'neutral' ? 'selected' : ''}>Neutral</option>
            </select>
          </label>
        </div>
        <label class="flex items-center gap-sm cursor-pointer pt-xs">
          <input name="pinned" type="checkbox" ${app.pinned ? 'checked' : ''} class="w-4 h-4 rounded text-primary dark:text-dark-primary">
          <span class="font-body text-body-md text-on-surface dark:text-dark-on-surface">Pin to Quick Launch</span>
        </label>
        <div class="flex items-center justify-end gap-sm pt-md">
          <button type="button" data-close-modal class="px-lg py-sm rounded-full bg-surface-container-high dark:bg-dark-surface-container-high font-label text-label-md">Cancel</button>
          <button type="submit" class="px-xl py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md font-semibold">${
            isEdit ? 'Save Changes' : 'Add App'
          }</button>
        </div>
      </form>`;

    openModal(isEdit ? 'Edit App' : 'Add New App', html);
    const nameInput = document.querySelector('#app-modal-form input[name="name"]');
    if (nameInput) nameInput.focus();
  }

  function openTaskModal(existingTask) {
    const isEdit = Boolean(existingTask);
    const task = existingTask || {
      title: '',
      priority: 'med',
      category: 'Work',
      dueDate: FH.getLocalDateKey(),
      pomodorosTarget: 1,
    };

    const html = `
      <form id="task-modal-form" class="flex flex-col gap-md">
        <input type="hidden" name="taskId" value="${escapeHtml(task.id || '')}">
        <label class="flex flex-col gap-xs">
          <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Task Title *</span>
          <input name="title" type="text" required value="${escapeHtml(task.title)}" placeholder="What needs your focus?" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
        </label>
        <div class="grid grid-cols-2 gap-md">
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Priority</span>
            <select name="priority" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="med" ${task.priority === 'med' ? 'selected' : ''}>Medium</option>
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </label>
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Category</span>
            <input name="category" type="text" value="${escapeHtml(task.category)}" placeholder="Work, Dev, Personal" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
          </label>
        </div>
        <div class="grid grid-cols-2 gap-md">
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Due Date</span>
            <input name="dueDate" type="date" value="${escapeHtml(task.dueDate || FH.getLocalDateKey())}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-mono text-body-md">
          </label>
          <label class="flex flex-col gap-xs">
            <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Focus Blocks</span>
            <input name="pomodorosTarget" type="number" min="1" max="12" value="${Number(task.pomodorosTarget || 1)}" class="rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-mono text-body-md">
          </label>
        </div>
        <div class="flex items-center justify-end gap-sm pt-md">
          <button type="button" data-close-modal class="px-lg py-sm rounded-full bg-surface-container-high dark:bg-dark-surface-container-high font-label text-label-md">Cancel</button>
          <button type="submit" class="px-xl py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md font-semibold">${
            isEdit ? 'Save Task' : 'Create Task'
          }</button>
        </div>
      </form>`;

    openModal(isEdit ? 'Edit Task' : 'New Task', html);
    const titleInput = document.querySelector('#task-modal-form input[name="title"]');
    if (titleInput) titleInput.focus();
  }

  function openAvatarModal() {
    const settings = store.getState().settings;
    const av = settings.avatar || { type: 'default', value: 'assets/avatar.png', color: '#4F46E5' };
    const currentColor = av.color || '#4F46E5';

    const html = `
      <div class="flex flex-col gap-lg">
        <!-- Preview + Upload -->
        <div class="flex items-center gap-lg">
          <div id="avatar-modal-preview" class="w-20 h-20 rounded-xl overflow-hidden border border-outline-variant dark:border-dark-outline-variant shrink-0">
            ${renderAvatarMarkup(settings, 'text-headline-md')}
          </div>
          <div class="flex flex-col gap-sm min-w-0 flex-1">
            <label class="inline-flex items-center justify-center gap-xs px-lg py-sm rounded-full bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md font-semibold cursor-pointer hover:opacity-95">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload</span>
              <span>Upload Photo</span>
              <input id="avatar-upload-input" type="file" accept="image/*" class="sr-only">
            </label>
            <button type="button" data-avatar-reset class="inline-flex items-center justify-center gap-xs px-lg py-xs rounded-full bg-surface-container-high dark:bg-dark-surface-container-high text-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm hover:text-on-surface dark:hover:text-dark-on-surface">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">restart_alt</span>
              <span>Reset to Default</span>
            </button>
          </div>
        </div>

        <!-- Presets -->
        <div class="flex flex-col gap-xs">
          <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Quick Presets</span>
          <div class="grid grid-cols-4 gap-sm">
            <button type="button" data-avatar-preset="default" title="Default Photo" class="h-12 rounded-md overflow-hidden border ${av.type === 'default' ? 'border-primary ring-2 ring-primary/40' : 'border-outline-variant dark:border-dark-outline-variant'}">
              <img src="assets/avatar.png" alt="Default avatar" class="w-full h-full object-cover">
            </button>
            <button type="button" data-avatar-preset="initials" title="Initials Monogram" class="h-12 rounded-md font-headline font-semibold text-title-md text-white flex items-center justify-center border ${av.type === 'initials' ? 'border-primary ring-2 ring-primary/40' : 'border-outline-variant dark:border-dark-outline-variant'}" style="background-color: ${escapeHtml(currentColor)};">
              ${escapeHtml(getUserInitials(settings.userName))}
            </button>
            ${FH.AVATAR_ICONS.map(
              (ic) => `
              <button type="button" data-avatar-preset="icon:${ic}" title="${ic}" class="h-12 rounded-md text-white flex items-center justify-center border ${av.type === 'icon' && av.value === ic ? 'border-primary ring-2 ring-primary/40' : 'border-outline-variant dark:border-dark-outline-variant'}" style="background-color: ${escapeHtml(currentColor)};">
                <span class="material-symbols-outlined text-[22px] icon-filled" aria-hidden="true">${ic}</span>
              </button>`
            ).join('')}
          </div>
        </div>

        <!-- Color Swatches for Monogram / Icon -->
        <div class="flex flex-col gap-xs">
          <span class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Accent Color (for Initials & Icons)</span>
          <div class="flex items-center gap-sm flex-wrap">
            ${FH.AVATAR_COLORS.map(
              (c) => `
              <button type="button" data-avatar-color="${c}" aria-label="Select color ${c}" class="w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${currentColor === c ? 'border-on-surface dark:border-dark-on-surface scale-110' : 'border-transparent'}" style="background-color: ${c};"></button>`
            ).join('')}
          </div>
        </div>

        <!-- Image URL -->
        <form id="avatar-url-form" class="flex flex-col gap-xs pt-sm border-t border-outline-variant dark:border-dark-outline-variant">
          <label for="avatar-url-input" class="font-label text-label-md text-on-surface-variant dark:text-dark-on-surface-variant">Or Paste Image URL</label>
          <div class="flex items-center gap-sm">
            <input id="avatar-url-input" name="avatarUrl" type="url" value="${av.type === 'url' ? escapeHtml(av.value) : ''}" placeholder="https://example.com/avatar.png" class="flex-1 min-w-0 rounded-md bg-surface-container-low dark:bg-dark-surface-container-low border border-outline-variant dark:border-dark-outline-variant px-md py-sm font-body text-body-md">
            <button type="submit" class="px-lg py-sm rounded-md bg-primary-container dark:bg-dark-primary-container text-on-primary-container dark:text-dark-on-primary-container font-label text-label-md font-semibold shrink-0">Apply</button>
          </div>
        </form>
      </div>`;

    openModal('Change Avatar', html);
  }

  function switchView(view) {
    uiState.activeView = view;
    renderAll();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindGlobalEvents() {
    // Theme toggle
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const isDark = theme.toggle();
        if (uiState.activeView === 'settings') renderAll();
        showToast(`Switched to ${isDark ? 'dark' : 'light'} theme`);
      });
    }

    // Notifications drawer toggle
    const notifBtn = document.getElementById('notifications-btn');
    const notifPanel = document.getElementById('notifications-panel');
    if (notifBtn && notifPanel) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = notifPanel.classList.contains('hidden');
        notifPanel.classList.toggle('hidden', !willOpen);
        notifBtn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) {
          store.markAllNotificationsRead();
        }
      });
      document.addEventListener('click', (e) => {
        if (!notifPanel.classList.contains('hidden') && !notifPanel.contains(e.target) && e.target !== notifBtn) {
          notifPanel.classList.add('hidden');
          notifBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const clearNotifsBtn = document.getElementById('clear-notifications-btn');
    if (clearNotifsBtn) {
      clearNotifsBtn.addEventListener('click', () => {
        store.clearNotifications();
        showToast('Notifications cleared');
      });
    }

    // Modal close handlers
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const modalRoot = document.getElementById('modal-root');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modalRoot) {
      modalRoot.addEventListener('click', (e) => {
        if (e.target === modalRoot || e.target.closest('[data-close-modal]')) {
          closeModal();
        }
      });
    }

    // Delegated clicks across body
    document.body.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-avatar-modal]')) {
        openAvatarModal();
        return;
      }

      const presetBtn = e.target.closest('[data-avatar-preset]');
      if (presetBtn) {
        const preset = presetBtn.getAttribute('data-avatar-preset');
        const current = store.getState().settings.avatar || { color: '#4F46E5' };
        let nextAvatar;
        if (preset === 'default') {
          nextAvatar = { type: 'default', value: 'assets/avatar.png', color: current.color || '#4F46E5' };
        } else if (preset === 'initials') {
          nextAvatar = { type: 'initials', value: '', color: current.color || '#4F46E5' };
        } else if (preset && preset.startsWith('icon:')) {
          nextAvatar = { type: 'icon', value: preset.slice(5), color: current.color || '#4F46E5' };
        }
        if (nextAvatar) {
          store.updateSettings({ avatar: nextAvatar });
          openAvatarModal();
          showToast('Avatar updated', 'success');
        }
        return;
      }

      const colorBtn = e.target.closest('[data-avatar-color]');
      if (colorBtn) {
        const color = colorBtn.getAttribute('data-avatar-color');
        const current = store.getState().settings.avatar || { type: 'initials', value: '' };
        const nextType = current.type === 'icon' ? 'icon' : 'initials';
        store.updateSettings({
          avatar: { type: nextType, value: current.value || '', color },
        });
        openAvatarModal();
        showToast('Avatar color updated', 'success');
        return;
      }

      if (e.target.closest('[data-avatar-reset]')) {
        store.updateSettings({
          avatar: { type: 'default', value: 'assets/avatar.png', color: '#4F46E5' },
        });
        openAvatarModal();
        showToast('Avatar reset to default');
        return;
      }

      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        switchView(navTarget.getAttribute('data-nav'));
        return;
      }

      const catBtn = e.target.closest('[data-cat]');
      if (catBtn) {
        uiState.appCategory = catBtn.getAttribute('data-cat');
        renderAll();
        return;
      }

      if (e.target.closest('#clear-search-btn')) {
        uiState.searchQuery = '';
        renderAll();
        return;
      }

      if (e.target.closest('[data-open-add-app]')) {
        openAppModal(null);
        return;
      }

      const editAppBtn = e.target.closest('[data-edit-app]');
      if (editAppBtn) {
        const id = editAppBtn.getAttribute('data-edit-app');
        const app = store.getState().apps.find((a) => a.id === id);
        if (app) openAppModal(app);
        return;
      }

      const deleteAppBtn = e.target.closest('[data-delete-app]');
      if (deleteAppBtn) {
        const id = deleteAppBtn.getAttribute('data-delete-app');
        store.deleteApp(id);
        showToast('App removed');
        return;
      }

      const pinAppBtn = e.target.closest('[data-pin-app]');
      if (pinAppBtn) {
        const id = pinAppBtn.getAttribute('data-pin-app');
        const app = store.getState().apps.find((a) => a.id === id);
        if (app) {
          store.updateApp(id, { pinned: !app.pinned });
          showToast(app.pinned ? 'Unpinned app' : 'Pinned app');
        }
        return;
      }

      const launchLink = e.target.closest('[data-launch-app]');
      if (launchLink) {
        store.recordAppLaunch(launchLink.getAttribute('data-launch-app'));
        return;
      }

      if (e.target.closest('[data-open-add-task]')) {
        openTaskModal(null);
        return;
      }

      const editTaskBtn = e.target.closest('[data-edit-task]');
      if (editTaskBtn) {
        const id = editTaskBtn.getAttribute('data-edit-task');
        const task = store.getState().tasks.find((t) => t.id === id);
        if (task) openTaskModal(task);
        return;
      }

      const deleteTaskBtn = e.target.closest('[data-delete-task]');
      if (deleteTaskBtn) {
        store.deleteTask(deleteTaskBtn.getAttribute('data-delete-task'));
        showToast('Task deleted');
        return;
      }

      const focusTaskBtn = e.target.closest('[data-focus-task]');
      if (focusTaskBtn) {
        const taskId = focusTaskBtn.getAttribute('data-focus-task');
        timer.setMode('focus');
        timer.setLinkedTask(taskId);
        switchView('timer');
        showToast('Task linked to Focus Timer');
        return;
      }

      if (e.target.closest('#clear-completed-tasks-btn')) {
        store.clearCompletedTasks();
        showToast('Completed tasks cleared');
        return;
      }

      const taskStatusBtn = e.target.closest('[data-task-status]');
      if (taskStatusBtn) {
        uiState.taskStatusFilter = taskStatusBtn.getAttribute('data-task-status');
        renderAll();
        return;
      }

      // Timer buttons
      if (e.target.closest('#compact-timer-toggle') || e.target.closest('#full-timer-toggle')) {
        timer.toggle();
        renderAll();
        return;
      }
      if (e.target.closest('#compact-timer-reset') || e.target.closest('#full-timer-reset')) {
        timer.reset();
        renderAll();
        return;
      }
      if (e.target.closest('#full-timer-complete')) {
        timer.completeNow();
        showToast('Session completed and logged!', 'success');
        return;
      }

      const modeBtn = e.target.closest('[data-timer-mode]');
      if (modeBtn) {
        timer.setMode(modeBtn.getAttribute('data-timer-mode'));
        renderAll();
        return;
      }

      // Settings quick actions
      const themeSetBtn = e.target.closest('[data-set-theme]');
      if (themeSetBtn) {
        const targetTheme = themeSetBtn.getAttribute('data-set-theme');
        theme.apply(targetTheme);
        renderAll();
        return;
      }

      if (e.target.closest('#export-data-btn')) {
        const blob = new Blob([store.exportJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `focushub-backup-${FH.getLocalDateKey()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup exported', 'success');
        return;
      }

      if (e.target.closest('#reset-demo-btn')) {
        if (global.confirm('Reset all apps, tasks, and today’s stats back to defaults?')) {
          timer.reset();
          store.resetToDefaults();
          showToast('Reset to default workspace');
        }
      }
    });

    // Delegated input & change listeners
    document.body.addEventListener('input', (e) => {
      if (e.target.id === 'global-search-input') {
        uiState.searchQuery = e.target.value;
        renderAll();
      }
    });

    document.body.addEventListener('change', (e) => {
      const toggleTaskEl = e.target.closest('[data-toggle-task]');
      if (toggleTaskEl) {
        const id = toggleTaskEl.getAttribute('data-toggle-task');
        const wasDone = store.getState().tasks.find((t) => t.id === id)?.completed;
        store.toggleTask(id);
        if (!wasDone && store.getState().settings.soundEnabled) {
          audio.playTaskComplete();
        }
        return;
      }

      if (e.target.id === 'timer-task-select') {
        timer.setLinkedTask(e.target.value || null);
        return;
      }

      if (e.target.id === 'task-priority-filter') {
        uiState.taskPriorityFilter = e.target.value;
        renderAll();
        return;
      }

      if (e.target.id === 'desktop-notif-toggle' && e.target.checked && 'Notification' in global) {
        if (global.Notification.permission === 'default') {
          global.Notification.requestPermission().then((perm) => {
            if (perm !== 'granted') {
              e.target.checked = false;
              showToast('Notification permission denied', 'error');
            }
          });
        }
      }

      if (e.target.id === 'avatar-upload-input' && e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        resizeImageToDataUrl(file, 256)
          .then((dataUrl) => {
            const current = store.getState().settings.avatar || { color: '#4F46E5' };
            store.updateSettings({
              avatar: { type: 'upload', value: dataUrl, color: current.color || '#4F46E5' },
            });
            openAvatarModal();
            showToast('Avatar photo uploaded', 'success');
          })
          .catch(() => {
            showToast('Could not process that image file', 'error');
          });
        return;
      }

      if (e.target.id === 'import-data-input' && e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            store.importJson(String(reader.result || ''));
            timer.syncDurationsFromSettings();
            showToast('Backup imported successfully', 'success');
          } catch (err) {
            showToast('Invalid JSON backup file', 'error');
          }
        };
        reader.readAsText(e.target.files[0]);
      }
    });

    // Delegated form submissions
    document.body.addEventListener('submit', (e) => {
      const formId = e.target && e.target.getAttribute ? e.target.getAttribute('id') : '';
      if (formId === 'quick-task-form') {
        e.preventDefault();
        const input = document.getElementById('quick-task-input');
        const title = input ? input.value.trim() : '';
        if (!title) return;
        store.addTask({ title, priority: 'med', category: 'Work' });
        showToast('Task added', 'success');
        return;
      }

      if (formId === 'app-modal-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const id = String(fd.get('appId') || '');
        const iconValue = String(fd.get('iconValue') || 'rocket_launch');
        const payload = {
          name: String(fd.get('name') || '').trim(),
          url: String(fd.get('url') || '').trim(),
          subtitle: String(fd.get('subtitle') || '').trim(),
          category: String(fd.get('category') || 'work'),
          iconType: FH.BRAND_SVGS[iconValue] ? 'brand' : 'material',
          iconValue,
          tone: String(fd.get('tone') || 'primary'),
          pinned: fd.get('pinned') === 'on',
        };
        if (!payload.name || !payload.url) return;
        if (id) {
          store.updateApp(id, payload);
          showToast('App updated', 'success');
        } else {
          store.addApp(payload);
          showToast('App added to Quick Launch', 'success');
        }
        closeModal();
        return;
      }

      if (formId === 'task-modal-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const id = String(fd.get('taskId') || '');
        const payload = {
          title: String(fd.get('title') || '').trim(),
          priority: String(fd.get('priority') || 'med'),
          category: String(fd.get('category') || 'Work').trim(),
          dueDate: String(fd.get('dueDate') || FH.getLocalDateKey()),
          pomodorosTarget: Math.max(1, Number(fd.get('pomodorosTarget')) || 1),
        };
        if (!payload.title) return;
        if (id) {
          store.updateTask(id, payload);
          showToast('Task updated', 'success');
        } else {
          store.addTask(payload);
          showToast('Task created', 'success');
        }
        closeModal();
        return;
      }

      if (formId === 'avatar-url-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rawUrl = String(fd.get('avatarUrl') || '').trim();
        if (!rawUrl) return;
        const current = store.getState().settings.avatar || { color: '#4F46E5' };
        store.updateSettings({
          avatar: { type: 'url', value: FH.normalizeUrl(rawUrl), color: current.color || '#4F46E5' },
        });
        openAvatarModal();
        showToast('Avatar URL updated', 'success');
        return;
      }

      if (formId === 'settings-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        store.updateSettings({
          userName: String(fd.get('userName') || 'Alex').trim() || 'Alex',
          headline: String(fd.get('headline') || 'Focus on what matters.').trim() || 'Focus on what matters.',
          focusMinutes: Math.max(1, Math.min(120, Number(fd.get('focusMinutes')) || 25)),
          shortBreakMinutes: Math.max(1, Math.min(60, Number(fd.get('shortBreakMinutes')) || 5)),
          longBreakMinutes: Math.max(1, Math.min(60, Number(fd.get('longBreakMinutes')) || 15)),
          soundEnabled: fd.get('soundEnabled') === 'on',
          autoStartBreaks: fd.get('autoStartBreaks') === 'on',
          desktopNotifications: fd.get('desktopNotifications') === 'on',
        });
        timer.syncDurationsFromSettings();
        showToast('Preferences saved', 'success');
      }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        if (notifPanel && !notifPanel.classList.contains('hidden')) {
          notifPanel.classList.add('hidden');
        }
        return;
      }

      const tag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        const search = document.getElementById('global-search-input');
        if (search) {
          search.focus();
        } else {
          switchView('dashboard');
          global.setTimeout(() => {
            const s = document.getElementById('global-search-input');
            if (s) s.focus();
          }, 50);
        }
      } else if (e.key.toLowerCase() === 't') {
        const isDark = theme.toggle();
        if (uiState.activeView === 'settings') renderAll();
        showToast(`Switched to ${isDark ? 'dark' : 'light'} theme`);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openTaskModal(null);
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openAppModal(null);
      }
    });
  }

  function init() {
    theme.init();
    bindGlobalEvents();
    store.subscribe(() => renderAll());
    timer.subscribe((snap) => updateTimerDisplays(snap));
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
