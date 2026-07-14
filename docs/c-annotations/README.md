# C 示例项目注解

这是一个静态注解网页，面向 C 基础很少、主要使用 Go 的读者。它不会修改原始 `.c` / `.h` 源码，而是在浏览器中按源码块展示右侧解释。

从仓库根目录启动本地服务：

```sh
python3 -m http.server 8026
```

然后打开：

```text
http://127.0.0.1:8026/docs/c-annotations/
```

不要直接用 `file://` 打开 `index.html`，浏览器会限制 JavaScript 读取相邻源码文件。
