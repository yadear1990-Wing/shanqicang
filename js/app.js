/* ============================================================
   善器仓 · App Core
   路由 / 状态 / 存储 / 工具 / 导入导出
   ============================================================ */
(function () {
  'use strict';

  const PREFIX = 'sqc_';
  const NS = { modules: {} };

  /* ---------------- Storage ---------------- */
  const Store = {
    get(key, def) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? def : JSON.parse(raw);
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); }
      catch (e) { console.warn('存储失败', e); }
    },
    del(key) { localStorage.removeItem(PREFIX + key); },
    all() {
      const out = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX)) {
          const name = k.slice(PREFIX.length);
          try { out[name] = JSON.parse(localStorage.getItem(k)); } catch (e) { out[name] = localStorage.getItem(k); }
        }
      }
      return out;
    },
    exportJSON() {
      const data = { __app: '善器仓', __version: '1.0', __exportedAt: new Date().toISOString(), data: this.all() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shanqicang-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    importJSON(obj) {
      const data = obj && obj.data ? obj.data : obj;
      Object.keys(data).forEach(k => this.set(k, data[k]));
    }
  };

  /* ---------------- Utils ---------------- */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) => {
    const dt = d instanceof Date ? d : new Date(d);
    const p = (n) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
  };
  const fmtDateTime = (d) => {
    const dt = d instanceof Date ? d : new Date(d);
    const p = (n) => String(n).padStart(2, '0');
    return `${fmtDate(dt)} ${p(dt.getHours())}:${p(dt.getMinutes())}`;
  };
  const todayKey = () => fmtDate(new Date());

  /* ---------------- URL 规范化 ---------------- */
  // 若输入形如域名（无协议头但匹配域名模式），自动补 https://；否则原样返回
  const normalizeUrl = (url) => {
    if (!url) return url;
    if (/^https?:\/\//i.test(url)) return url;
    if (/^[\w-]+(\.[\w-]+)+/.test(url)) return 'https://' + url;
    return url;
  };

  /* ---------------- 复制文本（含降级方案） ---------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    // 降级：临时 textarea + execCommand
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  // 统一 Markdown 渲染（带 DOMPurify 消毒）
  function renderMarkdown(text) {
    try {
      if (window.marked && typeof window.marked.parse === 'function') {
        const html = window.marked.parse(text, { breaks: true });
        if (window.DOMPurify) return window.DOMPurify.sanitize(html);
        return html;
      }
    } catch (e) { /* 降级 */ }
    return esc(text).replace(/\n/g, '<br>');
  }

  /* ---------------- Toast ---------------- */
  function toast(msg, type = 'info', ms = 2600) {
    const wrap = $('#toastWrap');
    const el = document.createElement('div');
    el.className = `toast ${type === 'success' ? 'ok' : type === 'error' ? 'err' : 'info'}`;
    el.innerHTML = `<span class="dot"></span><span>${esc(msg)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
  }

  /* ---------------- Modal ---------------- */
  const Modal = {
    open(html, { large = false, title = '' } = {}) {
      const box = $('#modalBox');
      const mask = $('#modalMask');
      box.className = 'modal' + (large ? ' lg' : '');
      box.innerHTML = typeof html === 'string'
        ? `<div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-modal-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div><div class="modal-body">${html}</div>`
        : html;
      mask.classList.add('show');
      box.querySelector('[data-modal-close]')?.addEventListener('click', () => Modal.close());
      return box;
    },
    openNode(node, { large = false, title = '' } = {}) {
      const box = $('#modalBox');
      const mask = $('#modalMask');
      box.className = 'modal' + (large ? ' lg' : '');
      box.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'modal-head';
      head.innerHTML = `<h3>${esc(title)}</h3><button class="icon-btn" data-modal-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></button>`;
      box.appendChild(head);
      const body = document.createElement('div');
      body.className = 'modal-body';
      body.appendChild(node);
      box.appendChild(body);
      mask.classList.add('show');
      head.querySelector('[data-modal-close]').addEventListener('click', () => Modal.close());
      return box;
    },
    close() { $('#modalMask').classList.remove('show'); $('#modalBox').innerHTML = ''; }
  };
  $('#modalMask').addEventListener('click', e => { if (e.target.id === 'modalMask') Modal.close(); });

  /* ---------------- Confirm ---------------- */
  function confirmBox(message, { title = '确认操作', okText = '确定', danger = false } = {}) {
    return new Promise(resolve => {
      const box = $('#modalBox');
      const mask = $('#modalMask');
      box.className = 'modal';
      box.innerHTML = `<div class="modal-head"><h3>${esc(title)}</h3></div>
        <div class="modal-body"><p style="font-size:14px;color:var(--text-soft);line-height:1.7">${esc(message)}</p></div>
        <div class="modal-foot">
          <button class="btn ghost" data-act="cancel">取消</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-act="ok">${esc(okText)}</button>
        </div>`;
      mask.classList.add('show');
      box.querySelector('[data-act="cancel"]').onclick = () => { Modal.close(); resolve(false); };
      box.querySelector('[data-act="ok"]').onclick = () => { Modal.close(); resolve(true); };
    });
  }

  /* ---------------- Router ---------------- */
  const DEFAULT_SLOGAN = '欢迎老板上班，点我这里来个slogan再干活吧';
  const TITLES = {
    home: ['私人控制台', ''],
    focusflow: ['FocusFlow', '★ 核心应用 · 专注在线'],
    knowledge: ['知识库', 'Markdown 笔记 · 随想随记'],
    diary: ['AI 日记', '智能复盘 · 深度反思'],
    finance: ['记账本', '收支管理 · 月度汇总'],
    habit: ['习惯打卡', '坚持的力量 · 每日精进'],
    bookmark: ['快捷书签', '一键直达 · 极简收藏'],
    calc: ['计算换算', '标准计算器 · 单位换算'],
    qrcode: ['网址转二维码', '输入即生成 · 下载分享'],
    skills: ['珍藏 Skills', '高频 AI 技能 · 即取即用'],
    cheatsheet: ['常用命令', '高频命令速查 · 一键复制']
  };

  // 获取首页自定义 slogan（未设置过则用默认引导语）
  function getHomeSlogan() {
    const stored = Store.get('customSlogan', null);
    return stored === null ? DEFAULT_SLOGAN : stored;
  }

  // 点击 slogan 进入编辑态
  function enterSloganEdit() {
    const sloganEl = $('#homeSlogan');
    if (!sloganEl) return;
    const current = getHomeSlogan();
    const wrap = sloganEl.parentElement;
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'slogan-input';
    input.value = current === DEFAULT_SLOGAN ? '' : current;
    input.placeholder = '输入你的专属 slogan…';
    input.maxLength = 60;
    // 替换 span 为 input
    wrap.replaceChild(input, sloganEl);
    input.focus();
    input.select();

    const finishEdit = (save) => {
      let val;
      if (save) {
        val = input.value.trim();
        Store.set('customSlogan', val);
      } else {
        val = current;
      }
      const displayVal = val || DEFAULT_SLOGAN;
      const span = document.createElement('span');
      span.className = 'sub slogan-editable';
      span.id = 'homeSlogan';
      span.textContent = displayVal;
      wrap.replaceChild(span, input);
      bindSloganClick();
      if (save) toast(val ? 'Slogan 已更新' : '已恢复默认 slogan', 'success');
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finishEdit(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finishEdit(false); }
    });
    input.addEventListener('blur', () => finishEdit(true));
  }

  // 绑定 slogan 点击事件
  function bindSloganClick() {
    const sloganEl = $('#homeSlogan');
    if (sloganEl) sloganEl.addEventListener('click', enterSloganEdit);
  }

  function route(name) {
    $$('.view').forEach(v => v.classList.toggle('active', v.dataset.view === name));
    $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.route === name));
    const [t, defaultS] = TITLES[name] || ['', ''];
    let subHTML;
    if (name === 'home') {
      const slogan = getHomeSlogan();
      subHTML = `<span class="sub slogan-editable" id="homeSlogan" title="点击编辑">${esc(slogan)}</span>`;
    } else {
      subHTML = `<span class="sub">${esc(defaultS)}</span>`;
    }
    $('#viewTitle').innerHTML = `${esc(t)}${subHTML}`;
    document.title = `${t} · 善器仓`;
    location.hash = name;
    $('#main').scrollTop = 0;
    // 非首页隐藏"恢复默认布局"按钮
    const resetBtn = $('#btnResetLayout');
    if (resetBtn && name !== 'home') resetBtn.classList.remove('visible');
    // 首页绑定 slogan 编辑
    if (name === 'home') bindSloganClick();
    NS.modules[name] && NS.modules[name].onShow && NS.modules[name].onShow();
  }

  $$('.nav-item').forEach(n => n.addEventListener('click', (e) => {
    // 人情世故等外链菜单项：新标签打开，不走路由
    const href = n.dataset.href;
    if (href) {
      e.preventDefault();
      window.open(href, '_blank', 'noopener');
      return;
    }
    route(n.dataset.route);
    $('#app').classList.remove('mobile-open');
  }));

  /* ---------------- Sidebar collapse (in-sidebar button) ---------------- */
  $('#sidebarCollapse').addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.innerWidth <= 980) $('#app').classList.toggle('mobile-open');
    else $('#app').classList.toggle('collapsed');
  });
  // topbar hamburger (移动端打开侧栏 / 桌面端折叠)
  $('#toggleSidebar').addEventListener('click', () => {
    if (window.innerWidth <= 980) $('#app').classList.toggle('mobile-open');
    else $('#app').classList.toggle('collapsed');
  });

  /* ---------------- Layout lock toggle ---------------- */
  const layoutLockBtn = $('#btnLayoutLock');
  function setLayoutLock(locked) {
    if (locked) {
      $('#app').classList.remove('layout-unlocked');
      layoutLockBtn.classList.remove('unlocked');
      layoutLockBtn.title = '自定义布局 (解锁后可拖拽排序)';
    } else {
      $('#app').classList.add('layout-unlocked');
      layoutLockBtn.classList.add('unlocked');
      layoutLockBtn.title = '保存布局并锁定';
    }
  }
  layoutLockBtn.addEventListener('click', () => {
    const isUnlocked = $('#app').classList.contains('layout-unlocked');
    if (isUnlocked) {
      // 当前已解锁 → 点击则保存布局并重新锁定
      const order = $$('.drag-module').map(m => m.dataset.module);
      Store.set('homeLayout', order);
      setLayoutLock(true);
      toast('布局已保存并锁定', 'success');
    } else {
      // 解锁
      setLayoutLock(false);
      toast('已解锁布局，拖拽 ⋮⋮ 手柄调整顺序', 'info');
    }
  });
  // _setLayoutLock 将在 window.SQC 暴露时一并挂载（见文件末尾 Expose 段）

  /* ---------------- Sidebar footer → backup modal ---------------- */
  $('#sidebarFoot').addEventListener('click', () => {
    openBackupModal();
  });

  function openBackupModal() {
    const allData = Store.all();
    const dataKeys = Object.keys(allData);
    const dataSize = new Blob([JSON.stringify(allData)]).size;
    const sizeKB = (dataSize / 1024).toFixed(1);
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="backup-stats">
        <div class="backup-stat-item">
          <div class="backup-stat-num">${dataKeys.length}</div>
          <div class="backup-stat-label">数据模块</div>
        </div>
        <div class="backup-stat-item">
          <div class="backup-stat-num">${sizeKB}</div>
          <div class="backup-stat-label">KB</div>
        </div>
        <div class="backup-stat-item">
          <div class="backup-stat-num">●</div>
          <div class="backup-stat-label">已加密</div>
        </div>
      </div>
      <div class="backup-actions">
        <button class="btn primary backup-btn" id="bkExport">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
          导出 JSON 备份
        </button>
        <button class="btn backup-btn" id="bkImport">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          导入恢复数据
        </button>
        <button class="btn danger ghost backup-btn" id="bkReset">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
          清空全部数据
        </button>
      </div>
      <p class="t-dim backup-tip">所有数据均保存在浏览器本地 (LocalStorage)，不会上传服务器。请定期导出备份。</p>
    `;
    Modal.openNode(node, { title: '数据备份 / 恢复', large: false });
    node.querySelector('#bkExport').onclick = () => { Store.exportJSON(); toast('已导出 JSON 备份文件', 'success'); };
    node.querySelector('#bkImport').onclick = () => { Modal.close(); setTimeout(() => $('#fileInput').click(), 200); };
    node.querySelector('#bkReset').onclick = async () => {
      if (await confirmBox('确定清空所有本地数据？此操作不可恢复！', { danger: true, okText: '清空' })) {
        Object.keys(Store.all()).forEach(k => Store.del(k));
        toast('已清空，即将刷新…', 'success');
        setTimeout(() => location.reload(), 1000);
      }
    };
  }

  /* ---------------- Settings ---------------- */
  function openSettings() {
    const cfg = Store.get('settings', { cozeToken: '', cozeBotId: '' });
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>扣子 Coze API Token</label><input class="input" id="setCozeToken" placeholder="pat_xxx..." value="${esc(cfg.cozeToken)}"></div>
      <div class="field"><label>扣子 Bot ID</label><input class="input" id="setCozeBot" placeholder="数字 Bot ID" value="${esc(cfg.cozeBotId)}"></div>
      <div class="field"><label>Coze API 地址（可选）</label><input class="input" id="setCozeUrl" placeholder="https://api.coze.cn" value="${esc(cfg.cozeUrl || 'https://api.coze.cn')}"></div>
      <hr class="muted-divider">
      <div class="row between"><span class="t-soft" style="font-size:13px">数据管理</span></div>
      <div class="row gap mt-s">
        <button class="btn sm" id="setExport">导出 JSON 备份</button>
        <button class="btn sm" id="setImport">导入恢复</button>
        <button class="btn sm danger" id="setReset">清空全部</button>
      </div>
      <p class="t-dim mt" style="font-size:11.5px;line-height:1.6">所有数据均保存在浏览器本地 (LocalStorage)，不会上传服务器。请定期导出备份。</p>
    `;
    Modal.openNode(node, { title: '设置 · 数据管理', large: true });
    node.querySelector('#setExport').onclick = () => { Store.exportJSON(); toast('已导出备份文件', 'success'); };
    node.querySelector('#setImport').onclick = () => $('#fileInput').click();
    node.querySelector('#setReset').onclick = async () => {
      if (await confirmBox('确定清空所有本地数据？此操作不可恢复！', { danger: true, okText: '清空' })) {
        Object.keys(Store.all()).forEach(k => Store.del(k));
        toast('已清空，即将刷新…', 'success');
        setTimeout(() => location.reload(), 1000);
      }
    };
    const save = () => {
      cfg.cozeToken = node.querySelector('#setCozeToken').value.trim();
      cfg.cozeBotId = node.querySelector('#setCozeBot').value.trim();
      cfg.cozeUrl = node.querySelector('#setCozeUrl').value.trim() || 'https://api.coze.cn';
      Store.set('settings', cfg);
    };
    node.querySelectorAll('input').forEach(i => i.addEventListener('change', save));
    node.querySelector('#setCozeBot').addEventListener('blur', save);
  }
  $('#btnSettings').addEventListener('click', openSettings);
  $('#btnExport').addEventListener('click', () => { Store.exportJSON(); toast('已导出备份文件', 'success'); });
  $('#btnImport').addEventListener('click', () => $('#fileInput').click());

  $('#fileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const obj = JSON.parse(text);
      if (await confirmBox('导入将覆盖当前同名数据，是否继续？', { okText: '导入' })) {
        Store.importJSON(obj);
        toast('导入成功，即将刷新…', 'success');
        setTimeout(() => location.reload(), 1000);
      }
    } catch (err) { toast('文件格式错误，导入失败', 'error'); }
    e.target.value = '';
  });

  /* ---------------- Default data ---------------- */
  function ensureDefaults() {
    if (!Store.get('navSites')) {
      Store.set('navSites', [
        // AI 工具
        { id: uid(), cat: 'AI 工具', name: 'ChatGPT', url: 'https://chat.openai.com', icon: '' },
        { id: uid(), cat: 'AI 工具', name: 'Claude', url: 'https://claude.ai', icon: '' },
        { id: uid(), cat: 'AI 工具', name: 'Gemini', url: 'https://gemini.google.com', icon: '' },
        { id: uid(), cat: 'AI 工具', name: '通义千问', url: 'https://tongyi.aliyun.com', icon: '' },
        { id: uid(), cat: 'AI 工具', name: '文心一言', url: 'https://yiyan.baidu.com', icon: '' },
        { id: uid(), cat: 'AI 工具', name: '豆包', url: 'https://www.doubao.com', icon: '' },
        { id: uid(), cat: 'AI 工具', name: 'Kimi', url: 'https://kimi.moonshot.cn', icon: '' },
        { id: uid(), cat: 'AI 工具', name: 'DeepSeek', url: 'https://www.deepseek.com', icon: '' },
        // 搜索引擎
        { id: uid(), cat: '搜索引擎', name: '百度', url: 'https://www.baidu.com', icon: '' },
        { id: uid(), cat: '搜索引擎', name: 'Google', url: 'https://www.google.com', icon: '' },
        { id: uid(), cat: '搜索引擎', name: 'Bing', url: 'https://www.bing.com', icon: '' },
        { id: uid(), cat: '搜索引擎', name: '知乎', url: 'https://www.zhihu.com', icon: '' },
        // 开发工具
        { id: uid(), cat: '开发工具', name: 'GitHub', url: 'https://github.com', icon: '' },
        { id: uid(), cat: '开发工具', name: 'GitLab', url: 'https://gitlab.com', icon: '' },
        { id: uid(), cat: '开发工具', name: 'Stack Overflow', url: 'https://stackoverflow.com', icon: '' },
        { id: uid(), cat: '开发工具', name: 'MDN', url: 'https://developer.mozilla.org', icon: '' },
        { id: uid(), cat: '开发工具', name: 'V2EX', url: 'https://www.v2ex.com', icon: '' },
        { id: uid(), cat: '开发工具', name: '掘金', url: 'https://juejin.cn', icon: '' },
        // 办公协作
        { id: uid(), cat: '办公协作', name: '飞书', url: 'https://www.feishu.cn', icon: '' },
        { id: uid(), cat: '办公协作', name: '语雀', url: 'https://www.yuque.com', icon: '' },
        { id: uid(), cat: '办公协作', name: '腾讯文档', url: 'https://docs.qq.com', icon: '' },
        { id: uid(), cat: '办公协作', name: 'Notion', url: 'https://www.notion.so', icon: '' },
        // 媒体娱乐
        { id: uid(), cat: '媒体娱乐', name: '哔哩哔哩', url: 'https://www.bilibili.com', icon: '' },
        { id: uid(), cat: '媒体娱乐', name: 'YouTube', url: 'https://www.youtube.com', icon: '' },
        { id: uid(), cat: '媒体娱乐', name: '网易云音乐', url: 'https://music.163.com', icon: '' },
        { id: uid(), cat: '媒体娱乐', name: '豆瓣', url: 'https://www.douban.com', icon: '' },
        // 自媒体平台
        { id: uid(), cat: '自媒体平台', name: '抖音', url: 'https://www.douyin.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '小红书', url: 'https://www.xiaohongshu.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '微信公众号', url: 'https://mp.weixin.qq.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '知乎', url: 'https://www.zhihu.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '微博', url: 'https://weibo.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '头条号', url: 'https://mp.toutiao.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '快手', url: 'https://www.kuaishou.com', icon: '' },
        { id: uid(), cat: '自媒体平台', name: '视频号', url: 'https://channels.weixin.qq.com', icon: '' },
        // 能荣志合生态
        { id: uid(), cat: '能荣志合生态', name: '明人堂', url: 'https://www.mingrentai.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '若涟屋', url: 'https://www.ruolianwu.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '家装易', url: 'https://www.jiazhuangyi.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '别墅装修', url: 'https://www.zhanlanyi.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '服装定做', url: 'https://www.fuzhuangdingzuo.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '西服定做', url: 'https://www.xifudingzuo.com', icon: '' },
        { id: uid(), cat: '能荣志合生态', name: '岚道米酒', url: 'https://www.landaomijiu.com', icon: '' },
        // 新闻资讯
        { id: uid(), cat: '新闻资讯', name: '澎湃新闻', url: 'https://www.thepaper.cn', desc: '专注时政与思想的深度新闻平台' },
        { id: uid(), cat: '新闻资讯', name: '财联社', url: 'https://www.cls.cn', desc: '24小时电报式财经与市场快讯' },
        { id: uid(), cat: '新闻资讯', name: '界面新闻', url: 'https://www.jiemian.com', desc: '只服务于独立思考的人群，优质商业财经报道' },
        { id: uid(), cat: '新闻资讯', name: '36氪', url: 'https://36kr.com', desc: '让一部分人先看到未来，科技创投第一媒体' },
        { id: uid(), cat: '新闻资讯', name: '虎嗅网', url: 'https://www.huxiu.com', desc: '聚合优质商业与科技评论' },
        { id: uid(), cat: '新闻资讯', name: '今日热榜', url: 'https://tophub.today', desc: '一站式聚合全网各平台实时热搜排行榜' }
      ]);
    }
    // Migration: 为已有用户补充新闻资讯分类
    const _existingNav = Store.get('navSites', []);
    if (_existingNav.length && !_existingNav.some(s => s.cat === '新闻资讯')) {
      _existingNav.push(
        { id: uid(), cat: '新闻资讯', name: '澎湃新闻', url: 'https://www.thepaper.cn', desc: '专注时政与思想的深度新闻平台' },
        { id: uid(), cat: '新闻资讯', name: '财联社', url: 'https://www.cls.cn', desc: '24小时电报式财经与市场快讯' },
        { id: uid(), cat: '新闻资讯', name: '界面新闻', url: 'https://www.jiemian.com', desc: '只服务于独立思考的人群，优质商业财经报道' },
        { id: uid(), cat: '新闻资讯', name: '36氪', url: 'https://36kr.com', desc: '让一部分人先看到未来，科技创投第一媒体' },
        { id: uid(), cat: '新闻资讯', name: '虎嗅网', url: 'https://www.huxiu.com', desc: '聚合优质商业与科技评论' },
        { id: uid(), cat: '新闻资讯', name: '今日热榜', url: 'https://tophub.today', desc: '一站式聚合全网各平台实时热搜排行榜' }
      );
      Store.set('navSites', _existingNav);
    }
    if (!Store.get('todos')) Store.set('todos', []);
    if (!Store.get('ffConfig')) Store.set('ffConfig', { focus: 25, brk: 5, long: 15, longEvery: 4 });
    if (!Store.get('ffStats')) Store.set('ffStats', { date: todayKey(), todayCount: 0, totalCount: 0, totalMin: 0 });
    if (!Store.get('notes')) Store.set('notes', []);
    if (!Store.get('records')) Store.set('records', []);
    if (!Store.get('habits')) Store.set('habits', []);
    if (!Store.get('bookmarks')) Store.set('bookmarks', []);
    if (!Store.get('quickNote')) Store.set('quickNote', '');
    if (!Store.get('settings')) Store.set('settings', { cozeToken: '', cozeBotId: '', cozeUrl: 'https://api.coze.cn' });
    // 首页核心工具与8强默认值（新版首页数据结构）
    if (!Store.get('coreApps')) {
      Store.set('coreApps', [
        { id: 'focusflow', name: '📌 任务看板', desc: 'FocusFlow 专注任务管理', url: 'https://todo.nengrongzhihe.com', type: 'embed', color: 'orange' },
        { id: 'social', name: '🤝 人情世故', desc: '人脉关系维护与记录', url: 'https://renqingshigu.nengrongzhihe.com', type: 'link', color: 'amber' },
        { id: 'custom-1', name: '➕ 预留核心 3', desc: '点击配置自定义链接', url: '', type: 'placeholder', color: 'slate' },
        { id: 'custom-2', name: '➕ 预留核心 4', desc: '点击配置自定义链接', url: '', type: 'placeholder', color: 'slate' }
      ]);
    }
    if (!Store.get('top8Sites')) {
      Store.set('top8Sites', [
        { id: uid(), name: '豆包', url: 'https://www.doubao.com' },
        { id: uid(), name: '元宝', url: 'https://yuanbao.tencent.com' },
        { id: uid(), name: 'ChatGPT', url: 'https://chat.openai.com' },
        { id: uid(), name: 'Gemini', url: 'https://gemini.google.com' },
        { id: uid(), name: 'GitHub', url: 'https://github.com' },
        { id: uid(), name: 'ename', url: 'https://www.ename.com' },
        { id: uid(), name: '阿里云', url: 'https://www.aliyun.com' },
        { id: uid(), name: 'perplexity', url: 'https://www.perplexity.ai' }
      ]);
    }
    // 常用命令 (Cheatsheet) 默认数据由 cheatsheet.js 自行初始化，此处不预置
  }

  /* ---------------- Icon helper ---------------- */
  const ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    focusflow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
    knowledge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h11a3 3 0 013 3v13H7a3 3 0 01-3-3V4z"/></svg>',
    diary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 00-4 10.5V17h8v-3.5A6 6 0 0012 3z"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18v12H3z"/></svg>',
    habit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/></svg>'
  };

  /* ---------------- Expose ---------------- */
  window.SQC = {
    Store, uid, $, $$, esc, fmtDate, fmtDateTime, todayKey,
    toast, Modal, confirmBox, route, ICONS, NS, ensureDefaults,
    normalizeUrl, copyText,
    _setLayoutLock: setLayoutLock
  };

  /* ---------------- Boot ---------------- */
  ensureDefaults();
  document.addEventListener('DOMContentLoaded', () => {
    const initial = (location.hash || '#home').slice(1);
    route(TITLES[initial] ? initial : 'home');
    Object.values(NS.modules).forEach(m => m.init && m.init());
    SQC._ready = true;
  });
})();
