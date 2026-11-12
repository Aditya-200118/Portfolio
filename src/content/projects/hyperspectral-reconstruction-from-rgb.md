---
title: Hyperspectral Reconstruction from RGB
summary: A PyTorch pipeline for reconstructing 31-band hyperspectral images from RGB inputs and benchmarking augmentation and model choices.
category: Independent research
role: Research and implementation
dateStart: 2026-01-01
dateEnd: 2026-05-01
featured: true
order: 1
stack:
  - PyTorch
  - SLURM
  - MST and MST++
  - CAVE
  - CSV and JSON logging
highlights:
  - Built a complete 31-band reconstruction pipeline from RGB inputs.
  - Automated eight GPU benchmark configurations with resumable runs.
  - Improved best observed validation PSNR from 33.48 dB to 34.27 dB.
---

## Question

Can a compact, reproducible pipeline improve hyperspectral reconstruction from ordinary RGB inputs while making it clear which training choices produce the gain?

## Implementation

I built a PyTorch pipeline for 31-band reconstruction from RGB. It combines CAVE dataset preprocessing, on-the-fly spectral augmentation, MST and MST++ residual models, differentiable RGB reprojection, and evaluation across multiple reconstruction metrics.

The benchmark covered eight GPU configurations through SLURM arrays. Each run used configuration hashing, resumable checkpoints, CSV and JSON logs, best-checkpoint selection, and validation fallbacks so interrupted or incomplete runs could be identified and resumed.

## Result

On-the-fly augmentation improved the best observed validation PSNR from 33.48 dB to 34.27 dB, a gain of 0.80 dB. Full-validation diagnostics also exposed late-training degradation that would have been missed by keeping only the final checkpoint.
