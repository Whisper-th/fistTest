export const STORAGE_KEYS = {
  settings: 'hr-copilot:settings',
  jd: 'hr-copilot:jd',
  history: 'hr-copilot:history',
}

export const DEFAULT_ENDPOINT = '/api/dify/workflows/run'

export const DEFAULT_JD = `岗位名称：大模型应用工程师（LLM Application Engineer）
所属团队：AI 产品与解决方案部
工作地点：上海 / 杭州

【岗位职责】
1. 负责基于大语言模型（LLM）的 B 端应用落地，覆盖 RAG 知识库问答、Agent 工作流编排、智能文档处理等场景；
2. 使用 Dify / LangChain / LlamaIndex 等平台完成流程设计、Prompt 工程与效果调优，持续提升回答准确率与业务转化；
3. 与产品、业务方协作完成需求拆解，独立推进从原型验证（PoC）到生产部署的完整链路；
4. 搭建模型评测体系，设计离线评测集与线上效果监控指标，数据驱动模型效果迭代；
5. 跟踪 LLM 前沿技术（多模态、Function Calling、MCP 等），沉淀可复用的方法论与工程组件。

【任职要求】
1. 本科及以上学历，计算机、软件工程、人工智能等相关专业，3 年以上开发经验；
2. 熟悉 Python / TypeScript 至少一种语言，具备 FastAPI、Node.js 等后端服务开发经验；
3. 具备 LLM 应用落地经验，熟悉 Prompt Engineering、RAG、向量数据库（Milvus / Qdrant / pgVector）；
4. 熟悉 Dify / Coze / LangChain 等编排工具，能够独立设计多节点 Workflow；
5. 具备数据驱动思维，能通过评测指标定位并解决效果瓶颈。

【加分项】
1. 有 HR / 招聘 / 客服等 B 端 SaaS 场景的 AI 落地经验；
2. 有大模型微调（SFT / LoRA）或推理加速（vLLM）经验；
3. 有开源项目或技术博客输出。`

export const DEMO_CANDIDATE_NAME = '林知远（演示候选人·已脱敏）'

export const DEMO_RESUME = `姓名：林知远（演示数据，已脱敏）
求职意向：大模型应用工程师 / AI 应用开发工程师
所在城市：上海｜工作年限：3 年
联系信息：138-0000-0000｜demo.lin@example.com

【教育背景】
2018.09 - 2022.06  华东某大学  软件工程  本科
主修课程：数据结构、机器学习、数据库系统、Web 开发

【工作经历】
2023.03 - 至今  某智能科技有限公司  AI 应用工程师
1. 参与企业知识库问答系统建设，负责 PDF / Word / 网页文档解析、文本切分、向量入库与召回效果评测，知识库覆盖约 2 万份文档；
2. 基于 Dify 与 LangChain 搭建简历初筛、客服问答和会议纪要工作流，完成 Prompt 模板版本管理、输入变量校验和基础异常重试；
3. 使用 Python、FastAPI 开发内部评测服务，对接业务系统 API，支持批量上传简历并生成结构化评估报告；
4. 建立约 200 条简历评估样本集，从匹配度、证据完整性和风险点三个维度进行人工标注，推动问答采纳率由 62% 提升至 78%；
5. 与产品、HR 和业务负责人协作，完成需求拆解、PoC 验证、上线培训与问题跟踪。

2022.07 - 2023.02  某信息技术有限公司  后端开发工程师
1. 使用 Java / Spring Boot 参与企业内部系统接口开发，完成简历附件上传、权限校验和数据导出模块；
2. 协助排查线上接口超时与数据重复问题，补充单元测试和接口日志。

【项目经验】
项目一：HR 智能简历初筛助手（2024.03 - 2024.11）
- 项目背景：HR 每周需要处理大量简历，人工筛选标准不统一且耗时较长；
- 个人职责：负责简历文本解析、Dify Workflow 编排、评估报告结构化解析和结果导出；
- 关键工作：设计 JD 与简历匹配、项目真实性追问、风险标记等节点，使用 JSON 输出评分、结论和面试问题；
- 项目结果：试点团队单份简历初筛时间由约 8 分钟降至 2 分钟，HR 对报告可用性评分约 4.2 / 5。

项目二：企业知识库 RAG 问答（2023.05 - 2024.01）
- 使用 BGE 向量模型与 Milvus 构建检索链路，尝试父子分块、混合检索和重排序；
- 对 500 条问答样本进行离线评测，Top-K 召回率从 71% 提升到 86%；
- 通过引用来源展示和兜底回复降低幻觉反馈。

【技能清单】
编程语言：Python（熟练）、TypeScript / JavaScript（了解）、Java（基础）
AI 工程：Prompt Engineering、RAG、Dify、LangChain、向量数据库 Milvus / pgVector
后端与工具：FastAPI、RESTful API、MySQL、Redis、Docker、Git
其他：数据清洗、评测集搭建、产品需求沟通、基础数据可视化

【简历说明】
本简历为产品演示用虚构样例，姓名、公司、联系方式及具体数据均已脱敏或改写，不对应任何真实个人。`

export const CONCLUSION_META = {
  推荐: {
    label: '推荐',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
    dot: 'bg-emerald-500',
    text: 'text-emerald-600',
    hex: '#10b981',
  },
  待定: {
    label: '待定',
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
    dot: 'bg-amber-500',
    text: 'text-amber-600',
    hex: '#f59e0b',
  },
  淘汰: {
    label: '淘汰',
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
    dot: 'bg-rose-500',
    text: 'text-rose-600',
    hex: '#f43f5e',
  },
  未知: {
    label: '待判定',
    badge: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
    dot: 'bg-slate-400',
    text: 'text-slate-500',
    hex: '#94a3b8',
  },
}
