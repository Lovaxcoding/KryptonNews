---
title: "Understanding Cross-Site Scripting"
description: "An introduction to XSS vulnerabilities, their causes and exploitation contexts."
pubDate: 2026-12-22
category: "Web Security"
tags:
  - XSS
  - Web Security
  - OWASP
author: "Kryptonite"
draft: false
---

# Understanding Cross-Site Scripting

Cross-Site Scripting (XSS) is a web security vulnerability that allows an attacker to inject malicious scripts into web pages viewed by other users. These scripts execute in the victim’s browser under the trusted origin of the vulnerable application, enabling theft of cookies/session tokens, keylogging, phishing, or actions performed on behalf of the user.

![XSS illustration](../../assets/images/articles/xss_cover.png)

## Introduction

This article explores the fundamentals of XSS, its different types, common exploitation scenarios, and prevention techniques. XSS remains one of the most prevalent web vulnerabilities (consistently ranked high in OWASP Top 10) because modern applications frequently mix untrusted user input with HTML, JavaScript, or DOM operations.

## Types of XSS

### 1. Reflected XSS (Non-Persistent)

The malicious payload is included in the current HTTP request (usually a query parameter or form field) and is immediately reflected in the response without proper encoding.

**Classic scenario**  
A search page that echoes the search term:

```
https://vulnerable.site/search?q=<script>alert(document.domain)</script>
```

If the application outputs the value of `q` directly into the HTML, the script executes for the user who clicked the crafted link.

### 2. Stored XSS (Persistent)

The payload is permanently stored on the server (database, comment system, user profile, ticket, etc.) and later rendered to other users.

This is usually more dangerous because every visitor of the affected page becomes a victim without needing to click a special link.

### 3. DOM-based XSS

The vulnerability exists entirely in client-side JavaScript. The payload never needs to reach the server (or is not reflected by the server). A source (e.g. `location.hash`, `location.search`, `postMessage`, `document.referrer`) flows into a dangerous sink (`innerHTML`, `document.write`, `eval`, `setTimeout` with a string, etc.).

Example of a dangerous pattern:

```javascript
// Vulnerable
const hash = location.hash.substring(1);
document.getElementById("output").innerHTML = hash;
```

### 4. Blind XSS

A special case of stored XSS where the payload is executed in a context the attacker cannot directly observe (admin panel, support ticket backend, log viewer, etc.). Detection usually relies on out-of-band callbacks (XSS Hunter, ezXSS, Burp Collaborator, etc.).

## Code Examples

### Safe rendering (JavaScript)

```javascript title="safe-rendering.js"
const output = document.querySelector("#output");
// Prefer textContent over innerHTML
output.textContent = userInput;

// Or create elements safely
const div = document.createElement("div");
div.textContent = userInput;
output.appendChild(div);
```

### Basic input sanitization (Python – incomplete protection)

```python title="sanitize.py"
def sanitize_input(value: str) -> str:
    # Simple strip is not enough against XSS
    return value.strip()
```

> **Note** : Input sanitization alone is rarely sufficient. Prefer context-aware output encoding.

### Dangerous pattern (for educational purposes)

```python title="exploit.py" {2-3}
def exploit():
    payload = b"A" * 64
    payload += b"B" * 8
    return payload
```

### Example of a classic XSS payload (for testing only)

```html
<script>alert('XSS')</script>
<img src=x onerror=alert(1)>
<svg/onload=alert(1)>
```

## Prevention Techniques

1. **Context-aware Output Encoding** (primary defense)  
   Encode data according to the context in which it is inserted:
   - HTML body → HTML entity encoding
   - HTML attribute → attribute encoding
   - JavaScript string → JavaScript encoding
   - URL → URL encoding

2. **Use safe APIs**  
   Prefer `textContent`, `setAttribute` with proper values, or framework auto-escaping (React, Vue, Angular, Jinja2 with autoescape, etc.).

3. **HTML Sanitization**  
   When rich HTML is required, use a well-maintained sanitizer such as **DOMPurify**.

4. **Content Security Policy (CSP)**  
   A strict CSP (especially with nonces or hashes) acts as a strong second line of defense:

   ```
   Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-...'
   ```

5. **Trusted Types** (modern browsers)  
   Makes dangerous sinks refuse plain strings.

6. **HttpOnly + Secure cookies**  
   Reduces the impact of successful XSS (session tokens become inaccessible to JavaScript).

## References & Further Reading

- **PayloadsAllTheThings – XSS Injection**  
  https://github.com/swisskyrepo/PayloadsAllTheThings/tree/master/XSS%20Injection  
  (Excellent collection of payloads, bypasses, and techniques)

- OWASP Cross Site Scripting (XSS)  
  https://owasp.org/www-community/attacks/xss/

- OWASP Types of Cross-Site Scripting  
  https://owasp.org/www-community/Types_of_Cross-Site_Scripting

- OWASP XSS Prevention Cheat Sheet  
  https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

- OWASP XSS Filter Evasion Cheat Sheet  
  https://cheatsheetseries.owasp.org/cheatsheets/XSS_Filter_Evasion_Cheat_Sheet.html

- PortSwigger Web Security Academy – XSS  
  https://portswigger.net/web-security/cross-site-scripting
