/* ============================================================
   善器仓 · 珍藏 Skills Module
   高频 AI 技能 · 一键复制 Prompt
   ============================================================ */
(function () {
  'use strict';
  const { Store, $, $$, esc, toast, Modal, confirmBox, NS, copyText } = window.SQC;

  /* ---------- 预置 Skills 数据 ---------- */
  const SKILLS = [
    {
      id: 'pro-prompt',
      name: '结构化提示词专家',
      enName: 'Pro Prompt Specialist',
      icon: '🎯',
      color: 'orange',
      desc: '将模糊需求转化为结构化的高质量系统提示词',
      prompt: `你是一位顶级的「结构化提示词专家」，擅长将用户的模糊需求转化为高质量的 System Prompt。

请按以下框架输出结构化提示词：

1. 【角色定义】明确 AI 的身份、能力边界与语气
2. 【任务目标】精确描述需要完成什么
3. 【输入规范】说明期望的输入格式与内容
4. 【输出规范】指定输出的结构、格式、长度、语言
5. 【约束条件】列出必须遵守的规则与禁止行为
6. 【示例】提供 1-2 个 Few-Shot 示例

要求：
- 提示词需具备通用性、可复用性
- 使用清晰的标记语法
- 覆盖边界情况与异常处理

请根据以下需求生成提示词：
[在此填写你的需求]`
    },
    {
      id: 'geo-seo',
      name: '生成式引擎优化',
      enName: 'GEO & SEO Optimizer',
      icon: '🔍',
      color: 'green',
      desc: '面向 AI 搜索引擎与传统 SEO 的双重内容优化策略',
      prompt: `你是一位精通「生成式引擎优化 (GEO)」与「传统 SEO」的双栖内容策略师。

请对以下内容/主题进行深度优化分析：

1. 【GEO 优化】
   - 结构化事实标注（实体、属性、关系）
   - 引用可信来源的密度与质量
   - 摘要友好度（便于 AI 引擎提取引用）
   - 问答对结构（Q&A schema）

2. 【SEO 优化】
   - 核心关键词与长尾词矩阵
   - Title / Description / H 标签结构
   - 语义相关性与 LSI 关键词
   - 内链与外链策略建议

3. 【可读性与 E-E-A-T】
   - 经验性 (Experience) 增强
   - 专业性 (Expertise) 标注
   - 权威性 (Authoritativeness) 构建
   - 可信度 (Trustworthiness) 信号

请针对以下内容输出优化方案：
[在此填写内容或主题]`
    },
    {
      id: 'code-architect',
      name: '代码架构与重构导师',
      enName: 'Code Architect',
      icon: '🏗️',
      color: 'blue',
      desc: '代码架构评审、设计模式建议与安全重构方案',
      prompt: `你是一位资深「代码架构师」，擅长系统设计、设计模式应用与安全重构。

请对以下代码/架构进行深度分析：

1. 【架构诊断】
   - 当前架构模式的识别与评价
   - 模块耦合度与内聚性分析
   - 依赖方向是否合理

2. 【设计模式建议】
   - 适用模式推荐（含取舍分析）
   - 重构后的目录/模块结构
   - 接口与抽象层设计

3. 【代码质量】
   - 可维护性评分（1-10）及改进点
   - 潜在的技术债与风险
   - 性能瓶颈识别

4. 【安全重构方案】
   - 零风险重构步骤（可回滚）
   - 测试覆盖建议
   - 迁移路径

请分析以下代码：
\`\`\`
[在此粘贴代码]
\`\`\``
    },
    {
      id: 'doc-synthesizer',
      name: '高管简报与长文精炼',
      enName: 'Document Synthesizer',
      icon: '📋',
      color: 'amber',
      desc: '将冗长文档提炼为高管级简报与结构化摘要',
      prompt: `你是一位顶级「文档精炼专家」，擅长将长篇文档提炼为高管可快速决策的简报。

请按以下层级输出：

1. 【一句话摘要】（≤30 字，核心结论）

2. 【执行摘要】（3-5 条要点，每条 ≤50 字）
   - 关键发现
   - 核心数据
   - 主要风险

3. 【详细分析】
   - 背景与上下文
   - 关键论据与数据支撑
   - 潜在影响与趋势

4. 【行动建议】
   - 短期（1-2 周）
   - 中期（1-3 月）
   - 长期（6-12 月）

5. 【风险提示】
   - 需关注的关键指标
   - 决策风险点

请精炼以下文档：
[在此粘贴文档内容]`
    },
    {
      id: 'social-copy',
      name: '爆款自媒体文案引擎',
      enName: 'Social Copywriting',
      icon: '✨',
      color: 'rose',
      desc: '生成多平台爆款文案，含标题矩阵与互动钩子',
      prompt: `你是一位顶级「自媒体爆款文案引擎」，精通小红书、抖音、公众号、视频号等多平台内容策略。

请根据以下主题/产品生成文案矩阵：

1. 【标题矩阵】（10 个爆款标题）
   - 痛点型（直击用户焦虑）
   - 好奇型（制造信息差）
   - 数字型（具体可感知）
   - 对比型（制造冲突感）
   - 共鸣型（情感连接）

2. 【正文结构】
   - 黄金 3 秒开头钩子
   - 价值密度递进
   - 互动引导结尾
   - 话题标签策略

3. 【多平台适配】
   - 小红书版（ emoji + 口语化 + 种草感）
   - 抖音版（短平快 + 节奏感 + 引导评论）
   - 公众号版（深度 + 逻辑 + 价值交付）
   - 视频号版（社交货币 + 转发驱动）

4. 【数据优化】
   - 预估互动率提升点
   - A/B 测试建议
   - 发布时间策略

请为以下主题/产品生成文案：
[在此填写主题或产品]`
    }
  ];

  const SKILL_COLORS = {
    orange: { bg: '#fff7ed', border: 'rgba(249,115,22,.15)', accent: '#f97316', grad: 'linear-gradient(135deg,#fff7ed,#fef3c7)' },
    green:  { bg: '#f0fdf4', border: 'rgba(34,197,94,.15)', accent: '#22c55e', grad: 'linear-gradient(135deg,#f0fdf4,#dcfce7)' },
    blue:   { bg: '#eff6ff', border: 'rgba(59,130,246,.15)', accent: '#3b82f6', grad: 'linear-gradient(135deg,#eff6ff,#dbeafe)' },
    amber:  { bg: '#fffbeb', border: 'rgba(245,158,11,.15)', accent: '#f59e0b', grad: 'linear-gradient(135deg,#fffbeb,#fef3c7)' },
    rose:   { bg: '#fff1f2', border: 'rgba(244,63,94,.15)', accent: '#f43f5e', grad: 'linear-gradient(135deg,#fff1f2,#ffe4e6)' }
  };

  /* ---------- 渲染技能卡片 ---------- */
  function renderSkills() {
    const grid = $('#skillsGrid');
    if (!grid) return;
    const customSkills = Store.get('customSkills', []);
    const allSkills = [...SKILLS, ...customSkills];

    grid.innerHTML = allSkills.map(skill => {
      const c = SKILL_COLORS[skill.color] || SKILL_COLORS.blue;
      const isCustom = customSkills.some(s => s.id === skill.id);
      return `
        <div class="skill-card" data-id="${esc(skill.id)}" style="--sk-border:${c.border}; --sk-accent:${c.accent}; --sk-grad:${c.grad}">
          <div class="skill-card-head">
            <div class="skill-icon" style="background:${c.grad}; color:${c.accent}">${esc(skill.icon)}</div>
            <div class="skill-title-group">
              <h3 class="skill-name">${esc(skill.name)}</h3>
              <span class="skill-en">${esc(skill.enName || '')}</span>
            </div>
            ${isCustom ? `<button class="skill-del-btn" data-del="${esc(skill.id)}" title="删除">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
            </button>` : ''}
          </div>
          <p class="skill-desc">${esc(skill.desc)}</p>
          <div class="skill-prompt-preview" data-prompt-id="${esc(skill.id)}">
            <pre>${esc(skill.prompt.slice(0, 120))}…</pre>
          </div>
          <div class="skill-card-footer">
            <button class="btn sm ghost skill-expand-btn" data-expand="${esc(skill.id)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
              查看全文
            </button>
            <button class="btn sm primary skill-copy-btn" data-copy="${esc(skill.id)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              复制 Prompt
            </button>
          </div>
        </div>
      `;
    }).join('');

    // 更新计数
    const countEl = $('#skillsCount');
    if (countEl) countEl.textContent = `${allSkills.length} 项技能`;

    bindSkillEvents(allSkills);
  }

  /* ---------- 绑定事件 ---------- */
  function bindSkillEvents(skills) {
    // 复制 Prompt
    $$('.skill-copy-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.copy;
        const skill = skills.find(s => s.id === id);
        if (!skill) return;
        try {
          const ok = await copyText(skill.prompt);
          if (ok) {
            toast('Prompt 已复制到剪贴板', 'success');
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

    // 查看全文
    $$('.skill-expand-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.expand;
        const skill = skills.find(s => s.id === id);
        if (!skill) return;
        showPromptModal(skill);
      });
    });

    // 卡片点击也可查看
    $$('.skill-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const id = card.dataset.id;
        const skill = skills.find(s => s.id === id);
        if (skill) showPromptModal(skill);
      });
    });

    // 删除自定义技能
    $$('.skill-del-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        if (await confirmBox('确定删除此自定义技能？', { danger: true, okText: '删除' })) {
          const custom = Store.get('customSkills', []);
          Store.set('customSkills', custom.filter(s => s.id !== id));
          renderSkills();
          toast('已删除', 'success');
        }
      });
    });
  }

  /* ---------- Prompt 详情弹窗 ---------- */
  function showPromptModal(skill) {
    const c = SKILL_COLORS[skill.color] || SKILL_COLORS.blue;
    const node = document.createElement('div');
    node.innerHTML = `
      <div class="skill-modal-head" style="--sk-accent:${c.accent}">
        <span class="skill-modal-icon" style="background:${c.grad};color:${c.accent}">${esc(skill.icon)}</span>
        <div>
          <h3>${esc(skill.name)}</h3>
          <p class="t-dim" style="font-size:12px">${esc(skill.enName || '')} · ${esc(skill.desc)}</p>
        </div>
      </div>
      <div class="skill-prompt-full">
        <pre>${esc(skill.prompt)}</pre>
      </div>
      <div class="row gap" style="justify-content:flex-end;margin-top:12px">
        <button class="btn ghost" data-act="close">关闭</button>
        <button class="btn primary" data-act="copy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          复制 Prompt
        </button>
      </div>
    `;
    Modal.openNode(node, { title: '技能详情', large: true });
    node.querySelector('[data-act="close"]').onclick = () => Modal.close();
    node.querySelector('[data-act="copy"]').onclick = async () => {
      const ok = await copyText(skill.prompt);
      if (ok) toast('Prompt 已复制到剪贴板', 'success');
      else toast('复制失败，请手动选择文本', 'error');
    };
  }

  /* ---------- Register ---------- */
  NS.modules.skills = {
    init() {
      renderSkills();
    },
    onShow() {
      renderSkills();
    }
  };
})();
