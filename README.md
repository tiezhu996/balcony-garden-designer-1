# 阳台花园设计器

面向城市居民中的园艺爱好者，提供可视化的阳台空间规划工具，用户可拖拽植物花盆、花架、桌椅等元素到阳台平面图上，直观设计自己的理想阳台花园。

## 快速启动

### Docker Compose 一键部署（推荐）

```bash
# 复制环境变量文件
cp .env.example .env

# 启动服务
docker compose up -d
```

### 本地开发

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install --registry=https://registry.npmmirror.com

# 启动开发服务器
npm run dev
```

## 访问地址

| 服务 | 地址 |
|------|------|
| 前端应用 | http://localhost:8105 |
| 开发环境 | http://localhost:5173 |

## 项目主要功能

1. **阳台画布编辑器**：基于 Canvas 实现的平面编辑器，支持设定阳台尺寸，用户可拖拽放置花盆、花架、桌椅、灯具等元素，支持移动、旋转、缩放、删除操作，支持网格吸附辅助对齐。

2. **植物素材库**：提供丰富的植物素材卡片，按类型分类（花卉、绿植、多肉、藤蔓、蔬菜等），每个素材有预览图、成熟尺寸、花盆直径信息，支持按光照需求和养护难度筛选。

3. **空间利用率分析**：自动计算阳台已占用面积与可用面积的比例，按植物素材的实际尺寸计算占地，以仪表盘形式展示空间利用率并给出优化建议。

4. **光照模拟**：根据阳台朝向（东、南、西、北）和用户输入的楼层高度，模拟一天中不同时段的光照区域分布，以颜色渐变叠加在画布上。

5. **季节效果预览**：切换春、夏、秋、冬四季查看植物在不同季节的外观变化效果（开花、落叶、变色等）。

6. **方案保存与管理**：支持保存多个阳台设计方案，每个方案有名称、缩略图预览和创建时间，方案数据存储在 IndexedDB 中，支持重命名、复制、删除操作。

7. **采购清单生成**：根据画布上放置的植物和花盆元素，自动生成采购清单表格，包含物品名称、规格、数量、参考价格，支持导出为 Excel 文件。

8. **社区方案浏览**：展示精选的阳台设计方案供用户参考和收藏，支持按阳台面积、风格（日式、北欧、田园、现代简约）筛选浏览。

9. **阳台承重安全评估**：用户可配置允许荷载（kg/㎡），系统结合植物、花盆、家具的重量（kg）与摆放位置，实时计算总重量、平均荷载与局部荷载，按「安全 / 警告 / 危险」三档给出风险状态，并在画布上以色块标出超载风险区域。承重配置随方案保存、复制、恢复，历史方案缺失重量或允许荷载时自动回退兼容。采购清单同步展示单件与合计重量，并可导出至 Excel。

### 承重评估计算说明

- **总重量**：画布上所有元素重量之和；元素重量来自素材库（植物含盆估算、家具自重），旧方案缺失时按 `plantId`/名称回填，再无则按元素类型经验值兜底。
- **平均荷载** = 总重量 ÷ 阳台面积（㎡），对应整体风险状态。
- **局部荷载**：将阳台按网格切分，元素重量按其占地与网格单元的重叠面积比例分摊，单元荷载 = 单元累计重量 ÷ 单元面积；峰值局部荷载用于识别局部超载。
- **风险分级**（固定三档）：荷载 ≤ 80% 允许荷载为「安全」，80%~100% 为「警告」，超过允许荷载为「危险」。
- **默认允许荷载** 250 kg/㎡（住宅阳台常见设计值），旧方案未配置时使用该默认值。

关键计算与旧数据兼容逻辑位于 [frontend/src/utils/weight.ts](frontend/src/utils/weight.ts)，测试见 [frontend/tests/weight.test.mjs](frontend/tests/weight.test.mjs)，可通过 `npm test` 运行（基于 Node 内置测试运行器，无需额外依赖）。

## 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| Vue | 3.4+ | 前端框架 |
| TypeScript | 5.4+ | 类型支持 |
| Vite | 5.1+ | 构建工具 |
| Element Plus | 2.6+ | UI 组件库 |
| Pinia | 2.1+ | 状态管理 |
| Vue Router | 4.3+ | 路由管理 |
| Fabric.js | 5.3+ | Canvas 操作库 |
| Axios | 1.6+ | HTTP 客户端 |
| SheetJS (xlsx) | 0.18+ | Excel 导出 |
| IndexedDB (idb) | 8.0+ | 本地数据存储 |

## 项目目录结构

```
.
├── frontend/                    # 前端项目目录
│   ├── src/
│   │   ├── api/              # API 请求层
│   │   ├── components/       # 组件目录
│   │   │   ├── BalconyCanvas.vue      # 阳台画布组件
│   │   │   ├── PlantLibrary.vue      # 植物素材库组件
│   │   │   ├── FurnitureLibrary.vue  # 家具素材库组件
│   │   │   ├── BalconyConfig.vue   # 阳台配置组件
│   │   │   ├── SpaceAnalysis.vue   # 空间分析组件
│   │   │   ├── SeasonSelector.vue   # 季节选择器组件
│   │   │   ├── ShoppingList.vue    # 采购清单组件
│   │   │   └── PlanManager.vue     # 方案管理组件
│   │   ├── mock/             # Mock 数据
│   │   │   ├── plants.ts    # 植物数据
│   │   │   ├── community.ts # 社区方案数据
│   │   │   └── furniture.ts # 家具数据
│   │   ├── router/           # 路由配置
│   │   ├── stores/           # Pinia 状态管理
│   │   │   ├── editor.ts    # 编辑器状态
│   │   │   ├── plants.ts    # 植物状态
│   │   │   ├── community.ts # 社区状态
│   │   │   └── plans.ts     # 方案状态
│   │   ├── styles/           # 全局样式
│   │   ├── types/            # TypeScript 类型定义
│   │   ├── utils/            # 工具函数
│   │   │   ├── db.ts        # IndexedDB 操作
│   │   │   ├── space.ts      # 空间计算
│   │   │   └── excel.ts     # Excel 导出
│   │   ├── views/            # 页面组件
│   │   │   ├── EditorView.vue    # 设计器页面
│   │   │   └── CommunityView.vue # 社区页面
│   │   ├── App.vue          # 根组件
│   │   └── main.ts          # 入口文件
│   ├── Dockerfile             # Docker 镜像构建文件
│   ├── nginx.conf             # Nginx 配置
│   ├── package.json           # 项目依赖
│   ├── tsconfig.json          # TypeScript 配置
│   ├── vite.config.ts         # Vite 配置
│   └── index.html             # HTML 入口
├── .env.example              # 环境变量示例
├── docker-compose.yml        # Docker Compose 配置
└── README.md                 # 项目说明文档
```

## 环境变量说明

复制 `.env.example` 为 `.env` 并根据需要修改：

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| APP_NAME | 应用名称 | 阳台花园设计器 |
| VITE_API_BASE_URL | API 基础地址 | （空）|
| NODE_ENV | Node 环境 | production |
| BUILD_TARGET | 构建目标 | production |

## Docker 部署说明

### 端口映射

| 服务 | 容器端口 | 宿主机端口 |
|------|----------|------------|
| frontend | 80 | 8105 |

### 常用命令

```bash
# 启动服务
docker compose up -d

# 查看日志
docker compose logs -f frontend

# 停止服务
docker compose down

# 重新构建并启动
docker compose up -d --build
```

### 常见问题

1. **端口被占用**

   如果 8105 端口被占用，修改 `docker-compose.yml` 中的端口映射：
   ```yaml
   ports:
     - "8106:80"  # 修改为可用端口
   ```

2. **镜像构建失败**

   确保网络连接正常，或使用国内镜像源：
   ```bash
   docker build --build-arg NPM_REGISTRY=https://registry.npmmirror.com -t balcony-garden-frontend ./frontend
   ```

3. **容器无法访问**

   检查防火墙设置，确保 8105 端口已开放。

4. **页面空白**

   打开浏览器开发者工具，查看控制台是否有错误信息。如果是路由问题，确认 Nginx 配置中的 `try_files` 正确。

## License

MIT License
