# 从 DWG 到可复核的楼层输入

每次按楼层和修订建独立目录，依次写 source、extraction、model、verification。先查既有清单、控点与图包；含义相同的旧字段通过路径与字段映射复用。原图留在项目私有素材目录，仓库只保存规则和必要的制作工具。

1. **确定源件。** 登记楼层、专业、图号、图签日期、单位、SHA-256。检查模型空间与布局视口，一份 DWG 中的不同图幅分别取样；以建筑平面、图签和剖面确认范围。缺图签字段留空。
2. **读取 CAD。** 有可靠的原生读取器时可直读；本机试点用 LibreDWG 的 dwg2dxf 输出到工作副本，再用 ezdxf 读实体。记录转换告警、重复句柄、外部参照、代理实体和不可读块。对照原图预览与已有同版清单。
3. **建立图层映射。** 保留原层名和实体标识，将其映射到轴网、原墙、新墙、柱、门窗、楼梯、井道、房名、尺寸等。拆除线、家具、地面与天花单列；完成面可用作边界候选。未知层保留供核对。映射只在同一图纸修订内有效。
4. **展开几何。** 对 INSERT 应用块基点、平移、旋转、缩放和嵌套变换，保留实例与子实体路径；镜像后复核环方向。展开 LINE、多段线及弧段，注明离散精度，裁切到选定图幅。避免同时计入块与展开件。
5. **提取语义。** 读取 TEXT、MTEXT、尺寸与属性。保留原始文字、插入点、句柄。分别记录空间名称、图纸房号、图注面积和量测尺寸。专业图额外保留设备符号、端点与标注；按证据另建拓扑。
6. **配准。** 保留 CAD 原坐标、单位换算、目标层米制原点、X/Z 朝向和独立检查点。复用旧原点前核对源件指纹。记录最大残差及适用范围；与旧清单一致和现场精度分别报告。

## 固定输出（9F 当前文件协议）

| 文件 | 顶层结构及字段 |
| --- | --- |
| extraction/cad-entities.json | 四元素数组，顺序为几何、文字、尺寸、原图单位代码。几何为 [ref, layer, [[x,z],…]]；文字为 [ref, layer, [x,z], text]；尺寸为 [ref, layer, [x,z], measurement]。x/z 为楼层米，尺寸保留原图单位，缺值用 null。 |
| extraction/layers.json | 对象数组，每行有 layer、count、category；保留未知层原名。 |
| model/floor-base.json | 对象含 level、units、sourceSHA256、entities。每个图元含 ref、layer、kind、points，points 为米制点列。 |
| model/coordinate-registration.json | level、sourceSHA256、sourceUnits、targetUnits、originMM、transform、controlStatus。复核时附两套源件、控制点与未参与拟合的检查点、各轴误差和适用范围。 |
| model/rooms.json、room-mapping.json | 按[空间字段](01-floor-base-plan.md)生成，空间几何与业务映射独立更新。 |
| verification/extraction-report.md | 输入指纹、转换器、适用图幅、异常、原图预览、可复验结果与待核项。 |

同版复算在副本执行；源件变化先核身份、比例与坐标，再切换入口。将实际使用的文件名列入报告，以便既有图包按原路径复建。
