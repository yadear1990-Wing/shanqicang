/* ============================================================
   善器仓 · Finance — 记账本
   收支管理 · 月度汇总 · Canvas 图表可视化
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, confirmBox, todayKey, NS } = window.SQC;

  /* ---------- 分类配置 ---------- */
  const CATS = {
    expense: ['餐饮', '交通', '购物', '娱乐', '运维', '住房', '其他'],
    income: ['工资', '副业', '理财', '其他']
  };
  // 分类对应图标（emoji）
  const CAT_ICON = {
    '餐饮': '🍔', '交通': '🚗', '购物': '🛍️', '娱乐': '🎮',
    '运维': '🛠️', '住房': '🏠', '其他': '📦',
    '工资': '💰', '副业': '💼', '理财': '📈'
  };
  const iconOf = (cat) => CAT_ICON[cat] || '📦';

  // 删除按钮图标（自带尺寸，避免依赖外部 CSS）
  const DEL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>';

  /* ---------- 当前状态 ---------- */
  let curType = 'expense';      // 当前录入类型
  let curCat = CATS.expense[0]; // 当前选中分类

  /* ---------- 数据读写 ---------- */
  const getRecords = () => Store.get('records', []);
  const saveRecords = (list) => Store.set('records', list);

  /* ---------- 统计卡片 ---------- */
  function renderStats() {
    const list = getRecords();
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let income = 0, expense = 0;
    list.forEach(r => {
      if (r.date && r.date.startsWith(ym)) {
        if (r.type === 'income') income += Number(r.amount) || 0;
        else expense += Number(r.amount) || 0;
      }
    });
    const balance = income - expense;
    const fmt = n => n.toFixed(2);
    $('#finStats').innerHTML = `
      <div class="fin-stat-card income">
        <div class="lbl">本月收入</div>
        <div class="val">¥${fmt(income)}</div>
      </div>
      <div class="fin-stat-card expense">
        <div class="lbl">本月支出</div>
        <div class="val">¥${fmt(expense)}</div>
      </div>
      <div class="fin-stat-card balance">
        <div class="lbl">本月结余</div>
        <div class="val">¥${fmt(balance)}</div>
      </div>`;
  }

  /* ---------- 分类标签 ---------- */
  function renderTags() {
    const cats = CATS[curType];
    // 切换类型时若当前分类不在新类型中，回退到首项
    if (!cats.includes(curCat)) curCat = cats[0];
    $('#finTags').innerHTML = cats.map(c =>
      `<button class="fin-tag${c === curCat ? ' active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');
  }

  /* ---------- 月度图表（Canvas 手绘柱状图）---------- */
  function renderChart() {
    const list = getRecords();
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // 按日汇总收支
    const expByDay = new Array(daysInMonth).fill(0);
    const incByDay = new Array(daysInMonth).fill(0);
    list.forEach(r => {
      if (!r.date) return;
      const parts = r.date.split('-').map(Number);
      if (parts[0] === year && parts[1] === month + 1) {
        const idx = parts[2] - 1;
        if (r.type === 'income') incByDay[idx] += r.amount;
        else expByDay[idx] += r.amount;
      }
    });
    $('#finMonthLabel').textContent = `${year}年${String(month + 1).padStart(2, '0')}月`;

    const canvas = $('#finChart');
    const wrap = canvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    // 视图未激活时容器宽度为 0，给一个兜底值，onShow 时会重绘
    const W = Math.max(300, wrap.clientWidth || 320);
    const H = 220;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 配色
    const C_GRID = 'rgba(120,160,255,0.10)';
    const C_TEXT = 'rgba(255,255,255,0.42)';
    const C_EXP = 'rgba(248,113,113,0.85)';
    const C_INC = 'rgba(52,211,153,0.85)';

    const padL = 40, padR = 14, padT = 24, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    // 计算 Y 轴最大值与刻度
    let maxVal = 0;
    for (let i = 0; i < daysInMonth; i++) {
      if (expByDay[i] > maxVal) maxVal = expByDay[i];
      if (incByDay[i] > maxVal) maxVal = incByDay[i];
    }
    if (maxVal === 0) maxVal = 100;
    const step = niceStep(maxVal / 4);
    const yMax = Math.max(step, Math.ceil(maxVal / step) * step);
    const ticks = Math.round(yMax / step);

    // 网格线 + Y 轴刻度
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const v = i * step;
      const y = padT + plotH - (v / yMax) * plotH;
      ctx.strokeStyle = C_GRID;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      ctx.fillStyle = C_TEXT;
      ctx.fillText(fmtShort(v), padL - 6, y);
    }

    // 柱状图（支出左、收入右）
    const groupW = plotW / daysInMonth;
    const barW = Math.max(2, Math.min(10, groupW * 0.34));
    for (let i = 0; i < daysInMonth; i++) {
      const cx = padL + groupW * (i + 0.5);
      if (expByDay[i] > 0) {
        const h = (expByDay[i] / yMax) * plotH;
        ctx.fillStyle = C_EXP;
        roundedBar(ctx, cx - barW - 1, padT + plotH - h, barW, h);
      }
      if (incByDay[i] > 0) {
        const h = (incByDay[i] / yMax) * plotH;
        ctx.fillStyle = C_INC;
        roundedBar(ctx, cx + 1, padT + plotH - h, barW, h);
      }
    }

    // X 轴日期标签（每 5 天 + 末日）
    ctx.fillStyle = C_TEXT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i < daysInMonth; i += 5) {
      const x = padL + groupW * (i + 0.5);
      ctx.fillText(String(i + 1), x, padT + plotH + 7);
    }
    const lastX = padL + groupW * (daysInMonth - 0.5);
    ctx.fillText(String(daysInMonth), lastX, padT + plotH + 7);

    // 图例
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C_EXP;
    ctx.fillRect(padL + 2, padT - 12, 9, 9);
    ctx.fillStyle = C_TEXT;
    ctx.fillText('支出', padL + 15, padT - 7.5);
    ctx.fillStyle = C_INC;
    ctx.fillRect(padL + 52, padT - 12, 9, 9);
    ctx.fillStyle = C_TEXT;
    ctx.fillText('收入', padL + 65, padT - 7.5);
  }

  // 计算友好的刻度间隔
  function niceStep(raw) {
    if (raw <= 0) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    let s;
    if (n < 1.5) s = 1;
    else if (n < 3) s = 2;
    else if (n < 7) s = 5;
    else s = 10;
    return s * pow;
  }
  // 数值简写（坐标轴）
  function fmtShort(v) {
    if (v >= 10000) return (v / 10000).toFixed(1) + 'w';
    if (v >= 1000) return (v / 1000).toFixed(1) + 'k';
    return String(v);
  }
  // 顶部圆角柱
  function roundedBar(ctx, x, y, w, h) {
    if (h <= 0) return;
    const r = Math.min(w / 2, 3, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- 记录列表 ---------- */
  function renderList() {
    const list = getRecords().slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const box = $('#finList');
    if (!list.length) {
      box.innerHTML = `<div class="empty"><p>暂无记录，记一笔开始记账吧</p></div>`;
      return;
    }
    box.innerHTML = list.map(r => {
      const note = r.note ? esc(r.note) + ' · ' : '';
      return `
      <div class="fin-row" data-id="${esc(r.id)}">
        <div class="fin-ic ${r.type}">${iconOf(r.cat)}</div>
        <div class="fin-info">
          <div class="fin-cat">${esc(r.cat)}</div>
          <div class="fin-note">${note}${esc(r.date)}</div>
        </div>
        <div class="fin-amt ${r.type}">${r.type === 'income' ? '+' : '-'}¥${Number(r.amount).toFixed(2)}</div>
        <button class="fin-del" title="删除">${DEL_ICON}</button>
      </div>`;
    }).join('');
  }

  /* ---------- 记一笔 ---------- */
  function addRecord() {
    const amountEl = $('#finAmount');
    const noteEl = $('#finNote');
    const amount = Math.round(parseFloat(amountEl.value) * 100) / 100;
    if (!amount || amount <= 0) {
      toast('请输入大于 0 的金额', 'error');
      amountEl.focus();
      return;
    }
    const list = getRecords();
    list.push({
      id: uid(),
      type: curType,
      amount: amount,
      cat: curCat,
      note: noteEl.value.trim(),
      date: todayKey(),
      ts: Date.now()
    });
    saveRecords(list);
    renderAll();
    toast('已记录 ' + (curType === 'income' ? '收入 ' : '支出 ') + '¥' + amount.toFixed(2), 'success');
    amountEl.value = '';
    noteEl.value = '';
    amountEl.focus();
  }

  /* ---------- 删除单条 ---------- */
  async function delRecord(id) {
    const list = getRecords();
    const r = list.find(x => x.id === id);
    if (!r) return;
    if (await confirmBox(`删除「${r.cat} ¥${Number(r.amount).toFixed(2)}」这条记录？`, { danger: true, okText: '删除' })) {
      saveRecords(list.filter(x => x.id !== id));
      renderAll();
      toast('已删除', 'success');
    }
  }

  /* ---------- 清空全部 ---------- */
  async function clearAll() {
    const list = getRecords();
    if (!list.length) { toast('暂无记录可清空'); return; }
    if (await confirmBox(`确定清空全部 ${list.length} 条记录？此操作不可恢复！`, { danger: true, okText: '清空' })) {
      saveRecords([]);
      renderAll();
      toast('已清空全部记录', 'success');
    }
  }

  /* ---------- 全量渲染 ---------- */
  function renderAll() {
    renderStats();
    renderChart();
    renderList();
  }

  /* ---------- 事件绑定 ---------- */
  function bind() {
    // 支出/收入 Tab 切换
    $$('#finTypeTabs .tab').forEach(t => t.addEventListener('click', () => {
      $$('#finTypeTabs .tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      curType = t.dataset.type;
      renderTags();
    }));

    // 分类标签选择（事件委托）
    const finTags = $('#finTags');
    if (finTags) finTags.addEventListener('click', e => {
      const tag = e.target.closest('.fin-tag');
      if (!tag) return;
      curCat = tag.dataset.cat;
      $$('#finTags .fin-tag').forEach(x => x.classList.toggle('active', x === tag));
    });

    // 记一笔
    const finAdd = $('#finAdd'); if (finAdd) finAdd.addEventListener('click', addRecord);
    const finAmount = $('#finAmount'); if (finAmount) finAmount.addEventListener('keydown', e => { if (e.key === 'Enter') addRecord(); });
    const finNote = $('#finNote'); if (finNote) finNote.addEventListener('keydown', e => { if (e.key === 'Enter') addRecord(); });

    // 清空记录
    const finClear = $('#finClear'); if (finClear) finClear.addEventListener('click', clearAll);

    // 列表删除（事件委托）
    const finList = $('#finList'); if (finList) finList.addEventListener('click', e => {
      const del = e.target.closest('.fin-del');
      if (!del) return;
      const row = del.closest('.fin-row');
      if (row) delRecord(row.dataset.id);
    });

    // 窗口尺寸变化时重绘图表（仅当前视图可见时）
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const view = document.querySelector('.view[data-view="finance"]');
        if (view && view.classList.contains('active')) renderChart();
      }, 200);
    });
  }

  /* ---------- 注册模块 ---------- */
  NS.modules.finance = {
    init() {
      renderTags();
      renderAll();
      bind();
    },
    onShow() {
      renderTags();
      renderAll();
    }
  };
})();
