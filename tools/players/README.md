# 山茶 · 移动演出

发布时保留 `public/walk/players/` 的 19 个文件。入口模块无外部依赖，不预取资源。首次需要人物时并行请求演员、衣装和本幕动作。第一幕含 JS 共 480,023 字节，十二幕共 2,312,327 字节，均为磁盘文件大小。

## 本仓库可直接执行

使用现有 Node.js 24 环境和项目锁定的依赖，在仓库根目录运行。第一条命令从源码重新生成入口，后两条使用本机 Chrome 和 SwiftShader 查看已发布的十二幕，截图和记录仅写入 `screenshots/players/`。

```sh
node tools/players/build.mjs
node tools/players/view.mjs all 2 --idle
node tools/players/view.mjs all 1 --fallback
```

设置环境变量 `TIER=economy` 可检查低面版本。`measure.mjs` 可用已安装的 Playwright WebKit，非默认安装位置通过环境变量 `WK` 指向可执行文件。浏览器模拟不能替代实机微信验收。

## 接入和近似

导出 `cast(gl,baseURL,redraw,idle)`。目录可使用相对或绝对同源 URL，入口的 `v` 参数会传给动作和模型。`request(room)` 异步去重，房间从 0 到 11。上传与首次编译前等待可选的 `idle()`。`has(room)` 就绪后调用 `draw(room,seconds,clip,eye,opacity)`。矩阵为列主序投影、视图与模型矩阵之积，eye 是人物局部空间相机。程序不清屏、不改变视口和帧缓冲，保留主场景的模板测试。`marker(room,seconds)` 独立读取笔尖或双掌中点，托日时返回已校准的球心，`radius` 返回半径。离场使用 `dispose()`。

`setBudget` 支持 full、balanced 和 economy。默认 balanced 在 7.2 米外采用远景索引，6.6 米内恢复。省电档阈值为 3.1 米和 2.65 米。近景 36,929–39,618 个三角形，远景 17,420–20,386 个，每人 5 次绘制。远景保留主要袖面与裙片，发束、面部及饰品使用简化网格。身体沿用原 3,847 帧动作，手指、发束和衣料使用离线采样及压缩，表情取自预录演出。这里没有开启实时摄像头，也不执行每帧自碰撞求解。人物使用 WebGL 2 或 WebGL 1，缺少浮点顶点纹理时改用 CPU 变形。

## 完整母版的离线工具

公开仓库已含成品模型与动作。`sample.mjs` 可以仅凭本仓库的 packs 和 src 在本地生成参考采样。Node 与浏览器浮点差异可能导致发束积分轨迹发生变化。重制发行版二进制需要同级 `Portal` 母版工程及经过验收的 stage5 采样、裁片与指骨缓存。依次运行 `python -B tools/players/motion.py`、`node tools/players/dress.mjs`、`node tools/players/actor.mjs` 和 `node tools/players/tier.mjs`。`compile.ps1` 和 `test-data.mjs --120` 为母版工作站的附加接触检查，依赖原 weave5 检测源码和 x64 MSVC 开发环境。抽样覆盖主要衣片及指定接触对象，不能保证全部装饰层或所有连续时刻都无穿插。

模型、动作来源及许可见 [署名说明](../../CREDITS.md)。录制数据沿用 [面部表演来源](https://doi.org/10.21942/uva.21746216.v1) 和 [手部表演来源](https://huggingface.co/datasets/BrainCoTech/BrainCo-CoMaR-RevoHuman)，均按 CC BY 4.0 署名。
