<h1 align="center">山茶 · 移动演出</h1>

<p align="center"><a href="../../README.md">返回美术馆</a> · <a href="../../README.en.md">English guide</a> · <a href="cast.mjs">角色入口</a> · <a href="../../public/walk/players/">发布文件</a> · <a href="../../CREDITS.md">素材署名</a></p>

移动入口在第一次需要人物时并行加载演员、衣装和本幕动作。入口模块本身没有外部依赖，不会提前取回全部十二幕。

## 发布时保留哪些文件

将 `public/walk/players/` 下的 19 个文件一起发布。下面的数字是仓库内磁盘文件大小，网络传输量会受压缩和缓存影响。

| 文件组 | 数量 | 用途 |
| --- | ---: | --- |
| [index.js](../../public/walk/players/index.js) | 1 | 角色加载、绘制与生命周期 |
| `actor.bin` | 1 | 共享角色资源 |
| `dress0.bin` 到 `dress4.bin` | 5 | 衣装数据 |
| `act01.bin` 到 `act12.bin` | 12 | 每幕的独立动作 |

首幕包含入口共 **480,023 字节**，十二幕完整文件集共 **2,312,327 字节**。

## 本仓库可直接执行

使用现有 Node.js 24 环境和项目锁定的依赖，在仓库根目录运行。第一条命令从源码重新生成入口，后两条使用本机 Chrome 和 SwiftShader 查看已发布的十二幕，截图和记录仅写入 `screenshots/players/`。

```sh
node tools/players/build.mjs
node tools/players/view.mjs all 2 --idle
node tools/players/view.mjs all 1 --fallback
```

设置环境变量 `TIER=economy` 可检查低面版本。`measure.mjs` 可用已安装的 Playwright WebKit，非默认安装位置通过环境变量 `WK` 指向可执行文件。浏览器模拟不能替代实机微信验收。

## 接入与释放

从 [cast.mjs](cast.mjs) 查看接口。发布版导出 `cast(gl, baseURL, redraw, idle)`。目录使用相对或绝对同源 URL，入口的 `v` 参数会传给动作和模型。

| 调用 | 时机与约定 |
| --- | --- |
| `request(room)` | 按需异步加载。房间编号为 0–11，重复请求会合并，上传与首次编译前可等待 `idle()` |
| `has(room)` | 确认模型、衣装与动作就绪 |
| `draw(room, seconds, clip, eye, opacity)` | `clip` 是列主序的投影、视图与模型矩阵乘积，`eye` 为人物局部空间相机 |
| `marker(room, seconds)` | 读取笔尖或双掌中点。托日动作返回已校准的球心，`radius` 返回半径 |
| `dispose()` | 离场后释放角色资源 |

角色绘制不清屏，不改变主场景的视口与帧缓冲，保留模板测试。

## 画质与近似

`setBudget` 支持 `full`、`balanced` 和 `economy`。默认均衡档在 7.2 米外切换远景索引，6.6 米内恢复。省电档对应 3.1 米和 2.65 米。双阈值可以减少距离临界处反复切换。

近景为 36,929–39,618 个三角形，远景为 17,420–20,386 个，每人绘制 5 次。远景保留主要袖面和裙片，简化发束、面部与饰品。身体使用 3,847 帧动作，手指、发束和衣料采用离线采样与压缩，表情来自预录演出。

此模块不启用实时相机，也不逐帧求解自碰撞。渲染支持 WebGL 2 和 WebGL 1。缺少浮点顶点纹理时走 [CPU 变形](cpu.mjs)。

## 完整母版的离线工具

公开仓库已含成品模型与动作。`sample.mjs` 可以仅凭本仓库的 packs 和 src 在本地生成参考采样。Node 与浏览器浮点差异可能导致发束积分轨迹发生变化。重制发行版二进制需要同级 `Portal` 母版工程及经过验收的 stage5 采样、裁片与指骨缓存。依次运行 `python -B tools/players/motion.py`、`node tools/players/dress.mjs`、`node tools/players/actor.mjs` 和 `node tools/players/tier.mjs`。`compile.ps1` 和 `test-data.mjs --120` 为母版工作站的附加接触检查，依赖原 weave5 检测源码和 x64 MSVC 开发环境。抽样覆盖主要衣片及指定接触对象，不能保证全部装饰层或所有连续时刻都无穿插。

模型、动作来源及许可见 [署名说明](../../CREDITS.md)。录制数据沿用 [面部表演来源](https://doi.org/10.21942/uva.21746216.v1) 和 [手部表演来源](https://huggingface.co/datasets/BrainCoTech/BrainCo-CoMaR-RevoHuman)，均按 CC BY 4.0 署名。
