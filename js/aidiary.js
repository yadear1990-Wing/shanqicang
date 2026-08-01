/* ============================================================
   善器仓 · AI 日记 — 接扣子 Coze API 智能复盘
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, todayKey, fmtDateTime, NS } = window.SQC;

  // 当前生成的日记 Markdown 原文（用于保存与重渲染）
  let currentMarkdown = '';
  // 生成中标记，避免重复点击
  let generating = false;

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  /* ---------- Markdown 渲染（兼容 marked 多版本） ---------- */
  function renderMd(text) {
    try {
      if (window.marked) {
        let html;
        if (typeof window.marked.parse === 'function') html = window.marked.parse(text);
        else if (typeof window.marked === 'function') html = window.marked(text);
        if (html) return window.DOMPurify ? window.DOMPurify.sanitize(html) : html;
      }
    } catch (e) { /* 渲染失败则走降级 */ }
    return esc(text).replace(/\n/g, '<br>');
  }

  // 去除 Markdown 标记，用于历史预览
  function stripMd(s) {
    return String(s || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[#*`>_~]/g, '')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/\n+/g, ' ')
      .trim()
      .slice(0, 80);
  }

  /* ---------- 1. 日期与今日完成任务 ---------- */
  function renderDate() {
    $('#diaryDate').textContent = todayKey();
  }

  // 渲染今日已完成的待办（带勾选框，默认勾选）
  function renderTodos() {
    const todos = Store.get('todos', []);
    const today = todayKey();
    // 今日已完成（按 created 日期判断）；若今日无则回退显示全部已完成
    let done = todos.filter(t => t.done && fmtDateOf(t.created) === today);
    if (!done.length) done = todos.filter(t => t.done);

    const wrap = $('#diaryTodos');
    if (!done.length) {
      wrap.innerHTML = `<div class="empty" style="padding:18px"><p style="font-size:13px">今天还没有完成的任务</p></div>`;
      return;
    }
    // 按完成/创建时间倒序
    done.sort((a, b) => (b.created || 0) - (a.created || 0));
    wrap.innerHTML = done.map(t => `
      <label class="diary-todo chk">
        <input type="checkbox" checked data-text="${esc(t.text)}">
        <span class="box"></span>
        <span>${esc(t.text)}</span>
      </label>`).join('');
  }

  // 安全地把时间戳转为 YYYY-MM-DD
  function fmtDateOf(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  // 读取用户勾选的任务文本
  function getCheckedTodos() {
    return $$('#diaryTodos input[type=checkbox]:checked')
      .map(c => c.dataset.text || '')
      .filter(Boolean);
  }

  /* ---------- 2. 组装 Prompt ---------- */
  function buildPrompt(insight, tasks) {
    let p = `请根据以下今日信息，生成一篇有深度、有温度的复盘日记。\n\n`;
    p += `日期：${todayKey()}\n`;
    if (insight) p += `\n【今日心得】\n${insight}\n`;
    if (tasks.length) {
      p += `\n【今日完成的任务】\n${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n`;
    }
    p += `\n请严格按以下结构输出（Markdown 格式），语气温和、有洞察力，内容真实具体，避免空话套话：\n`;
    p += `## 今日回顾\n（简述今天的主要经历与整体状态）\n\n`;
    p += `## 成果与收获\n（总结今天的成果与习得的经验）\n\n`;
    p += `## 反思与改进\n（诚恳反思不足，提出可执行的改进方向）\n\n`;
    p += `## 明日计划\n（基于今日反思，规划明天重点事项）\n`;
    return p;
  }

  /* ---------- 3. 调用扣子 Coze API ---------- */
  async function callCoze(cfg, prompt) {
    // 强制 HTTPS：若用户填入 http:// 则自动升级，无协议头则补 https://
    let rawUrl = (cfg.cozeUrl || 'https://api.coze.cn').trim().replace(/\/+$/, '');
    if (rawUrl.startsWith('http://')) rawUrl = 'https://' + rawUrl.slice(7);
    else if (!/^https:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
    const base = rawUrl;
    const token = cfg.cozeToken;
    const botId = cfg.cozeBotId;
    let userId = Store.get('cozeUserId', null);
    if (!userId) { userId = 'sqc_user_' + Math.random().toString(36).slice(2, 10); Store.set('cozeUserId', userId); }
    const headers = { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' };

    const fetchWithTimeout = (url, opts, ms = 30000) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), ms);
      return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(timer));
    };

    // a) 创建对话，取 chat_id 与 conversation_id
    const createRes = await fetchWithTimeout(base + '/v1/chat/create', {
      method: 'POST', headers,
      body: JSON.stringify({ bot_id: botId, user_id: userId, query: prompt, stream: false, conversation_id: '' })
    });
    if (!createRes.ok) throw new Error(`创建对话失败（HTTP ${createRes.status}）`);
    const createData = await createRes.json();
    if (createData.code !== undefined && createData.code !== 0) {
      throw new Error('创建对话失败：' + (createData.msg || JSON.stringify(createData)));
    }
    const chatId = createData.data && createData.data.id;
    const conversationId = createData.data && createData.data.conversation_id;
    if (!chatId || !conversationId) throw new Error('创建对话失败：未获取到 chat_id');

    // b) 轮询对话状态（每 1.5s，最多 40 次）
    let completed = false;
    for (let i = 0; i < 40; i++) {
      await sleep(1500);
      let retData = null;
      try {
        const retRes = await fetchWithTimeout(base + '/v1/chat/retrieve', {
          method: 'POST', headers,
          body: JSON.stringify({ conversation_id: conversationId, chat_id: chatId })
        });
        if (retRes.ok) retData = await retRes.json();
      } catch (e) { /* 网络抖动，继续轮询 */ }

      if (retData && retData.code !== undefined && retData.code !== 0) {
        throw new Error('查询状态失败：' + (retData.msg || ''));
      }
      const status = retData && retData.data && retData.data.status;
      if (status === 'completed') { completed = true; break; }
      if (status === 'failed' || status === 'error' || status === 'stopped') {
        throw new Error('AI 处理失败（' + status + '），请重试');
      }
      if (i === 39 && !completed) throw new Error('AI 响应超时，请稍后重试');
    }

    // c) 获取消息列表，取 answer 类型内容
    const listRes = await fetchWithTimeout(base + '/v1/chat/message/list', {
      method: 'POST', headers,
      body: JSON.stringify({ conversation_id: conversationId, chat_id: chatId })
    });
    if (!listRes.ok) throw new Error(`获取结果失败（HTTP ${listRes.status}）`);
    const listData = await listRes.json();
    if (listData.code !== undefined && listData.code !== 0) {
      throw new Error('获取结果失败：' + (listData.msg || ''));
    }
    const messages = listData.data || [];
    const answer = messages.find(m => m.type === 'answer' && m.content);
    if (!answer) throw new Error('未获取到 AI 回复内容');
    return answer.content;
  }

  /* ---------- 生成 AI 日记 ---------- */
  async function generate() {
    if (generating) return;
    const cfg = Store.get('settings', { cozeToken: '', cozeBotId: '', cozeUrl: 'https://api.coze.cn' });
    if (!cfg.cozeToken || !cfg.cozeBotId) {
      toast('请先在设置中配置 Coze API Token 和 Bot ID', 'error');
      return;
    }
    const insight = $('#diaryInput').value.trim();
    const tasks = getCheckedTodos();
    if (!insight && !tasks.length) {
      toast('请填写心得或选择完成的任务', 'error');
      return;
    }

    generating = true;
    // 显示加载态
    $('#diaryOutput').innerHTML = `<div class="diary-loading"><span class="spin"></span>AI 正在复盘今日…</div>`;
    $('#diaryGen').setAttribute('disabled', 'true');

    const prompt = buildPrompt(insight, tasks);
    try {
      const content = await callCoze(cfg, prompt);
      currentMarkdown = content;
      $('#diaryOutput').innerHTML = `<div class="ai-content">${renderMd(content)}</div>`;
      toast('AI 日记已生成', 'success');
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      $('#diaryOutput').innerHTML = `
        <div class="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          <p>生成失败：${esc(msg)}</p>
          <p style="font-size:12px;color:var(--text-dim);margin-top:6px">请检查 Coze 配置、网络连接，或浏览器 CORS 限制</p>
        </div>`;
      currentMarkdown = '';
    } finally {
      generating = false;
      $('#diaryGen').removeAttribute('disabled');
    }
  }

  /* ---------- 4. 保存到日记本 ---------- */
  function save() {
    if (!currentMarkdown) {
      toast('暂无日记内容可保存，请先生成', 'error');
      return;
    }
    const diaries = Store.get('diaries', []);
    diaries.unshift({ id: uid(), date: todayKey(), content: currentMarkdown, created: Date.now() });
    Store.set('diaries', diaries);
    toast('已保存到日记本', 'success');
    renderHistory();
  }

  /* ---------- 5. 历史日记 ---------- */
  function renderHistory() {
    const diaries = Store.get('diaries', []);
    const wrap = $('#diaryHistory');
    if (!diaries.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = `<h4>历史日记（${diaries.length}）</h4>` + diaries.map(d => `
      <div class="diary-hist-item" data-id="${esc(d.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="font-weight:600">${esc(d.date)}</span>
          <span style="font-size:11px;color:var(--text-dim);flex:none">${esc(fmtDateTime(d.created))}</span>
        </div>
        <div style="margin-top:4px;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(stripMd(d.content))}</div>
      </div>`).join('');

    // 点击加载到输出区查看
    $$('.diary-hist-item', wrap).forEach(el => {
      el.addEventListener('click', () => loadHistory(el.dataset.id));
    });
  }

  // 加载历史日记到输出区
  function loadHistory(id) {
    const diaries = Store.get('diaries', []);
    const d = diaries.find(x => x.id === id);
    if (!d) return;
    currentMarkdown = d.content;
    $('#diaryOutput').innerHTML = `<div class="ai-content">${renderMd(d.content)}</div>`;
    $('#diaryDate').textContent = d.date;   // 显示该篇日记的日期
  }

  /* ---------- 注册模块 ---------- */
  NS.modules.diary = {
    init() {
      renderDate();
      renderTodos();
      renderHistory();
      const genBtn = $('#diaryGen'); if (genBtn) genBtn.addEventListener('click', generate);
      const saveBtn = $('#diarySave'); if (saveBtn) saveBtn.addEventListener('click', save);
    },
    onShow() {
      // 刷新日期、待办、历史
      renderDate();
      renderTodos();
      renderHistory();
    }
  };
})();
