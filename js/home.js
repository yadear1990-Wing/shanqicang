/* ============================================================
   善器仓 · Home Module (重构版)
   时钟 / 便签 / 搜索 / 核心工具 / 8强 / 抽屉导航
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, uid, toast, Modal, ICONS, confirmBox, NS } = window.SQC;

  /* ---------- Clock ---------- */
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  function tick() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const timeEl = $('#clockTime');
    const dateEl = $('#clockDate');
    if (timeEl) timeEl.textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    if (dateEl) dateEl.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEK[d.getDay()]}`;
  }

  /* ---------- Quick Note ---------- */
  function initNote() {
    const ta = $('#quickNote');
    if (!ta) return;
    const meta = $('#noteMeta');
    const status = $('#noteStatus');
    ta.value = Store.get('quickNote', '');
    let timer;
    const sync = () => {
      Store.set('quickNote', ta.value);
      if (meta) meta.textContent = `${ta.value.length} 字`;
      if (status) { status.textContent = '已保存'; status.className = 'chip ok'; }
    };
    ta.addEventListener('input', () => {
      if (status) { status.textContent = '保存中…'; status.className = 'chip warn'; }
      clearTimeout(timer);
      timer = setTimeout(sync, 500);
    });
    if (meta) meta.textContent = `${ta.value.length} 字`;
  }

  /* ---------- Search (Segmented Control) ---------- */
  let engine = Store.get('searchEngine', 'baidu');
  function doSearch(eng) {
    const q = $('#searchInput').value.trim();
    if (!q) { toast('请输入搜索关键字', 'info'); return; }
    const url = eng === 'google'
      ? `https://www.google.com/search?q=${encodeURIComponent(q)}`
      : `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`;
    window.open(url, '_blank', 'noopener');
  }
  function syncSegUI() {
    const seg = $('#searchSeg');
    if (!seg) return;
    seg.dataset.active = engine;
    $$('.seg-btn', seg).forEach(b => b.classList.toggle('active', b.dataset.engine === engine));
  }
  function initSearch() {
    syncSegUI();
    const seg = $('#searchSeg');
    if (!seg) return;
    $$('.seg-btn', seg).forEach(btn => btn.addEventListener('click', () => {
      engine = btn.dataset.engine;
      Store.set('searchEngine', engine);
      syncSegUI();
    }));
    const input = $('#searchInput');
    if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(engine); });
  }

  /* ---------- Core Apps (4大核心工具) ---------- */
  const DEFAULT_CORE_APPS = [
    { id: 'focusflow', name: '📌 任务看板', desc: 'FocusFlow 专注任务管理', url: 'https://todo.nengrongzhihe.com', type: 'embed', color: 'orange' },
    { id: 'social', name: '🤝 人情世故', desc: '人脉关系维护与记录', url: 'https://renqingshigu.nengrongzhihe.com', type: 'link', color: 'amber' },
    { id: 'custom-1', name: '➕ 预留核心 3', desc: '点击配置自定义链接', url: '', type: 'placeholder', color: 'slate' },
    { id: 'custom-2', name: '➕ 预留核心 4', desc: '点击配置自定义链接', url: '', type: 'placeholder', color: 'slate' }
  ];

  const CORE_APP_COLORS = {
    orange: { bg: '#fff7ed', border: 'rgba(249,115,22,.15)', accent: '#f97316', grad: 'linear-gradient(135deg,#fff7ed,#fef3c7)' },
    amber:  { bg: '#fffbeb', border: 'rgba(245,158,11,.15)', accent: '#f59e0b', grad: 'linear-gradient(135deg,#fffbeb,#fef3c7)' },
    slate:  { bg: '#f8fafc', border: 'rgba(148,163,184,.2)', accent: '#64748b', grad: 'linear-gradient(135deg,#f8fafc,#f1f5f9)' },
    blue:   { bg: '#eff6ff', border: 'rgba(59,130,246,.15)', accent: '#3b82f6', grad: 'linear-gradient(135deg,#eff6ff,#dbeafe)' },
    green:  { bg: '#f0fdf4', border: 'rgba(34,197,94,.15)', accent: '#22c55e', grad: 'linear-gradient(135deg,#f0fdf4,#dcfce7)' },
    rose:   { bg: '#fff1f2', border: 'rgba(244,63,94,.15)', accent: '#f43f5e', grad: 'linear-gradient(135deg,#fff1f2,#ffe4e6)' }
  };

  function getCoreApps() { return Store.get('coreApps', DEFAULT_CORE_APPS); }
  function saveCoreApps(list) { Store.set('coreApps', list); }

  function renderCoreWidgets() {
    const container = $('#coreApps');
    if (!container) return;
    const apps = getCoreApps();
    container.innerHTML = apps.map(app => {
      const c = CORE_APP_COLORS[app.color] || CORE_APP_COLORS.slate;
      const isPlaceholder = app.type === 'placeholder';
      return `
        <div class="core-widget ${isPlaceholder ? 'placeholder' : ''}" data-id="${esc(app.id)}" style="--w-border:${c.border}; --w-accent:${c.accent}">
          <div class="widget-header">
            <div class="widget-icon" style="background:${c.grad}; color:${c.accent}">${esc(app.icon)}</div>
            <h3>${esc(app.name)}</h3>
            ${app.url ? `<a class="widget-ext" href="${esc(app.url)}" target="_blank" rel="noopener" title="新标签打开">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6M10 14L21 3"/></svg>
            </a>` : ''}
          </div>
          <div class="widget-desc">${esc(app.desc)}</div>
          <div class="widget-footer">
            <span class="widget-tag">${isPlaceholder ? '未配置' : app.type === 'embed' ? '内嵌应用' : '外部链接'}</span>
            <span class="widget-arrow">→</span>
          </div>
        </div>`;
    }).join('');

    $$('.core-widget', container).forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.widget-ext')) return;
        const id = el.dataset.id;
        const app = apps.find(a => a.id === id);
        if (!app) return;
        if (app.type === 'embed' && app.url) {
          openFFModal(app.url);
        } else if (app.type === 'placeholder') {
          coreAppForm(id);
        } else if (app.url) {
          window.open(app.url, '_blank', 'noopener');
        } else {
          coreAppForm(id);
        }
      });
    });
  }

  function coreAppForm(id) {
    const apps = getCoreApps();
    const app = apps.find(a => a.id === id) || { id: uid(), name: '', desc: '', url: '', type: 'link', color: 'blue', icon: '🔗' };
    const isNew = !apps.find(a => a.id === id);
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>名称</label><input class="input" id="caName" value="${esc(app.name)}" placeholder="如：我的工具"></div>
      <div class="field"><label>描述</label><input class="input" id="caDesc" value="${esc(app.desc)}" placeholder="简短描述"></div>
      <div class="field"><label>链接 URL</label><input class="input" id="caUrl" value="${esc(app.url)}" placeholder="https://... （留空表示未配置）"></div>
      <div class="field"><label>图标</label><input class="input" id="caIcon" value="${esc(app.icon)}" placeholder="如：📌 或 emoji"></div>
      <div class="field"><label>类型</label>
        <select class="select" id="caType">
          <option value="link" ${app.type==='link'?'selected':''}>外部链接</option>
          <option value="embed" ${app.type==='embed'?'selected':''}>内嵌 iframe</option>
          <option value="placeholder" ${app.type==='placeholder'?'selected':''}>占位待配置</option>
        </select>
      </div>
      <div class="field"><label>配色</label>
        <div class="color-picker" id="caColorPicker">
          ${Object.keys(CORE_APP_COLORS).map(c => `
            <button type="button" class="color-dot ${c===app.color?'active':''}" data-color="${c}" style="background:${CORE_APP_COLORS[c].accent}"></button>
          `).join('')}
        </div>
        <input type="hidden" id="caColor" value="${esc(app.color)}">
      </div>
      <div class="row gap" style="justify-content:flex-end; margin-top:6px">
        ${!isNew ? `<button class="btn danger ghost" id="caDelete">删除</button>` : ''}
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
    `;
    Modal.openNode(node, { title: isNew ? '添加核心工具' : '编辑核心工具' });

    let selectedColor = app.color;
    node.querySelectorAll('.color-dot').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.color;
        node.querySelectorAll('.color-dot').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const name = node.querySelector('#caName').value.trim();
      if (!name) { toast('请填写名称', 'error'); return; }
      const url = node.querySelector('#caUrl').value.trim();
      const type = node.querySelector('#caType').value;
      const fixedUrl = url && !/^https?:\/\//.test(url) ? 'https://' + url : url;
      Object.assign(app, {
        name, desc: node.querySelector('#caDesc').value.trim(),
        url: fixedUrl, type, icon: node.querySelector('#caIcon').value.trim() || '🔗',
        color: selectedColor
      });
      if (isNew) apps.push(app);
      saveCoreApps(apps);
      renderCoreWidgets();
      Modal.close();
      toast('已保存', 'success');
    };
    const delBtn = node.querySelector('#caDelete');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (await confirmBox('确定删除此核心工具？', { danger: true, okText: '删除' })) {
          saveCoreApps(apps.filter(a => a.id !== id));
          renderCoreWidgets();
          Modal.close();
          toast('已删除', 'success');
        }
      };
    }
  }

  /* ---------- FocusFlow Modal ---------- */
  function openFFModal(url) {
    const mask = $('#ffModalMask');
    const iframe = $('#ffModalIframe');
    if (!mask || !iframe) return;
    iframe.src = url || 'https://todo.nengrongzhihe.com';
    mask.classList.add('show');
  }
  function closeFFModal() {
    const mask = $('#ffModalMask');
    const iframe = $('#ffModalIframe');
    if (mask) mask.classList.remove('show');
    if (iframe) setTimeout(() => iframe.src = 'about:blank', 300);
  }

  /* ---------- Top 8 Sites ---------- */
  const DEFAULT_TOP8 = [
    { id: uid(), name: '豆包', url: 'https://www.doubao.com' },
    { id: uid(), name: '元宝', url: 'https://yuanbao.tencent.com' },
    { id: uid(), name: 'ChatGPT', url: 'https://chat.openai.com' },
    { id: uid(), name: 'Gemini', url: 'https://gemini.google.com' },
    { id: uid(), name: 'GitHub', url: 'https://github.com' },
    { id: uid(), name: 'ename', url: 'https://www.ename.com' },
    { id: uid(), name: '阿里云', url: 'https://www.aliyun.com' },
    { id: uid(), name: 'perplexity', url: 'https://www.perplexity.ai' }
  ];
  function getTop8() { return Store.get('top8Sites', DEFAULT_TOP8); }
  function saveTop8(list) { Store.set('top8Sites', list); }

  function domainOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); }
    catch (e) { return url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]; }
  }
  function faviconUrl(url) {
    const d = domainOf(url);
    return `https://favicon.im/${encodeURIComponent(d)}?larger=true`;
  }

  function renderTop8() {
    const grid = $('#top8Grid');
    if (!grid) return;
    const list = getTop8();
    grid.innerHTML = list.map(s => `
      <div class="top8-item" data-id="${esc(s.id)}" data-url="${esc(s.url)}">
        <div class="site-ic"><img src="${faviconUrl(s.url)}" alt="${esc(s.name)}" data-fallback="${esc(s.name.slice(0,1))}"></div>
        <div class="site-info">
          <div class="site-name">${esc(s.name)}</div>
          <div class="site-url">${esc(domainOf(s.url))}</div>
        </div>
      </div>
    `).join('') + `
      <div class="top8-item top8-add" id="btnAddTop8">
        <div class="site-ic" style="background:var(--bg-deep);display:grid;place-items:center"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg></div>
        <div class="site-info"><div class="site-name" style="color:var(--text-dim)">添加网址</div></div>
      </div>
    `;

    // favicon 加载失败时降级为首字母
    $$('.top8-item[data-url] .site-ic img', grid).forEach(img => {
      img.addEventListener('error', function() {
        this.style.display = 'none';
        const span = document.createElement('span');
        span.style.cssText = 'font-size:12px;font-weight:700';
        span.textContent = this.dataset.fallback || '';
        this.parentNode.appendChild(span);
      });
    });

    $$('.top8-item[data-url]', grid).forEach(el => {
      el.addEventListener('click', () => window.open(el.dataset.url, '_blank', 'noopener'));
    });

    const addBtn = $('#btnAddTop8');
    if (addBtn) addBtn.addEventListener('click', () => top8Form());

    // 编辑按钮
    const editBtn = $('#editTop8');
    if (editBtn) {
      editBtn.onclick = () => {
        Modal.open(`
          <div class="top8-edit-list" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">
            ${list.map((s, idx) => `
              <div class="row between" style="padding:10px 12px;background:var(--bg);border-radius:10px;border:1px solid var(--border)">
                <span style="font-size:13px;font-weight:600">${esc(s.name)}</span>
                <div class="row gap">
                  <button class="btn sm ghost" data-idx="${idx}" data-act="edit">编辑</button>
                  <button class="btn sm danger ghost" data-idx="${idx}" data-act="del">删除</button>
                </div>
              </div>
            `).join('')}
          </div>
          <button class="btn primary" style="width:100%" id="btnAddTop8Modal">➕ 添加网址</button>
        `, { title: '编辑常用 8 强' });

        $$('[data-act="edit"]', $('#modalBox')).forEach(btn => {
          btn.onclick = () => { Modal.close(); setTimeout(() => top8Form(list[btn.dataset.idx].id), 200); };
        });
        $$('[data-act="del"]', $('#modalBox')).forEach(btn => {
          btn.onclick = async () => {
            const s = list[btn.dataset.idx];
            if (await confirmBox(`删除「${s.name}」？`, { danger: true, okText: '删除' })) {
              saveTop8(list.filter((_, i) => i !== +btn.dataset.idx));
              renderTop8(); Modal.close(); toast('已删除', 'success');
            }
          };
        });
        $('#btnAddTop8Modal').onclick = () => { Modal.close(); setTimeout(() => top8Form(), 200); };
      };
    }
  }

  function top8Form(id) {
    const list = getTop8();
    const s = id ? list.find(x => x.id === id) : { id: uid(), name: '', url: '' };
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>网站名称</label><input class="input" id="t8Name" value="${esc(s.name)}" placeholder="如：ChatGPT"></div>
      <div class="field"><label>网址 URL</label><input class="input" id="t8Url" value="${esc(s.url)}" placeholder="https://..."></div>
      <div class="row gap" style="justify-content:flex-end">
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
    `;
    Modal.openNode(node, { title: id ? '编辑网址' : '添加到 8 强' });
    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const name = node.querySelector('#t8Name').value.trim();
      const url = node.querySelector('#t8Url').value.trim();
      if (!name || !url) { toast('请填写完整', 'error'); return; }
      const fixedUrl = /^https?:\/\//.test(url) ? url : 'https://' + url;
      if (id) {
        Object.assign(s, { name, url: fixedUrl });
      } else {
        if (list.length >= 8) { toast('常用 8 强已满，请先删除一个', 'warn'); return; }
        list.push({ id: uid(), name, url: fixedUrl });
      }
      saveTop8(list);
      renderTop8();
      Modal.close();
      toast(id ? '已更新' : '已添加', 'success');
    };
  }

  /* ---------- Drawer Navigation ---------- */
  function initDrawer() {
    const drawer = $('#navDrawer');
    const toggle = $('#drawerToggle');
    if (!drawer || !toggle) return;

    const tabs = $$('.drawer-tab', drawer);
    const grid = $('#drawerGrid');

    // Toggle open/close
    toggle.addEventListener('click', () => {
      drawer.classList.toggle('open');
      const isOpen = drawer.classList.contains('open');
      const textSpan = toggle.querySelector('.drawer-toggle-text');
      if (textSpan) {
        textSpan.innerHTML = isOpen
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>收起分类导航`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>更多分类导航`;
      }
    });

    // Tab switching
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderDrawerGrid(tab.dataset.cat);
      });
    });

    // Initial render
    const activeTab = $('.drawer-tab.active', drawer);
    if (activeTab) renderDrawerGrid(activeTab.dataset.cat);
  }

  function renderDrawerGrid(cat) {
    const grid = $('#drawerGrid');
    if (!grid) return;
    const list = Store.get('navSites', []).filter(s => s.cat === cat);
    if (!list.length) {
      grid.innerHTML = `<div class="empty" style="padding:20px"><p style="font-size:12px">该分类暂无网址</p></div>`;
      return;
    }
    grid.innerHTML = list.map(s => `
      <div class="drawer-site ${s.desc ? 'has-desc' : ''}" data-url="${esc(s.url)}" data-id="${esc(s.id)}">
        <div class="site-ic"><img src="${faviconUrl(s.url)}" alt="${esc(s.name)}" data-fallback="${esc(s.name.slice(0,1))}"></div>
        <div class="site-info">
          <span class="site-name">${esc(s.name)}</span>
          ${s.desc ? `<span class="site-desc">${esc(s.desc)}</span>` : ''}
        </div>
      </div>
    `).join('') + `<button class="drawer-site drawer-add" id="btnAddNav"><div class="site-ic" style="background:var(--bg-deep);display:grid;place-items:center"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg></div><span class="site-name" style="color:var(--text-dim)">添加网址</span></button>`;

    // favicon 加载失败时降级为首字母
    $$('.drawer-site[data-url] .site-ic img', grid).forEach(img => {
      img.addEventListener('error', function() {
        this.style.display = 'none';
        const span = document.createElement('span');
        span.style.cssText = 'font-size:11px;font-weight:700';
        span.textContent = this.dataset.fallback || '';
        this.parentNode.appendChild(span);
      });
    });

    $$('.drawer-site[data-url]', grid).forEach(el => {
      el.addEventListener('click', () => window.open(el.dataset.url, '_blank', 'noopener'));
    });

    const addBtn = $('#btnAddNav');
    if (addBtn) addBtn.addEventListener('click', () => navSiteForm(null, cat));
  }

  function navSiteForm(id, presetCat) {
    const allSites = Store.get('navSites', []);
    const s = id ? allSites.find(x => x.id === id) : { id: uid(), cat: presetCat || 'AI 工具', name: '', url: '', desc: '', icon: '' };
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="field"><label>分类</label><input class="input" id="nvCat" value="${esc(s.cat)}" placeholder="如：新闻资讯"></div>
      <div class="field"><label>名称</label><input class="input" id="nvName" value="${esc(s.name)}" placeholder="如：澎湃新闻"></div>
      <div class="field"><label>网址 URL</label><input class="input" id="nvUrl" value="${esc(s.url)}" placeholder="https://..."></div>
      <div class="field"><label>简述</label><input class="input" id="nvDesc" value="${esc(s.desc || '')}" placeholder="一句话描述（可选）"></div>
      <div class="row gap" style="justify-content:flex-end">
        ${id ? '<button class="btn danger ghost" id="nvDelete">删除</button>' : ''}
        <button class="btn ghost" data-act="cancel">取消</button>
        <button class="btn primary" data-act="save">保存</button>
      </div>
    `;
    Modal.openNode(node, { title: id ? '编辑网址' : '添加网址' });
    node.querySelector('[data-act="cancel"]').onclick = () => Modal.close();
    node.querySelector('[data-act="save"]').onclick = () => {
      const name = node.querySelector('#nvName').value.trim();
      const url = node.querySelector('#nvUrl').value.trim();
      if (!name || !url) { toast('请填写名称和网址', 'error'); return; }
      const fixedUrl = /^https?:\/\//.test(url) ? url : 'https://' + url;
      Object.assign(s, {
        cat: node.querySelector('#nvCat').value.trim() || 'AI 工具',
        name, url: fixedUrl,
        desc: node.querySelector('#nvDesc').value.trim()
      });
      if (id) {
        const idx = allSites.findIndex(x => x.id === id);
        if (idx >= 0) allSites[idx] = s;
      } else {
        allSites.push(s);
      }
      Store.set('navSites', allSites);
      // 重新渲染当前分类的 grid
      const activeTab = $('.drawer-tab.active');
      if (activeTab) renderDrawerGrid(activeTab.dataset.cat);
      Modal.close();
      toast(id ? '已更新' : '已添加', 'success');
    };
    const delBtn = node.querySelector('#nvDelete');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (await confirmBox(`删除「${s.name}」？`, { danger: true, okText: '删除' })) {
          Store.set('navSites', allSites.filter(x => x.id !== id));
          const activeTab = $('.drawer-tab.active');
          if (activeTab) renderDrawerGrid(activeTab.dataset.cat);
          Modal.close();
          toast('已删除', 'success');
        }
      };
    }
  }

  /* ---------- 能荣志合生态 ---------- */
  const ECOSYSTEM_SITES = [
    { name: '明人堂', url: 'https://www.mingrentai.com', desc: '名人文化与知识平台' },
    { name: '若涟屋', url: 'https://www.ruolianwu.com', desc: '诗意生活美学空间' },
    { name: '家装易', url: 'https://www.jiazhuangyi.com', desc: '一站式家装服务' },
    { name: '别墅装修', url: 'https://www.zhanlanyi.com', desc: '高端别墅装修设计' },
    { name: '服装定做', url: 'https://www.fuzhuangdingzuo.com', desc: '专业服装定制服务' },
    { name: '西服定做', url: 'https://www.xifudingzuo.com', desc: '商务西服量体裁衣' },
    { name: '岚道米酒', url: 'https://www.landaomijiu.com', desc: '传统工艺手工米酒' },
    { name: '阿正翡翠陪逛', url: 'https://www.feicuipeiguang.com', desc: '专业翡翠陪逛服务' },
    { name: '天价翡翠陪逛', url: 'https://www.tianjiapeiguang.com', desc: '高端翡翠鉴赏陪逛' },
    { name: '图片壁纸', url: 'https://www.tupianbizhi.com', desc: '高清图片壁纸资源' },
    { name: '能荣聚合', url: 'https://www.nengrongjuhe.com', desc: '能荣志合聚合平台' },
    { name: '飞手库', url: 'https://www.feishouku.com.cn', desc: '无人机飞手人才库' },
    { name: '天功低空经济', url: 'https://tiangong.feishouku.com.cn/', desc: '低空经济产业平台' }
  ];

  function renderEcosystem() {
    const grid = $('#ecosystemGrid');
    if (!grid) return;
    grid.innerHTML = ECOSYSTEM_SITES.map(s => `
      <a class="ecosystem-card" href="${esc(s.url)}" target="_blank" rel="noopener">
        <div class="eco-icon">${esc(s.name.slice(0, 1))}</div>
        <div class="eco-info">
          <div class="eco-name">${esc(s.name)}</div>
          <div class="eco-desc">${esc(s.desc)}</div>
        </div>
        <svg class="eco-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M17 7H8M17 7v9"/></svg>
      </a>
    `).join('');
  }

  function initEcoDrawer() {
    const drawer = $('#ecoDrawer');
    const toggle = $('#ecoToggle');
    if (!drawer || !toggle) return;
    toggle.addEventListener('click', () => {
      drawer.classList.toggle('open');
      const isOpen = drawer.classList.contains('open');
      const textSpan = toggle.querySelector('.drawer-toggle-text');
      if (textSpan) {
        textSpan.innerHTML = isOpen
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>收起生态导航`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>能荣志合生态`;
      }
    });
  }

  /* ---------- Draggable Layout (可选锁定/拖拽) ---------- */
  const DEFAULT_LAYOUT = ['hero', 'search', 'topnav', 'coreapps', 'note', 'drawer', 'ecosystem'];
  function restoreLayout() {
    const wrap = $('#homeModules');
    if (!wrap) return;
    let order = Store.get('homeLayout', DEFAULT_LAYOUT);
    const modules = {};
    $$('.drag-module', wrap).forEach(m => { modules[m.dataset.module] = m; });
    // 兼容旧布局：移除已不存在的模块 key，补充新增模块
    order = order.filter(key => modules[key]);
    Object.keys(modules).forEach(key => { if (!order.includes(key)) order.push(key); });
    order.forEach(key => { if (modules[key]) wrap.appendChild(modules[key]); });
  }

  function initDragLayout() {
    const wrap = $('#homeModules');
    if (!wrap) return;
    let dragSrc = null;

    $$('.drag-module', wrap).forEach(mod => {
      mod.addEventListener('dragstart', (e) => {
        if (!$('#app').classList.contains('layout-unlocked')) { e.preventDefault(); return; }
        dragSrc = mod;
        mod.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', mod.dataset.module); } catch (_) {}
      });
      mod.addEventListener('dragend', () => {
        mod.classList.remove('dragging');
        $$('.drag-module', wrap).forEach(m => m.classList.remove('drag-over'));
      });
      mod.addEventListener('dragover', (e) => {
        if (!dragSrc || dragSrc === mod) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        mod.classList.add('drag-over');
      });
      mod.addEventListener('dragleave', () => {
        mod.classList.remove('drag-over');
      });
      mod.addEventListener('drop', (e) => {
        e.preventDefault();
        mod.classList.remove('drag-over');
        if (!dragSrc || dragSrc === mod) return;
        // 根据 drop 位置在目标前/后插入
        const rect = mod.getBoundingClientRect();
        const after = (e.clientY - rect.top) > rect.height / 2;
        if (after) mod.parentNode.insertBefore(dragSrc, mod.nextSibling);
        else mod.parentNode.insertBefore(dragSrc, mod);
      });
    });
  }

  /* ---------- Register ---------- */
  NS.modules.home = {
    init() {
      restoreLayout();
      tick(); setInterval(tick, 1000);
      initNote(); initSearch(); renderCoreWidgets(); renderTop8(); initDrawer();
      renderEcosystem(); initEcoDrawer();
      initDragLayout();
      // FocusFlow modal close
      $('[data-ff-close]')?.addEventListener('click', closeFFModal);
      $('#ffModalMask')?.addEventListener('click', e => { if (e.target.id === 'ffModalMask') closeFFModal(); });
    },
    onShow() { renderTop8(); }
  };
})();
