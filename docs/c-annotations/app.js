const API_NOTES = {
  printf: ["int printf(const char *format, ...)", "把格式化文本写到标准输出。入参是格式串和可变参数；返回写出的字符数，失败返回负数。Go 里最接近 fmt.Printf。"],
  fprintf: ["int fprintf(FILE *stream, const char *format, ...)", "和 printf 类似，但第一个入参指定输出流，例如 stderr。常用于错误信息。"],
  perror: ["void perror(const char *s)", "读取全局 errno，并把系统错误原因打印到标准错误。入参 s 是前缀；没有显式返回值。"],
  exit: ["void exit(int status)", "立刻结束当前进程并把状态码交给操作系统。通常 0 表示成功，非 0 表示失败。"],
  scanf: ["int scanf(const char *format, ...)", "从标准输入按格式读取，并通过指针参数写回结果。返回成功匹配的字段数量；要注意缓冲区宽度。"],
  fgets: ["char *fgets(char *s, int size, FILE *stream)", "从流中读一行到调用者提供的数组，最多 size-1 字节并补 '\\0'。成功返回 s，失败或 EOF 返回 NULL。"],
  isdigit: ["int isdigit(int c)", "判断字符是否是十进制数字字符。入参通常来自 unsigned char 或 EOF；返回非 0 表示真。"],
  sizeof: ["sizeof expression/type", "C 编译期运算符，返回对象或类型占用的字节数，类型是 size_t。它不是函数。"],
  strlen: ["size_t strlen(const char *s)", "计算 C 字符串到第一个 '\\0' 前的字节数。入参必须是以 NUL 结尾的字符串。"],
  strcmp: ["int strcmp(const char *a, const char *b)", "按字节比较两个 C 字符串。返回 0 表示相等，小于/大于 0 表示字典序。"],
  strncmp: ["int strncmp(const char *a, const char *b, size_t n)", "最多比较 n 个字节，常用于协议前缀。返回规则同 strcmp。"],
  strcpy: ["char *strcpy(char *dst, const char *src)", "把 src 复制到 dst，包含结尾 '\\0'。dst 必须足够大，否则越界。"],
  strncpy: ["char *strncpy(char *dst, const char *src, size_t n)", "最多复制 n 个字节。注意它不总是自动补 '\\0'，所以代码里常手动补。"],
  strchr: ["char *strchr(const char *s, int c)", "在 C 字符串中找字符 c。找到返回指向该位置的指针，找不到返回 NULL。"],
  strcspn: ["size_t strcspn(const char *s, const char *reject)", "返回 s 中第一个属于 reject 集合的字符下标。常用来定位换行符。"],
  strdup: ["char *strdup(const char *s)", "在堆上复制字符串并返回新指针。调用者负责 free；失败返回 NULL。"],
  memset: ["void *memset(void *s, int c, size_t n)", "把一段内存的 n 个字节填成同一个值，常用于把 struct 或 buffer 清零。"],
  memcpy: ["void *memcpy(void *dst, const void *src, size_t n)", "复制 n 个字节，源和目标不能重叠。返回 dst。"],
  memmove: ["void *memmove(void *dst, const void *src, size_t n)", "复制 n 个字节，允许源和目标重叠。返回 dst。"],
  bzero: ["void bzero(void *s, size_t n)", "历史 BSD API，把内存清零。现代 C 更常写 memset(&x, 0, sizeof x)。"],
  bcopy: ["void bcopy(const void *src, void *dst, size_t n)", "历史 BSD API，复制内存；参数顺序和 memcpy 相反。现代代码更常用 memmove/memcpy。"],
  malloc: ["void *malloc(size_t size)", "从堆上申请 size 字节。成功返回 void*，失败返回 NULL；C 需要手动 free。"],
  free: ["void free(void *ptr)", "释放 malloc/strdup 等返回的堆内存。释放后指针值本身不会自动变 NULL。"],
  atoi: ["int atoi(const char *nptr)", "把字符串转 int。失败时也可能返回 0，无法区分错误；严肃代码更推荐 strtol。"],
  strtol: ["long strtol(const char *nptr, char **endptr, int base)", "把字符串转整数，并通过 endptr 写回停止解析的位置。这里用它同时推进 input 指针。"],
  srand: ["void srand(unsigned int seed)", "设置 rand 的随机种子。通常程序启动时调用一次；循环里反复调用会降低随机性。"],
  rand: ["int rand(void)", "返回伪随机整数。用 rand() % n 取范围简单但分布可能有偏差。"],
  time: ["time_t time(time_t *tloc)", "返回当前 Unix 时间秒数。入参可为 NULL；也可传指针让函数写回。"],
  system: ["int system(const char *command)", "让 shell 执行命令。这里用于 clear 终端；安全敏感代码要避免拼接用户输入。"],
  fopen: ["FILE *fopen(const char *path, const char *mode)", "打开文件并返回 FILE*。mode 例如 rb/wb/r；失败返回 NULL。"],
  fread: ["size_t fread(void *ptr, size_t size, size_t nmemb, FILE *stream)", "从文件读 size*nmemb 字节到缓冲区，返回成功读取的元素数。"],
  fwrite: ["size_t fwrite(const void *ptr, size_t size, size_t nmemb, FILE *stream)", "把缓冲区写入文件，返回成功写入的元素数。"],
  fclose: ["int fclose(FILE *stream)", "关闭文件流并刷新缓冲。返回 0 表示成功。"],
  fseek: ["int fseek(FILE *stream, long offset, int whence)", "移动文件读写位置。常和 ftell 配合获取文件大小。"],
  ftell: ["long ftell(FILE *stream)", "返回当前文件位置，失败返回 -1L。"],
  snprintf: ["int snprintf(char *s, size_t n, const char *format, ...)", "有长度上限的格式化写入，比 sprintf 更安全。返回本应写入的字符数。"],
  sscanf: ["int sscanf(const char *str, const char *format, ...)", "从已有字符串里按格式解析，通过指针参数写出字段。返回成功解析数量。"],
  sqlite3_open: ["int sqlite3_open(const char *filename, sqlite3 **ppDb)", "打开 SQLite 数据库。第二个参数是出参，所以传 &db；成功返回 SQLITE_OK。"],
  sqlite3_exec: ["int sqlite3_exec(sqlite3*, const char *sql, callback, void*, char **errmsg)", "直接执行 SQL。errmsg 是出参，失败时 SQLite 分配错误字符串，需要 sqlite3_free。"],
  sqlite3_prepare_v2: ["int sqlite3_prepare_v2(sqlite3*, const char *sql, int nByte, sqlite3_stmt **ppStmt, const char **pzTail)", "把 SQL 编译成 prepared statement。ppStmt 是出参；用完必须 sqlite3_finalize。"],
  sqlite3_bind_text: ["int sqlite3_bind_text(sqlite3_stmt*, int idx, const char *text, int n, destructor)", "给 SQL 里的 ? 参数绑定字符串。idx 从 1 开始；n=-1 表示读到 '\\0'。"],
  sqlite3_bind_int: ["int sqlite3_bind_int(sqlite3_stmt*, int idx, int value)", "给 prepared statement 绑定 int。idx 从 1 开始。"],
  sqlite3_bind_int64: ["int sqlite3_bind_int64(sqlite3_stmt*, int idx, sqlite3_int64 value)", "绑定 64 位整数，适合 Unix 时间戳等较大整数。"],
  sqlite3_step: ["int sqlite3_step(sqlite3_stmt*)", "推进一次 SQL 执行。SELECT 可能返回 SQLITE_ROW；执行完成通常是 SQLITE_DONE。"],
  sqlite3_column_text: ["const unsigned char *sqlite3_column_text(sqlite3_stmt*, int col)", "读取当前行的文本列。col 从 0 开始；指针归 SQLite 管理，finalize 后失效。"],
  sqlite3_column_int: ["int sqlite3_column_int(sqlite3_stmt*, int col)", "读取当前行的整数列。col 从 0 开始。"],
  sqlite3_finalize: ["int sqlite3_finalize(sqlite3_stmt*)", "销毁 prepared statement 并释放资源。每个 prepare 成功后都应调用。"],
  sqlite3_changes: ["int sqlite3_changes(sqlite3*)", "返回最近一次 INSERT/UPDATE/DELETE 实际影响的行数。"],
  sqlite3_close: ["int sqlite3_close(sqlite3*)", "关闭数据库连接。仍有未 finalize 的 statement 时可能失败。"],
  sqlite3_errmsg: ["const char *sqlite3_errmsg(sqlite3*)", "读取 SQLite 连接上的最近错误描述。"],
  sqlite3_free: ["void sqlite3_free(void*)", "释放 SQLite 自己分配的内存，例如 sqlite3_exec 的 errmsg。"],
  QRcode_encodeString: ["QRcode *QRcode_encodeString(const char *string, int version, QRecLevel level, QRencodeMode hint, int casesensitive)", "libqrencode 入口：把字符串编码成 QRcode*。返回值需要 QRcode_free。"],
  QRcode_free: ["void QRcode_free(QRcode *qrcode)", "释放 libqrencode 创建的 QRcode 结构。"],
  png_create_write_struct: ["png_structp png_create_write_struct(...)", "libpng 写文件入口，创建写入上下文。失败返回 NULL。"],
  png_create_info_struct: ["png_infop png_create_info_struct(png_structp)", "创建 PNG 元信息结构，和 png_structp 搭配使用。"],
  png_destroy_write_struct: ["void png_destroy_write_struct(png_structpp, png_infopp)", "销毁 libpng 写入结构。注意传的是指针的地址。"],
  png_init_io: ["void png_init_io(png_structp, FILE*)", "把 libpng 写入器绑定到一个 C FILE* 输出流。"],
  png_set_IHDR: ["void png_set_IHDR(...)", "设置 PNG 宽高、位深、颜色类型、隔行和压缩参数。"],
  png_write_info: ["void png_write_info(png_structp, png_infop)", "写 PNG 文件头和元信息。"],
  png_write_row: ["void png_write_row(png_structp, png_bytep row)", "写入一行像素数据。这里一行是 RGBRGB... 字节序列。"],
  png_write_end: ["void png_write_end(png_structp, png_infop)", "结束 PNG 写入，写尾部块。"],
  setjmp: ["int setjmp(jmp_buf env)", "C 的非局部跳转机制。libpng 出错时会 longjmp 回这里，和 Go panic/recover 有一点像但更底层。"],
  socket: ["int socket(int domain, int type, int protocol)", "创建 socket 文件描述符。返回非负 fd，失败返回 -1 并设置 errno。"],
  setsockopt: ["int setsockopt(int fd, int level, int optname, const void *optval, socklen_t optlen)", "设置 socket 选项，例如 SO_REUSEADDR 或接收超时。"],
  bind: ["int bind(int fd, const struct sockaddr *addr, socklen_t len)", "把 socket 绑定到本地 IP/端口。服务端监听前必须做。"],
  listen: ["int listen(int fd, int backlog)", "把 TCP socket 变成监听 socket。backlog 是等待队列建议长度。"],
  accept: ["int accept(int fd, struct sockaddr *addr, socklen_t *len)", "接受一个 TCP 连接，返回新的客户端 fd。监听 fd 继续保留。"],
  connect: ["int connect(int fd, const struct sockaddr *addr, socklen_t len)", "客户端发起 TCP 连接。成功返回 0，失败返回 -1。"],
  send: ["ssize_t send(int fd, const void *buf, size_t len, int flags)", "向已连接 socket 发送数据。返回实际发送字节数，可能小于 len。"],
  recv: ["ssize_t recv(int fd, void *buf, size_t len, int flags)", "从 socket 接收数据。返回 0 表示对端关闭，负数表示错误。"],
  sendto: ["ssize_t sendto(int fd, const void *buf, size_t len, int flags, const struct sockaddr *dest, socklen_t addrlen)", "UDP 常用发送函数，每次发送都带目标地址。"],
  recvfrom: ["ssize_t recvfrom(int fd, void *buf, size_t len, int flags, struct sockaddr *src, socklen_t *addrlen)", "UDP/raw socket 常用接收函数，可把来源地址写到出参。"],
  read: ["ssize_t read(int fd, void *buf, size_t count)", "从文件描述符读取字节。socket 在 Unix 中也是 fd。返回 0 表示 EOF/关闭。"],
  write: ["ssize_t write(int fd, const void *buf, size_t count)", "向文件描述符写字节。返回实际写入字节数，可能短写。"],
  close: ["int close(int fd)", "关闭文件描述符。关闭后 fd 数字可能被系统复用。"],
  shutdown: ["int shutdown(int fd, int how)", "半关闭 socket 的读端或写端，用于告诉对端某个方向结束。"],
  gethostbyname: ["struct hostent *gethostbyname(const char *name)", "旧式 DNS 解析 API。返回静态结构指针；现代代码推荐 getaddrinfo。"],
  htons: ["uint16_t htons(uint16_t hostshort)", "host to network short，把 16 位端口转成网络字节序。"],
  htonl: ["uint32_t htonl(uint32_t hostlong)", "host to network long，把 32 位整数转成网络字节序。"],
  inet_addr: ["in_addr_t inet_addr(const char *cp)", "把 IPv4 字符串转网络字节序地址。较旧；现代代码更常用 inet_pton。"],
  inet_pton: ["int inet_pton(int af, const char *src, void *dst)", "把文本 IP 转二进制地址，dst 是出参。返回 1 成功，0 表示格式无效。"],
  inet_ntoa: ["char *inet_ntoa(struct in_addr in)", "把 IPv4 地址转字符串。返回静态缓冲区指针，多线程/重复调用要小心。"],
  select: ["int select(int nfds, fd_set *readfds, fd_set *writefds, fd_set *exceptfds, struct timeval *timeout)", "I/O 多路复用：等待多个 fd 中任意一个可读/可写。"],
  FD_ZERO: ["void FD_ZERO(fd_set *set)", "清空 fd 集合，给 select 使用。"],
  FD_SET: ["void FD_SET(int fd, fd_set *set)", "把 fd 加入集合。"],
  FD_ISSET: ["int FD_ISSET(int fd, fd_set *set)", "select 返回后检查某个 fd 是否就绪。"],
  fork: ["pid_t fork(void)", "复制当前进程。父进程得到子进程 pid，子进程得到 0。"],
  signal: ["sighandler_t signal(int signum, sighandler_t handler)", "注册信号处理函数。这里用于 Ctrl-C 或忽略子进程退出信号。"],
  pthread_create: ["int pthread_create(pthread_t *thread, const pthread_attr_t *attr, void *(*start)(void *), void *arg)", "创建 POSIX 线程。thread 是出参；start 的签名固定为 void* -> void*。"],
  pthread_detach: ["int pthread_detach(pthread_t thread)", "让线程结束后自动回收资源，不需要 pthread_join。"],
  pthread_exit: ["void pthread_exit(void *retval)", "结束当前线程。main 线程调用时进程可继续等其他线程。"],
  pthread_mutex_lock: ["int pthread_mutex_lock(pthread_mutex_t *mutex)", "给互斥锁加锁，保护共享变量。"],
  pthread_mutex_unlock: ["int pthread_mutex_unlock(pthread_mutex_t *mutex)", "释放互斥锁。"],
  pthread_mutex_init: ["int pthread_mutex_init(pthread_mutex_t *mutex, const pthread_mutexattr_t *attr)", "初始化互斥锁。"],
  pthread_mutex_destroy: ["int pthread_mutex_destroy(pthread_mutex_t *mutex)", "销毁互斥锁。"],
  opendir: ["DIR *opendir(const char *name)", "打开目录流。成功返回 DIR*，失败返回 NULL。"],
  readdir: ["struct dirent *readdir(DIR *dirp)", "读取目录中的下一个条目。返回 NULL 表示结束或错误。"],
  closedir: ["int closedir(DIR *dirp)", "关闭目录流。"],
  stat: ["int stat(const char *path, struct stat *buf)", "读取文件元信息，buf 是出参。"],
  access: ["int access(const char *pathname, int mode)", "检查当前进程是否能访问某个文件。F_OK 表示是否存在。"],
  gettimeofday: ["int gettimeofday(struct timeval *tv, struct timezone *tz)", "读取当前墙钟时间，tv 是出参。这里用于计算 RTT。"],
  sleep: ["unsigned int sleep(unsigned int seconds)", "让当前线程暂停若干秒。"],
  getpid: ["pid_t getpid(void)", "返回当前进程 id。ping 用它作为 ICMP id，区分自己的回包。"],
};

const C_KEYWORDS = new Set([
  "auto", "break", "case", "const", "continue", "default", "do", "else", "enum", "extern",
  "for", "goto", "if", "register", "return", "sizeof", "static", "struct", "switch", "typedef",
  "union", "volatile", "while"
]);

const C_TYPES = new Set([
  "bool", "char", "double", "FILE", "float", "int", "long", "short", "signed", "size_t", "ssize_t",
  "socklen_t", "time_t", "uint8_t", "uint16_t", "uint32_t", "uint64_t", "unsigned", "void",
  "sqlite3", "sqlite3_stmt", "sqlite3_int64", "QRcode", "png_structp", "png_infop", "png_bytep",
  "png_byte", "DIR", "pthread_t", "pthread_mutex_t", "pid_t"
]);

const FILES = [
  {
    path: "arithmetic-compiler/include/tokenizer.h",
    project: "Arithmetic Compiler",
    tags: ["头文件", "enum", "struct"],
    summary: "定义词法分析阶段的 TokenType 枚举和 Token 结构。它是后续 parser 与 assembly 模块共享的数据契约。",
    blocks: [
      note(1, 13, "头文件保护和 Token 数据模型", "storage", [
        "`#ifndef/#define/#endif` 是 C 头文件保护，避免同一个头文件被重复 include 导致重复定义。",
        "`typedef enum { ... } TokenType;` 给枚举类型起别名，之后可以直接写 `TokenType`，不用写 `enum TokenType`。",
        "`typedef struct { ... } Token;` 类似 Go 的 `type Token struct`；字段 `type` 保存类别，`value` 只在数字 token 上有意义。",
        "`Token *tokenize(const char *input);` 表示返回一段 Token 数组的首地址；`const char *` 表示函数不应修改输入字符串。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/include/parser.h",
    project: "Arithmetic Compiler",
    tags: ["头文件", "出参"],
    summary: "声明解析函数。这个接口用 int 返回成功/失败，用指针参数把计算结果写回给调用者。",
    blocks: [
      note(1, 8, "声明依赖与出参模式", "pointer", [
        "`#include \"tokenizer.h\"` 是项目内头文件引用，因为 `parse` 的参数使用了 `Token`。",
        "`int parse(Token *tokens, int *result)` 里 `result` 是出参，C 常用这种方式返回多个结果；Go 通常会写成 `(int, bool)`。",
        "返回值 `1/0` 充当布尔值；C99 有 `<stdbool.h>`，但这里用传统 int 风格。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/include/assembly.h",
    project: "Arithmetic Compiler",
    tags: ["头文件", "声明"],
    summary: "声明一个把 token 序列转成伪汇编文本的函数。这里只打印，不返回字符串。",
    blocks: [
      note(1, 8, "模块边界", "storage", [
        "头文件只放类型依赖和函数声明，真正实现放在 `src/assembly.c`。",
        "`void generate_assembly(Token *tokens)` 的入参是 token 数组首指针；没有长度参数，靠 `TOKEN_END` 作为哨兵结束。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/src/tokenizer.c",
    project: "Arithmetic Compiler",
    tags: ["词法分析", "指针推进", "malloc"],
    summary: "把输入表达式拆成数字和运算符 token。算法是单次线性扫描，遇到数字时用 strtol 一次吃掉完整整数。",
    blocks: [
      note(1, 4, "依赖：内存、字符分类和本地类型", "storage", [
        "`<stdlib.h>` 提供 `malloc`、`strtol`；`<ctype.h>` 提供 `isdigit`。",
        "本文件只 include 自己需要的声明，不直接知道 parser 或 assembly。"
      ]),
      note(5, 37, "线性扫描 tokenizer", "algorithm", [
        "算法：从左到右扫描字符串，每个字符最多处理一次，时间复杂度 O(n)。",
        "`while (*input)` 是 C 字符串常见写法：指针指向的字符不是 `\\0` 时继续。",
        "`Token *tokens = malloc(256 * sizeof(Token))` 在堆上申请固定容量数组；调用者需要 `free(tokens)`。",
        "`strtol(input, (char**)&input, 10)` 的第二个参数是出参：函数会把停止解析的位置写回。这里把 `const char*` 强转成 `char**`，能跑但不够严谨。",
        "这个 tokenizer 忽略空格和未知字符；也没有检查 256 个 token 容量是否溢出。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/src/parser.c",
    project: "Arithmetic Compiler",
    tags: ["解析", "出参", "算法"],
    summary: "对 token 序列做极简表达式求值。它没有实现常规运算符优先级，而是按出现顺序从左到右计算。",
    blocks: [
      note(1, 2, "只依赖 parser.h", "storage", [
        "通过头文件间接拿到 `Token` 和 `TokenType`。C 没有 Go 的包级导出规则，头文件就是主要的跨文件契约。"
      ]),
      note(3, 42, "左结合单遍解释器", "algorithm", [
        "算法：先读第一个数字作为累加器，然后反复读取「运算符 + 数字」。时间复杂度 O(token 数)。",
        "`int *result` 是出参；`*result = ...` 表示写到调用者传入变量的内存地址。",
        "由于没有语法树和优先级，`2 + 3 * 4` 会算成 `(2 + 3) * 4 = 20`，不是数学常规结果 14。",
        "除法没有检查除以 0；这是示例代码的风险点。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/src/assembly.c",
    project: "Arithmetic Compiler",
    tags: ["伪汇编", "遍历"],
    summary: "把 token 序列打印成 LOAD/ADD/SUB/MUL/DIV 形式的伪汇编，用于展示编译器后端最简形态。",
    blocks: [
      note(1, 3, "输出依赖", "storage", [
        "`<stdio.h>` 提供 `printf`。这里没有生成机器码，只是打印文本指令。"
      ]),
      note(4, 25, "从 token 到指令", "algorithm", [
        "算法和 parser 一样是单遍扫描。第一项数字变成 `LOAD n`，后续运算符变成对应指令。",
        "`tokens[pos].value` 使用 `.`，因为 `tokens[pos]` 是结构体值；如果手上是 `Token *t`，会写 `t->value`。",
        "仍然依赖 `TOKEN_END` 作为数组结束标记。"
      ])
    ]
  },
  {
    path: "arithmetic-compiler/src/main.c",
    project: "Arithmetic Compiler",
    tags: ["入口", "字符串", "free"],
    summary: "串起读取输入、词法分析、解析求值、伪汇编输出和释放内存的完整流程。",
    blocks: [
      note(1, 7, "入口文件依赖", "storage", [
        "`<string.h>` 用于 `strlen`，`<stdlib.h>` 用于 `free`。",
        "三个本地头文件分别暴露 tokenizer、parser、assembly 的函数声明。"
      ]),
      note(8, 29, "CLI 主流程", "pointer", [
        "`char input[256]` 是栈上固定长度字符数组，和 Go 的 slice 不同，容量不能自动增长。",
        "`fgets(input, sizeof(input), stdin)` 避免超过数组容量；随后手动去掉结尾换行。",
        "`Token *tokens = tokenize(input)` 得到堆数组首地址；成功或失败后都要 `free(tokens)`。",
        "`parse(tokens, &result)` 传入 `&result`，让 parser 能写回这个局部变量。"
      ])
    ]
  },
  {
    path: "lexical-analyser/lexer.c",
    project: "Lexical Analyser",
    tags: ["词法分析", "双指针", "字符串"],
    summary: "演示一个更传统的词法分析器：用左右指针截取子串，再分类成关键字、整数、标识符或运算符。",
    blocks: [
      note(1, 9, "标准库和最大输入长度", "storage", [
        "`<stdbool.h>` 让 C 可以使用 `bool/true/false`，接近 Go 的布尔值。",
        "`#define MAX_LENGTH 100` 是预处理宏，编译前文本替换，不是带类型的常量。"
      ]),
      note(14, 40, "字符分类函数", "algorithm", [
        "`isDelimiter` 和 `isOperator` 用一串 `||` 判断字符是否属于集合。",
        "`char* str` 是可修改字符串指针；这些函数实际不改内容，更好的签名会用 `const char *str`。",
        "`str[0]` 等价于 `*(str + 0)`，C 数组下标本质是指针偏移。"
      ]),
      note(44, 75, "关键字表和整数判断", "algorithm", [
        "`const char* keywords[]` 是字符串指针数组；每个元素指向一个字符串字面量。",
        "`sizeof(keywords) / sizeof(keywords[0])` 是 C 里求静态数组元素个数的常见技巧，只在同一作用域的真数组上有效。",
        "`while (isdigit(str[i]))` 从头走到第一个非数字字符；最后检查是否正好到字符串结尾。"
      ]),
      note(79, 88, "堆上截取子串", "pointer", [
        "`malloc((subLength + 1) * sizeof(char))` 额外加 1 是为了放 C 字符串结尾的 `\\0`。",
        "`str + start` 是指针算术，表示从原字符串第 start 个字符开始复制。",
        "这个函数返回堆内存，但调用方没有 `free(subStr)`，所以示例存在内存泄漏。"
      ]),
      note(91, 134, "双指针扫描", "algorithm", [
        "算法：`left/right` 维护当前 token 的半开区间，遇到分隔符就截取并分类，整体 O(n)。",
        "条件 `A && B || C` 依赖 C 运算符优先级，`&&` 高于 `||`；可读性上建议加括号。",
        "每次识别 token 后只移动指针，没有构建 token 数组，而是直接打印结果。"
      ]),
      note(137, 150, "测试样例入口", "storage", [
        "两个 `char lex_input[MAX_LENGTH] = ...` 是栈上字符数组初始化，会把字符串内容复制进数组。",
        "这里不是交互式读取，而是内置两个示例输入。"
      ])
    ]
  },
  {
    path: "SHA-512/main.c",
    project: "SHA-512",
    tags: ["哈希算法", "位运算", "uint64_t"],
    summary: "一个教学版 SHA-512 压缩流程。重点是 64 位无符号整数、位旋转、消息扩展和 80 轮压缩函数。",
    blocks: [
      note(1, 12, "定宽整数和位运算宏", "algorithm", [
        "`<stdint.h>` 提供 `uint64_t/uint8_t` 这类定宽整数，适合密码学代码。",
        "`#define ROTR(x, n)` 是宏，不是函数；参数会被文本替换，所以宏参数最好都加括号。",
        "`>>`、`<<`、`^`、`&`、`~` 分别是右移、左移、异或、按位与、按位取反。SHA-512 大量依赖这些位操作。"
      ]),
      note(14, 46, "轮常量和初始哈希状态", "storage", [
        "`k[80]` 是 SHA-512 标准中的 80 个轮常量，`H[8]` 是 8 个初始状态字。",
        "`0x...` 是十六进制整数字面量；对哈希算法比十进制更直观。",
        "`W[80]` 是消息调度数组，这里放成全局变量；更可重入的写法会放到函数栈上。"
      ]),
      note(47, 96, "压缩函数：消息扩展 + 80 轮混合", "algorithm", [
        "算法：SHA-512 属于 Merkle-Damgard 风格哈希，每个 1024-bit block 经过压缩函数更新 512-bit 状态。",
        "`const uint8_t *block` 表示只读字节指针；函数按大端序把 8 个字节拼成一个 `uint64_t`。",
        "`W[t] = sigma1(...) + ...` 是消息扩展，把 16 个输入字扩展成 80 个字。",
        "8 个工作变量 `a..h` 每轮滚动更新，最后加回 `state[0..7]`。"
      ]),
      note(98, 146, "填充和分块处理", "algorithm", [
        "SHA-512 的真实填充规则是追加 1 bit、若干 0 bit、再追加 128-bit 消息长度。这个示例只写了简化版长度处理，不能当生产实现。",
        "`message + offset` 是指向字符串中间位置的指针，`memcpy` 从那里复制 block。",
        "`block[block_size] = 0x80` 表示追加二进制 `10000000`，也就是 SHA 填充的第一个 1 bit。"
      ]),
      note(149, 169, "交互输入", "pointer", [
        "`fgets` 读入文本后，`message[strcspn(message, \"\\n\")] = '\\0'` 是删除换行的常见写法。",
        "`scanf(\"%d\", &round)` 需要传 `&round`，因为 scanf 要把解析结果写回调用者变量。",
        "这里的 `round` 实际控制打印多少个 H 值，不是控制 SHA 压缩轮数。"
      ])
    ]
  },
  {
    path: "Notes Manager/db.h",
    project: "Notes Manager",
    tags: ["头文件", "SQLite"],
    summary: "声明 Notes Manager 的数据库操作接口。main.c 只依赖这些函数，不直接操作 sqlite3_stmt。",
    blocks: [
      note(1, 14, "数据库模块的公开接口", "storage", [
        "头文件保护避免重复声明；`#include <sqlite3.h>` 暴露 SQLite 类型，不过这个头文件里的公开函数并没有直接使用 sqlite3 类型。",
        "所有函数都通过全局数据库连接工作，所以参数里没有 db 句柄；这更简单，但可测试性和并发性较弱。",
        "`const char *title` 表示函数只读传入字符串，不拥有这块内存。"
      ])
    ]
  },
  {
    path: "Notes Manager/db.c",
    project: "Notes Manager",
    tags: ["SQLite", "prepared statement", "全局变量"],
    summary: "用 SQLite 实现笔记的增删改查。重点是 C 的全局静态变量、prepared statement 生命周期和字符串列读取。",
    blocks: [
      note(1, 6, "文件私有数据库连接", "storage", [
        "`static sqlite3 *db = NULL;` 是文件作用域静态变量，只在 db.c 内可见。",
        "`sqlite3 *` 是指向 SQLite 连接对象的指针；实际结构由库管理，业务代码只保存句柄。"
      ]),
      note(8, 34, "打开数据库并建表", "storage", [
        "`sqlite3_open(\"notes.db\", &db)` 的第二个参数是 `sqlite3 **`，所以要传全局指针变量的地址。",
        "SQL 字符串由多个相邻字符串字面量组成，C 会在编译期自动拼接。",
        "`sqlite3_exec` 适合执行不需要绑定参数、不逐行读取结果的 SQL。"
      ]),
      note(36, 57, "插入：prepare/bind/step/finalize", "storage", [
        "prepared statement 生命周期固定为 prepare -> bind -> step -> finalize。",
        "`?` 占位符从 1 开始编号，这和 Go sql 包类似但不是 0 基。",
        "`SQLITE_STATIC` 告诉 SQLite 传入字符串在执行期间保持有效；这里 title/content 来自 argv，生命周期足够。"
      ]),
      note(59, 106, "查询：逐行读取列", "pointer", [
        "`while (sqlite3_step(stmt) == SQLITE_ROW)` 逐行读取结果集。",
        "`sqlite3_column_text` 返回 SQLite 内部缓冲区指针，`finalize` 后不能再用；如果要长期保存需要自己复制。",
        "`(const char*)` 是类型转换，因为 SQLite API 返回 `const unsigned char*`。"
      ]),
      note(108, 160, "更新和删除：用 changes 判断是否命中", "storage", [
        "`sqlite3_bind_int(stmt, 3, id)` 把 id 绑定到第三个问号。",
        "`sqlite3_changes(db)` 返回最近一次 DML 实际影响行数，用来判断 id 是否存在。",
        "每个分支最终都 `sqlite3_finalize(stmt)`，这是 C 资源管理里很重要的习惯。"
      ])
    ]
  },
  {
    path: "Notes Manager/main.c",
    project: "Notes Manager",
    tags: ["argc/argv", "命令分发", "atoi"],
    summary: "一个命令行 CRUD 入口。它解析 argv，检查参数数量，然后调用 db.c 暴露的数据库函数。",
    blocks: [
      note(1, 15, "帮助文本和本地头文件", "storage", [
        "`#include \"db.h\"` 引入项目内数据库函数声明；尖括号通常用于系统/第三方头文件。",
        "`show_help()` 没有参数和返回值，只负责打印。C 里空参数列表旧写法不严格，现代建议写 `void show_help(void)`。"
      ]),
      note(17, 74, "argc/argv 命令分发", "pointer", [
        "`int main(int argc, char *argv[])` 是 CLI 程序常见入口；`argv[0]` 是程序名，后面是用户参数。",
        "`char *command = argv[1]` 只是保存指针，没有复制字符串。",
        "`strcmp(command, \"add\") == 0` 才表示相等；C 字符串不能用 `==` 比内容。",
        "`atoi(argv[2])` 简单但不报告解析错误，严谨代码会用 `strtol`。"
      ])
    ]
  },
  {
    path: "url-shortener/shortener.c",
    project: "URL Shortener",
    tags: ["SQLite", "随机码", "堆字符串"],
    summary: "把长 URL 映射到随机短码并存入 SQLite。重点是结构体持有资源、指针出参、prepared statement 和调用者释放返回字符串。",
    blocks: [
      note(1, 14, "依赖、宏和资源结构体", "storage", [
        "`#define MAX_URL_LEN 2048` 是编译期宏，给输入缓冲区用。",
        "`typedef struct { sqlite3* db; } Shortener;` 用结构体包装数据库连接，接近 Go 里定义一个带字段的 service struct。",
        "`static const char* chars` 只在本文件可见，指向只读字符串字面量。"
      ]),
      note(16, 21, "生成固定长度短码", "algorithm", [
        "算法：从 62 个字符中随机抽样 6 次，最后写入 `\\0` 变成 C 字符串。",
        "入参 `char *buf` 是调用者提供的输出缓冲区；函数直接写入，没有返回字符串。",
        "`SHORT_CODE_LEN` 为 7 是因为 6 个可见字符还要加 1 个 NUL 结尾。"
      ]),
      note(23, 45, "初始化数据库", "storage", [
        "`sqlite3_open(dbpath, &s->db)` 通过 `&s->db` 写回连接指针。`s->db` 等价于 `(*s).db`。",
        "建表 SQL 使用 `CREATE TABLE IF NOT EXISTS`，重复运行不会报错。",
        "`sqlite3_exec` 的错误字符串由 SQLite 分配，所以失败后要 `sqlite3_free(err)`。"
      ]),
      note(48, 88, "shorten：唯一性检查 + 插入", "storage", [
        "算法：最多尝试 10 次随机短码；每次先 SELECT 检查是否占用，再 INSERT。",
        "`sqlite3_stmt* stmt = NULL` 是 prepared statement 指针，prepare 成功后必须 finalize。",
        "`return strdup(code)` 返回堆上复制出的短码；main 里收到后必须 `free(code)`。",
        "风险：如果 10 次都撞码，代码没有明确失败标记，仍可能尝试插入最后一个 code。"
      ]),
      note(90, 114, "expand 和 cleanup", "pointer", [
        "`expand` 查询短码对应 URL，并用 `strdup` 复制结果，避免 finalize 后指针失效。",
        "`cleanup` 检查 `s->db` 非空再关闭数据库连接。",
        "这种返回 `char*` 的 API 需要约定所有权：谁调用，谁释放。"
      ]),
      note(116, 166, "交互式命令循环", "pointer", [
        "`Shortener s = { 0 };` 把结构体所有字段清零，类似 Go 零值初始化。",
        "`scanf(\"%15s\", cmd)` 限制最多读取 15 个字符，给 `cmd[16]` 留出结尾 `\\0`。",
        "每次 `shorten` 或 `expand` 返回的字符串都在使用后 `free`，这是 C 和 Go 最大的习惯差异之一。"
      ])
    ]
  },
  {
    path: "QR Generator/qr_code.h",
    project: "QR Generator",
    tags: ["头文件", "第三方库", "宏"],
    summary: "集中引入 libqrencode 和 libpng，并声明两个本项目实现的输出函数。",
    blocks: [
      note(1, 17, "第三方类型和项目配置", "storage", [
        "`<qrencode.h>` 提供 `QRcode` 类型和 `QRcode_encodeString`。",
        "`<png.h>` 提供 `png_structp/png_infop/png_bytep` 等 libpng 类型。",
        "`PIXEL_SIZE_PER_MODULE` 和 `BORDER_MARGIN` 是 PNG 输出的像素缩放和白边配置。",
        "两个函数声明让 main.c 可以调用 display.c/png_writer.c 中的实现。"
      ])
    ]
  },
  {
    path: "QR Generator/main.c",
    project: "QR Generator",
    tags: ["argc/argv", "libqrencode", "资源释放"],
    summary: "读取 URL 和可选输出文件名，调用 libqrencode 生成 QR，再选择终端显示或写 PNG。",
    blocks: [
      note(1, 18, "命令行参数", "pointer", [
        "`int argument_count, char* argument_values[]` 就是更易读命名的 `argc/argv`。",
        "`const char* website_url = argument_values[1]` 只是引用 argv 里的字符串，没有复制。",
        "三元表达式 `(argument_count == 3) ? argument_values[2] : NULL` 类似 Go 里 if 分支赋值。"
      ]),
      note(20, 32, "调用 QR 编码库", "algorithm", [
        "QR 码的复杂编码算法由 libqrencode 完成，本项目不手写纠错编码和掩码选择。",
        "`QRcode* generated_qr` 是库分配的结构指针；失败时为 NULL。",
        "`generated_qr->width` 访问结构体指针字段；这和 Go 的 `generatedQR.Width` 类似，但 C 需要显式处理 NULL。"
      ]),
      note(34, 47, "输出分支和释放", "pointer", [
        "如果传了文件名，调用 `create_png_from_qr`；否则调用 `display_qr_in_terminal`。",
        "`QRcode_free(generated_qr)` 是第三方库配套释放函数，不应该用普通 `free` 替代。"
      ])
    ]
  },
  {
    path: "QR Generator/display.c",
    project: "QR Generator",
    tags: ["数组索引", "位标志", "终端输出"],
    summary: "把二维码模块映射成终端半块字符。每两个 QR 行合并成一个终端字符行，减少垂直高度。",
    blocks: [
      note(1, 4, "函数签名", "pointer", [
        "`QRcode* qr_code` 是指向第三方结构的指针，函数只读它的 `width` 和 `data`。",
        "没有返回值，副作用是向标准输出打印。"
      ]),
      note(5, 34, "二维坐标到一维数组", "algorithm", [
        "算法：把二维坐标 `(x, y)` 映射到一维下标 `y * width + x`，这是 C 里存二维网格的常见方式。",
        "`qr_code->data[index] & 1` 取最低位判断模块是否为黑色。",
        "外层循环 `y += 2` 一次处理上、下两行，然后选择全块、上半块、下半块或空格。"
      ])
    ]
  },
  {
    path: "QR Generator/png_writer.c",
    project: "QR Generator",
    tags: ["libpng", "像素缓冲", "setjmp"],
    summary: "把 QR 模块放大成 RGB PNG 图片。核心是按输出像素反推它属于哪个 QR 模块，然后写出黑白像素。",
    blocks: [
      note(1, 13, "尺寸计算和文件打开", "pointer", [
        "`final_image_size` 把 QR 模块数、白边和每模块像素数换算成图片像素宽高。",
        "`fopen(filename, \"wb\")` 用二进制写模式打开文件；失败返回 NULL。",
        "入参 `filename` 是只读字符串指针，函数不拥有它。"
      ]),
      note(15, 37, "libpng 结构和错误跳转", "pointer", [
        "`png_create_write_struct` 与 `png_create_info_struct` 都可能失败，所以要逐步检查并清理。",
        "`png_destroy_write_struct(&png_writer, &png_info)` 传的是指针变量的地址，因为 libpng 会把内部指针清掉。",
        "`setjmp(png_jmpbuf(png_writer))` 是 libpng 的错误处理模式：库内部出错会 longjmp 回这里。"
      ]),
      note(39, 50, "PNG 元信息和行缓冲", "storage", [
        "`png_set_IHDR` 声明图片宽高、8 bit 色深和 RGB 无透明通道。",
        "`malloc(3 * final_image_size * sizeof(png_byte))` 为一行 RGB 像素申请缓冲，每个像素 3 字节。",
        "这里没有检查 malloc 是否返回 NULL，生产代码需要补。"
      ]),
      note(51, 82, "像素映射和收尾", "algorithm", [
        "算法：双层循环遍历输出图片每个像素，通过除法映射到 QR 模块坐标。",
        "白边区域让 `qr_x/qr_y` 落在范围外，因此保持 255 白色。",
        "`pixel_row[x * 3 + 0/1/2]` 分别写 R/G/B；灰度图让三通道同值。",
        "循环结束后写 PNG 结束块、释放行缓冲、销毁 libpng 结构并关闭文件。"
      ])
    ]
  },
  {
    path: "asteroid-game/game.c",
    project: "Asteroid Game",
    tags: ["struct", "指针修改", "游戏循环"],
    summary: "终端版陨石躲避游戏。重点是结构体建模、通过指针修改对象、主循环渲染和简单碰撞检测。",
    blocks: [
      note(1, 24, "结构体建模", "storage", [
        "`Point`、`Asteroid`、`Ship` 是三个值类型结构体，类似 Go struct。",
        "`Asteroid` 和 `Ship` 都嵌入 `Point position`，访问时写 `ship.position.x`。",
        "`WIDTH/HEIGHT` 宏定义了固定游戏区域。"
      ]),
      note(26, 70, "构造和修改函数", "pointer", [
        "`new_asteroid()` 返回结构体值，C 会复制返回值；小结构体这样写很常见。",
        "`move_asteroid(Asteroid *asteroid)` 传指针，是为了修改调用者数组里的对象；`asteroid->position.y++` 等价于 `(*asteroid).position.y++`。",
        "`srand(time(NULL))` 放在 `new_asteroid` 内部不理想；随机种子通常应在程序启动时设置一次。"
      ]),
      note(72, 82, "碰撞检测", "algorithm", [
        "算法：点与点碰撞，只比较 ship 和 asteroid 的 x/y 是否相等，O(1)。",
        "这里按值传入 `Ship` 和 `Asteroid`，函数只读，不需要指针。"
      ]),
      note(84, 179, "游戏循环和数组删除", "algorithm", [
        "主循环每帧清屏、绘制网格、移动陨石、随机生成新陨石、读取输入、检查碰撞。",
        "绘制时对每个格子线性扫描所有陨石，复杂度约 O(WIDTH * HEIGHT * num_asteroids)。",
        "删除落到底部的陨石时，把后面的数组元素整体左移一位，这是顺序数组常见删除方式。",
        "`scanf(\"%c\", &input)` 会读到换行字符，交互体验可能不稳定；终端游戏通常会用非阻塞输入或 ncurses。"
      ])
    ]
  },
  {
    path: "http-server/server.c",
    project: "HTTP Server",
    tags: ["TCP", "HTTP", "文件读取"],
    summary: "最小 HTTP 文件服务器：监听 8080，接受连接，把 index.html 加上 HTTP 响应头发给客户端。",
    blocks: [
      note(1, 8, "网络和文件依赖", "network", [
        "`<arpa/inet.h>` 和 `<netinet/in.h>` 提供 IPv4 地址结构和字节序函数。",
        "`<unistd.h>` 提供 `close`，因为 socket 在 Unix 下也是文件描述符。"
      ]),
      note(10, 28, "发送 HTML 文件", "network", [
        "`FILE *html_file` 是 C 标准库文件流指针，和 socket fd 不是同一类接口。",
        "先 `send` 固定 HTTP 头，再循环 `fread` 文件块并发送。",
        "代码没有处理 `send` 短写或发送失败，教学示例可以，生产服务器需要补。"
      ]),
      note(30, 75, "TCP 监听循环", "network", [
        "`socket -> bind -> listen -> accept` 是 TCP 服务端的固定骨架。",
        "`struct sockaddr_in server_addr` 是 IPv4 地址结构；`htons(PORT)` 把端口转网络字节序。",
        "每次 `accept` 返回一个新的 `client_socket`，发送响应后关闭它；服务端监听 socket 继续循环。"
      ])
    ]
  },
  {
    path: "tcp-server/server.c",
    project: "TCP Server",
    tags: ["TCP", "HTTP 响应", "SO_REUSEADDR"],
    summary: "更短的 TCP/HTTP 示例：返回纯文本 Hello 响应，展示 socket option 和结构体零值初始化。",
    blocks: [
      note(1, 11, "错误处理辅助函数", "network", [
        "`static void die` 限制函数只在本文件可见。",
        "`perror` 打印系统调用失败原因，随后 `exit(1)` 终止进程。"
      ]),
      note(13, 35, "创建、配置并绑定监听 socket", "network", [
        "`setsockopt(... SO_REUSEADDR ...)` 让端口在进程重启后更快复用。",
        "`struct sockaddr_in a = { 0 };` 清零结构体，类似 Go 零值。",
        "`(struct sockaddr*)&a` 是把 IPv4 专用地址结构转成通用 socket 地址指针。"
      ]),
      note(37, 50, "接受连接并发送固定响应", "network", [
        "`const char* msg` 指向静态字符串字面量，不需要释放。",
        "`for (;;)` 是 C 的无限循环写法。",
        "`send(c, msg, strlen(msg), 0)` 发送字符串字节，不自动发送结尾 `\\0`。"
      ])
    ]
  },
  {
    path: "udp-server-client/server.c",
    project: "UDP Server Client",
    tags: ["UDP", "sockaddr_in", "recvfrom"],
    summary: "UDP 服务端示例：绑定本地 127.0.0.1:port，等待一个数据报并打印。",
    blocks: [
      note(1, 8, "UDP 需要的头文件", "network", [
        "`SOCK_DGRAM` 表示 UDP 数据报 socket，不需要 listen/accept。",
        "这个文件没有 include `<unistd.h>`，所以没有关闭 socket；示例能编译取决于平台警告设置。"
      ]),
      note(9, 32, "绑定并接收一个 UDP 包", "network", [
        "`void main` 不是标准 C 推荐写法；更规范是 `int main(int argc, char **argv)`。",
        "`memset(&si_me, '\\0', sizeof(si_me))` 把地址结构清零。",
        "`recvfrom` 会把发送方地址写入 `si_other`，`addr_size` 是入参也是出参。",
        "UDP 是无连接的；一次 `recvfrom` 收到的是一个完整数据报。"
      ])
    ]
  },
  {
    path: "udp-server-client/client.c",
    project: "UDP Server Client",
    tags: ["UDP", "sendto", "字符串缓冲"],
    summary: "UDP 客户端示例：构造目标地址，把固定字符串作为一个数据报发送到本机端口。",
    blocks: [
      note(1, 8, "客户端依赖", "network", [
        "`PF_INET` 和 `AF_INET` 在这里作用近似，都表示 IPv4；现代代码通常统一用 `AF_INET`。",
        "`inet_addr(\"127.0.0.1\")` 把 IPv4 文本转成网络字节序整数。"
      ]),
      note(9, 31, "发送 UDP 数据报", "network", [
        "`char buffer[1024]` 是固定数组；`strcpy` 把字符串拷进去。",
        "`sendto(sockfd, buffer, 1024, ...)` 发送了整个 1024 字节缓冲区，而不是字符串实际长度；教学上更清晰的写法是 `strlen(buffer)`。",
        "UDP 不保证送达、顺序或去重。"
      ])
    ]
  },
  {
    path: "chat-system/server.c",
    project: "Chat System",
    tags: ["select", "多客户端", "TCP"],
    summary: "单线程多客户端聊天室服务端。用 select 等待监听 socket 和所有客户端 socket 中任意一个可读。",
    blocks: [
      note(1, 11, "常量和网络依赖", "network", [
        "`MAX_CLIENTS` 控制数组容量，所有客户端 fd 存在 `int client_sockets[MAX_CLIENTS]`。",
        "`fd_set` 和 `select` 的声明通常来自系统头文件。"
      ]),
      note(13, 42, "创建监听 socket", "network", [
        "`client_sockets` 用 0 表示空槽；真实 socket fd 通常是正数。",
        "`setsockopt` 设置 `SO_REUSEADDR`，便于开发时重启服务端。",
        "`listen(server_fd, 3)` 开始监听 TCP 连接。"
      ]),
      note(44, 96, "select 事件循环和广播", "algorithm", [
        "算法：每轮重建 fd 集合，调用 `select` 阻塞等待，有连接就 accept，有客户端消息就 read。",
        "`max_sd + 1` 是 select 的第一个参数，必须大于集合中的最大 fd。",
        "`buffer[valread] = '\\0'` 把收到的字节当 C 字符串打印/转发；如果 valread == BUFFER_SIZE 会越界，这是风险点。",
        "广播时跳过发送者 `j != i`，把消息发给其他在线客户端。"
      ])
    ]
  },
  {
    path: "chat-system/client.c",
    project: "Chat System",
    tags: ["pthread", "TCP client", "并发读写"],
    summary: "聊天室客户端用一个线程专门接收消息，主线程读取 stdin 并发送消息。",
    blocks: [
      note(1, 11, "线程和 socket 依赖", "network", [
        "`<pthread.h>` 提供 POSIX 线程 API；编译时通常需要链接 `-pthread`。",
        "客户端硬编码连接 `127.0.0.1:8888`。"
      ]),
      note(13, 23, "接收线程函数", "pointer", [
        "`void *receive_messages(void *socket_desc)` 是 pthread 要求的函数签名。",
        "`int sock = *(int*)socket_desc` 先把 `void*` 转回 `int*`，再解引用取 socket fd。",
        "`read` 返回 <=0 表示断开或错误，线程退出。"
      ]),
      note(25, 62, "连接并并发发送", "network", [
        "`inet_pton` 把 IP 字符串写入 `serv_addr.sin_addr`。",
        "`pthread_create(&thread_id, NULL, receive_messages, (void*)&sock)` 传入线程 id 出参和参数指针。",
        "主线程无限 `fgets` 用户输入并 `send`；代码没有处理服务端断开后的退出。"
      ])
    ]
  },
  {
    path: "port-scanner/scanner.c",
    project: "Port Scanner",
    tags: ["TCP 代理", "fork", "双向转发"],
    summary: "这个文件名叫 scanner，但代码实际是 TCP 端口转发器：监听本地端口，接受客户端连接，再把两边 socket 的字节互相搬运。",
    review: {
      title: "整体点评：这是教学版 TCP 转发器，不是安全的生产代理",
      lead: "这份代码很适合学习 socket、fork、fd、短写和信号回收，但默认暴露在所有网卡上，且没有超时、限流、认证和完整错误处理。阅读时要把它当成系统编程示例，而不是可直接上线的工具。",
      sections: [
        {
          title: "优点",
          points: [
            "主路径短：`listen -> accept -> fork -> connect -> com`，容易看清一个 TCP 转发器的骨架。",
            "`com` 正确意识到了 `write` 可能短写，用 `i += j` 推进 offset，这一点比很多初学示例更严谨。",
            "用 `fork` 分离上下行，避免自己写 select/poll/epoll，适合先理解双向流量搬运。"
          ]
        },
        {
          title: "缺点",
          points: [
            "每个连接至少两个子进程，连接多时进程数会快速膨胀。",
            "没有超时。任意一边长时间不读或不写，相关子进程就可能一直阻塞。",
            "只支持旧式 IPv4/DNS API：`gethostbyname`、`bzero`、`bcopy` 都是老代码风格。",
            "没有 `SO_REUSEADDR`，开发时重启程序可能遇到端口暂时不能立即复用。"
          ]
        },
        {
          title: "关于 write 阻塞",
          points: [
            "这里的 socket 默认是 blocking。若 `dst` 的内核发送缓冲区满了，`write(dst, ...)` 通常会阻塞，直到缓冲区有空间、连接出错、对端关闭，或被信号打断。",
            "`write` 返回正数时，返回值就是实际写入内核缓冲区的字节数，可能小于请求长度，所以代码用 `i += j` 继续写剩余部分。",
            "如果对端已经关闭，`write` 可能触发 `SIGPIPE`，默认行为可能直接终止进程；如果信号被忽略，通常会返回 `-1` 并设置 `errno = EPIPE`。这份代码没有专门处理 `SIGPIPE`。"
          ]
        },
        {
          title: "安全和可用性风险",
          points: [
            "`INADDR_ANY` 会监听所有网卡。若机器在不可信网络里，这可能变成开放转发入口。",
            "没有认证、白名单或访问控制，任何能连上监听端口的人都能借它访问配置的目标服务。",
            "慢客户端、慢目标服务或大量连接都可能拖住进程资源，形成简单 DoS。",
            "参数解析用 `atoi`，错误输入处理粗糙；日志也不足，排查线上问题会比较困难。"
          ]
        },
        {
          title: "读者需要记住",
          points: [
            "核心不是算法复杂度，而是 fd 生命周期、阻塞 I/O、短写和 fork 后父子进程分别持有哪些 fd。",
            "看 C 网络代码时，要把每个系统调用的返回值当作下一步控制流的一部分：`read` 的 `0/-1/>0`，`write` 的 `-1/短写/完整写`，`fork` 的 `-1/0/>0`。",
            "如果要做更可靠版本，下一步应考虑 `poll/epoll` 或非阻塞 socket、超时、`SIGPIPE` 处理、连接数限制、`getaddrinfo`、只绑定 `127.0.0.1` 或加访问控制。"
          ]
        }
      ]
    },
    blocks: [
      note(1, 10, "依赖和 DIE 宏：这里已经暴露了程序形态", "network", [
        "读法：这些头文件对应的是 Unix/POSIX 网络编程：socket、IPv4 地址、DNS 解析、信号处理和进程退出。",
        "`<netdb.h>` 提供 `struct hostent` 和 `gethostbyname`；`<signal.h>` 提供 `signal`、`SIGCHLD`、`SIG_IGN`，也就是后面处理子进程退出的东西。",
        "`DIE(msg)` 是宏，不是函数。展开后会执行 `perror(msg); exit(1);`，所以调用处看起来像函数，实际是预处理文本替换。",
        "注意：代码里用了 `read/write/close/fork`，严格说应 include `<unistd.h>`；很多老代码靠系统头间接声明，现代编译设置下不推荐。"
      ], { hideApis: true }),
      note(12, 43, "com：从一个 fd 读，完整写到另一个 fd", "network", [
        "关键：`src` 和 `dst` 都是文件描述符。这里通常是两个 TCP socket；Unix 下 socket 也可以用 `read/write` 操作。",
        "`r = read(src, buf, 4096)` 的返回值 `r` 是实际读到的字节数：`>0` 有数据，`0` 表示对端关闭，`-1` 表示错误。",
        "`write(dst, buf + i, r - i)` 不保证一次写完。返回值 `j` 是这次实际写出的字节数，所以 `i += j` 表示跳过已经写成功的部分，下次从新的 offset 继续。",
        "`buf + i` 是指针偏移，等价于“从 buf 第 i 个字节开始”。这和 Go 里 `buf[i:]` 的意图接近，但 C 只得到裸指针，不携带长度信息。",
        "读到 EOF 后，`shutdown(src, SHUT_RD)` 关闭源 socket 的读方向，`shutdown(dst, SHUT_WR)` 告诉目标 socket 写方向结束；最后两个进程 fd 都 close 并退出。"
      ], { hideApis: true }),
      note(45, 72, "open_forwarding_socket：把目标 host:port 变成已连接 socket", "network", [
        "`forward_name` 是目标主机名字符串，`forward_port` 是目标端口；函数返回已经 `connect` 成功的 socket fd。",
        "`gethostbyname(forward_name)` 返回 `struct hostent *`，里面有解析出的 IP 地址字节和长度。这个 API 比较旧，现代 C 网络代码更常用 `getaddrinfo`。",
        "`bzero(&forward_address, sizeof(forward_address))` 把 `struct sockaddr_in` 清零，避免未初始化字段带进系统调用。",
        "`bcopy(forward->h_addr, &forward_address.sin_addr.s_addr, forward->h_length)` 把 DNS 结果复制到 IPv4 地址字段。这里的强转 `(char *)` 是老式 C API 常见写法。",
        "`htons(forward_port)` 把端口从本机字节序转成网络字节序；socket 地址结构里的端口必须用网络字节序。"
      ], { hideApis: true }),
      note(74, 90, "forward_traffic：为什么要 fork 一次", "network", [
        "这段负责一个客户端连接内部的双向转发：客户端到目标、目标到客户端。",
        "`fork()` 返回两次：子进程里返回 0，父进程里返回子进程 pid，失败返回 -1。",
        "子进程执行 `com(forward_socket, client_socket)`，把目标服务返回的数据写回客户端；父进程执行 `com(client_socket, forward_socket)`，把客户端请求写给目标服务。",
        "两个方向都可能阻塞在 read 上，所以拆成两个进程最省事；代价是每个连接会消耗多个进程。"
      ], { hideApis: true }),
      note(93, 117, "open_listening_port：创建本地监听 socket", "network", [
        "`socket(AF_INET, SOCK_STREAM, 0)` 创建 IPv4 TCP socket；返回值 `server_socket` 只是 fd，尚未进入监听状态。",
        "`server_address.sin_addr.s_addr = INADDR_ANY` 表示监听本机所有网卡地址，不只限于 127.0.0.1。",
        "`bind` 把 fd 和本地端口绑定；`listen(server_socket, 40)` 把它切到监听状态，40 是等待连接队列的 backlog。",
        "函数返回的是监听 fd。后面 `accept` 会基于这个 fd 生成每个客户端自己的连接 fd。"
      ], { hideApis: true }),
      note(120, 142, "accept_connection：每个客户端连接再 fork 一个处理进程", "network", [
        "`accept(server_socket, NULL, NULL)` 阻塞等待新客户端；这里不关心客户端地址，所以后两个参数传 NULL。",
        "外层 `fork()` 让主进程继续回到 accept 循环；子进程专门处理这个客户端连接。",
        "子进程调用 `forward_traffic`，里面还会再 fork 一次做双向搬运。",
        "父进程马上 `close(client_socket)` 是正确的：连接 fd 已经被子进程继承，父进程不再需要持有这份引用。"
      ], { hideApis: true }),
      note(145, 171, "parse_arguments：用指针把三个解析结果写回 main", "pointer", [
        "`argc/argv` 是 C 命令行入口参数：`argv[1]` 是监听端口，`argv[2]` 是目标主机，`argv[3]` 可选目标端口。",
        "`int *server_port` 和 `int *forward_port` 是 out 参数；`*server_port = ...` 会改 main 里的局部变量。",
        "`char **forward_name` 是“指向 char* 的指针”。因为函数要把 `argv[2]` 这个字符串指针写回给 main 的 `char *forward_name`。",
        "`atoi` 简单地把字符串转 int；它无法区分“输入不是数字”和“结果正好是 0”，所以这里只靠 `< 1` 做粗略校验。",
        "未传 `forward_port` 时，代码把目标端口设成监听端口：`*forward_port = *server_port`。"
      ], { hideApis: true }),
      note(174, 187, "main：设置信号处理，然后永久接受连接", "network", [
        "`parse_arguments(argc, argv, &server_port, &forward_name, &forward_port)` 这一行能看出哪些变量要被写回：传 `&` 的就是出参。",
        "`signal(SIGCHLD, SIG_IGN)` 的意思是忽略子进程退出信号。子进程结束后内核会自动回收，避免留下僵尸进程。",
        "`sighandler_t` 是 `signal` 的返回类型，表示“信号处理函数指针”这一类东西；处理函数通常形如 `void handler(int sig)`。`SIG_IGN` 是系统提供的特殊 handler，含义是忽略该信号。",
        "`while (1)` 是 C 的无限循环。每轮只做一件事：接受一个客户端，并把它交给子进程转发。"
      ], { hideApis: true })
    ]
  },
  {
    path: "ping/ping.c",
    project: "Ping",
    tags: ["ICMP", "raw socket", "checksum"],
    summary: "自定义 ping：构造 ICMP Echo Request，通过 raw socket 发送，接收 Echo Reply 并计算 RTT。",
    blocks: [
      note(1, 19, "协议头和全局状态", "network", [
        "`<netinet/ip.h>` 和 `<netinet/ip_icmp.h>` 提供 IP/ICMP 头结构定义。",
        "`sock/tx_count/rx_count/dest_addr` 是全局变量，信号处理函数也能访问。",
        "raw socket 通常需要 root 权限或特定 capability。"
      ]),
      note(21, 36, "ICMP 校验和", "algorithm", [
        "算法：Internet checksum，一补和。按 16 位累加所有字，折叠进位，最后按位取反。",
        "`unsigned short *addr` 把字节缓冲解释成 16 位数组；这类类型转换在网络协议 C 代码里很常见。",
        "如果剩 1 个字节，按 unsigned char 追加到 sum。"
      ]),
      note(38, 71, "清理和 socket 初始化", "network", [
        "`cleanup` 是 SIGINT 处理函数，打印统计后关闭 socket 并退出。",
        "`socket(AF_INET, SOCK_RAW, IPPROTO_ICMP)` 创建 ICMP raw socket。",
        "`setsockopt(... SO_RCVTIMEO ...)` 设置接收超时，让 recvfrom 不会永久阻塞。"
      ]),
      note(73, 125, "构造、发送、接收和解析 ICMP", "network", [
        "`struct icmp *icmp_pkt = (struct icmp *)sendbuf` 把字节数组强制解释成 ICMP 头结构。",
        "`getpid() & 0xFFFF` 让 ICMP id 落在 16 位范围内，用于匹配自己的回包。",
        "收到数据后先解析 IP 头，`ip_hdr->ip_hl << 2` 把 IP header length 从 32-bit word 数换成字节数。",
        "RTT 用发送前后两个 `timeval` 相减得到毫秒。"
      ]),
      note(127, 192, "主 ping 循环和参数解析", "algorithm", [
        "主循环每秒发送一个包，等待回应或超时，然后打印结果。",
        "`inet_pton` 只接受文本 IPv4 地址；这个示例没有做域名解析。",
        "`signal(SIGINT, cleanup)` 让 Ctrl-C 触发统计输出。"
      ])
    ]
  },
  {
    path: "tic-tac-toe/include/client.h",
    project: "Tic Tac Toe",
    tags: ["头文件", "socket client"],
    summary: "井字棋客户端的公开函数声明，封装消息读写、连接服务器、绘制棋盘和处理回合。",
    blocks: [
      note(1, 21, "客户端模块接口", "network", [
        "这个头文件 include 了 socket、DNS 和字符串相关头文件，保证 client.c 可以使用对应类型。",
        "`char board[][3]` 表示二维数组参数，第二维大小必须写明；函数内可用 `board[row][col]`。",
        "`connect_to_server(char *hostname, int portno)` 返回连接后的 socket fd。"
      ])
    ]
  },
  {
    path: "tic-tac-toe/include/server.h",
    project: "Tic Tac Toe",
    tags: ["头文件", "pthread", "extern"],
    summary: "井字棋服务端接口。除了函数声明，还用 extern 暴露跨文件共享的全局变量声明。",
    blocks: [
      note(1, 31, "服务端共享声明", "network", [
        "`extern int player_count;` 是声明，不分配存储；真正定义在 server.c。",
        "`extern pthread_mutex_t mutexcount;` 让别的文件能引用同一个互斥锁。",
        "多个函数接收 `int *cli_sockfd`，表示两个客户端 socket fd 的数组首地址。"
      ])
    ]
  },
  {
    path: "tic-tac-toe/src/client.c",
    project: "Tic Tac Toe",
    tags: ["TCP client", "协议消息", "二维数组"],
    summary: "井字棋客户端：连接服务端，接收三字母协议消息，按指令发送落子或更新本地棋盘。",
    blocks: [
      note(1, 35, "读写固定长度消息和错误处理", "network", [
        "`recv_msg` 先 `memset(msg, 0, 4)`，再读 3 字节协议码，留一个字节放 `\\0`。",
        "`recv_int`/`write_server_int` 直接传输本机 int 字节表示；跨不同端序机器时不安全，严谨协议要用网络字节序。",
        "`error` 打印错误后 `exit(0)`，这里把异常连接视为游戏结束。"
      ]),
      note(37, 63, "连接服务器", "network", [
        "`gethostbyname(hostname)` 做域名解析，`server->h_addr` 是解析出的地址。",
        "注意第 56 行 `memmove(server->h_addr, &serv_addr.sin_addr.s_addr, server->h_length)` 的参数顺序看起来反了；通常应该把 `server->h_addr` 拷到 `serv_addr`。",
        "`connect` 成功后返回 socket fd 给后续读写函数。"
      ]),
      note(65, 97, "棋盘显示、输入和更新", "algorithm", [
        "`char board[][3]` 是 3 列二维数组参数；`board[move/3][move%3]` 把 0-8 映射到行列。",
        "`buffer[0] - '0'` 利用字符编码把数字字符转成整数。",
        "客户端只维护展示状态，合法性和胜负由服务端决定。"
      ]),
      note(99, 165, "三字母协议状态机", "algorithm", [
        "算法：客户端主循环读取服务端三字母消息码，根据 `TRN/INV/CNT/UPD/WAT/WIN/LSE/DRW` 做不同动作。",
        "`strcmp(msg, \"SRT\")` 返回 0 表示相等，所以 `while (strcmp(msg, \"SRT\"))` 表示没收到开始就继续等。",
        "这种字符串协议简单可读，但没有消息长度和版本，扩展时容易出边界问题。"
      ])
    ]
  },
  {
    path: "tic-tac-toe/src/server.c",
    project: "Tic Tac Toe",
    tags: ["pthread", "游戏状态", "TCP server"],
    summary: "井字棋服务端：每凑齐两个客户端就创建一个线程运行一局游戏，并用简单协议同步棋盘。",
    blocks: [
      note(1, 29, "全局计数和写消息辅助", "network", [
        "`player_count` 是所有线程共享的全局变量，必须用互斥锁保护。",
        "`write_clients_msg` 和 `write_clients_int` 接收客户端 fd 数组首指针，分别给两个玩家写同样的数据。",
        "这里没有处理 `write` 短写，教学协议消息很短所以问题不明显。"
      ]),
      note(31, 97, "监听并收集两名玩家", "network", [
        "`setup_listener` 只创建并 bind，没有 listen；`get_clients` 每次循环里调用 listen。",
        "`accept` 返回一个客户端 socket，然后立即写入玩家编号 0 或 1。",
        "`pthread_mutex_lock/unlock` 包住 player_count 修改，避免多个线程同时写。"
      ]),
      note(99, 138, "回合请求、落子和广播更新", "algorithm", [
        "`get_player_move` 先发 `TRN`，再阻塞读取玩家返回的整数。",
        "`check_move` 允许 move 9 作为查询人数的特殊命令；否则检查目标格是否为空。",
        "`send_update` 先发 `UPD`，再发 player_id 和 move，客户端按同样顺序读取。"
      ]),
      note(140, 162, "胜负判断", "algorithm", [
        "算法：只检查最后落子所在行、列和可能的两条对角线，比每次扫全盘更省。",
        "`last_move/3` 得到行，`last_move%3` 得到列。",
        "`!(last_move % 2)` 利用 0、2、4、6、8 才可能在对角线上的性质。"
      ]),
      note(164, 244, "单局游戏线程", "algorithm", [
        "`void *run_game(void *thread_data)` 是 pthread 线程函数签名；内部把 `void*` 转回 `int*`。",
        "主循环维护 `player_turn`、`turn_count` 和 `game_over`，这就是一个小型状态机。",
        "局结束后关闭两个 socket、减少玩家计数、释放 `cli_sockfd`，最后 `pthread_exit(NULL)`。",
        "风险：player_count 连续减两次的日志没有换行；如果中途只连上一人或异常路径更多，计数维护容易出错。"
      ]),
      note(246, 275, "主线程匹配玩家并创建游戏线程", "network", [
        "`malloc(2*sizeof(int))` 为两个客户端 fd 分配数组，传给游戏线程后由线程释放。",
        "`pthread_create(&thread, NULL, run_game, (void *)cli_sockfd)` 创建一局游戏线程。",
        "代码没有 `pthread_detach` 或 `pthread_join`，长时间运行可能积累线程资源。"
      ])
    ]
  },
  {
    path: "ftp/include/ftp.h",
    project: "FTP",
    tags: ["头文件", "协议常量", "文件 IO"],
    summary: "集中定义简化 FTP 的命令、响应码、缓冲区大小和跨文件函数声明。",
    blocks: [
      note(1, 36, "协议公共头文件", "network", [
        "`#define _GNU_SOURCE` 启用 glibc 的 GNU 扩展特性，通常应在 include 系统头之前定义。",
        "`CMD_LIST/CMD_GET/CMD_PUT/CMD_QUIT` 是简化协议命令，类似真实 FTP 的 LIST/RETR/STOR/QUIT。",
        "`RESP_OK/RESP_ERROR/RESP_NOT_FOUND` 是字符串响应码，不是整数。",
        "`send_file`、`receive_file`、`send_response` 等声明让 client/server/protocol/file_ops 共享实现。"
      ])
    ]
  },
  {
    path: "ftp/src/protocol.c",
    project: "FTP",
    tags: ["协议封装", "send/recv", "字符串"],
    summary: "封装一行文本响应的发送和接收。响应格式是三位码加空格加消息，再以换行结束。",
    blocks: [
      note(1, 12, "发送响应行", "network", [
        "`snprintf` 把 code 和 message 安全格式化到固定缓冲区。",
        "`send(socket, response, strlen(response), 0)` 只发送字符串实际长度，不发送结尾 `\\0`。",
        "返回 0/-1 表示成功或失败，是 C 项目里常见的错误码约定。"
      ]),
      note(14, 28, "接收并裁剪换行", "pointer", [
        "`recv` 最多读 `buffer_size - 1`，随后手动补 `\\0`，把字节缓冲变成 C 字符串。",
        "`strchr(buffer, '\\n')` 找到换行后写成 `\\0`，相当于原地截断。",
        "这个函数没有处理一次 recv 读到多行或半行的情况，真实协议需要更完整的 framing。"
      ])
    ]
  },
  {
    path: "ftp/src/file_ops.c",
    project: "FTP",
    tags: ["文件传输", "目录遍历", "二进制协议"],
    summary: "实现文件发送、文件接收和当前目录列表。文件传输协议是先发 long 文件大小，再发原始文件字节。",
    blocks: [
      note(1, 36, "发送文件", "network", [
        "`fopen(filename, \"rb\")` 以二进制模式读文件。",
        "`fseek/ftell/fseek` 获取文件大小，然后先通过 socket 发送这个 long 值。",
        "循环 `fread` 文件块并 `send`。代码没有处理 send 短写，生产文件传输必须补内层循环。"
      ]),
      note(38, 73, "接收文件", "network", [
        "先 `recv` 一个 long 文件大小，再打开本地文件 `wb` 写入。",
        "`to_receive` 用三元表达式取剩余字节和缓冲区大小中的较小值。",
        "`ssize_t` 是有符号字节数类型，适合接收 read/recv 返回值。"
      ]),
      note(75, 106, "列目录", "storage", [
        "`opendir(\".\")` 打开当前目录，`readdir` 逐个读目录项。",
        "跳过以 `.` 开头的隐藏文件，再用 `stat` 和 `S_ISREG` 只保留普通文件。",
        "`snprintf(buffer + offset, buffer_size - offset, ...)` 在已有输出末尾继续写，offset 是当前写入位置。"
      ])
    ]
  },
  {
    path: "ftp/src/server.c",
    project: "FTP",
    tags: ["pthread", "TCP server", "协议分发"],
    summary: "简化 FTP 服务端。主线程接受 TCP 连接，每个客户端交给一个 detached pthread 处理命令。",
    blocks: [
      note(1, 7, "客户端上下文结构", "pointer", [
        "`client_info_t` 把客户端 socket 和地址打包，方便作为一个 `void*` 参数传给线程函数。",
        "结构体实例在 main 中用 malloc 分配，在线程结束时 free。"
      ]),
      note(8, 69, "客户端命令处理线程", "network", [
        "`handle_client(void *arg)` 先把 `arg` 转回 `client_info_t*`。",
        "每次 `recv` 一条命令，用 `sscanf` 拆出命令和文件名。",
        "命令分发调用 `list_directory/send_file/receive_file/send_response`，形成一个小协议解释器。",
        "风险：`filename` 没有限制目录穿越，真实服务端不能直接信任客户端文件名。"
      ]),
      note(72, 133, "监听、接受和创建线程", "network", [
        "`setsockopt(... SO_REUSEADDR ...)` 方便重启服务端。",
        "`accept` 填充 `client_addr`，随后把 socket 和地址复制到堆上的 `client_info_t`。",
        "`pthread_detach(thread)` 表示线程结束后系统自动回收，不需要 join。"
      ])
    ]
  },
  {
    path: "ftp/src/client.c",
    project: "FTP",
    tags: ["TCP client", "命令行", "文件传输"],
    summary: "简化 FTP 客户端。它连接服务端，读取用户命令，然后按协议发送 LIST/RETR/STOR/QUIT。",
    blocks: [
      note(1, 20, "帮助与本地目录", "storage", [
        "`list_local_files` 复用 `list_directory`，所以客户端本地 `lls` 和服务端 `ls` 的目录格式一致。",
        "函数不返回列表，而是直接打印。"
      ]),
      note(23, 67, "连接服务器", "network", [
        "`server_ip = argv[1]` 保存命令行字符串指针；端口可选，默认 `DEFAULT_PORT`。",
        "`inet_pton` 校验并写入服务器地址结构。",
        "连接成功后先读取服务端欢迎响应。"
      ]),
      note(69, 112, "读取命令与 ls/lls/quit", "pointer", [
        "`fflush(stdout)` 确保提示符 `ftp> ` 立即显示。",
        "`input[strcspn(input, \"\\n\")] = '\\0'` 删除 fgets 留下的换行。",
        "`sscanf(input, \"%63s %255s\", command, filename)` 给两个数组设置宽度上限，避免写爆。"
      ]),
      note(115, 169, "get/put 文件传输", "network", [
        "`snprintf` 拼出协议命令，例如 `RETR demo.txt`。",
        "`get` 先等服务端 OK，再调用 `receive_file`；`put` 先检查本地文件存在，再调用 `send_file`。",
        "协议假设命令响应和文件字节严格按顺序到达；真实网络中还要处理半包、粘包和短写。"
      ])
    ]
  }
];

const overview = document.querySelector("#overview");
const reader = document.querySelector("#reader");
const fileList = document.querySelector("#file-list");
const search = document.querySelector("#file-search");
const coverageMeta = document.querySelector("#coverage-meta");
const blocksEl = document.querySelector("#blocks");
const fileTitle = document.querySelector("#file-title");
const fileProject = document.querySelector("#file-project");
const fileSummary = document.querySelector("#file-summary");
const fileTags = document.querySelector("#file-tags");

function note(start, end, title, tone, points, options = {}) {
  return { start, end, title, tone, points, ...options };
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function basename(path) {
  return path.split("/").pop();
}

function groupByProject(files) {
  return files.reduce((groups, file) => {
    if (!groups.has(file.project)) groups.set(file.project, []);
    groups.get(file.project).push(file);
    return groups;
  }, new Map());
}

function renderNav(filter = "") {
  const q = filter.trim().toLowerCase();
  const filtered = FILES.filter((file) => {
    const haystack = [file.path, file.project, file.summary, ...(file.tags || [])].join(" ").toLowerCase();
    return !q || haystack.includes(q);
  });

  fileList.innerHTML = "";
  for (const [project, files] of groupByProject(filtered)) {
    const group = document.createElement("section");
    group.className = "project-group";
    group.innerHTML = `<div class="project-title">${escapeHtml(project)}</div>`;

    for (const file of files) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "file-link";
      button.dataset.path = file.path;
      button.innerHTML = `<strong>${escapeHtml(basename(file.path))}</strong><span>${escapeHtml(file.path)}</span>`;
      button.addEventListener("click", () => selectFile(file.path));
      group.appendChild(button);
    }

    fileList.appendChild(group);
  }
}

function renderOverview() {
  reader.hidden = true;
  overview.hidden = false;
  history.replaceState(null, "", location.pathname);

  const projects = [...new Set(FILES.map((file) => file.project))].length;
  const totalBlocks = FILES.reduce((sum, file) => sum + file.blocks.length, 0);
  overview.innerHTML = `
    <div>
      <p class="eyebrow">Learning Map</p>
      <h2>从 Go 视角阅读 C 项目</h2>
      <p>左侧选择任意 .c/.h 文件。每个源码块右边会解释 C 语法、指针/内存所有权、外部函数 API，以及涉及算法时的核心思路。</p>
    </div>
    <div class="overview-grid">
      <article class="overview-item">
        <h3>${FILES.length} 个源码文件</h3>
        <p>覆盖所有 .c 和 .h 文件，每个文件都有注解入口。</p>
      </article>
      <article class="overview-item">
        <h3>${projects} 个小项目</h3>
        <p>从编译器前端、SQLite、二维码、网络服务到 raw ICMP。</p>
      </article>
      <article class="overview-item">
        <h3>${totalBlocks} 个注解块</h3>
        <p>按函数或职责拆分，避免一行一行解释造成噪音。</p>
      </article>
      <article class="overview-item">
        <h3>外部 API 自动提示</h3>
        <p>每个源码块会扫描调用到的标准库、POSIX、SQLite、libpng、pthread 等函数并说明入参/返回值。</p>
      </article>
    </div>
    <div class="overview-grid">
      <article class="overview-item">
        <h3>建议阅读顺序</h3>
        <p>先看 arithmetic-compiler 与 lexical-analyser，熟悉字符串、数组和指针；再看 Notes/URL Shortener 的 SQLite；最后看 socket、pthread、ping。</p>
      </article>
      <article class="overview-item">
        <h3>和 Go 最大的差异</h3>
        <p>C 字符串以 '\\0' 结尾，数组不会自动扩容，堆内存需要手动释放，很多函数用指针参数作为出参。</p>
      </article>
      <article class="overview-item">
        <h3>怎么看风险提示</h3>
        <p>注解会指出短写、缓冲区边界、跨端序、内存泄漏和生产不可用点，帮助你区分教学代码与工程代码。</p>
      </article>
    </div>
  `;
}

async function selectFile(path) {
  const file = FILES.find((item) => item.path === path);
  if (!file) return;

  overview.hidden = true;
  reader.hidden = false;
  history.replaceState(null, "", `#file=${encodeURIComponent(path)}`);

  document.querySelectorAll(".file-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.path === path);
  });

  fileProject.textContent = file.project;
  fileTitle.textContent = file.path;
  fileSummary.textContent = file.summary;
  fileTags.innerHTML = file.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
  blocksEl.innerHTML = `<div class="empty-state">正在读取源码...</div>`;

  try {
    const response = await fetch(new URL(`../../${file.path}`, window.location.href));
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const source = await response.text();
    renderBlocks(file, source.replaceAll("\r\n", "\n"));
  } catch (error) {
    blocksEl.innerHTML = `<div class="empty-state">读取源码失败：${escapeHtml(error.message)}。请通过项目根目录的本地 HTTP 服务打开本页面，而不是直接用 file:// 打开。</div>`;
  }
}

function renderBlocks(file, source) {
  const lines = source.split("\n");
  blocksEl.innerHTML = "";

  for (const block of file.blocks) {
    const code = lines.slice(block.start - 1, block.end).join("\n");
    const section = document.createElement("article");
    section.className = "block";
    section.innerHTML = `
      <div class="code-pane">
        <div class="code-title">
          <span>${escapeHtml(file.path)}</span>
          <span>lines ${block.start}-${block.end}</span>
        </div>
        <pre>${renderCodeLines(lines, block.start, block.end)}</pre>
      </div>
      <div class="note-stack">
        ${renderNote(block)}
        ${renderApis(code, block)}
        ${renderRisks(block)}
      </div>
    `;
    blocksEl.appendChild(section);
  }

  const review = renderReview(file);
  if (review) blocksEl.insertAdjacentHTML("beforeend", review);
}

function renderCodeLines(lines, start, end) {
  const highlightState = { inBlockComment: false };
  return lines
    .slice(start - 1, end)
    .map((line, index) => {
      const lineNo = start + index;
      return `<span class="code-line"><span class="line-no">${lineNo}</span><span class="line-code">${highlightCLine(line || " ", highlightState)}</span></span>`;
    })
    .join("");
}

function spanToken(className, value) {
  return `<span class="${className}">${escapeHtml(value)}</span>`;
}

function readQuotedToken(line, start, quote) {
  let i = start + 1;
  while (i < line.length) {
    if (line[i] === "\\") {
      i += 2;
      continue;
    }
    if (line[i] === quote) return i + 1;
    i++;
  }
  return i;
}

function highlightCLine(line, state) {
  let output = "";
  let i = 0;
  const trimmed = line.trimStart();
  const leading = line.length - trimmed.length;

  if (!state.inBlockComment && trimmed.startsWith("#")) {
    return `${escapeHtml(line.slice(0, leading))}${spanToken("tok-preproc", line.slice(leading))}`;
  }

  while (i < line.length) {
    if (state.inBlockComment) {
      const end = line.indexOf("*/", i);
      if (end === -1) {
        output += spanToken("tok-comment", line.slice(i));
        return output;
      }
      output += spanToken("tok-comment", line.slice(i, end + 2));
      i = end + 2;
      state.inBlockComment = false;
      continue;
    }

    if (line.startsWith("//", i)) {
      output += spanToken("tok-comment", line.slice(i));
      break;
    }

    if (line.startsWith("/*", i)) {
      const end = line.indexOf("*/", i + 2);
      if (end === -1) {
        output += spanToken("tok-comment", line.slice(i));
        state.inBlockComment = true;
        break;
      }
      output += spanToken("tok-comment", line.slice(i, end + 2));
      i = end + 2;
      continue;
    }

    if (line[i] === "\"" || line[i] === "'") {
      const quote = line[i];
      const end = readQuotedToken(line, i, quote);
      output += spanToken(quote === "\"" ? "tok-string" : "tok-char", line.slice(i, end));
      i = end;
      continue;
    }

    const numberMatch = line.slice(i).match(/^(?:0[xX][0-9a-fA-F]+[uUlL]*|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uUlLfF]*)/);
    if (numberMatch) {
      output += spanToken("tok-number", numberMatch[0]);
      i += numberMatch[0].length;
      continue;
    }

    const identMatch = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (identMatch) {
      const word = identMatch[0];
      const after = line.slice(i + word.length).trimStart();
      const before = line.slice(0, i).trimEnd();
      let className = "";

      if (C_KEYWORDS.has(word)) {
        className = "tok-keyword";
      } else if (C_TYPES.has(word)) {
        className = "tok-type";
      } else if (/^[A-Z][A-Z0-9_]*$/.test(word) || before.endsWith("#define")) {
        className = "tok-macro";
      } else if (after.startsWith("(")) {
        className = "tok-function";
      }

      output += className ? spanToken(className, word) : escapeHtml(word);
      i += word.length;
      continue;
    }

    if ("{}[]();,.*&+-/%=!<>?:|^~".includes(line[i])) {
      output += spanToken("tok-operator", line[i]);
    } else {
      output += escapeHtml(line[i]);
    }
    i++;
  }

  return output;
}

function renderNote(block) {
  return `
    <section class="note ${block.tone || ""}">
      <h3>${escapeHtml(block.title)}</h3>
      <ul>
        ${block.points.map((point) => `<li>${inlineCode(point)}</li>`).join("")}
      </ul>
    </section>
  `;
}

function inlineCode(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^(读法|关键|注意)：/, '<span class="point-label">$1：</span>');
}

function renderApis(code, block) {
  if (block.hideApis) return "";

  const matches = Object.entries(API_NOTES)
    .filter(([name]) => new RegExp(`\\b${escapeRegExp(name)}\\b`).test(code))
    .slice(0, 8);

  if (!matches.length) return "";

  return `
    <section class="api-list" aria-label="外部函数说明">
      ${matches.map(([name, [signature, detail]]) => `
        <article class="api-note">
          <h4>${escapeHtml(name)}</h4>
          <p><code>${escapeHtml(signature)}</code></p>
          <p>${escapeHtml(detail)}</p>
        </article>
      `).join("")}
    </section>
  `;
}

function renderRisks(block) {
  const riskPoints = block.points.filter((point) => /风险|不理想|没有|不能|越界|泄漏|不安全|生产/.test(point));
  if (!riskPoints.length) return "";

  return `
    <section class="risk-note">
      <h4>阅读时留意</h4>
      <ul>${riskPoints.map((point) => `<li>${inlineCode(point)}</li>`).join("")}</ul>
    </section>
  `;
}

function renderReview(file) {
  if (!file.review) return "";

  return `
    <section class="review-panel">
      <div>
        <p class="eyebrow">Code Review</p>
        <h3>${escapeHtml(file.review.title)}</h3>
      </div>
      <p>${inlineCode(file.review.lead)}</p>
      <div class="review-grid">
        ${file.review.sections.map((section) => `
          <article class="review-card">
            <h4>${escapeHtml(section.title)}</h4>
            <ul>
              ${section.points.map((point) => `<li>${inlineCode(point)}</li>`).join("")}
            </ul>
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

function init() {
  coverageMeta.textContent = `${FILES.length} 个源码文件，${FILES.reduce((sum, file) => sum + file.blocks.length, 0)} 个注解块`;
  renderNav();

  search.addEventListener("input", (event) => renderNav(event.target.value));
  document.querySelector("#overview-button").addEventListener("click", renderOverview);

  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  const requested = params.get("file");
  if (requested && FILES.some((file) => file.path === requested)) {
    selectFile(requested);
  } else {
    renderOverview();
  }
}

init();
