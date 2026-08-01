/* ============================================================
   善器仓 · 常用命令 (Cheatsheet) Module
   高频命令速查 · 一键复制 · 分类管理
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, Modal, confirmBox, NS, copyText } = window.SQC;

  /* ---------- 预置命令分类 ---------- */
  const CATS = [
    { key: 'search',  label: '🔍 搜索引擎',       icon: '🔍' },
    { key: 'ai',      label: '🤖 AI 控制指令',    icon: '🤖' },
    { key: 'server',  label: '🐧 服务器/宝塔',     icon: '🐧' },
    { key: 'macos',   label: '💻 macOS 终端',     icon: '💻' }
  ];

  /* ---------- 预置默认命令 ---------- */
  const DEFAULT_COMMANDS = [
    // 搜索引擎
    { id: uid(), cat: 'search', cmd: 'site:nengrongzhihe.com', desc: '限定在指定域名内搜索' },
    { id: uid(), cat: 'search', cmd: 'site:domain.com filetype:pdf', desc: '限定搜索指定格式文件' },
    { id: uid(), cat: 'search', cmd: '"关键词"', desc: '精准匹配不拆词' },
    { id: uid(), cat: 'search', cmd: 'intitle:标题', desc: '仅搜索标题包含该词的页面' },
    // AI 控制指令
    { id: uid(), cat: 'ai', cmd: '/think', desc: '触发 AI 深度思考模式' },
    { id: uid(), cat: 'ai', cmd: '[Format: Markdown Table]', desc: '要求 AI 格式化为表格输出' },
    { id: uid(), cat: 'ai', cmd: 'TL;DR;', desc: '长文极简提炼' },
    // 服务器与宝塔运维
    { id: uid(), cat: 'server', cmd: 'bt', desc: '呼出宝塔面板命令行管理菜单' },
    { id: uid(), cat: 'server', cmd: 'df -h', desc: '查看磁盘空间使用率' },
    { id: uid(), cat: 'server', cmd: 'free -m', desc: '查看服务器内存占用' },
    { id: uid(), cat: 'server', cmd: 'tail -f /www/wwwlogs/域名.log', desc: '动态查看网站日志' },
    // macOS 终端
    { id: uid(), cat: 'macos', cmd: 'lsof -i :端口号', desc: '排查端口占用' },
    { id: uid(), cat: 'macos', cmd: 'open .', desc: '在 Finder 中打开当前目录' },
    { id: uid(), cat: 'macos', cmd: 'pbcopy < filename', desc: '直接将文件内容复制到剪贴板' }
  ];

  /* ---------- 数据存取 ---------- */
  function getCommands() {
    return Store.get('cheatsheetCommands', DEFAULT_COMMANDS);
  }
  function saveCommands(list) {
    Store.set('cheatsheetCommands', list);
  }

  /* ---------- 当前激活分类 ---------- */
  let activeCat = 'search';

  /* ---------- 渲染分类 Tab ---------- */
  function renderTabs() {
    const wrap = $('#cheatTabs');
    if (!wrap) return;
    wrap.innerHTML = CATS.map(c => `
      <button class="cheat-tab ${c.key === activeCat ? 'active' : ''}" data-cat="${esc(c.key)}">${esc(c.label)}</button>
    `).join('');
    $$('.cheat-tab', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        renderTabs();
        renderGrid();
      });
    });
  }

  /* ---------- 渲染命令卡片 ---------- */
  function renderGrid() {
    const grid = $('#cheatGrid');
    if (!grid) return;
    const all = getCommands();
    const list = all.filter(c => c.cat === activeCat);

    if (!list.length) {
      grid.innerHTML = `<div class="cheat-empty"><p>该分类暂无命令</p></div>`;
    } else {
      grid.innerHTML = list.map(c => `
        <div class="cheat-card" data-id="${esc(c.id)}">
          <div class="cheat-card-body">
            <code class="cheat-cmd">${esc(c.cmd)}</code>
            <p class="cheat-desc">${esc(c.desc)}</p>
          </div>
          <div class="cheat-card-actions">
            <button class="cheat-copy-btn" data-copy="${esc(c.id)}" title="复制命令">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
            </button>
            <button class="cheat-edit-btn" data-edit="${esc(c.id)}" title="编辑">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>
            </button>
            <button class="cheat-del-btn" data-del="${esc(c.id)}" title="删除">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
            </button>
          </div>
        </div>
      `).join('');
    }

    // 添加按钮
    grid.insertAdjacentHTML('beforeend', `
      <button class="cheat-card cheat-add" id="btnAddCheat">
        <div class="cheat-add-inner">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          <span>添加命令</span>
        </div>
      </button>
    `);

    bindCardEvents(all);
  }

  /* ---------- 绑定卡片事件 ---------- */
  function bindCardEvents(allCommands) {
    // 复制命令
    $$('.cheat-copy-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.copy;
        const cmd = allCommands.find(c => c.id === id);
        if (!cmd) return;
        try {
          const ok = await copyText(cmd.cmd);
          if (ok) {
            toast('已复制！', 'success');
            btn.classList.add('copied');
            setTimeout(() => btn.classList.remove('copied'), 1500);
          } else {
            toast('复制失败，请手动选择', 'error');
          }
        } catch (err) {
          toast('复制失败，请手动选择', 'error');
        }
      });
    });

    // 编辑命令
    $$('.cheat-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        cheatForm(btn.dataset.edit);
      });
    });

    // 删除命令
    $$('.cheat-del-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        const cmd = allCommands.find(c => c.id === id);
        if (!cmd) return;
        if (await confirmBox(`删除命令「${cmd.cmd}」？`, { danger: true, okText: '删除' })) {
          saveCommands(allCommands.filter(c => c.id !== id));
          renderGrid();
          updateCount();
          toast('已删除', 'success');
        }
      });
    });

    // 添加命令
    const addBtn = $('#btnAddCheat');
    if (addBtn) addBtn.addEventListener('click', () => cheatForm(null));
  }

  /* ---------- 更新计数 ---------- */
  function updateCount() {
    const el = $('#cheatCount');
    if (el) {
      const total = getCommands().length;
      el.textContent = `${total} 条命令`;
    }
  }

  /* ---------- 新增/编辑表单 ---------- */
  function cheatForm(id) {
    const all = getCommands();
    const cmd = id ? all.find(c => c.id === id) : { id: uid(), cat: activeCat, cmd: '', desc: '' };
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>分类</label>
        <select class="select" id="chCat">
          ${CATS.map(c => `<option value="${esc(c.key)}" ${c.key === cmd.cat ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>命令文本</label><input class="input" id="chCmd" value="${esc(cmd.cmd)}" placeholder="如：git status" style="font-family:var(--font-mono);font-size:13px"></div>
      <div class="field"><label>作用说明</label><input class="input" id="chDesc" value="${esc(cmd.desc)}" placeholder="简短描述命令作用"></div>
      <div class="row gap" style="justify-content:flex-end">
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
    `;
    Modal.openNode(node, { title: id ? '编辑命令' : '添加命令' });
    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const cat = node.querySelector('#chCat').value;
      const cmdText = node.querySelector('#chCmd').value.trim();
      const desc = node.querySelector('#chDesc').value.trim();
      if (!cmdText) { toast('请填写命令文本', 'error'); return; }
      Object.assign(cmd, { cat, cmd: cmdText, desc });
      if (id) {
        const idx = all.findIndex(c => c.id === id);
        if (idx >= 0) all[idx] = cmd;
      } else {
        all.push(cmd);
      }
      saveCommands(all);
      // 如果修改的分类不是当前分类，切换过去
      if (cat !== activeCat) {
        activeCat = cat;
        renderTabs();
      }
      renderGrid();
      updateCount();
      Modal.close();
      toast(id ? '已更新' : '已添加', 'success');
    };
  }

  /* ---------- Register ---------- */
  NS.modules.cheatsheet = {
    init() {
      renderTabs();
      renderGrid();
      updateCount();
    },
    onShow() {
      renderTabs();
      renderGrid();
      updateCount();
    }
  };
})();
