# 中国标识内容包——对照与证据清单

[English](pack-cn-labelling.md) | 中文

内容包：`community/packs/cn-gb45438-labelling.oscal.yaml`（v0.3，草案，CC BY-SA 4.0）。
来源：《人工智能生成合成内容标识办法》（2025 年 9 月 1 日施行）以及强制性国家标准 GB 45438-2025（技术要求以自有措辞描述，未复制标准原文）。不构成法律意见。
状态：尚待母语法律审阅——欢迎审阅者参与（请提交 issue）。

## 控制项
| 控制项 | 角色 | 要求 |
|---|---|---|
| `cn-lbl-scope-check` | 全部 | 确认办法是否适用以及承担哪些角色 |
| `cn-lbl-explicit` | 生成合成服务提供者 | 按内容类型添加显式标识；下载和导出时保留 |
| `cn-lbl-implicit` | 生成合成服务提供者 | 元数据隐式标识：生成合成属性、服务提供者名称或编码、内容编号 |
| `cn-lbl-user-agreement` | 生成合成服务提供者 | 在用户协议中说明标识 |
| `cn-lbl-unlabelled-request` | 生成合成服务提供者 | 仅在约定条件下提供无显式标识内容；日志留存不少于 6 个月 |
| `cn-lbl-filing` | 提供者、平台 | 在算法备案和安全评估中提交标识材料 |
| `cn-lbl-platform-verify` | 内容传播平台 | 核验元数据；对已确认、已声明和疑似的生成合成内容添加提示 |
| `cn-lbl-app-review` | 应用程序分发平台 | 上架审核时核验标识材料 |
| `cn-lbl-user-declare` | 用户 | 发布时主动声明生成合成内容 |
| `cn-lbl-no-tampering` | 所有人 | 不得删除、篡改、伪造或隐匿标识 |

## GB 45438-2025 技术要求（自 v0.2 起）
作为上述义务的下级控制项，以自有措辞编写；元数据字段名称仅为互操作性而使用。

| 控制项 | 上级 | 要求 |
|---|---|---|
| `cn-lbl-explicit-text` | 显式标识 | 含人工智能要素和生成合成要素的文字提示，或含“AI”的角标；置于开头、末尾或中间适当位置 |
| `cn-lbl-explicit-image` | 显式标识 | 在图片的边或角添加文字提示；文字高度不低于最短边的5% |
| `cn-lbl-explicit-audio` | 显式标识 | 语音提示或“短长短短”节奏提示（摩尔斯码“AI”）；智能助手按每轮交互 |
| `cn-lbl-explicit-video` | 显式标识 | 起始画面的边或角显示文字提示，高度不低于5%，持续不少于2秒 |
| `cn-lbl-explicit-scene` | 显式标识 | 虚拟场景起始画面的边或角显示文字提示，高度不低于5% |
| `cn-lbl-explicit-interface` | 显式标识 | 在交互界面中持续显示文字提示（内容附近、顶部、底部或背景） |
| `cn-lbl-implicit-metadata` | 隐式标识 | 在“AIGC”字段中仅写入一份元数据标识：Label（1/2/3）、ContentProducer、ProduceID、ContentPropagator、PropagateID；预留完整性字段 |
| `cn-lbl-implicit-watermark` | 隐式标识 | 准许在内容中添加数字水印，不作强制要求 |
| `cn-lbl-platform-metadata` | 平台核验 | 发布前读取标识，按其取值展示提示，填写传播要素，仅保留一份标识 |

平台提示与 Label 取值的对应关系列入法律审阅范围。

## TC260 实践指南（自 v0.3 起）
2025 年 8 月，全国网安标委发布了 6 项配套 GB 45438-2025 的网络安全标准实践指南：文本、图片、音频、视频文件的元数据隐式标识，元数据隐式标识安全防护，以及生成合成内容检测框架。实践指南不具强制性；遵循实践指南可使标识被其他工具和平台读取。

| 控制项 | 上级 | 要求 |
|---|---|---|
| `cn-lbl-implicit-format-image` | 隐式标识 | XMP命名空间 `http://www.tc260.org.cn/ns/AIGC/1.0/`（前缀TC260）及AIGC元素；JPEG/JPG、PNG、TIFF、WebP、HEIF/HEIC、GIF |
| `cn-lbl-implicit-format-video` | 隐式标识 | MP4/MOV：`moov.udta.meta` 中的键AIGC；MKV/WebM：名为AIGC的SimpleTag；AVI：LIST/INFO中的AIGC子块；FLV：onMetaData中的AIGC；其他格式：XMP方案（TC260-PG-20257A） |
| `cn-lbl-implicit-format-audio` | 隐式标识 | 按音频指南的各格式方案写入，可读回五个要素 |
| `cn-lbl-implicit-format-text` | 隐式标识 | 文本以文件形式提供时，按文本指南的各格式方案写入 |
| `cn-lbl-implicit-protection` | 隐式标识 | 按安全防护指南在 ReservedCode1 / ReservedCode2 中存放哈希或签名等完整性信息 |
| `cn-lbl-platform-detection` | 平台核验 | 对无标识且无声明的内容，参照检测框架识别生成合成痕迹，并对疑似内容进行提示 |

未发现关于服务提供者编码的单独 TC260 实践指南；请使用登记名称或自行记录的稳定编码。

## 与欧盟《人工智能法》第 50 条的对照
关系类型参照 NIST IR 8477：*交叉（intersects）*表示义务有重叠，但任何一方都不完全覆盖另一方。

| 中国控制项 | 欧盟《人工智能法》 | 关系 | 说明 |
|---|---|---|---|
| `cn-lbl-implicit` | 第 50 条第 2 款机器可读标记（`eu-aia-art50-2`） | 交叉 | 双方都要求机器可读标记；中国规定元数据字段，欧盟要求有效、可互操作且稳健的方案 |
| `cn-lbl-explicit` | 第 50 条第 4 款披露（`eu-aia-art50-4`） | 交叉 | 中国对规定情形要求显式标识；欧盟要求部署者披露深度伪造及特定发布文本 |
| `cn-lbl-platform-verify` | – | 欧盟无对应 | 平台核验和提示义务在第 50 条中没有直接对应 |
| `cn-lbl-no-tampering` | 第 50 条（标记须保持有效） | 交叉 | 欧盟没有针对第三方的明确禁止篡改规定 |

正式的 OSCAL Mapping 文件将随路线图中的映射导出功能提供；在此之前，目录中使用 `rel: related` 链接。

## 证据清单
- 经签核的适用范围结论，包括角色、内容类型和渠道
- 按内容类型和渠道（网页、应用、API、导出）截取的显式标识截图
- 显示隐式标识字段的示例文件及元数据导出
- 证明标识在自身导出和转换流程中得以保留的测试记录
- 用户协议中关于标识的条款
- 无显式标识内容申请的日志摘录及留存设置（≥ 6 个月）
- 包含标识材料的备案和评估文件
- 平台：检测逻辑、三种提示形式、声明功能
- 可能删除元数据的内部工具清单及应对措施

在 OpenStatera 中，发布内容或申请无标识输出的智能体工具调用可经由审批队列处理，每项决定都会作为证据记录。

> 本中文版为翻译，如有歧义以英文版为准。
