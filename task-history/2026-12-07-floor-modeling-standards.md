# 2026-12-07 · 楼层建模规范重构

目标是让新任务先交付可点选的二维空间底图，同时为五专业关系和运行原理保留独立的数据基础。本次交付为仓库规范、项目技能和桌面核查包。没有修改业务前后端、数据库、图纸、模型几何或线上功能。

- 根 AGENTS 指向[统一入口](../docs/building-model/00-modeling-overview.md)。原包 13 份 MD 的去向见[迁移对照](../docs/building-model/document-migration.md)。
- 查阅 BuildingController 的 buildingFloorRooms 与 queryRoomList，核对楼宇及楼层限定、房间 id、面积、用途与房态。规范将租户和设备信息留给各自有权数据源，不增加接口。
- 按原 B1 任务记录、B2 暖通 PDF 文件标识和 3F 制作记录整理真实案例。几何、连接、运行逻辑及现场验证独立登记。
- 新技能 dhic-floor-base-plan 通过 skill-creator 的 quick_validate.py。后台目录执行 npm run build 成功，Vite 提示部分产物超过 500 kB。本次为文档调整，没有启动端口或执行上线。
- 后续首期验收需选定具体楼层，从二维真实轮廓点选并核对后台房间绑定、权限和未匹配项。该验收及五专业系统级联调由相应实施任务记录。
