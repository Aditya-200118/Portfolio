export const homeQuote =
  'If we let ourselves, we shall always be waiting for some distraction or other to end before we can really get down to our work. The only people who achieve much are those who want knowledge so badly that they seek it while the conditions are still unfavorable. Favorable conditions never come.';

export const intro =
  'I work on optimization, computer vision, and the engineering required to run dependable machine learning experiments. I recently completed an M.S. in Computer Science at the University of Georgia.';

export const focusAreas = [
  {
    title: 'Optimization',
    body: 'Zeroth-order fine-tuning for language and vision models, including optimizer behavior, numerical stability, and forward-only training.',
  },
  {
    title: 'Experiment engineering',
    body: 'PyTorch, SLURM, and Optuna workflows for large searches, reproducible comparisons, saved progress, and practical debugging.',
  },
  {
    title: 'Efficient machine learning',
    body: 'Quantization, model profiling, edge-cloud inference, and evaluation under compute and communication constraints.',
  },
];

export const education = [
  {
    school: 'University of Georgia',
    degree: 'M.S. Computer Science',
    location: 'Athens, GA',
    dates: 'Aug. 2024 - Aug. 2026',
    detail:
      'GPA 3.90/4.00. Selected coursework: Computer Vision, Advanced Data-Intensive Computing, Algorithms, Operating Systems, Software Engineering, and Efficient Deep Learning.',
  },
  {
    school: 'Rajasthan Technical University',
    degree: 'B.Tech. Computer Science and Engineering',
    location: 'Jaipur, India',
    dates: 'Aug. 2019 - June 2023',
    detail: 'GPA 8.88/10.0.',
  },
];

export const experience = [
  {
    title: 'Graduate Research Assistant',
    org: 'University of Georgia',
    location: 'Athens, GA',
    dates: 'May 2026 - Aug. 2026',
    summary: 'Zeroth-order optimizers for transformer fine-tuning. Advisor: Dr. Jaewoo Lee.',
    points: [
      'Combined separate optimizer repositories into a PyTorch and Hugging Face training codebase used by the lab across RoBERTa-large and OPT models.',
      'Contributed optimizer ideas that reached comparable accuracy in up to 20% fewer optimization steps than the baseline.',
      'Built SLURM and Optuna workflows for searches spanning more than 5,000 configurations, with saved progress, trial pruning, and result summaries.',
      'Updated deprecated Transformers interfaces, fixed shared-storage locking, and added diagnostics for reproducing numerical failures.',
    ],
  },
  {
    title: 'Graduate Researcher',
    org: 'University of Georgia',
    location: 'Athens, GA',
    dates: 'Aug. 2025 - Aug. 2026',
    summary: 'Zeroth-order optimization for vision. Advisor: Dr. Geng Yuan.',
    points: [
      'Implemented vision fine-tuning with seven zeroth-order optimizers, supporting head-only, full-model, and LoRA training with automated Optuna and SLURM experiments.',
      'Reached 93.75% mean CIFAR-10 test accuracy through forward-only classifier-head fine-tuning on ConvNeXt-Tiny.',
      'Improved ViT-Tiny/16 Gaussian-noise test accuracy from 65.07% to 88.52% through corruption-specific forward-only fine-tuning.',
      'Built gradient-estimate, feature-separation, and curvature diagnostics, and corrected precision, freezing, and LoRA state-loading issues.',
    ],
  },
  {
    title: 'Software Engineer Intern',
    org: 'Ericsson India',
    location: 'Remote',
    dates: 'May 2025 - July 2025',
    summary: '5G traffic forecasting and data preparation.',
    points: [
      'Built a forecasting pipeline that compressed more than 22 GB of packet captures across six application categories into 2.2 GB of model-ready Parquet data.',
      'Added lag, rolling, and cyclical features over five-minute windows and implemented a PyTorch LSTM for sequential forecasting.',
    ],
  },
];

export const skillGroups = [
  {
    label: 'Programming and systems',
    items: ['Python', 'Bash', 'SQL', 'Linux', 'Git'],
  },
  {
    label: 'ML frameworks',
    items: ['PyTorch', 'Hugging Face Transformers', 'ONNX Runtime', 'scikit-learn', 'Optuna'],
  },
  {
    label: 'ML engineering',
    items: [
      'SLURM',
      'High-Performance Computing',
      'Experiment Automation',
      'Hyperparameter Optimization',
      'Mixed-Precision Training',
      'Testing and Debugging',
      'Model Profiling',
    ],
  },
  {
    label: 'Methods',
    items: [
      'Deep Learning',
      'Computer Vision',
      'Model Fine-Tuning',
      'Zeroth-Order Optimization',
      'Quantization',
      'LoRA',
      'Parameter-Efficient Fine-Tuning',
    ],
  },
  {
    label: 'Data',
    items: ['Pandas', 'NumPy', 'Parquet'],
  },
];

export const contactLinks = [
  {
    label: 'Email',
    value: 'adityabhargava2001@gmail.com',
    href: 'mailto:adityabhargava2001@gmail.com',
  },
  {
    label: 'GitHub',
    value: 'github.com/Aditya-200118',
    href: 'https://github.com/Aditya-200118',
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/in/adibhargava29',
    href: 'https://www.linkedin.com/in/adibhargava29',
  },
];
