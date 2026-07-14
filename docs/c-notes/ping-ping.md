# `ping/ping.c` 注解

这个文件实现了一个教学版 `ping`：手动构造 `ICMP Echo Request` 包，通过 `raw socket` 发出去，再接收 `ICMP Echo Reply`，计算往返时间和丢包率。

它最适合用来学习三件事：

- C 里如何把一块 `char` 缓冲区当成网络协议头来读写
- `raw socket`、`sendto`、`recvfrom` 这类底层网络 API 怎么用
- `checksum`、`IP header length`、`timeout`、`signal` 这些系统编程细节为什么重要

## 先看整体流程

```mermaid
flowchart TD
    A["main<br/>检查参数"] --> B["inet_pton<br/>解析 IPv4 地址"]
    B --> C["signal(SIGINT, cleanup)<br/>注册 Ctrl-C 统计输出"]
    C --> D["init_socket<br/>创建 ICMP raw socket"]
    D --> E["ping_loop<br/>每秒发送一次"]
    E --> F["prep_packet<br/>构造 ICMP Echo Request"]
    F --> G["send_packet<br/>sendto 发包"]
    G --> H["receive_packet<br/>recvfrom 等回包"]
    H --> I{"收到回包?"}
    I -->|是| J["process_reply<br/>解析 IP/ICMP 并计算 RTT"]
    I -->|超时| K["打印 Request timeout"]
    J --> E
    K --> E

    classDef main fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef packet fill:#fde8d8,stroke:#c98755,color:#4f2e16;
    classDef io fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef risk fill:#f8dede,stroke:#b96b6b,color:#4a1f1f;

    class A,B,C,D,E main;
    class F,J packet;
    class G,H io;
    class K risk;
```

和普通 TCP/UDP 程序不同，这里用的是 `SOCK_RAW`。这意味着程序自己处理 `ICMP` 头部和校验和，而且通常需要 `root` 权限。

## 头文件、常量和全局状态

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <netinet/ip.h>
#include <netinet/ip_icmp.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <errno.h>
#include <signal.h>

#define PKT_SIZE 64
#define TIMEOUT_SEC 5

int sock = -1;
int tx_count = 0;
int rx_count = 0;
unsigned int dest_addr;
```

这些头文件大致对应：

- `<netinet/ip.h>`：`struct ip`，用于解析收到包里的 IP 头
- `<netinet/ip_icmp.h>`：`struct icmp`、`ICMP_ECHO`、`ICMP_ECHOREPLY`
- `<arpa/inet.h>`：`inet_pton`、`inet_ntoa`
- `<sys/socket.h>`：`socket`、`sendto`、`recvfrom`、`setsockopt`
- `<sys/time.h>`：`struct timeval`、`gettimeofday`
- `<signal.h>`：`signal`、`SIGINT`
- `<errno.h>`：`errno`、`EAGAIN`、`EWOULDBLOCK`

`PKT_SIZE` 是发出去的 ICMP 包大小。这里是 64 字节，包含 ICMP 头和 payload。

这几个全局变量是为了让 `cleanup` 信号处理函数能访问统计信息：

- `sock`：raw socket fd
- `tx_count`：发送计数
- `rx_count`：收到回复计数
- `dest_addr`：目标 IPv4 地址

这种写法简单，但全局状态会降低可测试性。更严谨的程序会把状态放进结构体，再通过主循环统一管理退出。

## `in_cksum`：计算 ICMP 校验和

```c
unsigned short in_cksum(unsigned short *addr, int count) {
    unsigned long sum = 0;
    
    while (count > 1) {
        sum += *addr++;
        count -= 2;
    }
    
    if (count > 0)
        sum += *(unsigned char *)addr;
    
    sum = (sum >> 16) + (sum & 0xffff);
    sum += (sum >> 16);
    
    return (~sum);
}
```

这是 `Internet checksum`，很多 IP/ICMP/TCP/UDP 相关代码都会遇到。

先把单位讲清楚：

| 写法 | 在这里怎么理解 |
| --- | --- |
| `bit` | 二进制的一位，只能是 `0` 或 `1` |
| `byte` | 8 个 `bit`，也就是网络协议图里常说的 `octet` |
| `0x42` | 十六进制写法，表示 1 个字节；`0x42` 的二进制是 `01000010` |
| `unsigned char` | 通常用来表示 1 个原始字节 |
| `unsigned short` | 在这类 Unix 网络代码里通常是 16 bit，也就是 2 字节 |
| `unsigned long` | 比 `unsigned short` 更宽，用来暂存累加结果和进位 |

函数签名里这两个参数容易混：

```c
unsigned short in_cksum(unsigned short *addr, int count)
```

- `addr` 是 `unsigned short *`，所以 `*addr` 一次读 2 字节。
- `count` 是剩余字节数，不是剩余 `short` 个数。

所以循环里每读一个 `unsigned short`，`count` 要减 `2`。

算法思路：

1. 把数据按 16-bit word 累加
2. 如果剩 1 个字节，把这个字节也加进去
3. 把高 16 位的进位折叠回低 16 位
4. 对结果按位取反

最关键的一行是：

```c
sum += *addr++;
```

这里有两个动作：

- `*addr`：读取当前 `unsigned short` 指针指向的 16-bit 值
- `addr++`：指针向后移动一个 `unsigned short`，也就是通常移动 2 字节

更准确地说，`*addr++` 等价于 `*(addr++)`，不是 `(*addr)++`。也就是说它会移动指针，不会把包里的那个 16-bit 数字本身加 1。

`count -= 2` 是因为每次消耗 2 个字节。

如果字节数是奇数，最后会剩 1 字节：

```c
sum += *(unsigned char *)addr;
```

这里把 `addr` 强转成 `unsigned char *`，意思是“现在不要按 16-bit 读了，只读最后 1 个字节”。

`sum` 用 `unsigned long`，是因为很多 16-bit 数字加起来会超过 `0xffff`。例如：

```text
0xffff + 0x0001 = 0x10000
```

`0x10000` 已经需要第 17 个 bit 才能表示。`Internet checksum` 不直接丢掉这个进位，而是把高位进位折回低 16 位：

```c
sum = (sum >> 16) + (sum & 0xffff);
```

可以拆成这样读：

| 表达式 | 作用 |
| --- | --- |
| `sum >> 16` | 取出超过低 16 位的进位 |
| `sum & 0xffff` | 只保留低 16 位 |
| 两者相加 | 把进位折回低 16 位 |

如果 `sum = 0x10000`，折叠后就是：

```text
(0x10000 >> 16) + (0x10000 & 0xffff)
= 0x0001 + 0x0000
= 0x0001
```

最后的 `return (~sum);` 返回类型是 `unsigned short`，所以真正返回的是按位取反后的低 16 位。写成 `return (unsigned short)(~sum);` 会更直观。

### 校验和流程图

```mermaid
flowchart TD
    A["输入字节缓冲区"] --> B["按 16-bit word 累加"]
    B --> C{"还剩 1 字节?"}
    C -->|是| D["按 unsigned char 读取最后 1 字节"]
    C -->|否| E["折叠高 16 位进位"]
    D --> E
    E --> F["再次折叠可能产生的新进位"]
    F --> G["按位取反<br/>得到 checksum"]

    classDef step fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef branch fill:#fde8d8,stroke:#c98755,color:#4f2e16;

    class A,B,D,E,F,G step;
    class C branch;
```

这个函数本身没有检查 `addr` 是否为 `NULL`，也不检查 `count` 是否合理。它假设调用者传入的是一段有效的包内存。

### 用一组字节手算一次

假设 `prep_packet` 构造出的 ICMP 头前 8 字节如下，计算前 `icmp_cksum` 字段先置 0：

```text
08 00 00 00 12 34 00 01
```

为了方便理解，下面按“网络协议图里看到的顺序”把每 2 字节看成一个 16-bit word：

| 位置 | 字节 | 16-bit word | 含义 |
| --- | --- | --- | --- |
| `0..1` | `08 00` | `0x0800` | `type = 8`，`code = 0` |
| `2..3` | `00 00` | `0x0000` | `checksum` 暂时为 0 |
| `4..5` | `12 34` | `0x1234` | 示例 `icmp_id` |
| `6..7` | `00 01` | `0x0001` | 示例 `icmp_seq` |

循环里的执行过程可以这样看：

| 循环 | `*addr++` 读到 | `sum` 变化 | `count` 变化 |
| --- | --- | --- | --- |
| 1 | `0x0800` | `0x0000 + 0x0800 = 0x0800` | `8 -> 6` |
| 2 | `0x0000` | `0x0800 + 0x0000 = 0x0800` | `6 -> 4` |
| 3 | `0x1234` | `0x0800 + 0x1234 = 0x1A34` | `4 -> 2` |
| 4 | `0x0001` | `0x1A34 + 0x0001 = 0x1A35` | `2 -> 0` |

本例没有超过 `0xffff`，所以折叠进位后仍然是 `0x1A35`。最后取反：

```text
~0x1A35 & 0xffff = 0xE5CA
```

把 `0xE5CA` 写回 `checksum` 后，再把所有 16-bit word 加起来验证：

```text
0x0800 + 0xE5CA + 0x1234 + 0x0001 = 0xFFFF
```

结果全是 1，就说明这组数据在 checksum 意义上是自洽的。

有两个 C 细节要分清：

- `*addr++` 先读取当前 `unsigned short`，再让 `addr` 移到下一个 `unsigned short`。因为 `addr` 的类型是 `unsigned short *`，所以一次移动通常是 2 字节。
- 上面的表是为了讲清算法，按协议视角写成大端字节序。这个示例代码实际用 `(unsigned short *)` 直接从内存读，读到的数值会受主机字节序影响。

大小端再具体一点：

```text
内存里的两个字节：08 00
按网络协议图理解：0x0800
在小端机器上用 unsigned short 直接读：0x0008
```

这也是为什么你在调试器里看到的 `unsigned short` 数值，可能和协议图里的 16-bit word 对不上。这个教学代码依赖“怎么读、怎么写都在本机内存表示里完成”的效果；生产代码更应该显式处理网络字节序。

## `cleanup`：Ctrl-C 时打印统计信息

```c
void cleanup(int sig) {
    printf("\n--- %s ping statistics ---\n", inet_ntoa(*(struct in_addr *)&dest_addr));
    
    float loss = 0.0;
    if (tx_count > 0)
        loss = 100.0 * (tx_count - rx_count) / tx_count;
    
    printf("%d packets transmitted, %d received, %.1f%% packet loss\n",
           tx_count, rx_count, loss);
    
    if (sock >= 0) 
        close(sock);
    exit(0);
}
```

这个函数会被 `SIGINT` 触发，也就是用户按 `Ctrl-C` 时执行。

`int sig` 是信号处理函数常见参数，表示收到的是哪个信号。这里没有使用它。

```c
inet_ntoa(*(struct in_addr *)&dest_addr)
```

这行把 `dest_addr` 当成 `struct in_addr` 来解释，然后转成文本 IP。这里的 `&dest_addr` 是取地址，`(struct in_addr *)` 是强转成目标结构体指针，前面的 `*` 再解引用成结构体值。

这段代码能工作，但从工程角度有两个隐患：

- `printf` 和 `inet_ntoa` 通常不适合在信号处理函数里调用，因为它们不是 async-signal-safe。
- `inet_ntoa` 返回的是静态缓冲区，多次调用会覆盖结果；这个函数里只用一次，所以问题不明显。

教学代码这样写便于理解；生产代码更常见做法是信号处理函数只设置一个退出标志，主循环看到标志后再打印统计。

## `init_socket`：创建 raw socket 并设置超时

```c
int init_socket() {
    int s = socket(AF_INET, SOCK_RAW, IPPROTO_ICMP);
    if (s < 0) {
        perror("socket");
        fprintf(stderr, "You need to be root to create raw sockets!\n");
        return -1;
    }
    
    struct timeval tv_out;
    tv_out.tv_sec = TIMEOUT_SEC;
    tv_out.tv_usec = 0;
    if (setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, &tv_out, sizeof(tv_out)) < 0) {
        perror("setsockopt SO_RCVTIMEO");
        close(s);
        return -1;
    }
    
    return s;
}
```

核心是这一行：

```c
socket(AF_INET, SOCK_RAW, IPPROTO_ICMP);
```

它创建的是 IPv4 的 `ICMP raw socket`。

- `AF_INET`：IPv4
- `SOCK_RAW`：raw socket，绕过普通 TCP/UDP 抽象，直接处理网络层协议
- `IPPROTO_ICMP`：只关心 ICMP

raw socket 通常需要 `root` 权限，或者在 Linux 上给可执行文件设置类似 `CAP_NET_RAW` 的 capability。

`setsockopt` 设置接收超时：

```c
setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, &tv_out, sizeof(tv_out))
```

这里 `&tv_out` 是把结构体地址传给内核。`sizeof(tv_out)` 告诉内核这块配置结构有多大。

设置成功后，后面的 `recvfrom` 如果 5 秒没有收到数据，就会返回 `-1`，并把 `errno` 设置成 `EAGAIN` 或 `EWOULDBLOCK`。

## `prep_packet`：把字节缓冲区写成 ICMP 包

```c
void prep_packet(char *sendbuf, int seq) {
    memset(sendbuf, 0, PKT_SIZE);
    struct icmp *icmp_pkt = (struct icmp *)sendbuf;
    
    icmp_pkt->icmp_type = ICMP_ECHO;
    icmp_pkt->icmp_code = 0;
    icmp_pkt->icmp_id = getpid() & 0xFFFF;
    icmp_pkt->icmp_seq = seq;
    
    memset(sendbuf + sizeof(struct icmphdr), 0x42, PKT_SIZE - sizeof(struct icmphdr));
    
    icmp_pkt->icmp_cksum = 0;
    icmp_pkt->icmp_cksum = in_cksum((unsigned short *)icmp_pkt, PKT_SIZE);
}
```

这一段是全文件最典型的 C 网络协议写法：先准备一段字节缓冲区，再把它强转成协议头结构体指针。

```c
struct icmp *icmp_pkt = (struct icmp *)sendbuf;
```

意思是：把 `sendbuf` 开头这段内存，当作 `struct icmp` 来写字段。

之后这些字段会直接落到 `sendbuf` 的前几个字节里：

- `icmp_type = ICMP_ECHO`：这是 Echo Request
- `icmp_code = 0`：Echo Request 的 code 通常是 0
- `icmp_id = getpid() & 0xFFFF`：用进程 ID 的低 16 位标记“这是我发的包”
- `icmp_seq = seq`：序号，用于区分第几个请求

`getpid() & 0xFFFF` 这里的 `0xFFFF` 不是“最后一个 `F`”，而是 4 个十六进制位一起组成的掩码。

```text
1 个十六进制位 = 4 个 bit
F = 二进制 1111
FFFF = 4 个 F = 16 个 bit 都是 1
```

所以 `0xFFFF` 写成 32-bit 视角大概是：

```text
0x0000FFFF
0000 0000 0000 0000 1111 1111 1111 1111
```

按位与 `&` 的效果是“掩码里是 `1` 的位置保留，掩码里是 `0` 的位置清零”。例如：

```text
getpid()       0x12345678
mask           0x0000FFFF
& 之后         0x00005678
```

也就是保留低 16 位 `0x5678`，丢掉高位 `0x1234`。这里要这么做，是因为 `icmp_id` 字段只有 16 bit，而 `getpid()` 返回的进程 ID 可能比 16 bit 更宽。

```c
sendbuf + sizeof(struct icmphdr)
```

这里和之前 `buf + i` 一样，是指针偏移。它表示跳过 ICMP 头，从 payload 起始位置开始填充。

`0x42` 是填充 payload 的字节值，也就是 ASCII 字符 `B`。payload 内容本身不重要，主要是让包有固定大小。

计算校验和前先清零：

```c
icmp_pkt->icmp_cksum = 0;
```

因为 `checksum` 字段本身也参与校验和计算。计算时该字段必须先当作 0。

### 构造 ICMP 包的内存布局

```mermaid
flowchart LR
    A["sendbuf<br/>char 数组"] --> B["ICMP 头<br/>type/code/id/seq/checksum"]
    A --> C["payload<br/>填充 0x42"]
    B --> D["in_cksum<br/>覆盖整个 PKT_SIZE"]
    D --> E["icmp_cksum<br/>写回头部字段"]

    classDef buf fill:#fde8d8,stroke:#c98755,color:#4f2e16;
    classDef step fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;

    class A,B,C buf;
    class D,E step;
```

上面的流程图说明“代码怎么写内存”，下面的 `packet-beta` 图说明“这块内存按协议看起来是什么”。注意：`packet-beta` 左侧的 `0-7`、`8-15`、`64-511` 是 bit 下标，不是 byte 数量。

这段程序里：

- `PKT_SIZE = 64`，所以发出去的 ICMP 部分是 64 字节。
- 64 字节等于 512 bit，所以图里最后一个 bit 下标是 `511`。
- ICMP 头占 8 字节，也就是 bit `0-63`。
- payload 占 `64 - 8 = 56` 字节，也就是 bit `64-511`。

所以这里不是一个 `ping/pong` 有 512 字节，而是 ICMP 报文有 512 bit，也就是 64 字节。`sendto` 发送的 `sendbuf` 是 ICMP 部分；因为这里没有设置 `IP_HDRINCL`，IPv4 头通常由内核补上。

### Echo Request：`ping` 发出去的数据

```mermaid
packet-beta
0-7: "Type = 8 Echo Request"
8-15: "Code = 0"
16-31: "Checksum"
32-47: "Identifier = getpid low 16"
48-63: "Sequence = seq"
64-511: "Payload = 56 bytes of 0x42"
```

### Echo Reply：对端回来的 `pong`

```mermaid
packet-beta
0-7: "Type = 0 Echo Reply"
8-15: "Code = 0"
16-31: "Checksum"
32-47: "Identifier = same id"
48-63: "Sequence = same seq"
64-511: "Payload = reflected 56 bytes"
```

收包时 `recvbuf` 不是从 ICMP 头开始，而是先有 IPv4 头，再有 ICMP Echo Reply。普通 IPv4 头通常是 20 字节，所以 `recvfrom` 常见返回大小是：

```text
20 字节 IPv4 头 + 64 字节 ICMP = 84 字节
```

但 IP 头可能带 options，不一定永远是 20 字节。所以下面的 `process_reply` 需要先用 `ip_hl` 算出 IP 头长度，再通过 `recvbuf + hlen` 跳到 ICMP 部分。链路层的 Ethernet 头和 FCS 不在这个 `raw socket` 收到的 `recvbuf` 里。

需要注意：ICMP 的多字节字段按协议应使用网络字节序。这个示例直接赋值 `icmp_id` 和 `icmp_seq`，在同构环境里通常能看到回包，但严格实现会更倾向于用 `htons` / `ntohs` 处理这些 16-bit 字段。

## `send_packet` 和 `receive_packet`：发包和收包

```c
int send_packet(int sock, char *sendbuf, struct sockaddr_in *dest) {
    int bytes = sendto(sock, sendbuf, PKT_SIZE, 0, 
                      (struct sockaddr *)dest, sizeof(*dest));
    if (bytes < 0) {
        perror("sendto failed");
    }
    return bytes;
}
```

`sendto` 的参数大致是：

- `sock`：raw socket fd
- `sendbuf`：要发送的内存起点
- `PKT_SIZE`：要发送的字节数
- `0`：flags，这里不用特殊选项
- `(struct sockaddr *)dest`：目标地址
- `sizeof(*dest)`：目标地址结构大小

`dest` 本来是 `struct sockaddr_in *`，这里强转成 `struct sockaddr *`，是因为 socket API 接受通用地址结构。

```c
int receive_packet(int sock, char *recvbuf, size_t bufsize, struct sockaddr_in *from) {
    socklen_t fromlen = sizeof(*from);
    int bytes = recvfrom(sock, recvbuf, bufsize, 0,
                        (struct sockaddr *)from, &fromlen);
    return bytes;
}
```

`recvfrom` 会把收到的字节写入 `recvbuf`，并把来源地址写到 `from` 指向的结构体里。

这里 `fromlen` 是一个典型的“入参 + 出参”：

- 调用前：告诉内核 `from` 这块缓冲区有多大
- 返回后：内核写回实际地址长度

## `process_reply`：从 IP 包里找到 ICMP 回包

```c
void process_reply(char *recvbuf, int bytes, struct sockaddr_in *from, 
                   int seq, struct timeval *tv_start, struct timeval *tv_end) {
    struct ip *ip_hdr = (struct ip *)recvbuf;
    int hlen = ip_hdr->ip_hl << 2;
    struct icmp *icmp_reply = (struct icmp *)(recvbuf + hlen);
    
    if (icmp_reply->icmp_type == ICMP_ECHOREPLY && 
        icmp_reply->icmp_id == (getpid() & 0xFFFF)) {
        
        rx_count++;
        
        double rtt = (tv_end->tv_sec - tv_start->tv_sec) * 1000.0 +
                   (tv_end->tv_usec - tv_start->tv_usec) / 1000.0;
        
        printf("%d bytes from %s: icmp_seq=%d ttl=%d time=%.3f ms\n",
               bytes - hlen,
               inet_ntoa(from->sin_addr),
               icmp_reply->icmp_seq,
               ip_hdr->ip_ttl,
               rtt);
    }
}
```

收到的 `recvbuf` 不是直接从 ICMP 头开始，而是：

```text
IP header + ICMP header + ICMP payload
```

所以先把开头解释成 `struct ip`：

```c
struct ip *ip_hdr = (struct ip *)recvbuf;
```

然后计算 IP 头长度：

```c
int hlen = ip_hdr->ip_hl << 2;
```

`ip_hl` 的单位是 32-bit word，也就是 4 字节。左移 2 位等价于乘以 4。因此 `hlen` 是 IP 头的字节数。

接着跳过 IP 头，找到 ICMP 头：

```c
struct icmp *icmp_reply = (struct icmp *)(recvbuf + hlen);
```

这里的 `recvbuf + hlen` 是字节级指针偏移：从接收缓冲区开头往后跳过 `hlen` 个字节。

判断是不是自己的回包：

```c
icmp_reply->icmp_type == ICMP_ECHOREPLY
icmp_reply->icmp_id == (getpid() & 0xFFFF)
```

第一句确认这是 Echo Reply。第二句用 `icmp_id` 匹配当前进程，避免把别的程序或别的 ping 的回包算进来。这里的 `(getpid() & 0xFFFF)` 和发送时一样，都是取当前进程 ID 的低 16 位。

### IP 和 ICMP 的解析关系

```mermaid
flowchart LR
    A["recvbuf<br/>收到的原始字节"] --> B["struct ip<br/>从 recvbuf 开始"]
    B --> C["ip_hl << 2<br/>得到 IP 头字节数"]
    C --> D["recvbuf + hlen<br/>跳到 ICMP 头"]
    D --> E["struct icmp<br/>读取 type/id/seq"]
    E --> F{"type 是 Echo Reply<br/>id 是当前进程?"}
    F -->|是| G["rx_count++<br/>计算 RTT 并打印"]
    F -->|否| H["忽略这个 ICMP 包"]

    classDef buf fill:#fde8d8,stroke:#c98755,color:#4f2e16;
    classDef step fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef branch fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;

    class A,B,D,E buf;
    class C,G,H step;
    class F branch;
```

这段代码的风险是：没有检查 `bytes` 是否足够大。恶意或异常包如果长度不足，`struct ip *` 或 `struct icmp *` 的字段读取就可能越界。教学示例能表达思路，但严谨代码应该先检查：

- `bytes >= sizeof(struct ip)`
- `hlen >= sizeof(struct ip)`
- `bytes >= hlen + sizeof(struct icmp)`

RTT 使用 `gettimeofday` 的差值计算：

```c
double rtt = (tv_end->tv_sec - tv_start->tv_sec) * 1000.0 +
             (tv_end->tv_usec - tv_start->tv_usec) / 1000.0;
```

`gettimeofday` 是墙钟时间，可能受系统时间调整影响。更稳的计时通常会用 `clock_gettime(CLOCK_MONOTONIC, ...)`。

## `ping_loop`：每秒发一次，等待回包或超时

```c
int ping_loop(int sock, struct sockaddr_in *dest) {
    char sendbuf[PKT_SIZE];
    char recvbuf[PKT_SIZE + sizeof(struct ip)];
    struct sockaddr_in from;
    struct timeval tv_start, tv_end;
    int bytes;
    
    while (1) {
        prep_packet(sendbuf, tx_count++);
        
        gettimeofday(&tv_start, NULL);
        
        bytes = send_packet(sock, sendbuf, dest);
        if (bytes < 0) {
            continue;
        }
        
        bytes = receive_packet(sock, recvbuf, sizeof(recvbuf), &from);
        
        gettimeofday(&tv_end, NULL);
        
        if (bytes < 0) {
            if (errno == EAGAIN || errno == EWOULDBLOCK) {
                printf("Request timeout for icmp_seq=%d\n", tx_count - 1);
            } else {
                perror("recvfrom error");
            }
        } else {
            process_reply(recvbuf, bytes, &from, tx_count - 1, &tv_start, &tv_end);
        }
        
        sleep(1);
    }
    
    return 0;
}
```

这个循环做的事情很固定：

1. `prep_packet` 准备一个新的 `ICMP Echo Request`
2. `gettimeofday` 记录发送前时间
3. `send_packet` 发出去
4. `receive_packet` 等待回复
5. 再次 `gettimeofday` 记录接收后时间
6. 如果超时，打印 timeout
7. 如果收到包，交给 `process_reply`
8. `sleep(1)` 等一秒再来

### `ping_loop` 时序图

```mermaid
sequenceDiagram
    autonumber
    participant PING as ping_loop
    participant PREP as prep_packet
    participant RAW as raw socket
    participant PROC as process_reply

    loop 每秒一次
        PING->>PREP: prep_packet(sendbuf, tx_count++)
        PING->>PING: gettimeofday(tv_start)
        PING->>RAW: sendto ICMP Echo Request
        RAW-->>PING: bytes 或错误
        PING->>RAW: recvfrom 等 ICMP 包
        RAW-->>PING: bytes 或超时
        PING->>PING: gettimeofday(tv_end)
        alt 收到 Echo Reply
            PING->>PROC: process_reply(recvbuf, bytes, from, seq, times)
        else recvfrom 超时
            PING->>PING: 打印 Request timeout
        end
        PING->>PING: sleep(1)
    end
```

这里有一个小细节：

```c
prep_packet(sendbuf, tx_count++);
```

`tx_count++` 是后置自增：先把旧值传给 `prep_packet` 当 `seq`，然后 `tx_count` 再加 1。

所以后面打印超时用：

```c
tx_count - 1
```

表示刚刚发出去的那个序号。

`recvbuf` 的大小是：

```c
PKT_SIZE + sizeof(struct ip)
```

这假设 IP 头是普通大小。现实中 IP 头可能有 options，`ip_hl` 可能大于最小值，这时固定缓冲可能不够稳。更严谨的程序通常会用更大的接收缓冲区。

## `main`：解析目标、注册信号、启动循环

```c
int main(int argc, char *argv[]) {
    if (argc != 2) {
        fprintf(stderr, "Usage: %s hostname\n", argv[0]);
        return 1;
    }
    
    if (inet_pton(AF_INET, argv[1], &dest_addr) <= 0) {
        fprintf(stderr, "Bad address: %s\n", argv[1]);
        return 1;
    }
    
    signal(SIGINT, cleanup);
    
    sock = init_socket();
    if (sock < 0) {
        return 1;
    }
    
    struct sockaddr_in dest;
    memset(&dest, 0, sizeof(dest));
    dest.sin_family = AF_INET;
    dest.sin_addr.s_addr = dest_addr;
    
    printf("PING %s (%s): %ld data bytes\n", 
           argv[1], 
           inet_ntoa(*(struct in_addr *)&dest_addr), 
           PKT_SIZE - sizeof(struct icmphdr));
    
    return ping_loop(sock, &dest);
}
```

`argc` / `argv` 是 C 命令行入口参数。这里要求刚好传一个目标。

注意：README 写的是：

```bash
./ping google.com
```

但代码实际用的是：

```c
inet_pton(AF_INET, argv[1], &dest_addr)
```

`inet_pton` 只接受类似 `8.8.8.8` 这样的 IPv4 字符串，不会解析 `google.com` 这种域名。所以 README 和实现不一致。若要支持域名，需要加 `getaddrinfo`。

`signal(SIGINT, cleanup)` 注册 `Ctrl-C` 处理函数。用户按 `Ctrl-C` 时，程序会打印统计并退出。

`struct sockaddr_in dest` 是目标地址结构：

- `memset(&dest, 0, sizeof(dest))`：先清零
- `dest.sin_family = AF_INET`：IPv4
- `dest.sin_addr.s_addr = dest_addr`：目标地址

这里没有设置 `dest.sin_port`，因为 ICMP 不是 TCP/UDP，没有端口。

## 最后点评：这段代码好在哪里，危险在哪里

### 优点

- 主线清楚：构造 ICMP 包、发送、接收、解析、统计。
- `in_cksum` 展示了网络协议里常见的 16-bit checksum 算法。
- `prep_packet` 和 `process_reply` 很适合学习“把字节缓冲区强转成协议头结构体”的 C 写法。
- `SO_RCVTIMEO` 让 `recvfrom` 有超时行为，不会永久阻塞。
- `tx_count` / `rx_count` / `cleanup` 展示了 ping 类工具的统计思路。

### 缺点

- README 说支持 `hostname`，但代码只支持数字 IPv4 地址。
- 使用 `raw socket`，运行门槛高，需要 `root` 或 `CAP_NET_RAW`。
- `signal` 处理函数里调用了 `printf`、`inet_ntoa`、`exit`，严格来说不适合生产代码。
- 没有检查收到的包长度是否足够，就直接解析 `struct ip` 和 `struct icmp`。
- `gettimeofday` 不是单调时钟，系统时间调整可能影响 RTT。
- ICMP 多字节字段没有显式使用 `htons` / `ntohs`。

### 可能的漏洞和风险

#### 越界读取风险

`process_reply` 里直接做了：

```c
struct ip *ip_hdr = (struct ip *)recvbuf;
struct icmp *icmp_reply = (struct icmp *)(recvbuf + hlen);
```

如果收到的包太短，或者 `ip_hl` 异常，后续读取字段可能越过 `recvbuf` 实际有效字节范围。真实网络工具需要先用 `bytes` 做长度校验。

#### 信号处理不安全

`cleanup` 作为 `SIGINT` handler，里面做了格式化输出和地址转换。这些函数可能不是 async-signal-safe。更稳的方式是让 handler 设置一个 `volatile sig_atomic_t` 标志，主循环发现标志后再清理和打印。

#### 权限风险

`SOCK_RAW` 需要较高权限。不要随便给不可信程序 `CAP_NET_RAW`，因为它可以构造底层网络包。

#### 协议兼容性风险

`icmp_id` 和 `icmp_seq` 是 16-bit 协议字段。严格实现应注意网络字节序，否则在不同平台或更严格的解析场景里可能不稳。

### 如果要改成更可靠的版本

可以考虑：

- 用 `getaddrinfo` 支持域名和 IPv6。
- 用 `clock_gettime(CLOCK_MONOTONIC, ...)` 计算 RTT。
- 对 `recvfrom` 返回的 `bytes` 做完整长度检查。
- 对 `ip_hl` 做范围检查，确认 `hlen` 合理。
- 对 `icmp_id`、`icmp_seq` 使用 `htons` / `ntohs`。
- 用 `sigaction` 替代 `signal`。
- 让信号处理函数只设置退出标志，不直接 `printf`。
- 使用更大的 `recvbuf`。
- 输出最小、平均、最大 RTT，而不只是丢包率。

## 一句话记忆

> 这个 `ping` 的核心是：把 `sendbuf` 手工写成 `ICMP Echo Request`，用 `raw socket` 发出去，再从 `recvbuf` 里跳过 IP 头找到 `ICMP Echo Reply`，用发送前后的时间差计算 RTT。
