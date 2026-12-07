# 2026-12-07 · 楼层建模规范重构

目标是让新任务先交付可点选的二维空间底图，同时为五专业关系和运行原理保留独立的数据基础。本次交付为仓库规范、项目技能和桌面核查包。没有修改业务前后端、数据库、图纸、模型几何或线上功能。

- 根 AGENTS 指向[统一入口](../docs/building-model/00-modeling-overview.md)。原包 13 份 MD 的去向见[迁移对照](../docs/building-model/document-migration.md)。
- 查阅 BuildingController 的 buildingFloorRooms 与 queryRoomList，核对楼宇及楼层限定、房间 id、面积、用途与房态。规范将租户和设备信息留给各自有权数据源，不增加接口。
- 按原 B1 任务记录、B2 暖通 PDF 文件标识和 3F 制作记录整理真实案例。几何、连接、运行逻辑及现场验证独立登记。
- 新技能 dhic-floor-base-plan 通过 skill-creator 的 quick_validate.py。后台目录执行 npm run build 成功，Vite 提示部分产物超过 500 kB。本次为文档调整，没有启动端口或执行上线。
- 后续首期验收需选定具体楼层，从二维真实轮廓点选并核对后台房间绑定、权限和未匹配项。该验收及五专业系统级联调由相应实施任务记录。

## 全楼视觉规范与存量差异

本次新增[视觉规范](../docs/building-model/03-visual-style-standard.md)，将其接入二维、三维、五专业及两个制作技能。以下为 2026-12-07 对仓库源码和桌面核查包的只读抽查。色值来自样式或材质声明，最终屏幕效果还受光照与叠加影响。

| 现有入口 | 已查证的差异 | 后续修订该入口时核对 |
| --- | --- | --- |
| B1 食堂 | 桌面包“素材/B1食堂/打开B1楼层.html”的活动标签用 `#7635A4`。B1.glb 中“墙面暖灰”的粗糙度为 0.74。 | 保留选中紫色的习惯，按统一外环和灰紫色值表达；管理视图按统一墙材质显示。 |
| B2 后台楼层与专业组件 | [楼层场景](../dehui-property-admin/src/components/spaces/FloorScene.vue)使用 `#F3F5F4` 清屏；[选中色](../dehui-property-admin/src/components/spaces/garageMarkings.js)为 `#7635A4`。[专业视图](../dehui-property-admin/src/components/spaces/DisciplineModel.vue)已有五色对应，排水沿用给排水标签。 | 统一画布及选中外环；沿用既有专业色相，按规范匹配准确色值、符号和图例。 |
| 3F 专业查看器 | 桌面包“素材/3F楼层/打开楼层.html”的活动控件含紫色 `#783DA1`，页面底色 `#EEF1F3`；楼层.glb 的“墙面暖灰”粗糙度为 0.74。 | 统一活动状态、管理背景和建筑材质；专业图例与仿真路径分别编码。 |
| 9F 离线二维试点 | “9F二维试点/制作脚本/viewer.tpl”使用绿灰底 `#F4F7F6`、绿面 `#C5E3D4`、橙色选中 `#BE743E`。墙线宽取 SVG 用户单位，图面以序号定位。 | 切换为灰蓝管理底图、屏幕线宽和统一标签；候选面与点位按证据样式呈现。 |
| 1F、2F、4F～8F，以及其他楼层的整栋入口 | 共同的[整栋场景](../dehui-property-admin/src/components/spaces/buildingDirectory/scene.js)使用 `#EFF4F4` 世界背景，另有日光与预览叠层。 | 统一管理背景及叠层；这些楼层的独立模型尚未逐层渲染比对，单层材质和交互列为待核。 |

校验范围为文档入口、章节锚点、专业色数量和唯一性、两个制作技能以及后台构建。存量模型的视觉对照来自上述源码和 GLB 材质读取，本次交付为规范，存量入口仍待对应楼层修订时验收。
