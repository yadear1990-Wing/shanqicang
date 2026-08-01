/* ============================================================
   善器仓 · FocusFlow — 待办清单 + 番茄钟 + iframe 内嵌
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, ICONS, confirmBox, todayKey, NS } = window.SQC;

  /* ---------- iframe Embed ---------- */
  const FF_URL = 'https://todo.nengrongzhihe.com';
  let iframeLoaded = false;
  let currentMode = Store.get('ffMode', 'embed');

  function loadIframe() {
    const iframe = $('#ffIframe');
    const wrap = $('#ffEmbed');
    if (iframe.src === 'about:blank' || iframe.src === '') {
      wrap.classList.add('loading');
      iframe.src = FF_URL;
      iframe.addEventListener('load', () => {
        wrap.classList.remove('loading');
        iframeLoaded = true;
      }, { once: true });
    }
  }

  function switchMode(mode) {
    currentMode = mode;
    Store.set('ffMode', mode);
    const embed = $('#ffEmbed');
    const native = $('#ffNative');
    $$('.ff-mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    if (mode === 'embed') {
      embed.classList.remove('hidden');
      native.classList.add('hidden');
      loadIframe();
    } else {
      embed.classList.add('hidden');
      native.classList.remove('hidden');
    }
  }

  function initModeTabs() {
    $$('#ffModeTabs .ff-mode-tab').forEach(tab => {
      tab.addEventListener('click', () => switchMode(tab.dataset.mode));
    });
  }

  /* ---------- State ---------- */
  let todos = Store.get('todos', []);
  let ffConfig = Store.get('ffConfig', { focus: 25, brk: 5, long: 15, longEvery: 4 });
  let ffStats = Store.get('ffStats', { date: todayKey(), todayCount: 0, totalCount: 0, totalMin: 0 });
  let filter = 'all';
  let activeTodoId = null;       // 当前关联的待办
  let timer = { mode: 'focus', remaining: 0, total: 0, running: false, handle: null, cycle: 0 };

  const saveTodos = () => Store.set('todos', todos);
  const saveConfig = () => Store.set('ffConfig', ffConfig);
  const saveStats = () => Store.set('ffStats', ffStats);

  function resetDay() {
    if (ffStats.date !== todayKey()) {
      ffStats.date = todayKey(); ffStats.todayCount = 0; saveStats();
    }
  }

  /* ---------- Todos ---------- */
  function getFiltered() {
    if (filter === 'active') return todos.filter(t => !t.done);
    if (filter === 'done') return todos.filter(t => t.done);
    return todos;
  }

  function renderTodos() {
    const list = $('#todoList');
    const items = getFiltered();
    if (!items.length) {
      list.innerHTML = `<div class="empty"><p>${filter === 'all' ? '还没有待办，添加一个开始专注吧' : '暂无内容'}</p></div>`;
    } else {
      list.innerHTML = items.map(t => `
        <li class="todo-item ${t.done ? 'done' : ''} ${activeTodoId === t.id ? 'active' : ''}" data-id="${esc(t.id)}">
          <label class="chk"><input type="checkbox" ${t.done ? 'checked' : ''}><span class="box"></span></label>
          <span class="todo-text">${esc(t.text)}</span>
          ${t.pomo ? `<span class="todo-pomo">🍅${t.pomo}</span>` : ''}
          <button class="todo-del" title="删除">${ICONS.trash}</button>
        </li>`).join('');
    }
    const active = todos.filter(t => !t.done).length;
    $('#todoSummary').textContent = `${active} 项待办 · 共 ${todos.length} 项`;
    const navCount = $('#nav-todo-count');
    if (navCount) {
      navCount.textContent = active;
      navCount.style.display = active ? '' : 'none';
    }

    $$('.todo-item', list).forEach(el => {
      const id = el.dataset.id;
      el.querySelector('.chk input').addEventListener('change', () => toggleTodo(id));
      el.querySelector('.todo-text').addEventListener('click', () => selectTodo(id));
      el.querySelector('.todo-del').addEventListener('click', e => { e.stopPropagation(); delTodo(id); });
    });
  }

  function addTodo(text) {
    text = (text || '').trim();
    if (!text) return;
    todos.unshift({ id: uid(), text, done: false, pomo: 0, created: Date.now() });
    saveTodos(); renderTodos(); toast('已添加待办', 'success');
  }
  function toggleTodo(id) {
    const t = todos.find(x => x.id === id); if (!t) return;
    t.done = !t.done; if (t.done && activeTodoId === id) activeTodoId = null;
    saveTodos(); renderTodos(); updatePhaseLabel();
  }
  function delTodo(id) {
    todos = todos.filter(x => x.id !== id);
    if (activeTodoId === id) activeTodoId = null;
    saveTodos(); renderTodos(); updatePhaseLabel();
  }
  function selectTodo(id) {
    const t = todos.find(x => x.id === id);
    if (!t || t.done) return;
    activeTodoId = activeTodoId === id ? null : id;
    renderTodos(); updatePhaseLabel();
  }
  function clearDone() {
    const n = todos.filter(t => t.done).length;
    if (!n) { toast('没有已完成的待办'); return; }
    todos = todos.filter(t => !t.done);
    saveTodos(); renderTodos(); toast(`已清除 ${n} 项`, 'success');
  }

  /* ---------- Pomodoro ---------- */
  const RING_LEN = 2 * Math.PI * 88;
  function setupRing() { const el = $('#ringFg'); if (el) el.style.strokeDasharray = RING_LEN; }
  const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 3l14 9-14 9V3z"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  function setStartBtn(svg, label) { $('#ffStart').innerHTML = svg + ' ' + label; }

  function modeMinutes(m) { return m === 'focus' ? ffConfig.focus : (m === 'brk' ? ffConfig.brk : ffConfig.long); }
  function modeLabel(m) { return m === 'focus' ? '专注时段' : (m === 'brk' ? '短休片刻' : '长休放松'); }

  function setTimer(mode, autoStart = false) {
    clearInterval(timer.handle);
    timer.mode = mode;
    timer.total = modeMinutes(mode) * 60;
    timer.remaining = timer.total;
    timer.running = false;
    paint();
    updatePhaseLabel();
    setStartBtn(PLAY_SVG, timer.mode === 'focus' ? '开始专注' : '开始休息');
    if (autoStart) start();
  }

  function updatePhaseLabel() {
    $('#ffPhase').textContent = timer.mode === 'focus'
      ? (activeTodoId ? '专注 · ' + (todos.find(t => t.id === activeTodoId)?.text || '').slice(0, 14) : '专注时段')
      : modeLabel(timer.mode);
  }

  function start() {
    if (timer.running) { pause(); return; }
    if (timer.remaining <= 0) { setTimer(timer.mode); }
    timer.running = true;
    setStartBtn(PAUSE_SVG, '暂停');
    timer.handle = setInterval(() => {
      timer.remaining--;
      paint();
      if (timer.remaining <= 0) finish();
    }, 1000);
  }
  function pause() {
    timer.running = false;
    clearInterval(timer.handle);
    setStartBtn(PLAY_SVG, '继续');
    document.title = (NS.modules.focusflow && NS.modules.focusflow._origTitle) || document.title;
  }
  function finish() {
    clearInterval(timer.handle);
    timer.running = false;
    if (timer.mode === 'focus') {
      resetDay();
      ffStats.todayCount++; ffStats.totalCount++; ffStats.totalMin += ffConfig.focus;
      saveStats();
      if (activeTodoId) {
        const t = todos.find(x => x.id === activeTodoId);
        if (t) { t.pomo = (t.pomo || 0) + 1; saveTodos(); }
      }
      timer.cycle++;
      toast('专注完成！来休息一下吧 🍅', 'success');
      notify('专注完成', '一段专注已结束，起身放松一下');
      setTimer(timer.cycle % ffConfig.longEvery === 0 ? 'long' : 'brk', true);
    } else {
      toast('休息结束，继续专注！', 'success');
      notify('休息结束', '准备开始下一段专注');
      setTimer('focus', true);
    }
    renderStats(); renderTodos();
    document.title = (NS.modules.focusflow && NS.modules.focusflow._origTitle) || document.title;
  }
  function skip() {
    if (!timer.running && timer.remaining === timer.total) return;
    clearInterval(timer.handle); timer.running = false;
    timer.remaining = 0;
    finish();
  }

  function paint() {
    const p = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
    $('#ffTime').textContent = p(Math.max(0, timer.remaining));
    const pct = timer.total ? timer.remaining / timer.total : 0;
    const ring = $('#ringFg');
    ring.style.strokeDashoffset = RING_LEN * (1 - pct);
    const color = timer.mode === 'focus' ? 'var(--accent-2)' : 'var(--ok)';
    ring.style.stroke = color;
    if (timer.running && timer.mode === 'focus') {
      document.title = `专注 ${p(timer.remaining)} · 善器仓`;
    }
  }

  function renderStats() {
    resetDay();
    $('#ffTodayCount').textContent = ffStats.todayCount;
    $('#ffTotalCount').textContent = ffStats.totalCount;
    $('#ffFocusMin').textContent = ffStats.totalMin;
  }

  function notify(title, body) {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body });
    } catch (e) {}
  }

  /* ---------- Config ---------- */
  function initConfig() {
    $('#cfgFocus').value = ffConfig.focus;
    $('#cfgBreak').value = ffConfig.brk;
    $('#cfgLong').value = ffConfig.long;
    [['#cfgFocus', 'focus'], ['#cfgBreak', 'brk'], ['#cfgLong', 'long']].forEach(([sel, key]) => {
      $(sel).addEventListener('change', () => {
        const v = Math.max(1, parseInt($(sel).value, 10) || 1);
        ffConfig[key] = v; $(sel).value = v; saveConfig();
        if (!timer.running && timer.mode === (key === 'focus' ? 'focus' : (key === 'brk' ? 'brk' : 'long'))) setTimer(timer.mode);
        toast('已保存设置', 'success');
      });
    });
  }

  /* ---------- Bind ---------- */
  function bind() {
    $('#todoAdd').addEventListener('click', () => { addTodo($('#todoInput').value); $('#todoInput').value = ''; });
    $('#todoInput').addEventListener('keydown', e => { if (e.key === 'Enter') { addTodo(e.target.value); e.target.value = ''; } });
    $('#todoClearDone').addEventListener('click', clearDone);
    $$('#todoFilter .tab').forEach(t => t.addEventListener('click', () => {
      $$('#todoFilter .tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active'); filter = t.dataset.filter; renderTodos();
    }));
    $('#ffStart').addEventListener('click', start);
    $('#ffReset').addEventListener('click', () => { setTimer('focus'); toast('已重置'); });
    $('#ffSkip').addEventListener('click', skip);
  }

  /* ---------- Register ---------- */
  NS.modules.focusflow = {
    init() {
      this._origTitle = document.title;
      // FocusFlow 独立视图不存在时（通过 iframe modal 方式集成），跳过 DOM 相关初始化
      if (!$('#ffStart')) { resetDay(); return; }
      initModeTabs();
      resetDay();
      setupRing();
      setTimer('focus');
      renderTodos(); renderStats(); initConfig(); bind();
      if (typeof Notification !== 'undefined' && Notification && Notification.permission === 'default') {
        // 不主动弹，首次开始专注时再请求
        $('#ffStart').addEventListener('click', () => { try { Notification.requestPermission(); } catch (e) {} }, { once: true });
      }
      // 初始化模式
      switchMode(currentMode);
    },
    onShow() {
      // FocusFlow 独立视图不存在时跳过
      if (!$('#ffStart')) return;
      // 切换到 FocusFlow 时，如果为 embed 模式则加载 iframe
      if (currentMode === 'embed') loadIframe();
      renderTodos(); renderStats(); updatePhaseLabel();
    }
  };
})();
