# AGENTS.md

# DHIC 德汇创新中心物业管理系统开发守则

本项目是 DHIC 德汇创新中心物业管理系统，已经不是 Demo 项目，而是正在向“企业级 AI + BI 物业运营平台”演进的真实业务系统。

任何 AI Agent、Codex App、Continue、自动化编码工具，在修改本项目代码前，必须先阅读并遵守本文件。

新增、导入设备或维护设备台账目录时，遵循[设备台账新增与归档规则](docs/equipment-ledger-rules.md)。

设备台账首页沿用六类目录，目录内按设备功能分组。核对数量时分别统计档案条数和原表明细数量合计。

制作或更新楼宇 3D 模型时，遵循[房间、楼层与全楼拼装规则](docs/building-model-assembly.md)。各专业复用房间模块，每层完成后独立保存楼层模块，供后续整栋组装。 已有模型按“核对线路、装配并点选、播放验收”的顺序推进。补入装修或电气 DWG 时参见[楼层装配技能](.agents/skills/dhic-dwg-floor-assembly/SKILL.md)。

验收楼层图模打开速度时，分别记录全新会话直达、专业切换和重复打开时的首帧与可交互耗时。按[楼层图模加载验收技能](.agents/skills/dhic-model-loading/SKILL.md)复测。任务结束归档时，先检索已有记录，单次执行证据放在项目的 `task-history/`，项目上下文链接到相应记录。

---

# 一、项目位置

Windows 开发路径：

# 一、项目位置

本项目可能运行在主仓库或 Codex Git worktree 中。

实际项目根目录以当前 Git 工作区中包含以下文件和目录的位置为准：

```text
AGENTS.md
ARCHITECTURE.md
CONTEXT_SUMMARY.md
dehui-property-management
dehui-property-admin
dehui-property-miniprogram

项目根目录下包含：

```text
dehui-property-management     # 后端 Spring Boot 项目
dehui-property-admin          # 前端 Vue3 项目
```

AGENTS.md 文件必须放在：

```text
D:\projects\dehui-property-vscode\AGENTS.md
```

---

# 二、项目总览

项目名称：

DHIC 德汇创新中心物业管理系统

业务定位：

面向写字楼/园区的物业运营管理平台，覆盖：

- 楼宇管理
- 楼层管理
- 房间管理
- 租户管理
- 租约管理
- 合同管理
- 账单管理
- 收费规则
- 停车管理
- 能耗管理
- 工单管理
- 巡检管理
- 访客管理
- 公告管理
- 用户与角色权限
- Dashboard BI 驾驶舱
- AI 运营分析

当前系统已经具备：

- 真实 RBAC 权限体系
- 真实用户系统
- 真实角色系统
- 真实后端权限控制
- 真实合同/账单/停车/楼宇数据
- Dashboard BI 基础版
- AI 运营摘要与分析入口

微信小程序建设方向、MVP 范围和阶段计划已固化在仓库根目录：

```text
MINIPROGRAM_PLAN.md
```

后续涉及移动端、小程序、微信登录、租户移动服务、在线缴费、招商获客等开发时，必须先阅读该文档，避免偏离产品初衷。

---

# 三、技术栈

## 后端

```text
Spring Boot 3
Java 21
Maven
JdbcTemplate / Spring Data JPA（按模块现状使用）
Flyway SQL migrations
MySQL 8（dev/prod 正式业务数据库）
Redis（登录状态、验证码、权限缓存、统计缓存、限流、临时锁）
```

后端核心模块：

```text
building
room
tenant
lease
contract
bill
feerule
parking
energy
system
aiassistant
workorder
visitor
inspection
announcement
equipment
```

---

## 前端

```text
Vue 3
Vite
Element Plus
axios
vue-router
pinia 已安装但不要随意引入新状态管理逻辑
```

前端核心约定：

```text
所有请求统一走 src/utils/request.js
baseURL = /api
Authorization 使用原始 token，不加 Bearer
日期格式统一 YYYY-MM-DD
禁止 mock 数据
禁止虚构接口
```
```md
## 前端

```text
Vue 3
Vite
Element Plus
JavaScript / Vue SFC 为主
现有 TypeScript 文件按项目现状维护
axios 请求封装
vue-router
Pinia 已安装，但禁止随意增加全局状态
---

# 四、最重要开发原则

任何修改必须遵守：

```text
先看后端接口，再写前端页面
前端不得虚构接口
不使用 mock 数据
所有请求走 request.js
日期格式统一 YYYY-MM-DD
后端修改必须谨慎
每完成稳定阶段及时 git commit
```

对于 AI Agent：

```text
不要假设接口存在
不要自己发明字段
不要自己创造 DTO
不要为了页面好看写假数据
不要绕过 request.js
不要破坏 RBAC 权限逻辑
不要把真实权限改成前端假权限
不要删除已有业务逻辑
```

---



# 五、当前权限模型

当前标准后台角色包括：

```text
SUPER_ADMIN
ADMIN
PROPERTY_MANAGER
INVESTMENT_MANAGER
STAFF
FINANCE
ACCOUNTANT
CASHIER
ENGINEER_MANAGER
ENGINEER
SECURITY_MANAGER
SECURITY
TENANT

登录返回格式：

```json
{
  "token": "...",
  "userId": 1,
  "username": "admin",
  "roles": ["ADMIN"]
}
```

登录信息只用于完成身份认证和初始化。

当前用户的菜单和操作权限必须通过以下接口获取：

GET /api/system/user/access

该接口返回当前用户最新的：

roles
menus
permissions

前端页面初始化和浏览器刷新时，必须重新调用该接口，并覆盖旧权限缓存。

localStorage 只能作为前端缓存，不是权限真实来源。

真实权限来源为：

sys_user_role
↓
sys_role_menu
sys_role_permission
↓
GET /api/system/user/access

禁止仅依赖登录时保存的旧角色或旧权限判断菜单和按钮。
---

## 需要补充的第五处：ADMIN 与 SUPER_ADMIN

建议在权限章节增加：

```md
## 管理员权限边界

只有 `SUPER_ADMIN` 可以拥有平台全部菜单和操作权限。

`ADMIN` 必须按照数据库中的菜单和 permission code 进行授权，不得在前端、后端拦截器或 Controller 中被当作全权限角色直接放行。

禁止出现：

```java
role == ADMIN || role == SUPER_ADMIN

## 登录与权限加载

登录接口负责返回身份基础信息，例如：

```json
{
  "token": "...",
  "userId": 1,
  "username": "admin",
  "roles": ["ADMIN"]
}

# 六、request.js 约定

前端请求必须使用：

```js
import request from '../../utils/request'
```

或：

```js
import request from '@/utils/request'
```

具体以 Vite alias 配置为准。

所有 Dashboard、BI、权限敏感接口建议使用：

```js
{ silent: true }
```

例如：

```js
await request.get('/bills', { silent: true })
```

---

# 七、Dashboard 当前状态

Dashboard 已进入 BI 基础版。

当前已接入真实接口：

```text
GET /bills
GET /contracts
GET /buildings
GET /buildings/{id}/stats
GET /parking/spaces/stats
GET /parking/bills/stats
GET /ai/daily-report
GET /ai/analysis
GET /ai/workorders/analysis
```

当前 Dashboard 已具备：

```text
财务 BI
楼宇租赁 BI
停车 BI
合同到期预警
最近账单
租户财务汇总
AI 运营摘要
AI 工单分析
```

---

# 八、开发规则

必须：

- 使用真实接口
- 使用 Promise.allSettled
- 失败接口不能影响整体 Dashboard
- FINANCE 不请求 AI 接口
- AI 接口仅 ADMIN、MANAGER 请求
- 不引入 mock
- 不虚构图表数据

---

# 九、后端修改规则

默认优先修改前端。

后端修改必须谨慎，因为当前后端已经支撑完整业务闭环。

后端编译命令：

```bash
cd dehui-property-management
mvn -q -DskipTests compile
```

不要随意：

- 删除字段
- 重命名接口
- 修改返回结构
- 修改权限拦截器
- 修改登录返回格式
- 修改 token 规则

---

# 十、前端修改规则

前端修改必须遵守：

```text
所有接口走 request.js
不使用 axios 直连
不使用 fetch
不写 mock
不硬编码 token
不硬编码 role
不虚构接口
日期 value-format="YYYY-MM-DD"
```

前端构建命令：

```bash
cd dehui-property-admin
npm run build
```

---

# 十一、Git 仓库

当前远程仓库：

```text
https://github.com/shao-xiao/Mini-Program
```

稳定阶段必须提交：

```bash
git status
git add .
git commit -m "feat: 描述本次稳定功能"
git push
```

---

# 十二、禁止事项

严禁：

- 使用 mock 数据
- 虚构后端接口
- 绕过 request.js
- 直接写死角色
- 直接写死 token
- 删除 RBAC 逻辑
- 删除 AuthInterceptor
- 修改登录返回结构
- 让 FINANCE 访问 AI 接口
- 将 Dashboard 改回 Demo 页面

---

# 十三、验证清单

前端：

```bash
cd dehui-property-admin
npm run build
```

后端：

```bash
cd dehui-property-management
mvn -q -DskipTests compile
```

Dashboard 检查：

```bash
grep -R "parking/spaces/stats\|parking/bills/stats\|buildings/.*/stats\|ai/analysis\|workorders/analysis" -n src/views/dashboard
```

---

# 十四、开发完成标准

一个任务只有同时满足以下条件，才算完成：

- 代码已修改
- 没有 mock
- 没有虚构接口
- npm run build 通过
- 如改后端，mvn compile 通过
- 权限逻辑没有破坏
- 页面数据来自真实后端
- 失败接口不会拖垮整个页面
- 已 git commit

---

# 十五、上下文与记录维护规则

为了保证新的 Codex 会话能准确接续项目现状，每次完成业务功能、接口、数据库迁移、权限规则或测试验证后，必须同步更新本地记录文件。

必须遵守：

- 每次完成稳定功能后，优先更新 `CONTEXT_SUMMARY.md` 的“最近变更记录”。
- 涉及数据库字段、Flyway 迁移、接口入参/返回、状态流转、权限规则、前端表单校验时，必须同步记录到 `docs/` 或对应上下文文件。
- 涉及测试和本地启动结果时，必须记录验证命令、结果和端口，例如后端 `8080`、前端 `5173`。
- 历史异常数据处理原则：只提示、不自动删除、不自动清空；如需清洗，单独写数据清洗脚本并确认。
- 不要删除已有历史记录；如已有类似内容，应合并去重，保留最新结论和必要背景。

本项目已有的重点记录文件：

```text
CONTEXT_SUMMARY.md
CHANGELOG.md
README.md
docs/superpowers/plans/*.md
docs/superpowers/specs/*.md
```

---

# 十六、项目方向

本项目的发展方向是：

```text
AI + BI 企业级物业运营平台
```

未来重点：

- 运营驾驶舱
- 财务分析
- 租赁分析
- 停车分析
- 能耗分析
- AI 风险预警
- AI 运营日报
- 智能工单分析
- 生产级 MySQL 部署

---

# 十七、RBAC 升级数据保留

`sys_user_role`、`sys_role_menu`、`sys_role_permission` 是管理员保存的真实业务配置，系统升级不得按默认模板重建、覆盖或清空。

从 Flyway V61 开始必须遵守：

- 禁止对上述三张关系表执行 `DELETE`、`TRUNCATE`、`UPDATE`、`REPLACE` 或 `DROP TABLE`。
- 新模块需要兼容已有角色时，只允许使用 `INSERT IGNORE` 增量增加关系，并以 `NOT EXISTS` 检查全部历史关系；已有启用、停用或删除状态均保持不变。
- 模块下线只处理菜单或权限目录项，不修改管理员已经保存的角色关系。
- 用户在后台主动保存角色、菜单或权限属于显式业务操作，不属于系统升级。
- 后端 `RbacUpgradePreservationPolicyTest` 必须保持通过，禁止删除或绕过该迁移守卫。
- 详细规则见 `docs/superpowers/specs/2026-07-29-rbac-upgrade-preservation.md`。

# Dehui Property System Development Rules

---

# 十八、资产与财务业务数据升级保留

楼宇、楼层、房间、设备、能耗表具、绑定、抄表、停车位、车位绑定、会议室、
收费规则、预约、计费依据、账单、明细、收款、发票、统一字段、附件和审计记录
均为正式业务数据，不是可由系统升级重建的演示或模板数据。

从 Flyway V61 开始必须遵守：

- 禁止迁移对资产和财务受保护表执行 `INSERT`、`UPDATE`、`DELETE`、
  `REPLACE`、`TRUNCATE` 或 `DROP TABLE`。
- 禁止通过 `ALTER TABLE ... DROP/TRUNCATE/RENAME/EXCHANGE ...`、`RENAME TABLE`
  或 `DROP INDEX ... ON ...` 破坏受保护表。
- 升级只允许兼容性的结构演进；历史业务数据转换必须单独备份、验证、确认，
  不得混入应用自动升级。
- 附件保护必须同时校验 `file_upload` 元数据和配置上传目录中的物理文件，不能只
  比较数据库记录。
- 后端 `BusinessDataUpgradePreservationPolicyTest` 必须保持通过，禁止删除或
  绕过该迁移守卫。
- 完整表清单和验证方式见
  `docs/superpowers/specs/2026-07-29-energy-finance-upgrade-preservation.md`。

## Frontend Development

For all frontend tasks, always follow:

- frontend-ui-engineering skill

Frontend stack:
- Vue3
- TypeScript
- Vite
- Pinia

Architecture requirements:

- Use component-based architecture
- Avoid large monolithic Vue files
- Keep components reusable
- Separate data logic and UI rendering
- Maintain consistent design system

UI requirements:

- Follow Feishu Base style
- High information density
- Avoid excessive cards and whitespace
- Optimize tables for enterprise usage

Important modules:

- DataWorkspace
- FieldManager
- CellRenderer
- PermissionTree

Do not break:
- API compatibility
- Import/export functions
- Existing database structure
## 2026-07-24 记录更新

- 已修复登录提交适配：dehui-property-admin/src/views/Login.vue 改为提交 JSON Body（username/password），并指定 Content-Type: application/json，避免后端 HttpMessageNotReadableException。
- 已新增演示数据脚本：dehui-property-management/scripts/seed_demo_building_tenants_energy.sql（1 个楼宇、3 层、3 间房、3 家租户、6 个表具、18 条近三月读数）用于楼宇/租户水电联动演示。
