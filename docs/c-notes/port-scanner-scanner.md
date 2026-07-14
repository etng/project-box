# `port-scanner/scanner.c` 注解

这个文件名叫 `scanner.c`，但代码实际做的是 **TCP 端口转发器**：

```text
本机 listen_port  <->  这个程序  <->  forward_host:forward_port
```

也就是说，客户端连到这个程序监听的端口后，程序会再连到目标主机，并在两条 TCP 连接之间搬运字节。

## 先看整体流程

```mermaid
flowchart TD
    A["main<br/>解析参数"] --> B["signal(SIGCHLD, SIG_IGN)<br/>忽略子进程退出信号"]
    B --> C["open_listening_port<br/>创建监听 socket"]
    C --> D["while (1)<br/>持续 accept 客户端"]
    D --> E["accept_connection<br/>接到一个客户端"]
    E --> F["fork<br/>子进程处理这个客户端"]
    F --> G["forward_traffic<br/>连接目标服务器"]
    G --> H["fork<br/>拆成两个方向转发"]
    H --> I["com(client, target)<br/>客户端 -> 目标"]
    H --> J["com(target, client)<br/>目标 -> 客户端"]

    classDef main fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef process fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef io fill:#fde8d8,stroke:#c98755,color:#4f2e16;
    classDef risk fill:#f8dede,stroke:#b96b6b,color:#4a1f1f;

    class A,B,C,D main;
    class E,F,G,H process;
    class I,J io;
```

读这个文件时，重点不是复杂算法，而是几件 C / Unix 网络编程里的核心概念：

- `socket` 也是文件描述符，所以可以用 `read` / `write`
- `read` / `write` 的返回值决定下一步怎么处理
- `fork()` 之后父子进程会各自继续执行
- 父子进程会继承打开着的文件描述符
- `blocking I/O` 会让进程卡在 `read` 或 `write`

## 头文件和错误宏

```c
#include <stdio.h>
#include <sys/types.h> 
#include <sys/socket.h>
#include <netinet/in.h>
#include <string.h>
#include <stdlib.h>
#include <netdb.h>
#include <signal.h>

#define DIE(msg) perror(msg); exit(1);
```

这些头文件大致对应：

- `<sys/socket.h>`：`socket`、`bind`、`listen`、`accept`、`connect`、`shutdown`
- `<netinet/in.h>`：`struct sockaddr_in`、`AF_INET`、`INADDR_ANY`、`htons`
- `<netdb.h>`：`struct hostent`、`gethostbyname`
- `<signal.h>`：`signal`、`SIGCHLD`、`SIG_IGN`
- `<stdlib.h>`：`exit`、`atoi`
- `<stdio.h>`：`perror`、`fprintf`

这里缺了一个重要头文件：`<unistd.h>`。代码中用了 `read`、`write`、`close`、`fork`，严格来说应显式 `include <unistd.h>`。很多老代码可能靠别的头文件间接带出来，但现代编译设置下不应该这么依赖。

`DIE(msg)` 是宏，不是函数。调用：

```c
DIE("write");
```

会在预处理阶段展开为：

```c
perror("write"); exit(1);
```

这能少写几行错误处理，但宏没有类型检查，也没有函数作用域。更稳妥的宏通常会写成 `do { ... } while (0)` 形式，避免在 `if/else` 等语境里产生奇怪问题。

## `com`：从一个 fd 读，完整写到另一个 fd

```c
void com(int src, int dst) {
    char buf[1024 * 4];
    int r, i, j;

    r = read(src, buf, 1024 * 4);

    while (r > 0) {
        i = 0;

        while (i < r) {
            j = write(dst, buf + i, r - i);

            if (j == -1) {
                DIE("write");
            }

            i += j;
        }

        r = read(src, buf, 1024 * 4);
    }

    if (r == -1) {
        DIE("read");
    }

    shutdown(src, SHUT_RD);
    shutdown(dst, SHUT_WR);
    close(src);
    close(dst);
    exit(0);
}
```

这个函数就是“单向字节泵”：

```text
src fd  --read-->  buf  --write-->  dst fd
```

### `read` 的返回值

```c
r = read(src, buf, 1024 * 4);
```

`r` 是实际读到的字节数：

- `r > 0`：读到了这么多字节
- `r == 0`：对端关闭了连接，也就是 EOF
- `r == -1`：读取失败，错误原因在 `errno` 里，`perror` 会打印它

C 里的 `buf` 是一块固定大小数组。`read` 不会帮你加字符串结尾的 `'\0'`，因为这里搬运的是原始字节流，不是 C 字符串。

### 为什么 `write` 外面还有一层循环

```c
while (i < r) {
    j = write(dst, buf + i, r - i);
    ...
    i += j;
}
```

这是这段代码最值得认真看的地方。

`write(dst, buf + i, r - i)` 的意思是：

- 从 `buf + i` 这个位置开始写
- 最多写 `r - i` 个字节
- 返回值 `j` 是 **本次实际写入的字节数**

`write` 不保证一次写完所有字节。即使你请求写 `r - i` 个字节，它也可能只写了一部分。因此：

```c
i += j;
```

就是推进 `offset`。已经写出去 `j` 个字节了，下次从新的 `buf + i` 继续写剩余部分。

如果用 Go 的感觉类比，`buf + i` 的意图接近 `buf[i:]`，但 C 的指针本身不携带长度，长度要靠第三个参数 `r - i` 单独传。

更精确地说，`buf` 这个数组名在传给函数或参与表达式时，会退化成“指向第一个元素的指针”，也就是 `&buf[0]`。所以：

```c
buf + i
```

就是从 `&buf[0]` 往后移动 `i` 个 `char` 的位置。因为 `char` 正好是 1 字节，所以这里也就是移动 `i` 个字节。`write` 的第二个参数类型可以理解成 `const void *`：它不会修改这段内存，只是从这个地址开始读取 `r - i` 个字节，交给内核发送。

### 如果 `dst` 满了，`write` 会怎样

这里的 `socket` 默认是 **`blocking socket`**。如果 `dst` 对应连接的内核发送缓冲区满了，`write` 通常会阻塞等待，直到出现下面某种情况：

- 发送缓冲区腾出空间，`write` 写入一部分或全部数据后返回正数
- 连接出错，`write` 返回 `-1`
- 对端关闭，`write` 可能触发 `SIGPIPE`，或返回 `-1` 并设置 `errno = EPIPE`
- 被信号打断，`write` 返回 `-1` 并设置 `errno = EINTR`

这意味着：只要目标端或客户端很慢，某个转发进程就可能卡在 `write` 上。这个程序没有超时、没有非阻塞 I/O、没有 `select/poll`，所以它不能很好地抵抗慢连接。

### `shutdown` 和 `close`

```c
shutdown(src, SHUT_RD);
shutdown(dst, SHUT_WR);
close(src);
close(dst);
```

`shutdown` 是 TCP 的“半关闭”操作：

- `SHUT_RD`：我不再从这个 `socket` 读
- `SHUT_WR`：我不再往这个 `socket` 写，并告诉对端写方向结束

`close` 则是关闭当前进程持有的 fd 引用。注意 `fork` 之后父子进程都有自己的 fd 引用，所以“某个进程 `close` 了 fd”不等于所有进程都关闭了同一个连接。

### `com` 的时序图

```mermaid
sequenceDiagram
    autonumber
    participant SRC as src fd<br/>读取端
    participant COM as com(src, dst)
    participant DST as dst fd<br/>写入端

    COM->>SRC: read(src, buf, 4096)
    SRC-->>COM: r = 实际读到字节数

    loop i < r
        COM->>DST: write(dst, buf + i, r - i)
        DST-->>COM: j = 实际写入字节数
        COM->>COM: i += j<br/>推进 offset
    end

    alt read 返回 0
        COM->>SRC: shutdown(src, SHUT_RD)
        COM->>DST: shutdown(dst, SHUT_WR)
        COM->>COM: close 两个 fd 并 exit
    else read 返回 -1
        COM->>COM: perror + exit
    end
```

## `open_forwarding_socket`：连到目标服务器

```c
int open_forwarding_socket(char *forward_name, int forward_port) {
    int forward_socket;
    struct hostent *forward;
    struct sockaddr_in forward_address;

    forward = gethostbyname(forward_name);

    if (forward == NULL) {
        DIE("gethostbyname");
    }

    bzero((char *) &forward_address, sizeof(forward_address));
    forward_address.sin_family = AF_INET;
    bcopy((char *)forward->h_addr, (char *) &forward_address.sin_addr.s_addr, forward->h_length);
    forward_address.sin_port = htons(forward_port);

    forward_socket = socket(AF_INET, SOCK_STREAM, 0);

    if (forward_socket == -1) {
        DIE("socket");
    }

    if (connect(forward_socket, (struct sockaddr *) &forward_address, sizeof(forward_address)) == -1) {
        DIE("connect");
    }

    return forward_socket;
}
```

这个函数负责把：

```text
forward_name + forward_port
```

变成一个已经连接成功的 TCP `socket` fd。

关键点：

- `struct hostent *forward`：DNS 解析结果。`gethostbyname` 是旧 API，现代代码更常用 `getaddrinfo`
- `struct sockaddr_in forward_address`：IPv4 `socket` 地址结构
- `bzero(...)`：把结构体清零，避免未初始化字段进入系统调用
- `bcopy(...)`：把解析出的 IP 地址复制到 `sin_addr.s_addr`
- `htons(forward_port)`：把端口从本机字节序转为网络字节序
- `connect(...)`：主动连接目标服务器

这里有两个 C 里常见但对 Go 使用者不直观的点。

第一，`struct sockaddr_in *` 要强转成 `struct sockaddr *`：

```c
(struct sockaddr *) &forward_address
```

`socket` API 为了兼容多种地址族，参数类型写成通用的 `struct sockaddr *`。实际传进去的是 IPv4 专用结构 `struct sockaddr_in`。

第二，`(char *)` 这种强转是老式 C 网络代码里常见的写法：

```c
bcopy((char *)forward->h_addr,
      (char *) &forward_address.sin_addr.s_addr,
      forward->h_length);
```

它本质是在拷贝原始字节，不是在处理字符串。

## `forward_traffic`：一个连接内部再 `fork` 一次

```c
void forward_traffic(int client_socket, char *forward_name, int forward_port) {
    int forward_socket;
    pid_t down_pid;

    forward_socket = open_forwarding_socket(forward_name, forward_port);
    down_pid = fork();

    if (down_pid == -1) {
        DIE("fork");
    }

    if (down_pid == 0) {
        com(forward_socket, client_socket);
    } else {
        com(client_socket, forward_socket);
    }
}
```

这段负责一个客户端连接内部的双向转发。

`fork()` 的返回值是重点：

- `-1`：`fork` 失败
- `0`：当前在子进程里
- `>0`：当前在父进程里，返回值是子进程 pid

所以这里的两个方向是：

```text
子进程：target -> client
父进程：client -> target
```

也就是：

```c
com(forward_socket, client_socket); // 目标服务器返回给客户端
com(client_socket, forward_socket); // 客户端请求发给目标服务器
```

为什么要 `fork`？因为两个方向都可能阻塞在 `read` 或 `write`。用两个进程分别处理两个方向，写起来很简单，不需要自己管理 I/O 多路复用。

代价也明显：每个客户端连接至少会产生多个进程，连接一多会很重。

## `open_listening_port`：创建本地监听 `socket`

```c
int open_listening_port(int server_port) {
    struct sockaddr_in server_address;
    int server_socket;

    server_socket = socket(AF_INET, SOCK_STREAM, 0);

    if (server_socket == -1) {
        DIE("socket");
    }

    bzero((char *) &server_address, sizeof(server_address));
    server_address.sin_family = AF_INET;
    server_address.sin_addr.s_addr = INADDR_ANY;
    server_address.sin_port = htons(server_port);

    if (bind(server_socket, (struct sockaddr *) &server_address, sizeof(server_address)) == -1) {
        DIE("bind");
    }

    if (listen(server_socket, 40) == -1) {
        DIE("listen");
    }

    return server_socket;
}
```

TCP 服务端经典流程：

```text
socket -> bind -> listen -> accept
```

这个函数做前三步。

`INADDR_ANY` 表示监听本机所有网卡地址。也就是说，如果机器有公网 IP 或局域网 IP，这个程序可能对外可访问，而不只是本机可访问。学习时可以理解为“方便”，但安全上要小心。

`listen(server_socket, 40)` 里的 `40` 是 backlog，表示内核中等待 `accept` 的连接队列长度建议值。它不是最大总连接数。

这个函数没有设置 `SO_REUSEADDR`，所以程序异常退出后，马上重启时可能遇到端口暂时不能绑定。

## `accept_connection`：每个客户端连接交给子进程

```c
void accept_connection(int server_socket, char *forward_name, int forward_port) {
    int client_socket;
    pid_t up_pid;

    client_socket = accept(server_socket, NULL, NULL);

    if (client_socket == -1) {
        DIE("accept");
    }

    up_pid = fork();

    if (up_pid == -1) {
        DIE("fork");
    }

    if (up_pid == 0) {
        forward_traffic(client_socket, forward_name, forward_port);
        exit(1);
    }

    close(client_socket);
}
```

`accept` 返回的是一个新的 fd：

- `server_socket`：监听 fd，继续留着接受新连接
- `client_socket`：当前这个客户端连接的 fd

这里又 `fork` 一次：

- 子进程处理这个客户端
- 父进程关闭自己手里的 `client_socket`，然后回到主循环继续 `accept`

父进程关闭 `client_socket` 是正确的。因为 `fork` 后，子进程已经继承了一份同样指向该连接的 fd。父进程如果不 `close`，就会多持有一份引用，可能影响连接真正关闭的时机。

## `fork` 后的进程关系

```mermaid
flowchart TD
    M["主进程<br/>accept 循环"] -->|accept 一个客户端| C["client_socket"]
    M -->|fork| P["连接处理子进程"]
    M -->|父进程关闭客户端 fd| M2["主进程继续 accept"]
    P -->|connect 目标服务| T["forward_socket"]
    P -->|fork| U["上行进程<br/>客户端到目标"]
    P -->|子进程分支| D["下行进程<br/>目标到客户端"]
    U --> UC["com<br/>client_socket 到 forward_socket"]
    D --> DC["com<br/>forward_socket 到 client_socket"]

    classDef main fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef proc fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef fd fill:#fde8d8,stroke:#c98755,color:#4f2e16;

    class M,M2 main;
    class P,U,D proc;
    class C,T,UC,DC fd;
```

这个图里最重要的是：`fork` 后 fd 会被继承。你看到代码里某个进程 `close(client_socket)`，要问的是“哪个进程关了自己手里的 fd 引用”，而不是“整个 TCP 连接一定关了”。

## `parse_arguments`：用指针写回多个结果

```c
void parse_arguments(int argc, char **argv, int *server_port, char **forward_name, int *forward_port) {
    if (argc < 3) {
        fprintf(stderr, "Not enough arguments\n");
        fprintf(stderr, "Syntax:  %s listen_port forward_host [forward_port]\n", argv[0]);
        exit(1);
    }

    *server_port = atoi(argv[1]);

    if (*server_port < 1) {
        fprintf(stderr, "Listen port is invalid\n");
        exit(1);
    }

    *forward_name = argv[2];
    
    if (argc == 3) {
        *forward_port = *server_port;
    } else {
        *forward_port = atoi(argv[3]);

        if (*forward_port < 1) {
            fprintf(stderr, "Forwarding port is invalid\n");
            exit(1);
        }
    }
}
```

C 函数只能直接返回一个值。想返回多个结果时，常见写法是传指针进去，让函数写回。

这里三个输出是：

```c
int *server_port
char **forward_name
int *forward_port
```

对应 `main` 里的：

```c
int server_port, forward_port;
char *forward_name;
```

调用时会传地址：

```c
parse_arguments(argc, argv, &server_port, &forward_name, &forward_port);
```

所以：

```c
*server_port = atoi(argv[1]);
```

意思是“把解析出的监听端口写回 `main` 里的 `server_port` 变量”。

`char **forward_name` 看起来比较绕。拆开看：

- `forward_name` 在 `main` 里是 `char *`，也就是字符串指针
- 如果函数要修改这个 `char *` 变量本身，就要拿到它的地址
- `char *` 的地址类型就是 `char **`

所以：

```c
*forward_name = argv[2];
```

意思是“让 `main` 里的 `forward_name` 指向 `argv[2]`”。

`atoi` 只能做很粗糙的转换。它无法区分“输入不是数字”和“结果刚好是 0”。更严谨的 C 代码会用 `strtol` 并检查结束指针和范围。

## `main`：信号处理 + 永久 `accept`

```c
int main(int argc, char **argv) {
    int server_port, forward_port, server_socket;
    char *forward_name;

    parse_arguments(argc, argv, &server_port, &forward_name, &forward_port);
    signal(SIGCHLD,  SIG_IGN);
    server_socket = open_listening_port(server_port);

    while (1) {
        accept_connection(server_socket, forward_name, forward_port);
    }

    return 0; 
}
```

`signal(SIGCHLD, SIG_IGN)` 的意思是：忽略子进程退出信号。

子进程退出后，如果父进程不 `wait`，通常会留下僵尸进程。这里把 `SIGCHLD` 设置为忽略，让系统自动回收子进程，避免僵尸堆积。

你提到的 `sighandler_t` 就和这里有关。`signal` 的函数签名在很多 Unix 系统上大致可以理解成：

```c
sighandler_t signal(int signum, sighandler_t handler);
```

`sighandler_t` 是“信号处理函数指针”类型。普通 `handler` 通常长这样：

```c
void handler(int sig);
```

`SIG_IGN` 是系统提供的特殊 `handler`，意思是 ignore，也就是忽略这个信号。

## 最后点评：这段代码好在哪里，危险在哪里

### 优点

- 代码短，能清楚看到 TCP 转发器的基本骨架：`listen -> accept -> fork -> connect -> com`
- `com` 里处理了 `write` 短写，用 `i += j` 推进 `offset`，这一点值得学
- 用 `fork` 分离双向流量，避开了 `select/poll/epoll`，适合先建立阻塞 I/O 的直觉
- 用 `SIGCHLD` 忽略子进程退出，避免最基本的僵尸进程问题

### 缺点

- 每个连接至少多个进程，连接多时开销很大
- `blocking I/O` 没有超时，慢连接会长期占住进程
- 没有连接数限制、速率限制、访问控制
- 用了老式 API：`gethostbyname`、`bzero`、`bcopy`
- 没有处理 `SIGPIPE`
- 没有 `SO_REUSEADDR`
- 缺少 `<unistd.h>`

### 可能的漏洞和风险

#### 开放转发风险

```c
server_address.sin_addr.s_addr = INADDR_ANY;
```

这会监听所有网卡。如果这台机器在不可信网络里，别人可能连上这个端口，把它当作到目标服务的转发入口。

如果目标服务是内网服务，这就可能变成一种“绕过网络边界”的通道。

#### 慢连接 DoS

如果客户端读得很慢，或者目标服务读得很慢，`write` 可能阻塞。每个阻塞都占住一个进程。

大量慢连接可以让进程数、fd 数或内存资源耗尽。

#### `SIGPIPE` 终止进程

如果对端关闭后本进程继续 `write`，系统可能发送 `SIGPIPE`。默认行为通常是终止进程。

这份代码没有：

```c
signal(SIGPIPE, SIG_IGN);
```

也没有在 `write` 失败后区分 `EPIPE`、`EINTR`、`EAGAIN` 等错误。

#### 参数解析粗糙

`atoi` 对非法输入的处理不可靠。比如输入 `"abc"` 可能得到 0，然后被 `< 1` 拦住；但它无法告诉你具体解析失败位置，也不检查端口是否超过 65535。

### 如果要改成更可靠的版本

可以考虑：

- 显式 `include <unistd.h>`
- 使用 `getaddrinfo` 替代 `gethostbyname`
- 使用 `memset` 替代 `bzero`，`memcpy` 替代 `bcopy`
- 设置 `SO_REUSEADDR`
- 只绑定 `127.0.0.1`，除非明确需要对外监听
- 处理 `SIGPIPE` 或使用 `send(..., MSG_NOSIGNAL)`
- 给连接加超时
- 限制最大连接数
- 用 `poll` / `epoll` / 非阻塞 `socket` 替代多进程阻塞模型
- 使用 `strtol` 严格解析端口，并检查范围 `1..65535`

## 一句话记忆

这份代码最值得学的是：

> TCP 转发器本质上是在两个 `socket` fd 之间搬运字节；`read` 决定拿到多少，`write` 决定实际送出多少，`fork` 决定哪个进程负责哪个方向。
