---
title: "Chronicle — Heap Use-After-Free"
description: "A technical walkthrough of a heap exploitation challenge."
pubDate: 2026-12-22
category: "Binary Exploitation"
tags:
  - Pwn
  - Heap
  - UAF
author: "Kryptonite"
draft: false
ctfName: "BackdoorCTF"
ctfYear: 2025
challengeName: "Chronicle"
difficulty: "Hard"
points: 381
---

# Chronicle

This write-up explores a heap Use-After-Free vulnerability
and the exploitation techniques used to solve the challenge.

## Initial Analysis

We begin by examining the binary protections,
program behavior and available attack surface.
