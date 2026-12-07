# 二维空间与业务房间字段

房间填充、墙线、标签和点选反馈按[统一二维视觉规则](03-visual-style-standard.md#二维底图)绘制。

| 文件 | 字段与约束 |
| --- | --- |
| rooms.json | 数组。spaceId 在楼层内唯一；name 为图纸名称，anchor 为本层米制 [x,z]，sourceHandles 与 annotations 保留图元路径及原始标注，areas 是图注平方米数值数组，冲突数值并列。 |
| rooms.json 中的 geometry | 有几何时使用本地米制 Polygon，coordinates 先外环后内孔，首尾闭合；待核点位为 null。measuredArea 是轮廓计算面积，boundarySource 记录生成依据及核验状态。图纸空间、功能区、井道和租赁房间分别统计。 |
| room-mapping.json | 每个 spaceId 对应一条映射，roomId 为真实房间主键或 null，status 说明匹配结果。未绑定仍可打开图纸资料。 |

同名空间按稳定 ID 区分；保留多个图元组成的同一空间及孔洞，选择边界重叠时列候选。面积必须注明图注、量算或台账来源。图纸修订不得仅凭同名自动沿用业务绑定。

绑定依据来自有权访问的 GET /api/buildings/{buildingId}/floors/{floorId}/rooms 或正式台账导出。核对楼宇、楼层、房号和唯一身份；同名、重号、一对多或缺资料均保留待核。面积、用途、房态使用该房间真实记录；租户与设备从各自授权来源读取，离线成品不嵌入相关私有业务信息。

楼层发布清单沿用项目的 buildingId、floorId、底图版本与图源引用。房间拆分、合并或改号时保留历史映射，登记本版对应依据。后台切换楼层或账号时清理前次详情。
