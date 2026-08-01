(function(){
'use strict';
const{Store,$,$$,esc,uid,toast,Modal,confirmBox,todayKey,fmtDate,fmtDateTime,ICONS,NS}=window.SQC;

/* =========================================================
 * 知识库模块（我的笔记）
 * 数据：Store key="notes" -> [{id,title,body,created,updated}]
 * ========================================================= */

// ===== 内部状态 =====
let notes = [];        // 笔记数据缓存
let currentId = null;  // 当前选中的笔记 id
let keyword = '';      // 列表搜索关键词

// 空态占位图（笔记本图标）
const EMPTY_SVG = '<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".4"><path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5"/><path d="M8 13h7M8 17h5"/></svg>';

// ===== 数据读写 =====
function loadNotes(){
  notes = Store.get('notes', []);
  return notes;
}
function saveNotes(){
  Store.set('notes', notes);
}
function getCurrent(){
  return notes.find(n => n.id === currentId) || null;
}

// ===== 左侧列表渲染 =====
function renderList(){
  const list = $('#kbList');
  if(!list) return;
  const kw = keyword.trim().toLowerCase();
  // 关键词过滤：标题 或 正文 命中即可
  const filtered = kw
    ? notes.filter(n => (n.title||'').toLowerCase().includes(kw) || (n.body||'').toLowerCase().includes(kw))
    : notes.slice();
  // 按更新时间倒序
  filtered.sort((a,b) => (b.updated||'').localeCompare(a.updated||''));

  // 空列表占位
  if(filtered.length === 0){
    list.innerHTML = '<li style="list-style:none;padding:26px 10px;display:flex;flex-direction:column;align-items:center;gap:10px;color:var(--muted,#888)">'
      + EMPTY_SVG
      + '<p style="margin:0;font-size:13px">' + (kw ? '未找到匹配的笔记' : '暂无笔记，点击右上角新建') + '</p>'
      + '</li>';
    return;
  }
  // 列表项（标题/时间均经 esc 转义）
  list.innerHTML = filtered.map(n => {
    const active = n.id === currentId ? ' active' : '';
    return '<li class="kb-item' + active + '" data-id="' + esc(n.id) + '">'
      + '<div class="kb-title">' + esc(n.title || '无标题') + '</div>'
      + '<div class="kb-meta">' + esc(fmtDate(n.updated || n.created)) + '</div>'
      + '</li>';
  }).join('');
}

// ===== Markdown 预览 =====
function renderPreview(text){
  const preview = $('#kbPreview');
  if(!preview) return;
  const src = text || '';
  try{
    if(window.marked && typeof window.marked.parse === 'function'){
      // 个人笔记数据来自本地存储，使用 marked 渲染为 HTML；
      // 列表标题等纯文本展示处仍统一用 esc() 转义
      const html = window.marked.parse(src, { breaks: true });
      preview.innerHTML = window.DOMPurify ? window.DOMPurify.sanitize(html) : html;
    }else{
      // marked 未加载时退化为纯文本
      preview.innerHTML = '<p style="color:var(--muted,#888)">Markdown 渲染库未加载，仅显示原文：</p>'
        + esc(src).replace(/\n/g, '<br>');
    }
  }catch(e){
    preview.innerHTML = '<p style="color:#e57373">预览渲染失败</p>';
  }
}

// ===== 右侧编辑器渲染 =====
function renderEditor(){
  const editor = $('#kbEditor');
  if(!editor) return;
  const note = getCurrent();

  // 未选中：空态占位
  if(!note){
    editor.innerHTML = '<div class="empty" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;color:var(--muted,#888)">'
      + EMPTY_SVG
      + '<p style="margin:0;font-size:14px">选择左侧笔记或点击「新建」开始记录</p>'
      + '</div>';
    return;
  }

  // 编辑器结构：标题输入 + 操作按钮 + 双栏(编辑/预览)
  editor.innerHTML = ''
    + '<div class="kb-editor-head row between gap mb">'
    +   '<input type="text" class="input kb-title-input" id="kbTitleInput" placeholder="笔记标题">'
    +   '<div class="row gap">'
    +     '<button class="btn sm primary" id="kbSave" title="保存">保存</button>'
    +     '<button class="btn sm danger" id="kbDelete" title="删除">删除</button>'
    +   '</div>'
    + '</div>'
    + '<div class="kb-body">'
    +   '<textarea class="textarea kb-textarea" id="kbTextarea" placeholder="在此输入 Markdown 内容…"></textarea>'
    +   '<div class="kb-preview" id="kbPreview"></div>'
    + '</div>';

  // 填充数据（用属性赋值，避免属性注入与转义问题）
  const titleInput = $('#kbTitleInput');
  const textarea   = $('#kbTextarea');
  titleInput.value = note.title || '';
  textarea.value   = note.body || '';

  // 初始预览
  renderPreview(note.body || '');

  // 绑定事件
  titleInput.addEventListener('blur', function(){ saveCurrent(true); });          // 失焦静默保存
  textarea.addEventListener('input', function(){ renderPreview(textarea.value); }); // 实时预览
  $('#kbSave').addEventListener('click', function(){ saveCurrent(false); });      // 保存按钮
  $('#kbDelete').addEventListener('click', deleteCurrent);                        // 删除按钮
}

// ===== 保存当前笔记 =====
// silent=true 时不弹 toast（用于失焦/切换时的自动保存）
function saveCurrent(silent){
  const note = getCurrent();
  if(!note) return;
  const titleInput = $('#kbTitleInput');
  const textarea   = $('#kbTextarea');
  let changed = false;

  if(titleInput){
    if(titleInput.value !== note.title){ note.title = titleInput.value; changed = true; }
  }
  if(textarea){
    if(textarea.value !== note.body){ note.body = textarea.value; changed = true; }
  }
  if(changed){
    note.updated = fmtDateTime(new Date());
    saveNotes();
    renderList(); // 时间/标题可能变化，刷新列表
  }
  if(!silent) toast('已保存', 'success', 1400);
}

// ===== 删除当前笔记 =====
async function deleteCurrent(){
  const note = getCurrent();
  if(!note) return;
  const ok = await confirmBox('确定删除「' + (note.title || '无标题') + '」吗？此操作不可撤销。', {
    title:'删除笔记', okText:'删除', danger:true
  });
  if(!ok) return;
  const idx = notes.findIndex(n => n.id === note.id);
  if(idx > -1) notes.splice(idx, 1);
  saveNotes();
  if(currentId === note.id) currentId = null; // 删除的是当前选中，回到空态
  toast('已删除', 'success', 1400);
  renderList();
  renderEditor();
}

// ===== 新建笔记 =====
function createNote(){
  const now = fmtDateTime(new Date());
  const note = { id: uid(), title:'', body:'', created: now, updated: now };
  notes.unshift(note);
  saveNotes();
  currentId = note.id;

  // 新建时清空搜索，确保新笔记在列表中可见
  keyword = '';
  const search = $('#kbSearch');
  if(search) search.value = '';

  renderList();
  renderEditor();
  const titleInput = $('#kbTitleInput');
  if(titleInput) titleInput.focus();
  toast('已新建笔记', 'success', 1200);
}

// ===== 选中笔记 =====
function selectNote(id){
  if(id === currentId) return;
  // 切换前自动保存当前编辑（静默）
  if(currentId && getCurrent()){
    saveCurrent(true);
  }
  currentId = id;
  renderList();
  renderEditor();
  const titleInput = $('#kbTitleInput');
  if(titleInput) titleInput.focus();
}

// ===== 事件绑定（一次性） =====
function bindEvents(){
  // 列表点击：事件委托
  const list = $('#kbList');
  if(list){
    list.addEventListener('click', function(e){
      const item = e.target.closest('.kb-item');
      if(item && item.dataset.id) selectNote(item.dataset.id);
    });
  }
  // 新建按钮
  const newBtn = $('#kbNew');
  if(newBtn) newBtn.addEventListener('click', createNote);
  // 搜索框
  const search = $('#kbSearch');
  if(search){
    search.addEventListener('input', function(){
      keyword = search.value;
      renderList();
    });
  }
}

// ===== 模块注册 =====
NS.modules.knowledge = {
  init(){
    loadNotes();
    bindEvents();
    renderList();
    renderEditor();
  },
  onShow(){
    // 路由切入时重新渲染列表（同步外部可能的数据变化）
    loadNotes();
    renderList();
  }
};

})();
