---
name: dhic-floor-base-plan
description: 为德汇物业新建或修订可独立点选的楼层二维空间底图，配准建筑图并与真实业务房间绑定。
---

# 制作楼层二维空间底图

1. 按 [CAD 提取规范](../../../docs/building-model/cad-extraction.md)生成结构化输入、映射、预览与报告，再读[空间底图契约](../../../docs/building-model/01-floor-base-plan.md)。选定楼宇、楼层、图纸修订与授权数据范围，已有底图先查版本和空间映射。
2. 从建筑平面提取外轮廓、墙柱门窗和房间内边界，门洞保留但须形成可命中的空间面。按轴网和剖面建立米制坐标，留独立点或尺寸链验算，记录误差与来源。
3. 对重号、相邻、跨块及带孔空间逐个点选核对；每个空间保留稳定身份。用同楼层真实房间列表建立 roomId 映射，无法唯一对应时标记待核。
4. 在不加载 GLB 的条件下打开平面、点选房间并核对侧栏。再加载已有三维模型交叉点选，检查空间 ID 与房间位置一致。按[验收表](../../../docs/building-model/05-model-verification.md)登记绑定、未绑定和权限结果。

5. 按 source → extraction → model → verification 交付。优先复用同版空间索引和配准；缺少的输出按 floor-base.json、rooms.json、room-mapping.json、coordinate-registration.json 保存。管理视图默认展示二维房间，支持缩放、点选、面积来源与原图入口；未闭合边界只提供标签点选。将真实成功与待核结果写入 extraction-report.md。
