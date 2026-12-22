---
title: "Journey into RAT Development with a Netcat Alternative"
description: "Exploring Python socket programming through BlackWire, an educational TCP bind shell prototype inspired by Netcat, with command execution, file transfer, and interactive communication."
pubDate: 2026-12-22
category: "Network Security"
researchArea: "Network Programming and Remote Administration"
technologies:
  - Python
  - TCP/IP
  - Socket Programming
  - Multithreading
  - Subprocess
  - Netcat
  - Linux
references:
  - "https://docs.python.org/3/library/socket.html"
  - "https://docs.python.org/3/library/subprocess.html"
  - "https://docs.python.org/3/library/threading.html"
status: "completed"
tags:
  - Python
  - BlackWire
  - TCP
  - Bind Shell
  - Netcat
  - Remote Administration
  - Network Security
  - Socket Programming
draft: false
---

# Journey into RAT Development with a Netcat Alternative
![Darkwire prototype](../../assets/images/research/darkwire.png)

## Overview

BlackWire is an educational TCP networking tool developed in Python, inspired by the simplicity and versatility of Netcat.

The project explores how a client and a server can communicate over a TCP connection while supporting several communication modes, including interactive command execution, one-shot command execution, and file transfer.

The main objective was to understand the fundamental mechanisms behind remote administration tools by implementing the networking layer directly with Python's standard library.

BlackWire is a bind-shell prototype: the server listens for incoming connections, while the client initiates the connection.

The project is intended for authorized laboratory environments and security research. It does not implement persistence, stealth, or evasion mechanisms.

### Project objectives

The development focused on:

- Understanding TCP socket communication.
- Implementing client and server modes.
- Supporting multiple communication workflows.
- Managing concurrent client connections.
- Handling binary data and network timeouts.
- Exploring Python subprocess management.
- Understanding the security implications of remote command execution.

## 1. Architecture and Design

BlackWire follows a client-server architecture built around TCP sockets.

The server listens on a configured address and port. When a client connects, the server creates a dedicated handler thread to process that connection.

The client can either send data and retrieve a response or establish an interactive communication session.

### High-level architecture

```text
                 BLACKWIRE ARCHITECTURE

       CLIENT                         SERVER
  ┌───────────────┐             ┌──────────────────┐
  │               │             │                  │
  │  Client CLI   │             │   Server CLI     │
  │               │             │                  │
  └───────┬───────┘             └────────┬─────────┘
          │                              │
          │                              ▼
          │                       ┌──────────────┐
          │                       │ TCP Listener │
          │                       └──────┬───────┘
          │                              │
          │                              ▼
          │                       ┌──────────────┐
          │                       │ Client       │
          │                       │ Handler      │
          │                       └──────┬───────┘
          │                              │
          │          TCP                 ▼
          └───────────────────────►┌──────────────┐
                                  │ Mode Router  │
                                  └──────┬───────┘
                                         │
                         ┌───────────────┼───────────────┐
                         ▼               ▼               ▼
                    Interactive      Execution        Upload
                       Mode            Mode             Mode
```

The implementation is divided into several components:

| Component | Responsibility |
|---|---|
| `usage()` | Displays the command-line interface and available options. |
| `recv_response()` | Collects a response in interactive mode. |
| `recv_until_eof()` | Reads data until the connection closes or times out. |
| `client_sender()` | Manages client-side communication. |
| `server_loop()` | Creates the listening TCP server. |
| `client_handler()` | Handles an individual client connection. |
| `run_command()` | Encapsulates subprocess execution. |
| `main()` | Parses arguments and selects the execution mode. |

## 2. Development Process

### 2.1. Implementing TCP Communication

The first step was building the communication layer using Python's `socket` module.

The application uses IPv4 and TCP:

```python
client = socket.socket(
    socket.AF_INET,
    socket.SOCK_STREAM
)
```

On the client side, `connect()` establishes a connection to the configured server.

On the server side, the socket is configured with an address and port, then placed into listening mode.

The main networking operations are:

- `socket()`: creates a socket.
- `bind()`: associates the socket with a local address.
- `listen()`: prepares the socket to accept connections.
- `accept()`: accepts an incoming connection.
- `connect()`: initiates a connection.
- `sendall()`: transmits data.
- `recv()`: receives data.
- `close()`: releases the socket.

Using these primitives made it possible to understand the communication process without relying on a higher-level networking framework.

### 2.2. Introducing Multithreading

The server uses Python's `threading` module to handle multiple incoming connections.

Each accepted connection is delegated to a separate handler thread.

This prevents one client session from monopolizing the main listening loop.

The architecture is simple:

```text
TCP Listener
    |
    +---- Client A ---- Handler Thread A
    |
    +---- Client B ---- Handler Thread B
    |
    +---- Client C ---- Handler Thread C
```

This approach is appropriate for an initial prototype, although a large number of simultaneous connections would require more careful resource management.

### 2.3. Designing the Communication Modes

One of the main design decisions was to separate the server's behavior into distinct modes.

BlackWire supports three server-side workflows.

#### Interactive mode

The interactive mode maintains a communication session between the client and server.

The client sends input, and the server processes it before returning output.

This mode was designed to demonstrate the mechanics of an interactive remote command interface.

The implementation also recognizes explicit termination commands such as `exit` and `quit`.

#### Execute mode

The execute mode represents a one-shot operation.

The server executes a configured command and returns its output to the client.

The command execution logic is centralized in `run_command()`.

The function uses Python's `subprocess.check_output()` to capture the output and return it as bytes.

It also handles:

- Command timeouts.
- Non-zero process exit codes.
- Execution errors.
- Standard error output.

An important security consideration is that the current implementation uses `shell=True`.

This makes command construction particularly sensitive to untrusted input. In a production design, shell interpretation should be avoided whenever possible.

#### Upload mode

The upload mode demonstrates the transfer of binary data over a TCP connection.

The server receives data in chunks and writes the resulting content to a configured destination.

The implementation defines a maximum upload size:

```python
MAX_UPLOAD = 100 * 1024 * 1024
```

This represents a 100 MB limit.

The upload handler also uses a timeout to avoid waiting indefinitely for an incomplete transfer.

A production implementation would additionally need destination restrictions, safe filename handling, integrity verification, and protection against overwriting sensitive files.

### 2.4. Handling Network Data

Network communication does not guarantee that an entire logical message will arrive in a single `recv()` operation.

TCP is a byte stream, so an application must decide how to determine when a complete response has arrived.

BlackWire uses two different approaches.

**Response collection**

The `recv_response()` function waits for an initial chunk and then collects additional data until an idle timeout occurs.

This is intended to provide a simple response-reading mechanism for interactive communication.

**EOF-based collection**

The `recv_until_eof()` function reads until the remote endpoint closes its sending side or a timeout occurs.

This is used for one-shot communication.

These approaches are convenient for a prototype, but neither provides general message framing.

A more robust protocol would explicitly define message boundaries, lengths, and operation types.

### 2.5. Command-Line Interface

BlackWire uses Python's `getopt` module to parse command-line arguments.

The options define the network endpoint and the selected communication mode.

The interface was designed around the following concepts:

| Option | Purpose |
|---|---|
| `-l` | Start listening mode. |
| `-t` | Specify the target host. |
| `-p` | Specify the TCP port. |
| `-c` | Select interactive communication. |
| `-e` | Select one-shot command execution. |
| `-u` | Configure a file destination for upload. |
| `-h` | Display help information. |

The implementation also validates the port range to ensure that it falls between 1 and 65535.

Centralizing the argument parsing in `main()` keeps configuration separate from the networking logic.

## 3. Error Handling and Resource Management

Network applications must account for unexpected disconnections and communication failures.

BlackWire includes basic handling for several situations:

- Connection failures.
- Socket errors.
- Interrupted communication.
- Incomplete uploads.
- Command execution timeouts.
- Invalid command-line arguments.

The server also closes each client socket in a `finally` block.

This is important because network resources should be released even when an exception occurs.

The listening socket is similarly closed when the server exits.

## 4. Security Considerations

Although BlackWire was developed as an educational project, its capabilities introduce significant security risks.

A network service that accepts commands and executes them through a subprocess can become a remote code execution interface.

The following aspects deserve particular attention.

### 4.1. Authentication

The current prototype does not implement client authentication.

Any host that can reach the listening service may potentially establish a connection.

A secure remote administration design must authenticate clients before granting access to privileged operations.

### 4.2. Transport Encryption

The implementation uses ordinary TCP sockets without encryption.

Consequently, transmitted data should not be considered confidential or protected against network interception.

A real remote administration solution would require an authenticated and encrypted transport.

### 4.3. Command Execution

The use of `subprocess.check_output()` with `shell=True` creates a dangerous execution boundary.

If command content is influenced by an untrusted peer, shell metacharacters and command injection become serious concerns.

A safer design should use explicitly authorized operations and avoid arbitrary shell interpretation.

### 4.4. File Transfer

The upload mechanism accepts binary data and writes it to a configured destination.

Without strict destination validation and access restrictions, this can create opportunities for unauthorized file modification.

### 4.5. Network Exposure

Binding a service to all network interfaces increases its exposure.

For development and experimentation, the service should remain isolated in a controlled environment.

BlackWire should not be exposed to public networks or used to access systems without explicit authorization.

## 5. Current Limitations

The project is a functional educational prototype, not a production-ready remote administration system.

Several limitations were identified during development.

| Area | Current limitation |
|---|---|
| Authentication | No client authentication mechanism. |
| Encryption | Communication is not encrypted. |
| Protocol | No explicit message framing. |
| Command execution | Uses shell-based execution. |
| Upload | Basic size limit and destination handling. |
| Concurrency | One thread per client connection. |
| Interactive I/O | Does not provide a complete terminal or PTY implementation. |
| Configuration | No dedicated configuration file. |
| Logging | Basic console messages only. |

In particular, the interactive implementation should not be confused with a complete terminal emulator.

A real terminal requires additional handling for terminal dimensions, control characters, interactive programs, and pseudo-terminal behavior.

## 6. Future Development

The project provides a foundation for further experiments in network programming and secure remote administration.

Potential improvements include:

- Designing a documented binary communication protocol.
- Introducing client authentication.
- Adding authenticated transport encryption.
- Replacing arbitrary command execution with explicitly authorized operations.
- Implementing safer file transfer with integrity verification.
- Improving connection lifecycle management.
- Introducing structured logging.
- Adding automated unit and integration tests.
- Implementing a proper PTY-based terminal in an isolated laboratory.
- Adding configurable network access restrictions.

These improvements would make the project more robust while reinforcing the security principles involved in designing network services.

## 7. Source code

```python
#!/usr/bin/env python3
import sys
import threading
import subprocess
import getopt
import socket

# ─── Global variables ────────────────────────────────────────────
listen = False
command = False
upload_destination = ""
execute = ""
target = ""
port = 0

DEFAULT_TIMEOUT = 30                 # timeout for one-shot operations
IDLE_TIMEOUT    = 0.2                # idle wait after first chunk (interactive mode)
MAX_UPLOAD      = 100 * 1024 * 1024  # 100 MB max upload size


# ─── Help ────────────────────────────────────────────────────────
def usage():
    print("BlackWire - Reverse Shell & Network Tool")
    print("=========================================")
    print()
    print("Usage: blackwire.py -t target_host -p port [options]")
    print()
    print("SERVER modes (with -l):")
    print("  -c, --command           Provide an interactive shell")
    print("  -e, --execute=CMD       Run CMD upon connection")
    print("  -u, --upload=DEST       Receive a file and write it to DEST")
    print()
    print("CLIENT mode:")
    print("  -c, --command           Connect in interactive (shell) mode")
    print("  (default)               Send stdin then close, read the reply")
    print()
    print("Common:")
    print("  -t, --target=HOST       Target host")
    print("  -p, --port=PORT         Target port (1-65535)")
    print("  -h, --help              Show this help")
    print()
    print("Examples:")
    print("  server# blackwire.py -l -t 0.0.0.0 -p 5555 -c")
    print("  client$  blackwire.py -t 192.168.1.10 -p 5555 -c")
    print()
    print("  server# blackwire.py -l -t 0.0.0.0 -p 5555 -u=/tmp/up")
    print("  client$  cat file | blackwire.py -t 192.168.1.10 -p 5555")
    print()
    print("  server# blackwire.py -l -t 0.0.0.0 -p 5555 -e='id'")
    print("  client$  echo '' | blackwire.py -t 192.168.1.10 -p 5555")
    sys.exit(0)


# ─── Network helpers ────────────────────────────────────────────
def recv_response(sock):
    """
    Read ONE full reply:
      - block until the first chunk
      - then wait IDLE_TIMEOUT between subsequent chunks
    Returns b"" if the connection is closed.
    """
    sock.settimeout(None)                  # block for the first chunk
    data = sock.recv(4096)
    if not data:
        return b""                         # EOF = peer left

    chunks = [data]
    sock.settimeout(IDLE_TIMEOUT)
    while True:
        try:
            data = sock.recv(4096)
            if not data:
                break
            chunks.append(data)
        except socket.timeout:
            break
    return b"".join(chunks)


def recv_until_eof(sock, timeout=DEFAULT_TIMEOUT):
    """Read until EOF or timeout (one-shot mode)."""
    sock.settimeout(timeout)
    chunks = []
    while True:
        try:
            data = sock.recv(4096)
            if not data:
                break
            chunks.append(data)
        except socket.timeout:
            break
    return b"".join(chunks)


# ─── Client ─────────────────────────────────────────────────────
def client_sender(interactive=False):
    client = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

    try:
        client.connect((target, port))

        # ---------- INTERACTIVE MODE (shell) ----------
        if interactive:
            while True:
                try:
                    response = recv_response(client)
                    if not response:
                        print("\n[*] Connection closed by server.")
                        return

                    print(response.decode(errors="replace"), end="", flush=True)

                    try:
                        cmd = input()
                    except EOFError:
                        print("\n[*] Exit.")
                        return

                    if cmd.strip().lower() in ("exit", "quit"):
                        print("[*] Exit.")
                        return

                    client.sendall((cmd + "\n").encode())

                except KeyboardInterrupt:
                    print("\n[*] Interrupted.")
                    return
                except OSError as err:
                    print(f"\n[*] Connection error: {err}")
                    return

        # ---------- ONE-SHOT MODE (upload / execute) ----------
        else:
            # Read stdin in chunks (avoids loading everything in RAM)
            try:
                while True:
                    data = sys.stdin.buffer.read(65536)
                    if not data:
                        break
                    client.sendall(data)
            except (OSError, KeyboardInterrupt) as err:
                print(f"[*] Send error: {err}")
                return

            # Signal end-of-stream -> server sees EOF and stops reading
            try:
                client.shutdown(socket.SHUT_WR)
            except OSError:
                pass

            response = recv_until_eof(client)
            if response:
                print(response.decode(errors="replace"), end="")

    except OSError as err:
        print(f"[*] Connection error: {err}")

    finally:
        try:
            client.close()
        except OSError:
            pass


# ─── Server ─────────────────────────────────────────────────────
def server_loop():
    global target
    if not target:
        target = "0.0.0.0"

    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

    try:
        server.bind((target, port))
    except OSError as err:
        print(f"[!] Cannot bind {target}:{port} -> {err}")
        sys.exit(1)

    server.listen(5)
    print(f"[*] Listening on {target}:{port}")

    try:
        while True:
            client_socket, addr = server.accept()
            print(f"[*] Connection from {addr[0]}:{addr[1]}")
            t = threading.Thread(
                target=client_handler, args=(client_socket,), daemon=True
            )
            t.start()
    except KeyboardInterrupt:
        print("\n[*] Server shutting down.")
    finally:
        server.close()


def run_command(cmd):
    """Run a command and ALWAYS return bytes."""
    cmd = cmd.strip()
    if not cmd:
        return b""
    try:
        return subprocess.check_output(
            cmd, stderr=subprocess.STDOUT, shell=True, timeout=60
        )
    except subprocess.TimeoutExpired:
        return b"[!] Command timed out\n"                         # ASCII only
    except subprocess.CalledProcessError as e:
        # e.output holds the output produced before failure (bytes)
        return e.output if e.output else f"[!] Failed (code {e.returncode})\n".encode("utf-8")
    except Exception as e:
        return f"[!] Error: {e}\n".encode("utf-8")


def client_handler(client_socket):
    try:
        # ─── UPLOAD MODE ────────────────────────────────────────
        if upload_destination:
            client_socket.settimeout(DEFAULT_TIMEOUT)
            buf = b""
            try:
                while True:
                    data = client_socket.recv(4096)
                    if not data:              # EOF -> upload finished
                        break
                    buf += data
                    if len(buf) > MAX_UPLOAD:
                        client_socket.sendall(b"[!] File too large\n")
                        return
            except socket.timeout:
                pass

            if not buf:
                client_socket.sendall(b"[!] No data received\n")   # ASCII only
                return

            try:
                with open(upload_destination, "wb") as f:
                    f.write(buf)
                msg = f"[*] {len(buf)} bytes written to {upload_destination}\n"
                client_socket.sendall(msg.encode("utf-8"))
            except OSError as err:
                msg = f"[!] Failed to write {upload_destination}: {err}\n"
                client_socket.sendall(msg.encode("utf-8"))
            return

        # ─── EXECUTE MODE ───────────────────────────────────────
        if execute:
            client_socket.sendall(run_command(execute))
            return

        # ─── INTERACTIVE SHELL MODE ─────────────────────────────
        if command:
            while True:
                try:
                    client_socket.sendall(b"<DarkWire:#> ")

                    # Read until '\n' — but detect disconnection!
                    cmd_buffer = b""
                    while b"\n" not in cmd_buffer:
                        chunk = client_socket.recv(1024)
                        if not chunk:         # client left -> exit
                            return
                        cmd_buffer += chunk

                    cmd = cmd_buffer.decode(errors="replace").strip()
                    if cmd.lower() in ("exit", "quit"):
                        client_socket.sendall(b"bye\n")
                        return

                    response = run_command(cmd)
                    client_socket.sendall(response)
                    if response and not response.endswith(b"\n"):
                        client_socket.sendall(b"\n")

                except OSError:
                    return
    except Exception as err:
        print(f"[*] Handler error: {err}")
    finally:
        try:
            client_socket.close()
        except OSError:
            pass


# ─── Main ───────────────────────────────────────────────────────
def main():
    global listen, port, execute, command, upload_destination, target

    if not sys.argv[1:]:
        usage()

    try:
        opts, _ = getopt.getopt(
            sys.argv[1:],
            "hle:t:p:cu:",
            ["help", "listen", "execute=", "target=",
             "port=", "command", "upload="]
        )
    except getopt.GetoptError as err:
        print(f"[!] {err}")
        usage()

    for o, a in opts:
        if o in ("-h", "--help"):
            usage()
        elif o in ("-l", "--listen"):
            listen = True
        elif o in ("-e", "--execute"):
            execute = a
        elif o in ("-c", "--command"):
            command = True
        elif o in ("-u", "--upload"):
            upload_destination = a
        elif o in ("-t", "--target"):
            target = a
        elif o in ("-p", "--port"):
            try:
                port = int(a)
                if not 1 <= port <= 65535:
                    raise ValueError
            except ValueError:
                print("[!] Invalid port (1-65535).")
                sys.exit(1)
        else:
            # assert is stripped in -O mode -> use raise
            raise ValueError(f"Unhandled option: {o}")

    if listen:
        server_loop()
    elif target and port > 0:
        client_sender(interactive=command)
    else:
        print("[!] Need -l to listen, or -t and -p to connect.")
        usage()


if __name__ == "__main__":
    main()


```


## 7. Conclusion

BlackWire was developed as a practical exploration of TCP communication and remote administration concepts using Python.

The project brought together socket programming, multithreading, command-line argument parsing, subprocess management, and binary data transfer.

Building the application from standard library components provided a better understanding of how a client-server communication system works internally.

More importantly, the development process highlighted the security implications of exposing command execution and file operations through a network interface.

BlackWire remains an educational prototype and a foundation for studying network security, protocol design, and secure remote administration.

**Project:** BlackWire

**Type:** Educational TCP bind-shell prototype

**Language:** Python 3
