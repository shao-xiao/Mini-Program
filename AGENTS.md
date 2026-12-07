# DHIC 项目开发守则

## 修改前

- 以包含本文件、`ARCHITECTURE.md`、`CONTEXT_SUMMARY.md` 和三个业务子目录的当前 Git 工作区为根。项目服务于德汇创新中心的物业运营、BI 与 AI 分析。
- 先读[当前状态](CONTEXT_SUMMARY.md)，再查对应 Controller、服务、权限码、数据库结构和现有调用方，确认真实接口与字段。
- 移动业务先读[小程序规划](MINIPROGRAM_PLAN.md)和[小程序开发规则](dehui-property-miniprogram/AGENTS.md)。设备新增或导入先读[台账规则](docs/equipment-ledger-rules.md)。
- 楼层按[建模总规范](docs/building-model/00-modeling-overview.md)选择二维、三维或专业路径，每层独立保存。已有模型先核线路，再装配、点选和播放。测速时按图模加载技能分别测全新会话、专业切换、重复打开。

## 修改中

- 后端沿用 Spring Boot、Java 21 和模块现有的 JdbcTemplate 或 JPA。前端沿用 Vue 3、Vite、Element Plus，复用现有组件与状态，保留导入导出及旧数据兼容。
- 后台前端任务遵循项目指定的 `frontend-ui-engineering` 规则。后台请求统一走 `src/utils/request.js`，基础路径 `/api`，Authorization 传原始 token，日期用 `YYYY-MM-DD`。页面读取真实业务数据。现有权限拦截、登录返回与 token 格式保持兼容。后台界面沿用飞书式高密度表格、组件化与现有视图配置。
- 登录仅建立身份。初始化或刷新调用 `GET /api/system/user/access`，以返回的 roles、menus、permissions 覆盖缓存。权限来自用户角色、角色菜单及权限关系；接口独立鉴权。
- 只有 SUPER_ADMIN 可全权访问。ADMIN 按实际授权访问。Dashboard 独立请求用 `Promise.allSettled` 隔离失败；AI 仅向获准的管理身份请求，FINANCE 不请求。
- Flyway V61 起保护 `sys_user_role`、`sys_role_menu`、`sys_role_permission`。新增授权用 `NOT EXISTS` 检查含停用及删除在内的全部历史关系，再用 `INSERT IGNORE` 补缺；禁止改写、清空或删除既有关系。模块下线仅处理目录项。
- V61 起资产、财务、附件及审计受保护表只允许兼容结构演进。自动迁移不得改写业务数据、破坏表、字段或索引。历史转换单独备份、验证、确认；附件同时核对元数据和物理文件。
- 两份完整保护清单见仓库 `docs/superpowers/specs/2026-07-29-rbac-upgrade-preservation.md` 和 `2026-07-29-energy-finance-upgrade-preservation.md`（同目录）。

## 修改后

1. 后台在 `dehui-property-admin/` 运行 `npm run build`。后端有变更时在 `dehui-property-management/` 运行 `mvn -q -DskipTests compile`；升级变更同时通过 `RbacUpgradePreservationPolicyTest` 和 `BusinessDataUpgradePreservationPolicyTest`。
2. 从真实入口验证数据、权限和失败路径。单次证据、命令、结果与端口记入 `task-history/`，在上下文链接记录；接口、数据库及业务规则变化更新对应规范。
3. 用 `git status` 核对本次改动，稳定阶段提交并按项目流程推送。
