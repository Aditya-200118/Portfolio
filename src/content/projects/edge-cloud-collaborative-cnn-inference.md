---
title: Edge-Cloud Collaborative CNN Inference
summary: A SPINN-inspired prototype for early-exit and split inference across an edge device and a remote server.
category: Systems project
role: Research and implementation
dateStart: 2025-09-01
dateEnd: 2025-12-01
featured: true
order: 2
stack:
  - PyTorch
  - CIFAR-10
  - VGG
  - LZ4
  - GPU profiling
highlights:
  - Implemented four multi-exit VGG models with confidence-based routing.
  - Trained 72 configurations and profiled 2,322 split paths.
  - Measured client and server latency, GPU power, and compressed activation size.
---

## Question

Where should a convolutional network stop locally or move computation to a server when accuracy, latency, power, and communication all matter?

## Implementation

I implemented an open-source, SPINN-inspired device-cloud inference prototype with four multi-exit VGG models. The system supports confidence-based early routing and automatically discovers candidate split points at ReLU layers.

I trained 72 CIFAR-10 configurations and built a GPU profiler that recorded 2,322 split-path measurements. The measurements cover client and server latency, GPU power, and LZ4-compressed activation size rather than reporting accuracy alone.

## Result

The best VGG16 run reached 84.1% final-exit accuracy. More importantly, the project produced a measurement set for comparing early exits and offloading decisions under realistic compute and transfer costs.
