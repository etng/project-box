---
name: c-code-markdown-notes
description: Create beginner-friendly Markdown annotation notes for C source files. Use when Codex needs to explain .c/.h files for readers with little C background, especially Go programmers, using code snippets, concise commentary, Mermaid diagrams for tricky control/data flow, and a final code review of strengths, risks, vulnerabilities, and reader takeaways.
---

# C Code Markdown Notes

## Workflow

1. Read the target `.c` / `.h` file and any local header or README needed to understand intent.
2. Identify the real program shape before writing: CLI, network server/client, parser, database tool, game loop, cryptographic routine, etc.
3. Create one Markdown note under `docs/c-notes/` unless the user gives another path.
4. Name the output from the source path by replacing `/` and spaces with `-`, for example `ping/ping.c` -> `docs/c-notes/ping-ping.md`.
5. Prefer selected, important code blocks over pasting the whole file at once. Keep the reader moving from top-level flow to tricky details.
6. Add Mermaid diagrams only where they clarify execution, data flow, process/thread relationships, protocol exchange, or state transitions.
7. End with a practical code review: strengths, weaknesses, security or correctness risks, and reader takeaways.

## Note Structure

Use this structure by default:

~~~markdown
# `relative/path/file.c` 注解

一句话说明这个文件实际在做什么。

## 先看整体流程

可选 Mermaid 图，适合展示主流程。

## `function_or_section`：短标题

```c
关键代码块
```

紧贴代码解释怎么读。

## 最后点评：这段代码好在哪里，危险在哪里

### 优点
### 缺点
### 可能的漏洞和风险
### 如果要改成更可靠的版本
### 一句话记忆
~~~

Do not include the triple-backtick template literally if it would conflict with Markdown rendering in the actual note; write the structure directly.

## Explanation Style

- Explain what helps the reader read the code faster, not generic API trivia.
- For each code block, focus on return values, ownership, pointer movement, buffer sizes, blocking behavior, file descriptor lifecycle, struct layout, and control flow.
- When C differs from Go, state the contrast directly and briefly.
- When explaining byte buffers, explicitly name the unit: bit, byte, 16-bit word, field size, payload size, and total buffer size. Do not leave bit ranges like `0-511` looking like byte counts.
- When explaining C integer types in protocol code, state the practical width being relied on, for example `unsigned char` as 1 byte, `unsigned short` as 16 bits, and `unsigned long` as a wider accumulator. Mention endianness when a byte buffer is cast to a wider pointer type.
- When explaining bit masks like `x & 0xFFFF`, spell out how many hex digits are involved, how many bits they represent, and which side is kept or cleared. Do not assume the reader sees `0xFFFF` as 16 low bits automatically.
- Use inline backticks for visible code terms in prose: function names, variables, macros, types, constants, fields, system calls, filenames, and expressions.
- Avoid repeating the same API description under every block. Explain an API once in the context where it matters.
- Avoid separate duplicated risk cards. Put caution directly in the relevant explanation, then summarize broader risks in the final review.
- Prefer Chinese prose when the user is Chinese, while preserving exact C identifiers in backticks.

## Mermaid Rules

- Use top-down `flowchart TD` for main flows unless a sequence is clearer.
- Use `sequenceDiagram` for blocking calls, request/reply protocols, or data movement over time.
- In `sequenceDiagram`, Mermaid treats control words case-insensitively in some positions. Avoid participant aliases that look like keywords, even in uppercase. Do not use aliases like `LOOP`, `ALT`, `OPT`, `END`, `PAR`, `ELSE`, or `NOTE`; prefer neutral aliases like `PING`, `RAW`, `PROC`, `CLIENT`, `SERVER`. Example: `participant PING as ping_loop`.
- For packet/protocol code, use Mermaid packet diagrams with explicit bit ranges to show packet fields. The current Mermaid docs use `packet`, but some Markdown viewers and local `mmdc` builds still require `packet-beta`; prefer `packet-beta` for notes in this repo unless the target renderer is known to support `packet`. Always add a nearby note that the left-side ranges are bit positions, then calculate the corresponding byte sizes.
- Use HTML line breaks like `<br/>` in node labels; never use literal `\n`.
- Keep node labels simple. If function-call syntax such as `close(fd)` breaks Mermaid parsing, rewrite the label as prose, for example `父进程关闭客户端 fd`.
- Use pastel colors with `classDef` when it improves readability, but do not over-style.

## Final Review Checklist

Always include a final review section that answers:

- What does this code do well?
- What is misleading, fragile, outdated, or non-portable?
- Are there security, reliability, resource-exhaustion, memory, bounds, concurrency, signal, blocking I/O, or protocol risks?
- What should a beginner remember after reading the file?
- What would be the next steps to harden this code?

## Algorithm Examples

For bit/byte algorithms, checksums, encoders, parsers, or state machines, include one concrete worked example when the code is not obvious from prose. Prefer a tiny table showing input bytes or tokens, intermediate values, and final output. For checksum examples, show why the accumulator is wider than 16 bits and how carry folding works.

## Validation

After writing a note:

1. Check Mermaid labels for forbidden literal `\n`.
2. Check Markdown code fences are balanced.
3. Skim the rendered-sensitive Mermaid blocks for parentheses, commas, arrows, and reserved participant aliases that could break parsing. In sequence diagrams, scan `participant` aliases case-insensitively for `loop`, `alt`, `opt`, `end`, `par`, `else`, and `note`.
4. For network packet code, consider whether a `packet-beta` diagram would make the fields clearer than prose, then validate it with the local renderer when possible.
5. Confirm code identifiers in prose are wrapped in backticks where helpful.
