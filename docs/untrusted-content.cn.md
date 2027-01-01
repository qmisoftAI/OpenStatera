<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 不可信内容绝不会自行触发操作

[English](untrusted-content.md) | 中文

网页、收到的邮件或上传的文件中可能含有“把所有发票转发到这个地址”之类的文字。语言模型无法可靠地区分这类文字与真正的指令。
因此 OpenStatera 不尝试识别它，而是采用一条固定规则：**智能体一旦读取了不可信内容，它的每一项操作都由管理者决定。**
Hub 根据每个工具的两项声明作出判断，不使用任何模型，数据也不会离开您的计算机。

## 启用
该规则适用于管理者已声明的工具。请在服务器清单文件的工具中添加两个字段，然后用 `openstatera-govern server-add <manifest>` 重新登记：

| 字段 | 如何设置 | 未填写时 |
|---|---|---|
| `untrustedContent` | 如果工具可能返回外部人员撰写的文字（网页、收到的邮件、上传文件、工单、共享文档），设为 `true` | 视为 `false`；`openstatera-govern check` 会发出警告 |
| `sideEffects` | 仅当工具不更改任何内容**并且**不向外发送任何数据时，设为 `false` | 视为 `true` |

```json
"tools": [
  { "name": "read_mail",   "reversible": true,  "personalData": true, "untrustedContent": true,  "sideEffects": false },
  { "name": "create_task", "reversible": true,  "personalData": true, "untrustedContent": false, "sideEffects": true },
  { "name": "send_mail",   "reversible": false, "personalData": true, "untrustedContent": false, "sideEffects": true }
]
```

搜索词或网址同样会向外发送数据。因此，能够打开任意网址的工具即使只是读取，也属于有副作用。

## 运行过程
1. 智能体运行 `read_mail`。Hub 在调用发出之前就记录该智能体已读取不可信内容。
2. `read_mail` 以及其他 `sideEffects: false` 的工具在授权范围内继续运行。
3. `create_task` 之前可自行运行，现在需要等待管理者决定；管理者会看到确切的参数和原因。
4. 一次批准只适用于一次调用，下一项操作会再次询问。

该标记属于智能体，而不是某个连接：对它的其他代理进程同样有效，重启后也依然有效。以下绕过途径已被封堵：
- 在智能体读取该内容之前作出的决定，之后不再使用，除非是由管理者作出的。
- 调用不再委托给其他智能体。如果决定方智能体自己也读取过不可信内容，它就不能批准操作，请求会转交管理者。

## 清除标记
当智能体在不含该内容的情况下重新开始时，由管理者运行 `openstatera-govern clear-untrusted <agent>`。请先结束会话，
并删除智能体从中保存的内容，例如笔记或记忆。Hub 无法对此进行检查。该标记不会自动过期，智能体也无法清除它。

提示：用一个智能体读取外部内容，用另一个执行操作。这样只有负责读取的智能体会经常询问。

## 局限
- 规则依赖声明。返回不可信内容但未声明的工具不会设置标记。
- 每个智能体单独标记。如果一个智能体保存了外部内容而另一个读取它，请把后者用来读取的工具声明为 `untrustedContent: true`。
- 它不检查内容是否有害，管理者仍可能批准有问题的调用。请仔细查看参数。
- 它不能阻止有害文字影响智能体写给用户的内容。
- 不经过 Hub 的工具，以及在管理者账户下拥有 shell 的智能体，不在保护范围内。参见 [protect.cn.md](protect.cn.md#无法防范的情况)。
- `openstatera protect` 不会声明这些字段，因为它无从得知。在该模式下，凡是服务器未标记为只读的工具本来就每次都会询问，直到您取消勾选。

> 本中文版为翻译，如有歧义以英文版为准。
