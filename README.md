# 德汇创新中心物业管理系统

本仓库包含物业管理后台、Spring Boot 服务端和微信小程序。后台覆盖楼宇空间、资产、能耗、租户合同、财务和运营管理，小程序提供移动端业务入口。

- [物业管理网站架构](docs/website-architecture.md)说明后台、小程序、服务端、权限、文件和业务数据的关系。
- [物业业务参考案例](docs/reference-scenarios.md)用虚构记录演示合同房态、月度能耗、账单和运营待办。
- [公开源码版本说明](docs/public-source.md)列出代码基准、公开配置和本地验证范围。

## 项目目录

| 路径 | 内容 |
| --- | --- |
| [dehui-property-admin](dehui-property-admin/) | Vue 3、Vite 和 Element Plus 后台 |
| [dehui-property-management](dehui-property-management/) | Java 21、Spring Boot、Flyway、MySQL 和 Redis 服务端 |
| [dehui-property-miniprogram](dehui-property-miniprogram/) | 微信小程序页面、组件、分包和测试 |
| [deploy/env](deploy/env/) | 部署环境变量模板 |
| [docs](docs/) | 架构、参考案例和源码版本说明 |

## 本地验证

前端使用 Node.js 22.12 或更新版本与 npm。服务端使用 Java 21 和 Maven。完整联调需配置本地 MySQL 8 和 Redis。

```sh
cd dehui-property-admin
npm ci
npm run build
NODE_OPTIONS=--max-old-space-size=4096 npm run test:components -- --maxWorkers=1
```

```sh
cd dehui-property-management
mvn -DskipTests compile
mvn test
```

```sh
cd dehui-property-miniprogram
node --test tests/*.test.js
```

微信开发者工具可直接导入小程序目录。公开源码默认连接本机 API，真机联调或发布时使用自己的服务地址和小程序配置。[配置说明](docs/public-source.md)
