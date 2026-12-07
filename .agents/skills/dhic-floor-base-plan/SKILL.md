---
name: dhic-floor-base-plan
description: 为德汇物业新建或修订可独立点选的楼层二维空间底图，配准建筑图并与真实业务房间绑定。
---

# 制作二维底图

1. 读取本层 DWG，按[提取契约](../../../docs/building-model/cad-extraction.md)选图幅、登记指纹。
2. 提取轴网、墙柱、门窗、房名和尺寸；用建筑图核墙，装饰完成面另标。
3. 换算米制，登记控制点、独立检查点与残差，保留配准文件。
4. 读取[建筑视觉规范](../../../docs/building-model/03-visual-style-standard.md)，按二维图例、标签与交互样式制作底图。生成 floor-base.json 与 rooms.json。边界有证据时闭合；只有标签的空间保留点选。
5. 按[空间规则](../../../docs/building-model/01-floor-base-plan.md)写 room-mapping.json；未取得正式台账时保留空 ID。
6. 打开管理平面，实点轮廓并核对返回的 spaceId，检查原图入口；按[二维验收表](../../../docs/building-model/05-model-verification.md)记录结果。
