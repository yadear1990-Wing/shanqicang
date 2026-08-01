/* ============================================================
   善器仓 · Habit — 习惯打卡
   每日坚持 · 连续天数 · 周视图可视化
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, Modal, confirmBox, todayKey, fmtDate, NS } = window.SQC;

  // 星期首字（周日~周六）
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  // 删除按钮图标（自带尺寸，避免依赖外部 CSS）
  const DEL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>';

  /* ---------- 数据读写 ---------- */
  const getHabits = () => Store.get('habits', []);
  const saveHabits = (list) => Store.set('habits', list);

  /* ---------- 连续打卡天数 ---------- */
  // 从今天往前数连续有记录的天数；今天未打卡则从昨天起算（今日尚未中断）
  function calcStreak(logs) {
    let streak = 0;
    const d = new Date();
    if (!logs[todayKey()]) d.setDate(d.getDate() - 1);
    while (logs[fmtDate(d)]) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  /* ---------- 最近 7 天周视图 ---------- */
  function renderWeek(logs) {
    const today = todayKey();
    const cells = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = fmtDate(d);
      const isDone = !!logs[key];
      const isToday = key === today;
      cells.push(
        `<div class="habit-day${isDone ? ' done' : ''}${isToday ? ' today' : ''}" title="${esc(key)}">${WEEK[d.getDay()]}</div>`
      );
    }
    return cells.join('');
  }

  /* ---------- 渲染习惯网格 ---------- */
  function render() {
    const list = getHabits();
    const grid = $('#habitGrid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty"><p>还没有习惯，点击「新建习惯」开始坚持吧</p></div>`;
      return;
    }
    grid.innerHTML = list.map(h => {
      const logs = h.logs || {};
      const streak = calcStreak(logs);
      const todayDone = !!logs[todayKey()];
      return `
      <div class="habit-card" data-id="${esc(h.id)}">
        <div class="habit-head">
          <div class="habit-ic">${esc(h.icon || '✨')}</div>
          <div class="habit-name">${esc(h.name)}</div>
          <div class="habit-streak">🔥${streak}</div>
        </div>
        <div class="habit-week">${renderWeek(logs)}</div>
        <div class="habit-actions">
          <button class="habit-check${todayDone ? ' done' : ''}" data-act="check">${todayDone ? '✓ 今日已打卡' : '打卡'}</button>
          <button class="habit-mini-del" data-act="del" title="删除习惯">${DEL_ICON}</button>
        </div>
      </div>`;
    }).join('');

    // 绑定每张卡片操作
    $$('.habit-card', grid).forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-act="check"]').addEventListener('click', () => toggleCheck(id));
      card.querySelector('[data-act="del"]').addEventListener('click', () => delHabit(id));
    });
  }

  /* ---------- 切换今日打卡状态 ---------- */
  function toggleCheck(id) {
    const list = getHabits();
    const h = list.find(x => x.id === id);
    if (!h) return;
    h.logs = h.logs || {};
    const t = todayKey();
    const willCheck = !h.logs[t];
    if (willCheck) h.logs[t] = true;
    else delete h.logs[t];
    saveHabits(list);
    render();
    toast(willCheck ? '打卡成功，继续加油' : '已取消今日打卡', willCheck ? 'success' : 'info');
  }

  /* ---------- 新建习惯（Modal 表单）---------- */
  function habitForm() {
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field">
        <label>习惯名称</label>
        <input class="input" id="hName" placeholder="如：每日阅读" maxlength="12">
      </div>
      <div class="field">
        <label>图标（1-2 字或 emoji）</label>
        <input class="input" id="hIcon" placeholder="如：📚 留空取名称首字" maxlength="4">
      </div>
      <div class="row gap" style="justify-content:flex-end;margin-top:6px">
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">创建习惯</button>
      </div>`;
    Modal.openNode(node, { title: '新建习惯' });
    const nameEl = node.querySelector('#hName');
    const iconEl = node.querySelector('#hIcon');
    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const name = nameEl.value.trim();
      if (!name) { toast('请输入习惯名称', 'error'); nameEl.focus(); return; }
      const icon = iconEl.value.trim() || name.slice(0, 1) || '✨';
      const list = getHabits();
      list.push({ id: uid(), name, icon, created: Date.now(), logs: {} });
      saveHabits(list);
      Modal.close();
      render();
      toast('习惯已创建，开始坚持吧', 'success');
    };
    // 回车提交
    nameEl.addEventListener('keydown', e => { if (e.key === 'Enter') iconEl.focus(); });
    iconEl.addEventListener('keydown', e => { if (e.key === 'Enter') node.querySelector('[data-act="save"]').click(); });
    setTimeout(() => nameEl.focus(), 60);
  }

  /* ---------- 删除习惯 ---------- */
  async function delHabit(id) {
    const list = getHabits();
    const h = list.find(x => x.id === id);
    if (!h) return;
    if (await confirmBox(`删除习惯「${h.name}」？所有打卡记录将一并清除。`, { danger: true, okText: '删除' })) {
      saveHabits(list.filter(x => x.id !== id));
      render();
      toast('已删除', 'success');
    }
  }

  /* ---------- 注册模块 ---------- */
  NS.modules.habit = {
    init() {
      $('#habitAdd').addEventListener('click', habitForm);
      render();
    },
    onShow() { render(); }
  };
})();
