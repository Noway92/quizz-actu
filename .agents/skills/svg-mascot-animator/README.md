# 🎨 SVG Mascot Animator

[![AI Agent Skill](https://img.shields.io/badge/AI%20Skill-Claude%20%2F%20Antigravity%20%2F%20Cursor-8A2BE2.svg)](https://github.com/imMamdouhaboammar/svg-mascot-animator)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Engine: Anime.js v4](https://img.shields.io/badge/Engine-Anime.js%20v4-FF4B4B.svg)](https://animejs.com)
[![Output: CSS Keyframes](https://img.shields.io/badge/Export-Pre--Baked%20CSS%20Keyframes-264de4.svg)](#pre-baked-css-keyframes)

**SVG Mascot Animator** is an advanced AI agent skill and toolkit that transforms static SVG mascots, logos, icons, and characters into physics-driven animations.

It uses **Anime.js v4** spring solvers and mathematical equations for interactive runtime environments and bakes the exact same solver curves into pure CSS keyframes for standalone READMEs, docs, and zero-JS contexts.

---

## ⚡ Core Philosophy

> **"Convincing motion comes from equations, not hand-nudged keyframes."**

Instead of arbitrary easing, timing is calculated from real physical simulations:
- **Spring Solvers**: Damping, stiffness, and mass compute true settling durations.
- **Pendulum Harmonics**: Period calculated from physical pendulum length.
- **Parabolic Arc Trajectories**: Jump and bounce parabolas driven by gravity equations.
- **Dual Runtime & Baked CSS**: Interactive Anime.js v4 runtime scene AND pre-sampled, dependency-free CSS animations.

---

## 📂 Repository Structure

```text
svg-mascot-animator/
├── SKILL.md                          # Primary agent directives & animation physics guidelines
├── LICENSE                           # MIT License
├── README.md                         # Detailed documentation & workflow guide
├── assets/
│   └── runtime-scene.html            # Standalone interactive Anime.js v4 preview player
├── references/
│   ├── animejs.md                    # Anime.js v4 API patterns & timeline architecture
│   ├── contract.md                   # Visual styling & boundary contract
│   ├── physics.md                    # Analytical equations for bounce, spring, swing & inertia
│   └── rigging.md                    # SVG node tagging, transforms & pivot points
└── scripts/
    ├── setup.sh                      # Dependency installation & environment verification
    ├── inspect_svg.py                # Inspects SVG layers, hierarchies, IDs, and dimensions
    ├── check_asset.py                # Verifies SVG integrity, attributes, and tags
    ├── physics.py                    # Analytical physics calculation CLI
    └── bake.mjs                      # Bakes Anime.js easing curves into pure CSS @keyframes
```

---

## 🛠️ Quick Start & CLI Tools

### 1. Setup Environment
```bash
bash scripts/setup.sh
```

### 2. Inspect an SVG Mascot
```bash
python scripts/inspect_svg.py path/to/mascot.svg
```

### 3. Compute Physics Properties
```bash
python scripts/physics.py spring --mass 1.0 --stiffness 100 --damping 10
```

### 4. Bake Solver Curves into CSS Keyframes
```bash
node scripts/bake.mjs --easing "spring(1, 80, 10, 0)" --frames 60 > animated-mascot.css
```

---

## ⚡ Installation as an AI Skill

### Claude Code
```bash
mkdir -p ~/.claude/skills/svg-mascot-animator
git clone https://github.com/imMamdouhaboammar/svg-mascot-animator.git ~/.claude/skills/svg-mascot-animator
```

### Google Antigravity & Agent Kernel
```bash
mkdir -p ~/.gemini/antigravity/skills/svg-mascot-animator
git clone https://github.com/imMamdouhaboammar/svg-mascot-animator.git ~/.gemini/antigravity/skills/svg-mascot-animator
```

---

## 🚀 Usage & Prompt Triggers

```text
/svg-mascot-animator Animate this mascot SVG with a natural breathing idle and a spring bounce on hover
```

### Natural Triggers
- `حرك الـ mascot دي باستخدام Anime.js v4 وخلي النطة فيزيائية واقعية`
- `Bake a CSS keyframe animation for this logo to use in a GitHub README`
- `اعمل انيميشن SVG لعينين الماركوت بتغمز مع حركة ذيل متأرجحة`

---

## 👤 Author & Credits

- **Author**: Mamdouh Aboammar ([@imMamdouhaboammar](https://github.com/imMamdouhaboammar))
- **Brand**: PrePilot ([prepilot.cloud](https://prepilot.cloud))
- **License**: MIT
