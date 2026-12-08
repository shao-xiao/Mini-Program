# 楼层图纸展示区扩展

在楼宇空间目录中打开嵌入式楼层查看器时，桌面布局把页面标题、楼层路径和房间台账收进左栏，图纸占用右侧剩余宽度和窗口高度。宽屏专业与视图控件并排显示，较窄桌面分行显示。小屏继续沿用原有上下排列。外层布局见 dehui-property-admin/public/floor-drawing-workspace.css，独立查看器样式见 deploy/floor-models/drawing-stage.css。

## 浏览器实测

Chrome 从正式站 /assets/spaces?buildingId=1&floorId=12 进入 9F。业务请求使用本地隔离的 Spring Boot（8091）与 MySQL，读取与线上 SHA-256 一致的 338 号模型附件。比较相同窗口及俯视方向下的 WebGL 画布边界，并在发布后重新打开正式站页面与样式。

| 窗口 | 画布左上角（像素） | 画布宽 × 高（像素） |
| --- | --- | --- |
| 2350 × 1315 调整前 | 247, 363 | 2049 × 862 |
| 2350 × 1315 调整后 | 467, 127 | 1839 × 1165 |
| 1440 × 900 调整后 | 421, 162 | 979 × 711 |
| 390 × 844 调整后 | 17, 388 | 345 × 414 |

[调整前](2026-12-08-floor-drawing-layout/before.jpg) · [调整后](2026-12-08-floor-drawing-layout/after.jpg)

验证平面图与暖通切换，桌面画布底边处于首屏范围。后台 npm run build 成功。正式环境在现有 index.html 引入版本化外层样式，内部规则追加至 floor-model-ui-r2/layout.css。公开 HTTP 回读与候选逐字节一致，备份在 /opt/dehui/releases/floor-drawing-layout-20261208/previous-index.html 和 previous-layout.css。
