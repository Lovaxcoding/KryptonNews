
---
title: "Leviathan — OverTheWire Wargame Writeup"
description: "A complete walkthrough of the OverTheWire Leviathan wargame, exploring Linux privilege escalation, static and dynamic binary analysis, string comparison, symbolic links, and setuid executables."
pubDate: 2026-12-22
category: "Linux Privilege Escalation"
ctfName: "OverTheWire"
ctfYear: 2026
challengeName: "Leviathan"
difficulty: "Easy"
tags:
  - OverTheWire
  - Leviathan
  - Linux
  - Privilege Escalation
  - Reverse Engineering
  - Static Analysis
  - Dynamic Analysis
  - Setuid
  - Symbolic Links
  - Binary Exploitation
draft: false
---

# Leviathan — OverTheWire Wargame Writeup
![Leviathan expression](../../assets/images/writeups/leviathan.jpg) 

## Overview

Leviathan is a Linux-based wargame from OverTheWire designed to introduce fundamental concepts of binary analysis and privilege escalation.

Unlike challenges that focus on a single vulnerability, Leviathan gradually introduces different techniques for understanding and exploiting programs running with elevated privileges.

Throughout this journey, I explored hidden files, ELF binaries, static and dynamic analysis, string comparisons, symbolic links, and Linux user identification mechanisms.

The objective is straightforward: retrieve the password for the next level from each challenge and use it to continue progressing through the wargame.

### Environment

The challenges are accessed through SSH:

```bash
ssh leviathan0@leviathan.labs.overthewire.org -p 2223
```

The general progression rule is:

- Each level provides access to a specific environment.
- The objective is to discover the password for the next level.
- That password is then used to authenticate to the next account.

## 1. Leviathan0 — Discovering Hidden Files

I started by inspecting the contents of the home directory:

```bash
ls -la
```

Among the files and directories, I discovered a hidden directory named `.backup`.

Inside it was an HTML bookmark file.

Instead of manually inspecting the entire document, I searched recursively for occurrences of the word `password`:

```bash
cat .backup/bookmark.html | grep -Rne "password"
```

The search revealed the information needed to obtain the next level's password.

### Key takeaway

Hidden files and directories are common places to investigate during initial reconnaissance.

Useful commands include:

```bash
ls -la
find . -type f
grep -Rni "password" .
```

## 2. Leviathan1 — Static and Dynamic Binary Analysis

The next level introduced a binary named `check`.

### 2.1. Static analysis

I first inspected the binary's imported functions and symbols.

The presence of functions such as:

- `printf`
- `strcmp`
- `getuid` / `geteuid`
- `setreuid`

suggested that the program probably compared user input against a predefined string and changed its user identity when the comparison succeeded.

I then used `objdump` to inspect the assembly:

```bash
objdump -d -M intel ./check
```

The relevant instructions were:

```asm
080491d6 <main>:
 80491f3: c7 45 e0 73 65 78 00
 80491fa: c7 45 ed 73 65 63 72
 8049201: c7 45 f0 72 65 74 00
 8049208: c7 45 e4 67 6f 64 00
 804920f: c7 45 e8 6c 6f 76 65
 8049216: c6 45 ec 00

 804921a: 83 ec 0c
 804921d: 68 08 a0 04 08
 8049222: e8 29 fe ff ff

 804922a: e8 31 fe ff ff
 804922f: 88 45 dc
 8049232: e8 29 fe ff ff
 8049237: 88 45 dd
 804923a: e8 21 fe ff ff
 804923f: 88 45 de

 8049246: 83 ec 08
 8049249: 8d 45 e0
 804924c: 50
 804924d: 8d 45 dc
 8049250: 50
 8049251: e8 da fd ff ff

 8049256: 83 c4 10
 8049259: 85 c0
 804925b: 75 2b

 804925d: e8 1e fe ff ff
 8049262: 89 c3
 8049264: e8 17 fe ff ff
 8049269: 83 ec 08
 804926c: 53
 804926d: 50
 804926e: e8 3d fe ff ff

 8049276: 83 ec 0c
 8049279: 68 13 a0 04 08
 804927e: e8 1d fe ff ff
```

The instructions reveal several important operations:

1. The program initializes strings directly on the stack.
2. It reads three characters using successive calls to `getchar()`.
3. It compares the input with a predefined string through `strcmp()`.
4. If the comparison succeeds, it obtains the effective user ID.
5. It calls `setreuid()` before executing another command through `system()`.

The relevant string is initialized as:

```c
char password[] = "sex";
```

Other strings in the stack frame are not the password being compared.

### 2.2. Dynamic analysis with ltrace

To confirm the hypothesis, I used `ltrace`:

```bash
ltrace ./check
```

After entering an arbitrary value, the trace revealed:

```text
strcmp("aaa", "sex") = -1
```

This confirmed that the program compares our input against `sex`.

### 2.3. Obtaining the next password

I executed the program again and supplied the discovered string:

```bash
./check
```

After entering the correct password, the program changed its user identity and executed the command associated with the successful branch.

This provided access to the next level's password.

### Key takeaway

Static analysis helped identify the program's logic, while dynamic analysis confirmed the actual arguments passed to `strcmp()`.

Combining `objdump` and `ltrace` is particularly useful when investigating small ELF binaries.

## 3. Leviathan2 — Exploiting a Filename Parsing Discrepancy

The next challenge contained a 32-bit ELF executable named `printfile`.

### 3.1. Initial inspection

I started by inspecting its strings:

```bash
strings ./printfile
```

Among the interesting strings were:

```text
Usage: %s filename
You cant have that file...
/bin/cat %s
```

This suggested that the program:

1. Receives a filename as an argument.
2. Checks whether the file can be accessed.
3. Executes `/bin/cat` using the supplied filename.

### 3.2. Understanding the behavior

I first tested the program against a protected password file:

```bash
./printfile /etc/leviathan_pass/leviathan3
```

The program rejected the request:

```text
You cant have that file...
```

However, a regular file created by our current user worked:

```bash
echo "hello" > /tmp/file.txt
./printfile /tmp/file.txt
```

Output:

```text
hello
```

The important observation was the difference between the access check and the subsequent command execution.

The program used `access()` to verify the supplied pathname and then constructed a shell command resembling:

```c
system("/bin/cat %s", filename);
```

Conceptually, the issue is that `access()` receives the entire pathname as one argument, whereas the shell interprets spaces as argument separators when processing the command string.

### 3.3. Exploiting the discrepancy

I created a file whose name contained a space:

```bash
cd /tmp

touch "foo.txt bar.txt"
touch foo.txt
```

The first file allows the access check to succeed when the program receives the complete string `foo.txt bar.txt`.

Next, I created a symbolic link:

```bash
ln -s /etc/leviathan_pass/leviathan3 bar.txt
```

When the program executes its command, the shell interprets the filename as two separate arguments:

```bash
/bin/cat foo.txt bar.txt
```

The second argument resolves to the protected password file through the symbolic link.

I then executed:

```bash
/home/leviathan2/printfile "foo.txt bar.txt"
```

The program displayed the password for the next level.

### Key takeaway

This challenge demonstrates a classic mismatch between pathname validation and command execution.

It also highlights the risks of constructing shell commands by concatenating untrusted input.

A safer implementation would avoid `system()` and invoke the intended program with an argument array, while performing authorization checks on the exact file being accessed.

## 4. Leviathan3 — Identifying a Hardcoded Password

The next binary was named `level3`.

There were many strings in the executable, but the program prompted for a password.

I suspected that it used a function such as `fgets()` to read user input and `strcmp()` to compare it with a hardcoded value.

### 4.1. Dynamic analysis

I used:

```bash
ltrace ./level3
```

After entering an arbitrary value, the trace revealed:

```text
strcmp("h0no33", "kakaka") = -1
printf("Enter the password> ") = 20
fgets("aaa\n", 256, ...) = ...
strcmp("aaa\n", "snlprintf\n") = -1
```

The first comparison appears to be an additional check performed by the program.

The second comparison is the important one: it exposes the expected password, including the newline character read by `fgets()`.

### 4.2. Obtaining the shell

I executed the program again:

```bash
./level3
```

After entering the discovered password:

```text
[You've got shell]!
```

The program provided a shell with the elevated privileges associated with the executable.

I could then retrieve the next level's password:

```bash
cat /etc/leviathan_pass/leviathan4
```

### Key takeaway

`ltrace` is useful for observing calls to dynamically linked library functions.

It can reveal:

- Arguments passed to `strcmp()`.
- Strings received by `fgets()`.
- Calls to other library functions.
- The execution path taken by the program.

## 5. Leviathan4 — Decoding Binary Output

The next level contained a hidden directory named `.trash`.

Inside it was an executable named `bin`.

### 5.1. Initial inspection

I inspected the executable:

```bash
file .trash/bin
strings .trash/bin
```

The binary was a setuid 32-bit ELF executable.

Among the interesting imported functions were:

- `fgets`
- `putchar`
- `fopen`
- `strlen`

These suggested that the program reads data from a file or input source, processes it, and prints encoded output.

### 5.2. Observing the output

I executed the program:

```bash
cd ~/.trash
./bin
```

It returned:

```text
01000010 01110101 01100010 00111001 01100111 01011010 00110011 01000010 01000111 01010101
```

The output consisted of groups of eight bits, suggesting that each group represented one ASCII character.

### 5.3. Decoding the output

Instead of converting each group manually, I used a short Python script:

```bash
./bin | python3 -c '
import sys

bits = sys.stdin.read().split()

print(
    bytes(int(b, 2) for b in bits).decode(),
    end=""
)
'
```

The decoded output was:

```text
Bub9gZ3BGU
```

This provided the password for the next level.

### Key takeaway

Recognizing an encoding format can save time during binary analysis.

A sequence of eight-bit binary values is often a straightforward representation of ASCII bytes.

## 6. Leviathan5 — Symbolic Link Manipulation

The next executable was another setuid 32-bit ELF binary.

The first useful clue came from its strings:

```bash
strings ./leviathan5
```

Among the results were:

```text
/tmp/file.log
Cannot find /tmp/file.log
```

The imported functions also included:

- `fopen`
- `fgetc`
- `feof`
- `puts`
- `setuid`
- `unlink`
- `putchar`

This suggested that the program opens `/tmp/file.log`, reads its contents, and eventually removes the file.

### 6.1. Dynamic analysis

To understand the execution flow, I created an empty file:

```bash
touch /tmp/file.log
```

Then I traced the program:

```bash
ltrace ./leviathan5
```

The relevant output was:

```text
fopen("/tmp/file.log", "r") = ...
fgetc(...)                   = '\377'
feof(...)                    = 1
fclose(...)                  = 0
getuid()                     = 12005
setuid(12005)                = 0
unlink("/tmp/file.log")      = 0
```

This revealed the execution order:

1. Open `/tmp/file.log`.
2. Read its contents.
3. Close the file.
4. Change the process user identity.
5. Remove `/tmp/file.log`.

The order of these operations was particularly interesting.

The file is opened and read before the program changes its user identity.

### 6.2. Exploiting the symbolic link

Instead of creating a regular file, I replaced the expected path with a symbolic link to the next password file.

First, I ensured the original file was absent:

```bash
rm -f /tmp/file.log
```

Then I created the link:

```bash
ln -s /etc/leviathan_pass/leviathan6 /tmp/file.log
```

Finally, I executed the binary:

```bash
./leviathan5
```

The program followed the symbolic link when opening `/tmp/file.log` and displayed the target file's contents.

The subsequent `unlink()` removed the symbolic link itself, not the original password file.

### Key takeaway

This challenge demonstrates how symbolic links can influence file access when a privileged program uses predictable paths in shared directories.

It also illustrates why file operations and privilege changes must be carefully ordered.

## 7. Leviathan6 — Recovering a Hardcoded PIN

The final exploitation challenge contained a setuid 32-bit ELF executable named `leviathan6`.

The program requested a four-digit PIN before granting access to a shell.

### 7.1. Static analysis

I started by inspecting the binary:

```bash
file ./leviathan6
```

Then I opened it in a disassembler and examined the instructions around the PIN comparison.

The relevant instruction was:

```asm
0x080491da  mov dword [var_ch], 0x1bd3
```

The value `0x1bd3` is a hexadecimal integer.

Converting it to decimal:

```python
>>> int("1bd3", 16)
7123
```

This revealed the hardcoded PIN.

The program subsequently compares the stored value against the user-provided input.

The successful branch eventually executes:

```asm
0x0804923b  push str._bin_sh
0x08049240  call sym.imp.system
```

This confirms that a successful comparison leads to the execution of `/bin/sh`.

### 7.2. Obtaining the final password

I supplied the recovered PIN:

```bash
./leviathan6 7123
```

The program provided a shell.

From there, I retrieved the final password:

```bash
cat /etc/leviathan_pass/leviathan7
```

This completed the progression through the six exploitation challenges.

### Key takeaway

Hardcoded constants are often useful starting points when reversing small binaries.

Disassembling the comparison logic can reveal values that are not immediately visible through ordinary string extraction.

## 8. Leviathan7 — Completion

After successfully obtaining access to the final level, I inspected the home directory:

```bash
ls
```

The program displayed:

```text
CONGRATULATIONS
```

This marked the completion of the Leviathan wargame.

## 9. Techniques and Tools Used

Throughout the challenges, several Linux and reverse engineering tools were particularly useful.

| Tool | Purpose |
|---|---|
| `ssh` | Remote access to the wargame. |
| `ls` / `find` | Filesystem reconnaissance. |
| `grep` | Searching for useful strings and patterns. |
| `file` | Identifying executable formats. |
| `strings` | Extracting printable strings from binaries. |
| `objdump` | Static disassembly and assembly inspection. |
| `ltrace` | Tracing dynamically linked library calls. |
| `readelf` | Inspecting ELF metadata and symbols. |
| `ln -s` | Creating symbolic links. |
| Python | Decoding binary data and converting hexadecimal values. |

## 10. Lessons Learned

Leviathan provided a practical introduction to several important Linux security concepts.

### Static and dynamic analysis

Using `objdump`, `strings`, and `readelf` helped identify program structure and potential vulnerabilities.

Using `ltrace` made it possible to observe runtime behavior and discover hardcoded comparisons.

### Linux privilege management

The challenges demonstrated the importance of understanding:

- Real user IDs (RUID).
- Effective user IDs (EUID).
- Setuid executables.
- `setuid()`, `geteuid()`, and `setreuid()`.

These mechanisms explain why a process can access resources that its invoking user cannot normally read.

### Filesystem security

The symbolic link challenges highlighted risks associated with:

- Predictable filenames.
- Shared temporary directories.
- Inadequate pathname validation.
- Privileged file access.

### Binary exploitation fundamentals

Even small programs can expose interesting attack surfaces.

A basic understanding of assembly, calling conventions, library functions, and process credentials can be enough to uncover vulnerabilities.

## Conclusion

The Leviathan wargame was a valuable introduction to Linux privilege escalation and binary analysis.

Each level introduced a different problem-solving approach, ranging from simple filesystem reconnaissance to understanding how privileged ELF binaries interact with the operating system.

The most important lesson was to avoid treating binaries as black boxes.

By combining static inspection, dynamic tracing, and a careful understanding of Linux internals, it becomes possible to reconstruct program behavior and identify weaknesses that are not immediately obvious.

**Wargame:** OverTheWire — Leviathan

**Status:** Completed.
