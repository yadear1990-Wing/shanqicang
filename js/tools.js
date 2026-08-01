/* ============================================================
   善器仓 · Tools — 快捷书签 + 标准计算器 + 单位换算
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, Modal, ICONS, confirmBox, NS, normalizeUrl } = window.SQC;

  /* ===========================================================
     一、快捷书签
     =========================================================== */

  // 书签数据：[{id,name,url,icon}]
  let bookmarks = Store.get('bookmarks', []);
  const saveBookmarks = () => Store.set('bookmarks', bookmarks);

  // 渲染书签网格
  function renderBookmarks() {
    const grid = $('#bmGrid');
    if (!bookmarks.length) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><p>暂无书签，点击右上角「添加书签」</p></div>`;
      return;
    }
    grid.innerHTML = bookmarks.map(b => `
      <div class="bm-item" data-id="${esc(b.id)}" data-url="${esc(b.url)}" title="${esc(b.url)}">
        <div class="bm-ic">${esc(b.icon || b.name.slice(0, 1))}</div>
        <div class="bm-name">${esc(b.name)}</div>
        <button class="bm-del" title="删除">${ICONS.trash}</button>
      </div>`).join('');

    // 绑定每项事件
    $$('.bm-item', grid).forEach(el => {
      const id = el.dataset.id;
      // 点击打开网址
      el.addEventListener('click', e => {
        if (e.target.closest('.bm-del')) return;
        window.open(el.dataset.url, '_blank', 'noopener');
      });
      // 删除书签
      el.querySelector('.bm-del').addEventListener('click', async e => {
        e.stopPropagation();
        const b = bookmarks.find(x => x.id === id);
        if (!b) return;
        if (await confirmBox(`删除书签「${b.name}」？`, { danger: true, okText: '删除' })) {
          bookmarks = bookmarks.filter(x => x.id !== id);
          saveBookmarks();
          renderBookmarks();
          toast('已删除', 'success');
        }
      });
    });
  }

  // 添加书签表单（Modal）
  function bookmarkForm() {
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>书签名称</label><input class="input" id="bmName" placeholder="如：GitHub"></div>
      <div class="field"><label>网址 URL</label><input class="input" id="bmUrl" placeholder="github.com 或 https://..."></div>
      <div class="field"><label>图标文字（1-2字）</label><input class="input" id="bmIcon" placeholder="留空取名称首字" maxlength="2"></div>
      <div class="row gap" style="justify-content:flex-end">
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
    `;
    Modal.openNode(node, { title: '添加书签' });
    const fName = node.querySelector('#bmName'),
          fUrl = node.querySelector('#bmUrl'),
          fIcon = node.querySelector('#bmIcon');
    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const name = fName.value.trim();
      let url = fUrl.value.trim();
      const icon = fIcon.value.trim() || name.slice(0, 1);
      if (!name || !url) { toast('请填写名称和网址', 'error'); return; }
      // 自动补全 https://
      url = normalizeUrl(url);
      bookmarks.push({ id: uid(), name, url, icon });
      saveBookmarks();
      renderBookmarks();
      Modal.close();
      toast('已添加书签', 'success');
    };
    // Enter 提交
    [fName, fUrl, fIcon].forEach(i => i.addEventListener('keydown', e => {
      if (e.key === 'Enter') node.querySelector('[data-act="save"]').click();
    }));
    setTimeout(() => fName.focus(), 60);
  }

  /* ===========================================================
     二、标准计算器
     =========================================================== */

  // 计算器状态
  let expr = '0';            // 当前表达式（显示用，含 ÷ × 符号）
  let justEvaluated = false; // 上次动作是否为「=」求值

  // 按键布局：C/±/% 为功能键，÷×-+ 为运算键，0 跨两列
  const CALC_KEYS = [
    { label: 'C',  cls: 'fn',     act: calcClear },
    { label: '±',  cls: 'fn',     act: calcToggleSign },
    { label: '%',  cls: 'fn',     act: calcPercent },
    { label: '÷',  cls: 'op',     act: () => calcOp('÷') },
    { label: '7',  cls: '',       act: () => calcDigit('7') },
    { label: '8',  cls: '',       act: () => calcDigit('8') },
    { label: '9',  cls: '',       act: () => calcDigit('9') },
    { label: '×',  cls: 'op',     act: () => calcOp('×') },
    { label: '4',  cls: '',       act: () => calcDigit('4') },
    { label: '5',  cls: '',       act: () => calcDigit('5') },
    { label: '6',  cls: '',       act: () => calcDigit('6') },
    { label: '-',  cls: 'op',     act: () => calcOp('-') },
    { label: '1',  cls: '',       act: () => calcDigit('1') },
    { label: '2',  cls: '',       act: () => calcDigit('2') },
    { label: '3',  cls: '',       act: () => calcDigit('3') },
    { label: '+',  cls: 'op',     act: () => calcOp('+') },
    { label: '0',  cls: 'span2', act: () => calcDigit('0') },
    { label: '.',  cls: '',       act: calcDot },
    { label: '=',  cls: 'eq',     act: calcEquals },
  ];

  // 生成按键网格
  function buildCalcKeys() {
    const wrap = $('#calcKeys');
    wrap.innerHTML = '';
    CALC_KEYS.forEach(k => {
      const btn = document.createElement('button');
      btn.className = 'calc-key' + (k.cls ? ' ' + k.cls : '');
      btn.textContent = k.label;
      btn.addEventListener('click', k.act);
      wrap.appendChild(btn);
    });
  }

  // 刷新显示屏
  function paintCalc() {
    $('#calcScreen').textContent = expr;
  }

  // 数字格式化：消除浮点误差，处理非法值
  function fmtNum(n) {
    if (!isFinite(n)) return 'Error';
    return String(Math.round((n + Number.EPSILON) * 1e12) / 1e12);
  }

  // 安全求值：仅允许数字与四则运算符，利用 JS 原生优先级
  function safeEval(str) {
    // ÷× 转为运算符；"--" 会被 JS 误解为自减运算符，拆为 "- -"（减去负数）
    const s = String(str)
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/--/g, '- -');
    if (!/^[0-9+\-*/.\s()]+$/.test(s)) return null;
    try {
      const r = Function('"use strict";return (' + s + ')')();
      return (typeof r === 'number' && isFinite(r)) ? r : null;
    } catch (e) { return null; }
  }

  // 取末尾数字（不含前置一元负号）
  function trailingNum(s) {
    const m = s.match(/(\d+\.?\d*|\.\d+)$/);
    return m ? { start: m.index, num: m[1] } : null;
  }

  // 输入数字
  function calcDigit(d) {
    if (expr === 'Error') { expr = '0'; justEvaluated = false; }
    if (justEvaluated) { expr = d; justEvaluated = false; paintCalc(); return; }
    expr = (expr === '0') ? d : expr + d;
    paintCalc();
  }

  // 输入小数点
  function calcDot() {
    if (expr === 'Error') { expr = '0'; justEvaluated = false; }
    if (justEvaluated) { expr = '0.'; justEvaluated = false; paintCalc(); return; }
    const info = trailingNum(expr);
    if (info) {
      if (info.num.includes('.')) return;        // 当前数已含小数点
      expr += '.';
    } else {
      expr += '0.';                              // 末尾是运算符，补 0.
    }
    paintCalc();
  }

  // 输入运算符（支持连续输入、末尾替换）
  function calcOp(op) {
    if (expr === 'Error') { expr = '0'; justEvaluated = false; }
    justEvaluated = false;
    if (/[+\-×÷]$/.test(expr)) {
      expr = expr.slice(0, -1) + op;             // 替换末尾运算符
    } else if (expr === '' || expr === '0') {
      expr = (op === '-') ? '-' : '0' + op;      // 允许负数开头
    } else {
      expr += op;
    }
    paintCalc();
  }

  // 清空
  function calcClear() {
    expr = '0';
    justEvaluated = false;
    paintCalc();
  }

  // 退格
  function calcBackspace() {
    if (justEvaluated || expr === 'Error') { calcClear(); return; }
    expr = expr.slice(0, -1);
    if (expr === '' || expr === '-') expr = '0';
    paintCalc();
  }

  // 正负切换（作用于末尾数字）
  function calcToggleSign() {
    if (expr === 'Error') { calcClear(); return; }
    if (justEvaluated) {
      expr = fmtNum(-parseFloat(expr));
      justEvaluated = false;
      paintCalc();
      return;
    }
    const info = trailingNum(expr);
    if (!info) return;
    const before = expr.slice(0, info.start);
    // 判断末尾数字当前是否已为负：before 以「一元负号」结尾
    const isNeg = before.endsWith('-') &&
      (before.length === 1 || /[+\-×÷(]$/.test(before.slice(0, -1)));
    expr = isNeg ? before.slice(0, -1) + info.num : before + '-' + info.num;
    paintCalc();
  }

  // 百分号（末尾数字 ÷ 100）
  function calcPercent() {
    if (expr === 'Error') { calcClear(); return; }
    if (justEvaluated) {
      expr = fmtNum(parseFloat(expr) / 100);
      justEvaluated = false;
      paintCalc();
      return;
    }
    const info = trailingNum(expr);
    if (!info) return;
    const before = expr.slice(0, info.start);
    expr = before + fmtNum(parseFloat(info.num) / 100);
    paintCalc();
  }

  // 求值（=）
  function calcEquals() {
    let s = expr.replace(/[+\-×÷]$/, '');        // 去掉末尾悬空运算符
    if (!s || s === '0') return;
    const r = safeEval(s);
    expr = (r === null) ? 'Error' : fmtNum(r);
    justEvaluated = true;
    paintCalc();
  }

  // 键盘支持（仅在计算换算视图激活时生效）
  function calcKeyHandler(e) {
    const view = $('.view[data-view="calc"]');
    if (!view || !view.classList.contains('active')) return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key;
    if (/^\d$/.test(k))         calcDigit(k);
    else if (k === '+')         calcOp('+');
    else if (k === '-')         calcOp('-');
    else if (k === '*')         calcOp('×');
    else if (k === '/')         { e.preventDefault(); calcOp('÷'); }
    else if (k === 'Enter' || k === '=') { e.preventDefault(); calcEquals(); }
    else if (k === '.')         calcDot();
    else if (k === 'Backspace') calcBackspace();
    else if (k === 'Escape')    calcClear();
    else if (k === '%')         calcPercent();
  }
  function bindCalcKeyboard() {
    document.addEventListener('keydown', calcKeyHandler);
  }

  /* ===========================================================
     三、单位换算
     =========================================================== */

  // 各类单位定义（长度/重量 以基准单位换算；温度特殊；汇率内置近似值）
  const CONV = {
    length: {
      name: '长度', base: '米',
      units: [
        { name: '毫米', f: 0.001 },
        { name: '厘米', f: 0.01 },
        { name: '米',   f: 1 },
        { name: '千米', f: 1000 },
        { name: '英寸', f: 0.0254 },
        { name: '英尺', f: 0.3048 },
        { name: '英里', f: 1609.344 },
      ]
    },
    weight: {
      name: '重量', base: '克',
      units: [
        { name: '毫克', f: 0.001 },
        { name: '克',   f: 1 },
        { name: '千克', f: 1000 },
        { name: '吨',   f: 1000000 },
        { name: '盎司', f: 28.3495 },
        { name: '磅',   f: 453.592 },
      ]
    },
    temp: {
      name: '温度', base: '摄氏',
      units: [
        { name: '摄氏度' }, { name: '华氏度' }, { name: '开尔文' }
      ]
    },
    currency: {
      name: '汇率', base: '人民币', note: true,
      units: [
        { name: '人民币', f: 1 },
        { name: '美元',   f: 0.139 },
        { name: '欧元',   f: 0.128 },
        { name: '日元',   f: 21.5 },
        { name: '英镑',   f: 0.109 },
        { name: '港币',   f: 1.083 },
      ]
    }
  };

  let currentConv = 'length';
  let convNote = null;   // 汇率提示元素

  // 温度：先转到摄氏，再转到目标
  function toCelsius(v, unit) {
    if (unit === '摄氏度') return v;
    if (unit === '华氏度') return (v - 32) * 5 / 9;
    if (unit === '开尔文') return v - 273.15;
    return v;
  }
  function fromCelsius(c, unit) {
    if (unit === '摄氏度') return c;
    if (unit === '华氏度') return c * 9 / 5 + 32;
    if (unit === '开尔文') return c + 273.15;
    return c;
  }

  // 格式化换算结果
  function fmtConv(n) {
    if (!isFinite(n)) return '—';
    return String(Math.round((n + Number.EPSILON) * 1e6) / 1e6);
  }

  // 切换换算类别：填充两个 select 并换算
  function switchConv(cat) {
    currentConv = cat;
    const data = CONV[cat];
    const fromSel = $('#convFrom'), toSel = $('#convTo');
    const opts = data.units.map(u => `<option value="${esc(u.name)}">${esc(u.name)}</option>`).join('');
    fromSel.innerHTML = opts;
    toSel.innerHTML = opts;
    // 默认选第一、第二项
    fromSel.selectedIndex = 0;
    toSel.selectedIndex = Math.min(1, data.units.length - 1);
    // 汇率类别显示参考提示
    if (convNote) convNote.style.display = data.note ? '' : 'none';
    doConvert();
  }

  // 执行换算
  function doConvert() {
    const value = parseFloat($('#convValue').value);
    const resultEl = $('#convResult');
    if (isNaN(value)) { resultEl.value = ''; return; }
    const from = $('#convFrom').value;
    const to = $('#convTo').value;
    if (!from || !to) return;
    let result;
    if (currentConv === 'temp') {
      result = fromCelsius(toCelsius(value, from), to);
    } else {
      const data = CONV[currentConv];
      const fromU = data.units.find(u => u.name === from);
      const toU = data.units.find(u => u.name === to);
      if (!fromU || !toU) return;
      result = (value * fromU.f) / toU.f;       // 经基准单位中转
    }
    resultEl.value = fmtConv(result);
  }

  // 绑定换算区事件
  function bindConv() {
    // 类别切换
    $$('#convTabs .tab').forEach(t => t.addEventListener('click', () => {
      $$('#convTabs .tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      switchConv(t.dataset.conv);
    }));
    // 实时换算
    $('#convValue').addEventListener('input', doConvert);
    $('#convFrom').addEventListener('change', doConvert);
    $('#convTo').addEventListener('change', doConvert);
    // 动态创建「参考汇率」提示
    const card = $('#convTabs').closest('.card');
    convNote = document.createElement('div');
    convNote.className = 'conv-note';
    convNote.textContent = '参考汇率，仅供参考，实际以银行牌价为准';
    convNote.style.display = 'none';
    card.appendChild(convNote);
  }

  /* ===========================================================
     四、网址转二维码（含短链转换 + 美化选项）
     =========================================================== */

  // QR 码配置与历史
  let qrConfig = {
    size: 256, margin: 2, ecLevel: 'M',
    dark: '#0C0C0C', light: '#FFFFFF',
    style: 'square',                          // 'square' | 'rounded' | 'dot'
    gradient: { enabled: false, start: '#2CA77F', end: '#5BC98A' },
    logo: null                                // data URL
  };
  let qrHistory = Store.get('qrHistory', []);
  const saveQrHistory = () => Store.set('qrHistory', qrHistory);

  // 圆角矩形路径（兼容性 polyfill）
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // 判断是否属于定位图案区域（三个大角）
  function isPositionPattern(row, col, moduleCount) {
    if (row < 7 && col < 7) return true;
    if (row < 7 && col >= moduleCount - 7) return true;
    if (row >= moduleCount - 7 && col < 7) return true;
    return false;
  }

  // 绘制定位图案（圆角风格）
  function drawPositionPattern(ctx, startCol, startRow, cellSize, margin, fillStyle, bgStyle) {
    const x = margin + startCol * cellSize;
    const y = margin + startRow * cellSize;
    const size = 7 * cellSize;
    // 外圈
    ctx.fillStyle = fillStyle;
    roundRectPath(ctx, x, y, size, size, cellSize * 1.2);
    ctx.fill();
    // 内孔
    ctx.fillStyle = bgStyle;
    roundRectPath(ctx, x + cellSize, y + cellSize, 5 * cellSize, 5 * cellSize, cellSize * 0.8);
    ctx.fill();
    // 中心
    ctx.fillStyle = fillStyle;
    roundRectPath(ctx, x + 2 * cellSize, y + 2 * cellSize, 3 * cellSize, 3 * cellSize, cellSize * 0.5);
    ctx.fill();
  }

  // 生成二维码
  function generateQRCode() {
    const input = $('#qrInput');
    if (!input) return;
    const text = input.value.trim();
    const canvas = $('#qrCanvas');
    const placeholder = $('#qrPlaceholder');
    const actions = $('#qrActions');

    if (!text) {
      placeholder.style.display = 'flex';
      canvas.style.display = 'none';
      actions.style.display = 'none';
      return;
    }

    // 自动补全 https://
    let finalText = normalizeUrl(text);

    if (typeof qrcode === 'undefined') {
      toast('二维码库未加载，请检查网络', 'error');
      return;
    }

    try {
      const qr = qrcode(0, qrConfig.ecLevel);
      qr.addData(finalText);
      qr.make();

      const moduleCount = qr.getModuleCount();
      const cellSize = Math.max(1, Math.floor(qrConfig.size / moduleCount));
      const margin = qrConfig.margin * cellSize;
      const totalSize = cellSize * moduleCount + margin * 2;

      canvas.width = totalSize;
      canvas.height = totalSize;
      const ctx = canvas.getContext('2d');

      // 背景
      ctx.fillStyle = qrConfig.light;
      ctx.fillRect(0, 0, totalSize, totalSize);

      // 模块填充色（纯色或渐变）
      let moduleFill;
      if (qrConfig.gradient.enabled) {
        moduleFill = ctx.createLinearGradient(0, 0, totalSize, totalSize);
        moduleFill.addColorStop(0, qrConfig.gradient.start);
        moduleFill.addColorStop(1, qrConfig.gradient.end);
      } else {
        moduleFill = qrConfig.dark;
      }

      const styled = qrConfig.style !== 'square';

      // 先绘制定位图案（圆角风格时单独处理）
      if (styled) {
        const positions = [[0, 0], [moduleCount - 7, 0], [0, moduleCount - 7]];
        positions.forEach(([c, r]) => drawPositionPattern(ctx, c, r, cellSize, margin, moduleFill, qrConfig.light));
      }

      // 绘制数据模块
      ctx.fillStyle = moduleFill;
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          if (!qr.isDark(row, col)) continue;
          if (styled && isPositionPattern(row, col, moduleCount)) continue;
          const x = margin + col * cellSize;
          const y = margin + row * cellSize;
          if (qrConfig.style === 'dot') {
            ctx.beginPath();
            ctx.arc(x + cellSize / 2, y + cellSize / 2, cellSize / 2, 0, Math.PI * 2);
            ctx.fill();
          } else if (qrConfig.style === 'rounded') {
            roundRectPath(ctx, x, y, cellSize, cellSize, cellSize * 0.3);
            ctx.fill();
          } else {
            ctx.fillRect(x, y, cellSize, cellSize);
          }
        }
      }

      // 显示结果
      const finishDisplay = () => {
        placeholder.style.display = 'none';
        canvas.style.display = 'block';
        actions.style.display = 'flex';
        addQrHistory(finalText);
      };

      // 绘制 Logo（如有）
      if (qrConfig.logo) {
        const img = new Image();
        img.onload = () => {
          const logoSize = totalSize * 0.2;
          const logoX = (totalSize - logoSize) / 2;
          const logoY = (totalSize - logoSize) / 2;
          const pad = cellSize * 2;
          ctx.fillStyle = qrConfig.light;
          ctx.fillRect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2);
          ctx.drawImage(img, logoX, logoY, logoSize, logoSize);
          finishDisplay();
        };
        img.onerror = () => finishDisplay();
        img.src = qrConfig.logo;
      } else {
        finishDisplay();
      }
    } catch (err) {
      toast('生成失败：' + (err.message || err), 'error');
    }
  }

  // 短链转换
  async function shortenUrl() {
    const input = $('#qrInput');
    let url = input.value.trim();
    if (!url) { toast('请先输入网址', 'error'); return; }
    if (!/^https?:\/\//i.test(url)) {
      const normalized = normalizeUrl(url);
      if (normalized === url && !/^[\w-]+(\.[\w-]+)+/.test(url)) {
        toast('请输入有效的网址', 'error'); return;
      }
      url = normalized;
    }

    const btn = $('#qrShorten');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = '转换中…';

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const resp = await fetch('https://is.gd/create.php?format=json&url=' + encodeURIComponent(url), { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (data.shorturl) {
        $('#qrShortUrl').value = data.shorturl;
        $('#qrShortenResult').style.display = 'flex';
        toast('短链生成成功', 'success');
      } else {
        toast('短链生成失败：' + (data.errormessage || '未知错误'), 'error');
      }
    } catch (e) {
      toast('短链服务暂不可用，请稍后重试', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  }

  // 添加历史
  function addQrHistory(text) {
    qrHistory = qrHistory.filter(h => h.text !== text);
    qrHistory.unshift({ text, time: Date.now() });
    if (qrHistory.length > 10) qrHistory = qrHistory.slice(0, 10);
    saveQrHistory();
    renderQrHistory();
  }

  // 渲染历史
  function renderQrHistory() {
    const list = $('#qrHistory');
    if (!list) return;
    if (!qrHistory.length) {
      list.innerHTML = '<div class="qr-history-empty">暂无生成记录</div>';
      return;
    }
    list.innerHTML = qrHistory.map((h, i) => {
      const dt = new Date(h.time);
      const p = (n) => String(n).padStart(2, '0');
      const timeStr = `${p(dt.getMonth() + 1)}-${p(dt.getDate())} ${p(dt.getHours())}:${p(dt.getMinutes())}`;
      const display = h.text.length > 36 ? h.text.slice(0, 36) + '…' : h.text;
      return `<div class="qr-history-item" data-idx="${i}" title="${esc(h.text)}">
        <span class="qr-history-text">${esc(display)}</span>
        <span class="qr-history-time">${timeStr}</span>
      </div>`;
    }).join('');
    $$('.qr-history-item', list).forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.idx, 10);
        $('#qrInput').value = qrHistory[idx].text;
        generateQRCode();
      });
    });
  }

  // 下载二维码
  function downloadQRCode() {
    const canvas = $('#qrCanvas');
    if (!canvas || canvas.style.display === 'none') return;
    const link = document.createElement('a');
    link.download = `qrcode-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast('已下载二维码图片', 'success');
  }

  // 复制二维码图片
  async function copyQRCode() {
    const canvas = $('#qrCanvas');
    if (!canvas || canvas.style.display === 'none') return;
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) { toast('复制失败', 'error'); return; }
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('已复制到剪贴板', 'success');
      } else {
        toast('当前浏览器不支持复制图片，请下载', 'info');
      }
    } catch (e) { toast('复制失败，请尝试下载', 'error'); }
  }

  // 绑定二维码事件
  function bindQRCode() {
    const input = $('#qrInput');
    if (!input) return;
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(generateQRCode, 350);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); generateQRCode(); }
    });

    // 尺寸切换
    $$('#qrSize .tab').forEach(btn => btn.addEventListener('click', () => {
      $$('#qrSize .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      qrConfig.size = parseInt(btn.dataset.size, 10);
      generateQRCode();
    }));

    // 容错级别
    $$('#qrEc .tab').forEach(btn => btn.addEventListener('click', () => {
      $$('#qrEc .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      qrConfig.ecLevel = btn.dataset.ec;
      generateQRCode();
    }));

    // 颜色
    $('#qrDarkColor').addEventListener('input', (e) => { qrConfig.dark = e.target.value; generateQRCode(); });
    $('#qrLightColor').addEventListener('input', (e) => { qrConfig.light = e.target.value; generateQRCode(); });

    // 点阵样式
    $$('#qrStyle .tab').forEach(btn => btn.addEventListener('click', () => {
      $$('#qrStyle .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      qrConfig.style = btn.dataset.style;
      generateQRCode();
    }));

    // 渐变填色
    $('#qrGradientToggle').addEventListener('change', (e) => {
      qrConfig.gradient.enabled = e.target.checked;
      $('#qrGradientColors').style.display = e.target.checked ? 'flex' : 'none';
      generateQRCode();
    });
    $('#qrGradStart').addEventListener('input', (e) => { qrConfig.gradient.start = e.target.value; if (qrConfig.gradient.enabled) generateQRCode(); });
    $('#qrGradEnd').addEventListener('input', (e) => { qrConfig.gradient.end = e.target.value; if (qrConfig.gradient.enabled) generateQRCode(); });

    // 中心 Logo
    $('#qrLogoUpload').addEventListener('click', () => $('#qrLogoFile').click());
    $('#qrLogoFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { toast('Logo 文件不能超过 1MB', 'error'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
        qrConfig.logo = ev.target.result;
        $('#qrLogoRemove').style.display = '';
        $('#qrLogoHint').textContent = '已上传 · 建议使用 H 级容错';
        // 自动切换到 H 级容错
        if (qrConfig.ecLevel !== 'H') {
          $$('#qrEc .tab').forEach(b => b.classList.remove('active'));
          const hTab = $('#qrEc .tab[data-ec="H"]');
          if (hTab) hTab.classList.add('active');
          qrConfig.ecLevel = 'H';
        }
        generateQRCode();
        toast('Logo 已添加', 'success');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    $('#qrLogoRemove').addEventListener('click', () => {
      qrConfig.logo = null;
      $('#qrLogoRemove').style.display = 'none';
      $('#qrLogoHint').textContent = '建议 H 级容错';
      generateQRCode();
      toast('已移除 Logo', 'info');
    });

    // 短链转换
    $('#qrShorten').addEventListener('click', shortenUrl);
    $('#qrCopyShort').addEventListener('click', () => {
      const url = $('#qrShortUrl').value;
      if (!url) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => toast('已复制短链', 'success'));
      } else { toast('复制失败，请手动复制', 'error'); }
    });
    $('#qrUseShort').addEventListener('click', () => {
      const url = $('#qrShortUrl').value;
      if (!url) return;
      $('#qrInput').value = url;
      generateQRCode();
      toast('已用短链生成二维码', 'success');
    });

    // 操作
    $('#qrDownload').addEventListener('click', downloadQRCode);
    $('#qrCopy').addEventListener('click', copyQRCode);

    // 清空历史
    $('#qrClearHistory').addEventListener('click', async () => {
      if (!qrHistory.length) return;
      if (await confirmBox('清空所有生成记录？', { danger: true, okText: '清空' })) {
        qrHistory = [];
        saveQrHistory();
        renderQrHistory();
        toast('已清空记录', 'success');
      }
    });
  }

  /* ===========================================================
     注册模块
     =========================================================== */
  NS.modules.bookmark = {
    init() {
      $('#bmAdd').addEventListener('click', bookmarkForm);
      renderBookmarks();
    },
    onShow() { renderBookmarks(); }
  };

  NS.modules.calc = {
    init() {
      buildCalcKeys();
      paintCalc();
      bindConv();
      switchConv('length');      // 默认长度
      bindCalcKeyboard();
    },
    onShow() { doConvert(); }
  };

  NS.modules.qrcode = {
    init() {
      bindQRCode();
      renderQrHistory();
    },
    onShow() { renderQrHistory(); }
  };
})();
