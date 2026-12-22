---
title: "Centaurus — Development of a TCP Traffic Interception Proxy"
description: "A technical exploration of building a lightweight TCP proxy in Python, covering socket programming, bidirectional stream forwarding, concurrency, traffic inspection, and connection management."
pubDate: 2026-12-22
category: "Network Security"
researchArea: "Network Programming and Traffic Interception"
technologies:
  - Python
  - TCP/IP
  - Socket Programming
  - Multithreading
  - Select
  - Network Traffic Analysis
tags:
  - Python
  - TCP
  - Proxy
  - Network Security
  - Socket Programming
  - Traffic Interception
  - Reverse Engineering
status: "completed"
draft: false
---

# Centaurus — Development of a TCP Traffic Interception Proxy

## 1. Introduction

Centaurus is a lightweight TCP traffic interception proxy developed in Python. Its purpose is to sit between a client and a remote TCP service, allowing network traffic to be inspected and optionally modified before being forwarded.

The project explores low-level network programming concepts through Python's standard library, particularly socket communication, TCP stream handling, concurrent connections, and bidirectional data forwarding.

Rather than relying on an existing proxy framework, the implementation uses Python's native networking primitives to provide a clearer understanding of how traffic interception works at the transport layer.

### Project objectives

The main objectives were:

- Implement a TCP server capable of accepting incoming client connections.
- Establish corresponding connections to remote services.
- Forward data bidirectionally between both endpoints.
- Inspect transmitted and received data through hexadecimal dumps.
- Introduce request and response handlers for future traffic manipulation.
- Support multiple simultaneous client connections.
- Handle connection termination and basic network errors.

## 2. Architecture and Design

Centaurus follows an intermediary architecture in which the proxy maintains two independent TCP connections.

One connection is established between the original client and the proxy. The second connects the proxy to the remote destination.

All application data passes through the proxy before reaching its destination.

```text
                 TCP CONNECTION
        ┌────────────────────────────┐
        │                            │
        ▼                            │
┌──────────────┐       ┌─────────────────────┐
│              │       │                     │
│    Client    │──────▶│      Centaurus      │
│              │       │                     │
└──────────────┘       │   Request Handler   │
                       │          │          │
                       │          ▼          │
                       │   Response Handler  │
                       │                     │
                       └──────────┬──────────┘
                                  │
                                  ▼
                       ┌─────────────────────┐
                       │                     │
                       │   Remote Service    │
                       │                     │
                       └─────────────────────┘
````

The implementation is divided into several logical components:

| Component            | Responsibility                                      |
| -------------------- | --------------------------------------------------- |
| `banner()`           | Displays project information.                       |
| `server_loop()`      | Creates the listening socket and accepts clients.   |
| `proxy_handler()`    | Manages an individual proxied connection.           |
| `hexdump()`          | Displays intercepted data in hexadecimal and ASCII. |
| `request_handler()`  | Processes client-to-server traffic.                 |
| `response_handler()` | Processes server-to-client traffic.                 |
| `main()`             | Parses command-line arguments and starts the proxy. |

## **3. Development Process**

### **3.1. Establishing the TCP Server**

The first step was implementing a TCP server using Python's `socket` module.

The server uses IPv4 and the TCP transport protocol:

```
server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
```

`AF_INET` specifies IPv4 addressing, while `SOCK_STREAM` creates a stream-oriented socket.

The `SO_REUSEADDR` option allows the address to be reused when restarting the application, avoiding some common issues associated with sockets remaining in the `TIME_WAIT` state.

The server then binds to the configured local address and starts listening:

```
server.bind((local_host, local_port))server.listen(5)
```

The listening loop continuously accepts incoming connections:

```
client_socket, addr = server.accept()
```

Each accepted connection is delegated to a separate thread.

### **3.2. Introducing Concurrent Connections**

A proxy should not stop accepting new clients while processing an existing connection.

To address this, Centaurus uses Python's `threading` module.

```
proxy_thread = threading.Thread(    target=proxy_handler,    args=(client_socket, remote_host, remote_port, receive_first),    daemon=True)proxy_thread.start()
```

Each client receives its own execution thread.

This design allows several independent proxy sessions to operate concurrently without requiring a separate process for each connection.

The `daemon=True` option means these threads do not prevent the Python process from terminating.

### **3.3. Establishing the Remote Connection**

After accepting a client, the proxy establishes a second TCP connection to the destination.

```
remote_socket = socket.create_connection(    (remote_host, remote_port),    timeout=5)
```

At this point, the proxy maintains two sockets:

- `client_socket`: communication with the original client.
- `remote_socket`: communication with the remote service.

The proxy can now relay traffic between both endpoints.

A five-second connection timeout prevents the connection attempt from waiting indefinitely.

### **3.4. Implementing Bidirectional Forwarding**

The central component of Centaurus is its bidirectional forwarding mechanism.

Both sockets are configured as non-blocking:

```
remote_socket.setblocking(False)client_socket.setblocking(False)
```

The `select` module is then used to monitor socket readability:

```
readable, _, exceptional = select.select(    sockets, [], sockets, 1)
```

This allows the proxy to determine which socket has incoming data without continuously blocking on a particular connection.

When data arrives from the client, it is processed by the request handler and forwarded to the remote service.

When data arrives from the remote service, it is processed by the response handler and forwarded to the client.

The direction of the traffic determines which handler is called:

```
if current_socket is client_socket:    data = request_handler(data)    destination = remote_socketelse:    data = response_handler(data)    destination = client_socket
```

The forwarding operation is performed with:

```
if data:    destination.sendall(data)
```

This creates a transparent forwarding path between the two TCP endpoints, provided that the handlers leave the data unchanged.

### **3.5. Inspecting Network Traffic**

One of the main features of Centaurus is its ability to display intercepted data.

The `hexdump()` function converts received bytes into a readable hexadecimal representation alongside their printable ASCII equivalents.

```
def hexdump(src, length=16):    result = []    for i in range(0, len(src), length):        s = src[i:i + length]        hexa = ' '.join(f'{x:02X}' for x in s)        text = ''.join(            chr(x) if 0x20 <= x < 0x7F else '.'            for x in s        )        result.append(            f'{i:04X}  {hexa:<{length * 3}}  {text}'        )    print('\n'.join(result))
```

For every received data chunk, the proxy displays:

- The byte offset within the displayed chunk.
- The hexadecimal representation of each byte.
- A printable ASCII representation.
- A dot for bytes outside the printable ASCII range.

This approach is useful when investigating protocols, examining raw application data, and understanding how information is represented at the byte level.

It is important to note that TCP is a byte stream. Individual `recv()` calls do not necessarily correspond to complete application messages or protocol packets.

### **3.6. Adding Request and Response Processing Hooks**

Centaurus introduces two dedicated functions:

```
def request_handler(buffer):    return bufferdef response_handler(buffer):    return buffer
```

At this stage, both functions return the original buffer without modification.

Their purpose is architectural: they separate traffic inspection and potential transformation from the forwarding mechanism.

This creates two natural extension points:

- `request_handler()` for client-to-server traffic.
- `response_handler()` for server-to-client traffic.

Future implementations could use these hooks to inspect protocol fields, modify application data, or implement controlled traffic manipulation.

Any transformation must account for the application protocol and the fact that TCP data can arrive in arbitrary chunks.

### **3.7. Implementing the Receive-First Option**

Some protocols or services send data immediately after a connection is established.

Centaurus provides a `receive_first` option to handle this scenario.

When enabled, the proxy attempts to receive an initial response from the remote service before entering the regular forwarding loop.

```
if receive_first:    remote_socket.settimeout(2)    try:        remote_buffer = remote_socket.recv(4096)        if remote_buffer:            remote_buffer = response_handler(remote_buffer)            if remote_buffer:                client_socket.sendall(remote_buffer)    except socket.timeout:        pass    finally:        remote_socket.setblocking(False)
```

This behavior is useful when the remote service sends an initial banner or greeting.

The timeout prevents the proxy from waiting indefinitely if the remote endpoint does not send anything immediately.

Once the initial receive operation is complete, the socket returns to non-blocking mode.

### **3.8. Managing Connection Termination**

Connection management is essential for avoiding unnecessary resource consumption.

When `recv()` returns an empty byte string, it indicates that the peer has closed its sending side of the connection.

Centaurus removes that socket from the list of monitored sockets:

```
if not data:    sockets.remove(current_socket)
```

It then attempts to shut down the corresponding destination's writing side:

```
destination.shutdown(socket.SHUT_WR)
```

This preserves TCP half-close semantics: one direction can stop transmitting while the other direction may still have data to send.

Finally, both sockets are closed in the `finally` block.

The implementation also handles common connection-related exceptions, including `ConnectionError` and `OSError`.

## **4. Command-Line Interface**

Centaurus receives its configuration through command-line arguments.

The expected syntax is:

```
python3 proxy_centaurus.py \
    [localhost] \
    [localport] \
    [remotehost] \
    [remoteport] \
    [receive_first]
```

Example:

```
python3 proxy_centaurus.py \
    127.0.0.1 \
    9000 \
    127.0.0.1 \
    8080 \
    True
```

This configuration instructs Centaurus to:

1. Listen on `127.0.0.1:9000`.
2. Connect incoming clients to `127.0.0.1:8080`.
3. Attempt to receive initial data from the remote service.

The final argument accepts a case-insensitive `true` value. Other values disable the receive-first behavior.

## **5. Testing and Validation**

The proxy can be tested in an isolated environment using a local TCP service.

A simple test setup consists of:

- One TCP service acting as the remote destination.
- One Centaurus instance listening on another local port.
- One client connecting to Centaurus.

For example, a temporary TCP service can be started with Netcat:

```
nc -lv 127.0.0.1 8080
```

In another terminal, start Centaurus:

```
python3 proxy_centaurus.py 127.0.0.1 9000 127.0.0.1 8080 False
```

Then connect a client:

```
nc 127.0.0.1 9000
```

Data sent by the client should be visible in the proxy output and forwarded to the remote service.

The reverse direction can also be tested by sending data from the remote endpoint.

### **Validation objectives**

| Test                     | Expected behavior                                 |
| ------------------------ | ------------------------------------------------- |
| Local connection         | Centaurus accepts the client.                     |
| Remote connection        | The proxy establishes the destination connection. |
| Client-to-server traffic | Data is inspected and forwarded.                  |
| Server-to-client traffic | Responses are inspected and forwarded.            |
| Multiple clients         | Independent connections are handled concurrently. |
| Receive-first enabled    | Initial remote data is requested.                 |
| Client disconnect        | The corresponding connection is cleaned up.       |
| Invalid destination      | A connection error is reported.                   |

These are validation scenarios for the implementation; they should not be interpreted as a record of completed test results.

## **6. Current Limitations**

Centaurus is an initial implementation intended to explore TCP interception and forwarding. Several aspects require further work before it can be considered a robust general-purpose proxy.

### **6.1. Non-blocking Socket Writes**

The forwarding mechanism currently uses `sendall()` on non-blocking sockets.

A non-blocking socket may accept only part of the data or raise `BlockingIOError` when its send buffer is full.

A more robust implementation should maintain outgoing buffers and monitor socket writability through `select()`.

### **6.2. TCP Stream Reassembly**

The proxy processes data in chunks of up to 4096 bytes.

TCP does not preserve application message boundaries. A single application message may arrive across several `recv()` calls, while several messages may also arrive together.

Protocol-aware processing therefore requires buffering and application-level framing.

### **6.3. Resource Management**

The current architecture creates one thread per client connection.

Although simple and effective for an initial prototype, this approach may become expensive with a large number of simultaneous connections.

A scalable implementation could use a centralized event loop with non-blocking sockets.

### **6.4. Error Handling and Logging**

The current implementation uses basic console output.

Future versions could introduce structured logging, connection identifiers, configurable verbosity, and more detailed error reporting.

### **6.5. Protocol and Encryption Support**

Centaurus operates at the TCP stream level. It does not currently implement protocol-specific parsing or TLS interception.

Encrypted application traffic remains encrypted unless a separate, explicitly configured and authorized TLS inspection mechanism is introduced.

## **7. Future Development**

Potential improvements include:

- Implementing reliable non-blocking writes with output buffers.
- Adding protocol-aware stream reassembly.
- Supporting configurable traffic filters.
- Introducing structured logging and connection tracking.
- Adding IPv6 support.
- Improving scalability through an event-driven architecture.
- Implementing protocol-specific analyzers.
- Adding controlled request and response modification.
- Developing automated integration tests.

These improvements would progressively transform Centaurus from a basic TCP forwarding prototype into a more capable network traffic analysis tool.

## **8. Conclusion**

Developing Centaurus provided an opportunity to explore the foundations of TCP communication using Python's standard library.

The project combines socket programming, multithreading, non-blocking I/O, traffic inspection, and bidirectional stream forwarding into a small and extensible implementation.

More importantly, it establishes a practical foundation for understanding how intermediary network components operate and how raw TCP traffic can be observed and processed.

Centaurus is intended as a learning and experimentation project for network programming, traffic analysis, and security research.
