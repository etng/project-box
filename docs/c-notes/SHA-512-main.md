# `SHA-512/main.c` 注解

这个文件想实现一个教学版 `SHA-512`：读入一行文本，把文本按 `SHA-512` 的 1024-bit 分组规则处理，然后打印哈希值。

但要先说结论：这份代码的压缩函数骨架接近 `SHA-512`，可是外层 padding、输入处理、输出控制都有明显问题。它适合学习 `SHA-512` 的 C 写法和位运算，不适合当成正确的标准 `SHA-512` 实现使用。

## 先看整体流程

```mermaid
flowchart TD
    A["main<br/>读入一行文本"] --> B["读入 round"]
    B --> C["sha512<br/>初始化 state"]
    C --> D["按最多 128 字节切块"]
    D --> E["复制 message 到 block"]
    E --> F["尝试 padding"]
    F --> G["sha512_compress<br/>处理 1024-bit block"]
    G --> H{"还有输入字节?"}
    H -->|是| D
    H -->|否| I["打印 state 的前 round 个 64-bit word"]

    classDef input fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef block fill:#fde8d8,stroke:#c98755,color:#4f2e16;
    classDef compress fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef risk fill:#f8dede,stroke:#b96b6b,color:#4a1f1f;

    class A,B input;
    class C,D,E block;
    class G compress;
    class F,I risk;
```

几个单位先立住：

| 名称 | 大小 | 在 `SHA-512` 里对应什么 |
| --- | --- | --- |
| `bit` | 1 个二进制位 | 只能是 `0` 或 `1` |
| `byte` | 8 bit | C 里常用 `uint8_t` 表示 |
| `word` | 64 bit，也就是 8 byte | `SHA-512` 的基本运算单位 |
| `block` | 1024 bit，也就是 128 byte | 每次压缩函数处理一块 |
| digest | 512 bit，也就是 64 byte | 最终哈希，等于 8 个 64-bit word |

所以标准 `SHA-512` 的最终输出是：

```text
8 个 uint64_t = 8 * 64 bit = 512 bit = 64 byte
```

十六进制里 `1` 个字符表示 `4` 个 bit，所以完整 `SHA-512` 十六进制字符串长度是：

```text
512 bit / 4 = 128 个十六进制字符
```

## 头文件和位运算宏

```c
#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <stdlib.h>

#define ROTR(x, n) ((x >> n) | (x << (64 - n)))
#define Ch(x, y, z) ((x & y) ^ ((~x) & z))
#define Maj(x, y, z) ((x & y) ^ (x & z) ^ (y & z))
#define Sigma0(x) (ROTR(x, 28) ^ ROTR(x, 34) ^ ROTR(x, 39))
#define Sigma1(x) (ROTR(x, 14) ^ ROTR(x, 18) ^ ROTR(x, 41))
#define sigma0(x) (ROTR(x, 1) ^ ROTR(x, 8) ^ (x >> 7))
#define sigma1(x) (ROTR(x, 19) ^ ROTR(x, 61) ^ (x >> 6))
```

这些头文件的用途：

- `<stdio.h>`：`printf`、`fgets`、`scanf`
- `<stdint.h>`：`uint8_t`、`uint64_t` 这种固定位宽整数
- `<string.h>`：`strlen`、`memset`、`memcpy`、`strcspn`
- `<stdlib.h>`：这里其实没有用到，可以删

`uint8_t` 和 `uint64_t` 是这份代码里最重要的类型：

| 类型 | 含义 | 为什么这里需要 |
| --- | --- | --- |
| `uint8_t` | 无符号 8-bit 整数 | 表示原始字节 |
| `uint64_t` | 无符号 64-bit 整数 | 表示 `SHA-512` 的 word、状态和常量 |

`SHA-512` 大量使用无符号整数溢出。`uint64_t` 的加法溢出会按 `2^64` 取模，这正好是算法需要的行为。

### `ROTR`：循环右移

```c
#define ROTR(x, n) ((x >> n) | (x << (64 - n)))
```

`ROTR` 是 `rotate right`，意思是循环右移。普通右移会把右边掉出去的 bit 丢掉；循环右移会把掉出去的 bit 从左边塞回来。

用一个 8-bit 玩具例子看更直观，真实代码是 64-bit：

```text
x = 10010011
ROTR8(x, 3)

x >> 3        = 00010010
x << (8 - 3) = 01100000   只看低 8 bit
OR 之后       = 01110010
```

这份代码里的 `ROTR(x, n)` 固定按 64-bit 来写：

```text
右边移出去的 n 位，通过 x << (64 - n) 回到左边
```

这里有两个 C 细节：

- `x >> n` 和 `x << (64 - n)` 依赖 `x` 是 `uint64_t`。如果 `x` 是有符号整数，右移和溢出语义会麻烦很多。
- 宏参数没有完整加括号，写成 `((x) >> (n)) | ((x) << (64 - (n)))` 会更稳。

这份代码调用 `ROTR` 时传入的 `n` 都不是 `0` 或 `64`，所以不会触发“移动 64 位”的未定义行为。但如果以后复用这个宏，就要注意 C 里移位位数不能大于等于类型宽度。

### `Ch` 和 `Maj`

```c
#define Ch(x, y, z) ((x & y) ^ ((~x) & z))
#define Maj(x, y, z) ((x & y) ^ (x & z) ^ (y & z))
```

`Ch` 是 choose，可以按 bit 理解：

```text
如果 x 的某一位是 1，选 y 的那一位
如果 x 的某一位是 0，选 z 的那一位
```

先只看 1 个 bit，不要一次看完整的 64 bit。`&`、`^`、`~` 的规则是：

| 运算 | 名字 | 对 1 个 bit 的意思 |
| --- | --- | --- |
| `a & b` | AND | 两边都是 `1`，结果才是 `1` |
| `a ^ b` | XOR | 两边不同，结果是 `1` |
| `~a` | NOT | `0` 变 `1`，`1` 变 `0` |

所以：

```c
(x & y) ^ ((~x) & z)
```

相当于把 `x` 当成选择器。为什么可以这么看？

| `x` 当前 bit | `x & y` | `~x` 当前 bit | `(~x) & z` | 最终结果 |
| --- | --- | --- | --- | --- |
| `1` | `y` | `0` | `0` | `y ^ 0 = y` |
| `0` | `0` | `1` | `z` | `0 ^ z = z` |

因此 `Ch(x, y, z)` 可以读成：

```c
x ? y : z
```

但这是“每一个 bit 各自执行一次选择”，不是整个整数只选一次。

举一个 4-bit 玩具例子，真实代码是 64-bit：

```text
x = 1010
y = 1100
z = 0011

x & y      = 1010 & 1100 = 1000
~x         = 0101
(~x) & z   = 0101 & 0011 = 0001
Ch         = 1000 ^ 0001 = 1001
```

按“选择器”理解也是一样：

```text
x 第 1 位是 1，选 y 第 1 位：1
x 第 2 位是 0，选 z 第 2 位：0
x 第 3 位是 1，选 y 第 3 位：0
x 第 4 位是 0，选 z 第 4 位：1
结果：1001
```

`Maj` 是 majority，多数表决：

```text
x、y、z 某一位里，只要至少两个是 1，结果就是 1
```

公式是：

```c
(x & y) ^ (x & z) ^ (y & z)
```

继续只看 1 个 bit。三个输入一共有 8 种组合：

| `x` | `y` | `z` | `x & y` | `x & z` | `y & z` | XOR 结果 | 多数结果 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| `0` | `0` | `1` | `0` | `0` | `0` | `0` | `0` |
| `0` | `1` | `0` | `0` | `0` | `0` | `0` | `0` |
| `0` | `1` | `1` | `0` | `0` | `1` | `1` | `1` |
| `1` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| `1` | `0` | `1` | `0` | `1` | `0` | `1` | `1` |
| `1` | `1` | `0` | `1` | `0` | `0` | `1` | `1` |
| `1` | `1` | `1` | `1` | `1` | `1` | `1` | `1` |

你可以把 `(x & y)`、`(x & z)`、`(y & z)` 理解成三张“谁和谁同时为 1”的票。只要三个输入里至少两个是 `1`，三项里就会有至少一项是 `1`，最后结果就是 `1`。

再用 4-bit 玩具例子：

```text
x = 1010
y = 1100
z = 0110

x & y = 1000
x & z = 0010
y & z = 0100
Maj   = 1000 ^ 0010 ^ 0100 = 1110
```

逐位看：

```text
第 1 位：1,1,0 -> 两个 1 -> 1
第 2 位：0,1,1 -> 两个 1 -> 1
第 3 位：1,0,1 -> 两个 1 -> 1
第 4 位：0,0,0 -> 没有 1 -> 0
结果：1110
```

这两类函数不是“加密魔法”，本质是把不同状态 word 的 bit 混在一起，制造扩散效果。

## `k` 和 `H`：SHA-512 的固定常量

```c
uint64_t k[] = 
{
    0x428a2f98d728ae22, 0x7137449123ef65cd, ...
    ...
    0x4cc5d4becb3e42b6, 0x597f299cfc657e2a, 0x5fcb6fab3ad6faec, 0x6c44198c4a475817
};

uint64_t H[] = 
{
    0x6a09e667f3bcc908, 0xbb67ae8584caa73b, 0x3c6ef372fe94f82b, 0xa54ff53a5f1d36f1,
    0x510e527fade682d1, 0x9b05688c2b3e6c1f, 0x1f83d9abfb41bd6b, 0x5be0cd19137e2179
};
```

`k` 是 80 个 round constant，每一轮压缩用一个。`H` 是 8 个初始哈希状态。

注意 `0x428a2f98d728ae22` 这种写法：

```text
0x 开头：十六进制
16 个十六进制字符：16 * 4 bit = 64 bit
```

所以一个 `uint64_t` 正好可以装下一个这样的常量。

这里的工程问题是：`k` 和 `H` 都没有写成 `const`。它们应该是只读常量，更合理的声明是：

```c
static const uint64_t k[80] = { ... };
static const uint64_t H[8] = { ... };
```

`static` 表示只在当前 `.c` 文件内可见，`const` 表示不应该被修改。

## `W[80]`：消息调度数组

```c
uint64_t W[80];
```

`W` 是 `SHA-512` 的 message schedule，也就是把一个 1024-bit block 展开成 80 个 64-bit word。

标准流程是：

```text
原始 block：128 byte = 1024 bit
先拆成 W[0..15]：16 个 64-bit word
再扩展出 W[16..79]：额外 64 个 word
```

这份代码把 `W` 放成全局变量。单线程命令行程序这样能跑，但它不是可重入的，也不是线程安全的。更好的写法是把 `W[80]` 放进 `sha512_compress` 的局部变量里。

## `sha512_compress`：处理一个 1024-bit block

```c
void sha512_compress(uint64_t *state, const uint8_t *block) 
{
    int t;
    uint64_t temp1, temp2, maj, ch;

    for (t = 0; t < 16; t++) 
    {
        W[t] = ((uint64_t)block[t * 8] << 56) | ((uint64_t)block[t * 8 + 1] << 48) |
               ((uint64_t)block[t * 8 + 2] << 40) | ((uint64_t)block[t * 8 + 3] << 32) |
               ((uint64_t)block[t * 8 + 4] << 24) | ((uint64_t)block[t * 8 + 5] << 16) |
               ((uint64_t)block[t * 8 + 6] << 8) | ((uint64_t)block[t * 8 + 7]);
    }
```

`state` 是入参也是出参：

- 调用前：传入当前 8 个 64-bit 哈希状态
- 函数内：用这个 block 更新状态
- 返回后：`state[0..7]` 已经被改写

`block` 是输入，只读，应该指向 128 字节。

`const uint8_t *block` 读法：

```text
const：函数不会改 block 指向的字节
uint8_t：每个元素是 1 字节
*block：这是指针，指向一段字节缓冲区
```

### 把 8 个 byte 拼成 1 个 `uint64_t`

这一段是初学 C 时最容易看晕的地方：

```c
W[t] = ((uint64_t)block[t * 8] << 56) | ((uint64_t)block[t * 8 + 1] << 48) |
       ((uint64_t)block[t * 8 + 2] << 40) | ((uint64_t)block[t * 8 + 3] << 32) |
       ((uint64_t)block[t * 8 + 4] << 24) | ((uint64_t)block[t * 8 + 5] << 16) |
       ((uint64_t)block[t * 8 + 6] << 8) | ((uint64_t)block[t * 8 + 7]);
```

`SHA-512` 把输入 block 按大端序解释。也就是说，一个 64-bit word 的第一个字节是最高 8 位。

假设 `t = 0`，前 8 个字节是：

```text
block[0..7] = 61 62 63 80 00 00 00 00
```

每个字节被放到 64-bit word 的不同位置：

| 字节 | 值 | 左移 | 贡献 |
| --- | --- | --- | --- |
| `block[0]` | `0x61` | `<< 56` | `0x6100000000000000` |
| `block[1]` | `0x62` | `<< 48` | `0x0062000000000000` |
| `block[2]` | `0x63` | `<< 40` | `0x0000630000000000` |
| `block[3]` | `0x80` | `<< 32` | `0x0000008000000000` |
| `block[4]` | `0x00` | `<< 24` | `0x0000000000000000` |
| `block[5]` | `0x00` | `<< 16` | `0x0000000000000000` |
| `block[6]` | `0x00` | `<< 8` | `0x0000000000000000` |
| `block[7]` | `0x00` | `<< 0` | `0x0000000000000000` |

用 `|` 合并后：

```text
W[0] = 0x6162638000000000
```

这里每个 `block[...]` 前面都强转成 `(uint64_t)`，很重要。如果不先转成 64-bit，再左移 `56` 位就可能出错，因为一个普通 `int` 未必能承载这么宽的移位结果。

`block[t * 8 + 3]` 这种写法是数组下标。它等价于：

```c
*(block + t * 8 + 3)
```

也就是从 `block` 指向的起点往后偏移 `t * 8 + 3` 个 `uint8_t`。因为 `uint8_t` 是 1 字节，所以这里就是偏移对应数量的字节。

### 扩展 `W[16..79]`

```c
    for (t = 16; t < 80; t++)
    {
        W[t] = sigma1(W[t - 2]) + W[t - 7] + sigma0(W[t - 15]) + W[t - 16];
    }
```

前 16 个 `W` 直接来自输入 block，后 64 个通过旧的 `W` 推出来。

这个式子可以读成：

```text
新的 W[t] = 对 W[t-2] 做小扰动
          + W[t-7]
          + 对 W[t-15] 做小扰动
          + W[t-16]
```

这里的加法是 `uint64_t` 加法，溢出后自动按 `2^64` 取模。这是 `SHA-512` 需要的行为。

### 8 个工作变量 `a..h`

```c
    uint64_t a = state[0];
    uint64_t b = state[1];
    uint64_t c = state[2];
    uint64_t d = state[3];
    uint64_t e = state[4];
    uint64_t f = state[5];
    uint64_t g = state[6];
    uint64_t h = state[7];
```

这里把 `state[0..7]` 拷贝到局部变量 `a..h`。压缩函数的 80 轮会不断更新 `a..h`，最后再加回 `state`。

```mermaid
flowchart TD
    A["state[0..7]"] --> B["复制到 a,b,c,d,e,f,g,h"]
    B --> C["80 轮混合<br/>每轮使用 k[t] 和 W[t]"]
    C --> D["把 a..h 加回 state[0..7]"]

    classDef state fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef work fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef merge fill:#fde8d8,stroke:#c98755,color:#4f2e16;

    class A state;
    class B,C work;
    class D merge;
```

### 80 轮压缩

```c
    for (t = 0; t < 80; t++) 
    {
        temp1 = h + Sigma1(e) + Ch(e, f, g) + k[t] + W[t];
        temp2 = Sigma0(a) + Maj(a, b, c);
        h = g;
        g = f;
        f = e;
        e = d + temp1;
        d = c;
        c = b;
        b = a;
        a = temp1 + temp2;
    }
```

这一段是标准 `SHA-512` 压缩函数的核心。每一轮做两件事：

1. 根据 `e,f,g,h,k[t],W[t]` 算出 `temp1`
2. 根据 `a,b,c` 算出 `temp2`
3. 让 `a..h` 像流水线一样整体移动，并把新值塞回 `a` 和 `e`

用图看：

```mermaid
flowchart TD
    A["h + Sigma1(e)<br/>+ Ch(e,f,g)<br/>+ k[t] + W[t]"] --> T1["temp1"]
    B["Sigma0(a)<br/>+ Maj(a,b,c)"] --> T2["temp2"]
    T1 --> E["e = d + temp1"]
    T1 --> NA["a = temp1 + temp2"]
    T2 --> NA
    C["旧 g,f,e,d,c,b,a"] --> M["h=g, g=f, f=e,<br/>d=c, c=b, b=a"]

    classDef calc fill:#e8e3f7,stroke:#7b6ca8,color:#332b4e;
    classDef out fill:#dff3ec,stroke:#5b8f7c,color:#1f3f36;
    classDef move fill:#fde8d8,stroke:#c98755,color:#4f2e16;

    class A,B,T1,T2 calc;
    class E,NA out;
    class C,M move;
```

变量名 `maj` 和 `ch` 在这里声明了：

```c
uint64_t temp1, temp2, maj, ch;
```

但实际没有使用 `maj` 和 `ch` 这两个变量，所以编译会有 unused variable 警告。

### 把结果加回状态

```c
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
    state[4] += e;
    state[5] += f;
    state[6] += g;
    state[7] += h;
}
```

这一步叫 feed-forward。压缩函数不是直接用 `a..h` 覆盖原状态，而是加回原状态。因为类型是 `uint64_t`，所以仍然是按 `2^64` 取模的加法。

## `sha512`：外层分块、padding 和打印

```c
void sha512(const char *message, int round) 
{
    uint8_t block[128];
    uint64_t bitlen = strlen(message) * 8;
    uint64_t state[8];
    int i, len, offset;
```

`message` 是 `const char *`：

- `char *`：指向一段字符内存
- `const`：这个函数承诺不修改 `message` 指向的内容

`block[128]` 是一个栈上的 128 字节数组，正好是 `SHA-512` 一个 block。

`bitlen` 是消息长度，单位是 bit：

```c
uint64_t bitlen = strlen(message) * 8;
```

这里有两个限制：

- `strlen` 只适合 C 字符串，遇到 `'\0'` 就停止，所以不能处理任意二进制数据。
- 标准 `SHA-512` 的长度字段是 128 bit，这里只用了 `uint64_t`，所以最多只能表达低 64 位长度。

### 初始化本次计算的状态

```c
    for (i = 0; i < 8; i++) 
    {
        state[i] = H[i];
    }
```

这里把全局初始值 `H[0..7]` 复制到局部 `state[0..7]`。这样每次调用 `sha512` 都从标准初始状态开始，而不是直接改全局 `H`。

### 按 128 字节切块

```c
    len = strlen(message);
    offset = 0;

    while (offset < len) 
    {
        int block_size = (len - offset < 128) ? len - offset : 128; 
        memset(block, 0, 128);
        memcpy(block, message + offset, block_size);
```

`offset` 表示现在处理到消息的第几个字节。

```c
message + offset
```

这是指针偏移：从 `message` 指向的第 0 个字符，往后跳过 `offset` 个 `char`。因为 `char` 是 1 字节，所以这里就是偏移 `offset` 字节。

`memcpy(block, message + offset, block_size)` 的意思是：

```text
从 message + offset 读 block_size 个字节
写入 block 的开头
```

`memset(block, 0, 128)` 先把整个 block 清零，这样 padding 中间的 0 不需要一个个手动写。

`?:` 是 C 的三元表达式：

```c
int block_size = (len - offset < 128) ? len - offset : 128;
```

读法是：

```text
如果剩余字节数小于 128，block_size = 剩余字节数
否则 block_size = 128
```

### 这份代码的 padding

```c
        if (block_size < 128) 
        {
            block[block_size] = 0x80;
            if (block_size < 112) 
            {
                for (i = 0; i < 8; i++)
                {
                    block[112 + i] = (bitlen >> ((7 - i) * 8)) & 0xFF;
                }
            }
        }

        sha512_compress(state, block);
        offset += block_size;
    }
```

`SHA-512` padding 的标准思路是：

```text
原消息
+ 一个 bit 1，也就是字节 0x80
+ 若干 0 bit
+ 128-bit 的原消息长度
```

一个 `SHA-512` block 是 128 字节。最后 16 字节用来存消息 bit 长度。

对于短消息，比如 `"abc"`，标准 padded block 应该大致是：

```mermaid
packet-beta
0-7: "0x61 a"
8-15: "0x62 b"
16-23: "0x63 c"
24-31: "0x80"
32-895: "zero padding"
896-959: "length high 64 bits = 0"
960-1023: "length low 64 bits = 24"
```

`packet-beta` 左侧是 bit 下标，不是 byte 下标。`896-1023` 是最后 128 bit，也就是最后 16 字节。

换成 byte 下标：

| byte 范围 | 标准内容 |
| --- | --- |
| `0..2` | `61 62 63`，也就是 `"abc"` |
| `3` | `80` |
| `4..111` | 全部是 `00` |
| `112..119` | 长度高 64 位，短消息这里全是 `00` |
| `120..127` | 长度低 64 位，`"abc"` 是 24 bit，也就是 `00 00 00 00 00 00 00 18` |

这份代码的问题在这里：

```c
block[112 + i] = (bitlen >> ((7 - i) * 8)) & 0xFF;
```

它把 `bitlen` 写到了 `block[112..119]`，但短消息的低 64 位长度应该写在 `block[120..127]`。

所以对 `"abc"` 来说，标准应该得到：

```text
W[14] = 0x0000000000000000
W[15] = 0x0000000000000018
```

这份代码实际会得到：

```text
W[14] = 0x0000000000000018
W[15] = 0x0000000000000000
```

这会让最终 hash 和标准 `SHA-512` 不一致。

还有几个 padding 边界问题：

- 空字符串 `len = 0` 时，`while (offset < len)` 根本不会执行，所以不会压缩 padding block。
- 如果消息长度刚好是 `128` 的倍数，代码不会追加额外 padding block。
- 如果最后一块长度是 `112..127` 字节，标准需要再开一个新 block 放长度；这份代码没有处理。
- `README.md` 说支持任意长度输入，但实际 `main` 只读最多 1023 个字符的一行。

### 打印 `round` 个状态 word

```c
    printf("values for round %d:\n", round);
    for (i = 0; i < round; i++) 
    {
        printf("H[%d] = %016lx\n", i, state[i]);
    }
    printf("Final hash value:\n");
    for (i = 0; i < round; i++) 
    {
        printf("%016lx", state[i]);
    }
    printf("\n");
}
```

这里的 `round` 名字很误导。它不是 `SHA-512` 的压缩轮数。

压缩函数里真正的轮数固定是：

```c
for (t = 0; t < 80; t++)
```

而这里的 `round` 只是控制打印多少个 `state[i]`。

完整 `SHA-512` digest 需要打印 8 个 `uint64_t`：

```text
state[0] state[1] state[2] state[3]
state[4] state[5] state[6] state[7]
```

所以如果想打印完整 digest，`round` 应该是 `8`。

这段代码还有一个严重越界风险：`state` 只有 8 个元素，但 `main` 允许 `round` 到 `79`。如果输入 `round = 9`，这里就会读 `state[8]`，已经越界。

```text
state 合法下标：0..7
代码允许 i：0..78
```

另外，`printf("%016lx", state[i])` 在 macOS 上会触发格式警告，因为 `uint64_t` 可能是 `unsigned long long`，但 `%lx` 期待 `unsigned long`。更可移植的写法需要 `<inttypes.h>` 和 `PRIx64`。

## `main`：交互式读入

```c
int main() {
    char message[1024];
    int round;

    printf("Enter the text: ");
    fgets(message, sizeof(message), stdin);
    
    message[strcspn(message, "\n")] = '\0'; 

    printf("Enter the round number: ");
    scanf("%d", &round);
```

`message[1024]` 是栈上的字符数组，最多放 1023 个字符加结尾的 `'\0'`。

`fgets(message, sizeof(message), stdin)` 比 `gets` 安全，因为它知道缓冲区大小，不会无边界写入。

`sizeof(message)` 在这里得到整个数组的字节数，也就是 `1024`。注意这只在 `message` 还是当前作用域里的真实数组时成立；如果把数组传给函数，函数参数里通常会退化成指针，那时 `sizeof` 就不是数组长度了。

这一行用于去掉换行：

```c
message[strcspn(message, "\n")] = '\0';
```

`strcspn(message, "\n")` 返回 `message` 中第一个换行符的位置。如果没有换行符，就返回字符串长度。然后把那个位置改成 `'\0'`，等于截断字符串。

```c
    if (round < 0 || round >= 80) 
    {
        printf("Invalid round number. It should be in the range [0, 79].\n");
        return 1; 
    }

    sha512(message, round);

    return 0;
}
```

这里的校验和实际使用不匹配。因为 `round` 只控制打印 `state` 的数量，所以合理范围应该是 `1..8`，或者干脆不让用户输入，直接固定打印 8 个 word。

还有一个 C 输入细节：`scanf("%d", &round)` 应该检查返回值。

```c
if (scanf("%d", &round) != 1) {
    /* 输入不是整数 */
}
```

如果用户输入的不是整数，`round` 可能保持未初始化状态，后面再拿它比较就是未定义行为。

## 实际验证结果

我编译时看到这些警告：

```text
unused variable 'maj'
unused variable 'ch'
format specifies type 'unsigned long' but the argument has type 'uint64_t'
```

用输入 `"abc"`，`round = 8`，程序输出：

```text
3ca8c18f18d8dfd6488c223531371a645dc1d7facfe7fe9e133d7941411283666f483138bcf81aad66136515ab95e86dbf51ee92b5c893c21ea8c6e8b857610a
```

标准 `SHA-512("abc")` 应该是：

```text
ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f
```

两者不一致。

空字符串也不对。程序会直接打印初始 `H`，因为它没有给空字符串生成 padding block；标准 `SHA-512("")` 不是初始 `H`。

## 最后点评：这段代码好在哪里，危险在哪里

### 优点

- `sha512_compress` 的大框架接近标准 `SHA-512`：`W[80]`、`k[80]`、`a..h`、80 轮压缩都有。
- 使用 `uint8_t` 和 `uint64_t`，比普通 `char` / `long` 更适合讲清楚字节和 64-bit word。
- 8 字节拼成 64-bit word 的代码很适合学习大端序、移位和按位或。
- `memset` + `memcpy` 展示了 C 里处理原始字节缓冲区的典型方式。

### 缺点

- padding 实现不符合标准，特别是长度字段写错位置。
- 空字符串、长度刚好 128 字节倍数、最后块长度 `112..127` 字节都处理错。
- `round` 命名误导，它不是压缩轮数，只是输出多少个 `state` word。
- `round` 校验错误，允许读越界。
- `W` 是全局变量，不可重入，也不适合多线程。
- `k` 和 `H` 应该是 `static const`。
- `printf` 的格式化字符串和 `uint64_t` 不完全匹配。
- README 说支持任意长度和 stdin 文件输入，但代码只读一行交互式文本。

### 可能的漏洞和风险

#### 越界读取

`state` 只有 8 个元素，但 `round` 可以是 `9..79`。这会读取 `state` 后面的栈内存，属于未定义行为，也可能泄漏不该打印的数据。

#### 错误哈希导致安全风险

这个程序输出的不是标准 `SHA-512`。如果把它用于密码校验、文件完整性校验、签名流程，结果会和其他工具不兼容，更严重的是可能让调用方误以为自己用了标准密码学原语。

#### 输入处理不适合二进制数据

`fgets` 和 `strlen` 都是 C 字符串模型。它们遇到 `'\0'` 就认为字符串结束，所以不能正确处理任意二进制文件。

#### `scanf` 未检查返回值

如果用户没有输入整数，`round` 可能未初始化，后续判断和数组访问都不可靠。

### 如果要改成更可靠的版本

- 修正 padding：最后 16 字节是 128-bit bit length，短消息的低 64 位应写到 `block[120..127]`。
- 处理空消息、整块消息、最后块长度 `112..127` 的额外 padding block。
- 把 `round` 删除，固定打印 8 个 `state` word；如果保留，范围应限制为 `1..8`。
- 用 `<inttypes.h>` 的 `PRIx64` 打印 `uint64_t`。
- 把 `W` 改成 `sha512_compress` 的局部数组。
- 把 `k` 和 `H` 改成 `static const`。
- 支持流式读取文件，而不是只读一行字符串。
- 增加测试向量：`""`、`"abc"`、长消息、长度边界 `111/112/127/128`。

## 一句话记忆

> 这个文件的核心学习价值是：看懂 `SHA-512` 如何把 128 字节 block 拆成 80 个 64-bit word，再用 80 轮位运算更新 8 个状态；但它的 padding 和输出逻辑有 bug，所以不能当作标准 `SHA-512` 实现。
