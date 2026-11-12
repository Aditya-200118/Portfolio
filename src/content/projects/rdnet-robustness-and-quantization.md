---
title: RDNet Fine-Tuning and INT8 Quantization
summary: A model evaluation study combining CIFAR-10 fine-tuning, ONNX Runtime quantization, and robustness benchmarks.
category: Model evaluation
role: Research and implementation
dateStart: 2025-03-01
dateEnd: 2025-05-01
featured: true
order: 3
stack:
  - PyTorch
  - ONNX Runtime
  - CIFAR-10
  - Foolbox
highlights:
  - Fine-tuned RDNet-Tiny to 93.86 percent CIFAR-10 accuracy.
  - Reduced model size from 87.19 MB to 24.56 MB with INT8 quantization.
  - Benchmarked FP32 and INT8 behavior across four attack families.
---

## Question

How much model size can be removed through post-training quantization while preserving useful accuracy, and what changes become visible under adversarial evaluation?

## Implementation

I fine-tuned an ImageNet-1K-pretrained RDNet-Tiny on CIFAR-10, exported the trained model, and applied ONNX Runtime INT8 quantization. The evaluation compared FP32 and INT8 models across accuracy, model size, speed, and four attack families.

## Result

The fine-tuned FP32 model reached 93.86% CIFAR-10 accuracy. INT8 quantization reduced its size from 87.19 MB to 24.56 MB while retaining 91.93% accuracy. The accompanying robustness benchmark documented how the compressed and original models behaved beyond clean test accuracy.
