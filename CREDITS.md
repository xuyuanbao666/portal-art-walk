# 万象之门 · 素材与许可

## 第五版真人面捕和指捕

真人面部表演改编自 Lyke Esselink、M. Oomen、Floris Roelofsen 的 [Biased polar questions in Sign Language of the Netherlands – 3D data set](https://doi.org/10.21942/uva.21746216.v1)（阿姆斯特丹大学，2022）。数据采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。选取不同原始片段，完成通道提取、个体校准、调速、剪辑、情绪混合、角色形变和双眼重定向。原始录制是研究资料。表演者并未为本项目专门演出。面部轨道和源数据保留 CC BY 4.0 许可。

手指数据改编自 [BrainCo CoMaR RevoHuman by BrainCo](https://huggingface.co/datasets/BrainCoTech/BrainCo-CoMaR-RevoHuman)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。本项目选取 11 段真人手套关节记录，完成节选、滤波、零点校准、重定时、动作混合与指骨重定向。双手持物部分使用角色专用的握姿。相关数据与改编指轨保留 CC BY 4.0 许可。

身体、脸部和手指数据分开采集，在作品中按动作重编。原作者、数据提供者与研究参与者均未给本项目背书。本仓库提供运行时使用的动作曲线。身体动作出处见 motion/CREDITS.md 和 motion/sources.json，面捕及手套素材原始出处见上方链接。

## 本机动态捕捉

检测器采用 Google MediaPipe Tasks Vision 0.10.32 及 Face Landmarker、Hand Landmarker 模型。SDK 的 ES 模块在本项目中经 esbuild 转成可在工作线程里运行的版本，模型和 WASM 来自官方发布。MediaPipe 软件及模型按 Apache 2.0 分发，许可全文见打包版本的 MEDIAPIPE-LICENSE.txt 与单文件的内嵌说明。
- https://github.com/google-ai-edge/mediapipe
- https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
- https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- https://www.apache.org/licenses/LICENSE-2.0

## 模型与画作

画家以 Vitruvian 数字人的 CC0 头部、手部基础拓扑、面部形变和皮肤贴图为基础。作者 Sean Buckley 与 Olaf Delgado-Friedrichs，鸣谢 SirMaxim、Upliner、Mindfront、J Hill。使用了 CharMorph-Vitruvian 的 4K 皮肤贴图及 VitruvianGodot 的头部和眼部材质资产，没有使用其游戏引擎项目代码。本项目在 Blender 里重新塑形，另做眼球、眉睫、发型、服装、配饰及 Three.js 实时运动。

- https://github.com/ibrews/VitruvianGodot/blob/2465c56979d6d6bcd172c9f08ab1cf016c7f6714/NOTICE.md
- https://github.com/Upliner/CharMorph-Vitruvian/blob/c252d1fc7f00ba59d87b66b3d32fa3471fc6ee44/config.yaml
- https://creativecommons.org/publicdomain/zero/1.0/

室内雕塑、首饰、建筑、十二个画境和动态笔触为本项目代码生成。花园纹理由 src/gardens/paint.py 离线绘制。声音通过 Web Audio 合成。未使用参考帖视频、配乐或角色模型。

公共领域画作的数字图像来自 Wikimedia Commons。文件编号对应 public/gallery。

- 0  Vincent van Gogh, The Starry Night — https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg
- 1  Johannes Vermeer, Girl with a Pearl Earring — https://commons.wikimedia.org/wiki/File:Meisje_met_de_parel.jpg
- 2  Katsushika Hokusai, The Great Wave off Kanagawa — https://commons.wikimedia.org/wiki/File:Great_Wave_off_Kanagawa2.jpg
- 3  Claude Monet, Water Lilies — https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Water_Lilies_-_Google_Art_Project.jpg
- 4  Caspar David Friedrich, Wanderer above the Sea of Fog — https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg
- 5  Johannes Vermeer, The Milkmaid — https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.jpg
- 6  Claude Monet, Impression, soleil levant — https://commons.wikimedia.org/wiki/File:Claude_Monet,_Impression,_soleil_levant.jpg
- 7  Vincent van Gogh, Almond Blossom — https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Almond_blossom_-_Google_Art_Project.jpg

White Marble 的 2K 漫反射纹理来自 Poly Haven，按 CC0 提供。https://polyhaven.com/a/white_marble

Three.js r180 和 meshoptimizer 使用 MIT 许可证。离线单文件内含完整许可，构建版另附 THREE-LICENSE.txt 与 MESHOPT-LICENSE.md。

第四版使用 CharMorph-Vitruvian 的手部四边面与权重数据。本项目重新造型、绑骨，并制作握笔和托盘形态键、指甲、珠戒、手腕衔接、衣裙织纹、鞋和鞋扣。

## 十二幕动作

动作改编自 Open Motion Project — Female 1，ACCAD/The Ohio State University，采用 CC BY 3.0 授权。另含 CMU Graphics Lab Motion Capture Database 的动作，由 NSF EIA-0196217 资助，Bruce Hahne / cgspeed 转换为 BVH。数据经筛选、剪辑、平滑、重采样、镜像、混合、锁足和角色骨架重定向。CMU 动作数据及其转换版不可单独转售。源码包中 motion/CREDITS.md 和 motion/sources.json 列出了数据源、原始文件名与校验值。

- https://accad.osu.edu/research/motion-lab/mocap-system-and-data
- https://creativecommons.org/licenses/by/3.0/
- https://mocap.cs.cmu.edu/
- https://mocap.cs.cmu.edu/faqs.php
- https://github.com/una-dinosauria/cmu-mocap

