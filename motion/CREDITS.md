# 动作数据来源与使用条款

## Open Motion Project — Female 1

[ACCAD/The Ohio State University](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) 制作并发布。采用 [Creative Commons Attribution 3.0 Unported（CC BY 3.0）](https://creativecommons.org/licenses/by/3.0/) 授权，详见[许可证全文](https://creativecommons.org/licenses/by/3.0/legalcode)和[动作目录](https://accad.osu.edu/sites/accad.osu.edu/files/ACCAD_mocap_Data_Female_1.pdf)。

本库选用了 [Female 1 BVH 包](https://accad.osu.edu/sites/accad.osu.edu/files/Female1_bvh.zip) 中的九个录制文件。原始文件名以 `Female1_` 开头。选取的动作经三维骨架解算、剪辑、平滑、朝向与身高归一化，导出每秒 30 帧的空间坐标。作品中的角色还会经过骨架重定向和动画编排。

分享或改编这些片段时请保留作品名、制作方、来源、许可链接和改动说明。请勿暗示原制作方为本项目背书，也不可对这部分素材额外施加妨碍许可使用的限制。

## CMU Graphics Lab Motion Capture Database

来自 [Carnegie Mellon University Graphics Lab](https://mocap.cs.cmu.edu/)，由 NSF EIA-0196217 资助。校方[常见问题](https://mocap.cs.cmu.edu/faqs.php)允许复制、修改与再分发。[数据库首页](https://mocap.cs.cmu.edu/)说明可包含于商业产品，但不得直接转售这批动作数据，格式转换后亦同。此项为 CMU 的独立使用条款。

原始骨架文件来自 Bruce Hahne 在 cgspeed 发布的 2010 版 MotionBuilder-friendly BVH 转换，由 [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap) 镜像。[转换说明与使用条款](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/READMEFIRST.txt)没有增加使用限制。选用文件的精确链接、原校方动作目录、采集帧率、字节数及 SHA-256 见 [sources.json](sources.json)。

本库去除了转换时加入的首帧 T 姿势，依据校方目录校正录制速度，随后进行了正向运动学解算、低通滤波、降采样、剪辑、朝向与身高归一化。未使用辅助的虚拟手指、拇指通道。手掌方向由手腕姿态推导。数据不含表演者的影像、声音或个人身份信息。

## 分发时可附的简短署名

动作改编自 [Open Motion Project — Female 1，ACCAD/The Ohio State University](https://accad.osu.edu/research/motion-lab/mocap-system-and-data)，采用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授权。另含 [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) 的动作，由 NSF EIA-0196217 资助，Bruce Hahne / cgspeed 转换为 BVH。数据经剪辑、平滑、重采样和角色骨架重定向。CMU 动作数据及其转换版不可单独转售。
