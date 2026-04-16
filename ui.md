# 🌌 VisionForge — UI Design System
>
> Codename: **ANTIGRAVITY** | Glassmorphism + Parallax + Scroll-Triggered Animation

---

## 1. DESIGN PHILOSOPHY — ANTIGRAVITY

**Antigravity** is a design language built around the feeling that interface elements exist in **weightless space** — floating, transparent, layered, and breathing. Nothing is flat. Nothing is static. The UI feels like looking through glass at layers suspended in a deep-field environment.

**Three pillars:**

1. **Glass** — Every card, panel, and modal is a frosted glass surface. Light passes through it, blurs what's behind it, and refracts at the edges.
2. **Depth** — Parallax scrolling creates the illusion that elements exist on different Z-layers in 3D space. Background moves slower than foreground.
3. **Gravity Response** — Elements respond to scroll position, cursor position, and viewport entrance as if reacting to an invisible gravitational force.

---

## 2. COLOR SYSTEM

### Dark Theme (Default)

```css
--bg-void: #020408;           /* deepest background — almost black with blue tint */
--bg-deep: #060c18;           /* main page background */
--bg-surface: #0a1428;        /* card/panel background base */

/* Glass layers */
--glass-primary: rgba(10, 25, 60, 0.45);     /* main glass panels */
--glass-secondary: rgba(15, 35, 80, 0.35);   /* nested glass elements */
--glass-hover: rgba(20, 45, 100, 0.55);      /* hover state glass */
--glass-border: rgba(100, 160, 255, 0.15);   /* glass edge highlight */
--glass-border-bright: rgba(120, 180, 255, 0.35); /* active/focused glass edge */

/* Neon accents */
--neon-blue: #4f9eff;         /* primary action color */
--neon-violet: #a855f7;       /* secondary accent */
--neon-cyan: #22d3ee;         /* success / active state */
--neon-orange: #fb923c;       /* warning */
--neon-red: #f87171;          /* error / destructive */
--neon-green: #4ade80;        /* GPU active / success metric */

/* Glow variants (for box-shadow) */
--glow-blue: 0 0 20px rgba(79, 158, 255, 0.4), 0 0 60px rgba(79, 158, 255, 0.15);
--glow-violet: 0 0 20px rgba(168, 85, 247, 0.4), 0 0 60px rgba(168, 85, 247, 0.15);
--glow-cyan: 0 0 20px rgba(34, 211, 238, 0.4), 0 0 60px rgba(34, 211, 238, 0.15);

/* Text */
--text-primary: rgba(220, 235, 255, 0.95);
--text-secondary: rgba(160, 185, 220, 0.75);
--text-muted: rgba(100, 130, 170, 0.55);
--text-accent: #4f9eff;
```

### Light Theme (Optional Toggle)

```css
--bg-void: #f0f4ff;
--bg-deep: #e8eef8;
--glass-primary: rgba(255, 255, 255, 0.55);
--glass-border: rgba(100, 140, 220, 0.25);
--text-primary: rgba(15, 30, 60, 0.95);
--text-secondary: rgba(40, 70, 120, 0.7);
```

---

## 3. TYPOGRAPHY

```css
/* Primary font — geometric, technical */
--font-display: 'Space Grotesk', 'Inter', system-ui;

/* Mono font — for code snippets, metrics, IDs */
--font-mono: 'JetBrains Mono', 'Fira Code', monospace;

/* Scale */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */
--text-4xl: 2.25rem;   /* 36px */
--text-hero: 3.5rem;   /* 56px — dashboard hero */
```

---

## 4. GLASSMORPHISM — COMPONENT SPEC

### Glass Card (Base)

```css
.glass-card {
  background: var(--glass-primary);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow:
    0 8px 32px rgba(0, 0, 20, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 -1px 0 rgba(0, 0, 0, 0.2);
  transition: all 0.3s cubic-bezier(0.23, 1, 0.32, 1);
}

.glass-card:hover {
  background: var(--glass-hover);
  border-color: var(--glass-border-bright);
  box-shadow:
    0 12px 48px rgba(0, 0, 30, 0.7),
    var(--glow-blue),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
  transform: translateY(-2px);
}
```

### Glass Panel (Sidebar / Navigation)

```css
.glass-panel {
  background: rgba(8, 18, 40, 0.65);
  backdrop-filter: blur(32px) saturate(200%);
  border-right: 1px solid var(--glass-border);
  box-shadow: 4px 0 24px rgba(0, 0, 0, 0.4);
}
```

### Glass Modal / Overlay

```css
.glass-modal {
  background: rgba(10, 22, 50, 0.75);
  backdrop-filter: blur(40px) saturate(220%);
  border: 1px solid var(--glass-border-bright);
  border-radius: 24px;
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.8),
    var(--glow-violet),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}
```

### Glass Button (Primary)

```css
.btn-glass-primary {
  background: rgba(79, 158, 255, 0.15);
  border: 1px solid rgba(79, 158, 255, 0.4);
  backdrop-filter: blur(12px);
  color: var(--neon-blue);
  border-radius: 10px;
  padding: 10px 20px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: all 0.25s ease;
}

.btn-glass-primary:hover {
  background: rgba(79, 158, 255, 0.28);
  border-color: var(--neon-blue);
  box-shadow: var(--glow-blue);
  transform: translateY(-1px);
}
```

### Neon Badge / Tag

```css
.badge-neon {
  background: rgba(79, 158, 255, 0.1);
  border: 1px solid rgba(79, 158, 255, 0.3);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--neon-blue);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
```

### Progress Bar

```css
.progress-glass {
  background: rgba(255, 255, 255, 0.06);
  border-radius: 100px;
  overflow: hidden;
  height: 6px;
}

.progress-fill {
  height: 100%;
  border-radius: 100px;
  background: linear-gradient(90deg, var(--neon-blue), var(--neon-cyan));
  box-shadow: 0 0 10px rgba(79, 158, 255, 0.6);
  transition: width 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
```

---

## 5. PARALLAX SCROLLING — SYSTEM

VisionForge uses a **3-layer parallax system** on the Dashboard and Landing page.

### Layer Map

```
Z-Layer  | Speed  | Content
---------|--------|------------------------------------------------------------
Layer 0  | 0.0x   | Fixed grid/noise background texture (CSS background-image)
Layer 1  | 0.2x   | Deep nebula / particle field (canvas or CSS blobs)
Layer 2  | 0.5x   | Mid-field floating orbs (large blurred radial gradients)
Layer 3  | 0.8x   | Feature section backgrounds / grid lines
Layer 4  | 1.0x   | Main content (normal scroll speed)
Layer 5  | 1.2x   | Foreground decorative elements (scroll slightly faster)
```

### Implementation Pattern

```javascript
// ParallaxProvider.jsx
import { useEffect, useRef } from 'react';

export function useParallax(speed = 0.5) {
  const ref = useRef(null);
  
  useEffect(() => {
    const el = ref.current;
    const handleScroll = () => {
      const scrollY = window.scrollY;
      el.style.transform = `translateY(${scrollY * speed}px)`;
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [speed]);
  
  return ref;
}
```

### Background Blob System

```css
.parallax-blob {
  position: fixed;
  border-radius: 50%;
  filter: blur(120px);
  pointer-events: none;
  opacity: 0.35;
  will-change: transform;
}

.blob-blue {
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(79, 158, 255, 0.6) 0%, transparent 70%);
  top: -100px;
  left: -100px;
}

.blob-violet {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.5) 0%, transparent 70%);
  top: 40%;
  right: -80px;
}

.blob-cyan {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, rgba(34, 211, 238, 0.4) 0%, transparent 70%);
  bottom: 10%;
  left: 30%;
}
```

---

## 6. SCROLL-TRIGGERED ANIMATIONS

All scroll-triggered animations use **Intersection Observer** with Framer Motion or pure CSS animation classes.

### Entry Animations

```css
/* Fade up — most common entrance */
.anim-fade-up {
  opacity: 0;
  transform: translateY(40px);
  transition: opacity 0.7s cubic-bezier(0.23, 1, 0.32, 1),
              transform 0.7s cubic-bezier(0.23, 1, 0.32, 1);
}

.anim-fade-up.visible {
  opacity: 1;
  transform: translateY(0);
}

/* Fade in from left */
.anim-slide-right {
  opacity: 0;
  transform: translateX(-50px);
  transition: opacity 0.6s ease, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

/* Scale in — for cards */
.anim-scale-in {
  opacity: 0;
  transform: scale(0.92);
  transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Glow pulse — for active elements */
@keyframes glow-pulse {
  0%, 100% { box-shadow: 0 0 15px rgba(79, 158, 255, 0.3); }
  50%       { box-shadow: 0 0 35px rgba(79, 158, 255, 0.7); }
}

/* Shimmer — loading skeleton */
@keyframes shimmer {
  0%   { background-position: -200% center; }
  100% { background-position: 200% center; }
}
```

### Staggered Card Grid

```javascript
// Framer Motion staggered children
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.96 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.5, ease: [0.23, 1, 0.32, 1] }
  }
};
```

### Scroll-Triggered Counter (Metrics)

```javascript
// AnimatedNumber.jsx — counts up when enters viewport
function AnimatedNumber({ target, duration = 1.5 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Animate from 0 to target over duration
        const startTime = performance.now();
        const tick = (now) => {
          const elapsed = (now - startTime) / (duration * 1000);
          setCount(Math.min(Math.round(elapsed * target), target));
          if (elapsed < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration]);
  
  return <span ref={ref}>{count.toLocaleString()}</span>;
}
```

---

## 7. PAGE-BY-PAGE ANIMATION SPEC

### Dashboard (Home)

| Element | Animation | Trigger |
|---|---|---|
| Hero title | Fade up + letter spacing expand | Page load, 200ms delay |
| Hero subtitle | Fade up | 400ms delay |
| GPU status pill | Scale in + glow pulse | 600ms delay |
| Project cards | Staggered scale-in grid | On scroll |
| Stats bar (images, annotations) | Count-up numbers | On scroll |
| Background blobs | Slow drift (CSS animation, 20s loop) | Always |

### Annotation Canvas

| Element | Animation | Trigger |
|---|---|---|
| Canvas mount | Fade in | Page load |
| Toolbar icons | Staggered slide-in from left | Page load |
| Annotation on create | Spring bounce to final size | On draw complete |
| Class picker popup | Scale from center + blur | On class needed |
| AI suggestion overlay | Fade in with shimmer | On SAM response |
| "Saved" indicator | Fade in → hold 2s → fade out | On auto-save |

### Training Dashboard

| Element | Animation | Trigger |
|---|---|---|
| Metric cards | Staggered fade-up | Page load |
| Live chart lines | Animate from left as data arrives | Each epoch |
| Progress bar fill | Smooth width transition (0.5s ease) | Each epoch |
| "Training Complete" banner | Slide down from top + glow | On done event |
| Log terminal | Character-by-character reveal | Each log line |

---

## 8. CURSOR & HOVER MICRO-INTERACTIONS

```css
/* Tool cursor states on annotation canvas */
.canvas-bbox-mode   { cursor: crosshair; }
.canvas-polygon-mode { cursor: cell; }
.canvas-pan-mode    { cursor: grab; }
.canvas-pan-active  { cursor: grabbing; }
.canvas-select-mode { cursor: default; }
.canvas-sam-mode    { cursor: none; } /* replaced by custom SVG cursor */

/* Custom SAM cursor (green/red dot) */
.cursor-sam-add { /* green dot SVG data URI */ }
.cursor-sam-sub { /* red dot SVG data URI */ }
```

### Magnetic Button Effect

```javascript
// MagneticButton.jsx — subtle attraction on hover
function MagneticButton({ children, ...props }) {
  const ref = useRef(null);
  
  const handleMouseMove = (e) => {
    const { left, top, width, height } = ref.current.getBoundingClientRect();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const deltaX = (e.clientX - centerX) * 0.3;
    const deltaY = (e.clientY - centerY) * 0.3;
    ref.current.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
  };
  
  const handleMouseLeave = () => {
    ref.current.style.transform = 'translate(0, 0)';
    ref.current.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
  };
  
  return (
    <button ref={ref} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} {...props}>
      {children}
    </button>
  );
}
```

---

## 9. LAYOUT SYSTEM

### Sidebar Navigation

- **Width:** 220px (collapsed: 64px)
- **Style:** Glass panel with blur
- **Nav items:** Icon + label, active state → neon border-left + glass highlight
- **Collapse animation:** Width transition 0.3s ease, labels fade out

### Main Content Area

- **Padding:** 24px desktop, 16px mobile
- **Max-width:** 1440px centered
- **Grid:** CSS Grid for project cards (auto-fill, minmax(280px, 1fr))

### Header / Top Bar

- **Height:** 56px
- **Style:** Glass panel, full width
- **Contents:** Project name breadcrumb | GPU status | System disk usage | Dark/Light toggle

### Status Bar (Bottom)

- **Height:** 32px
- **Style:** Ultra-thin glass strip
- **Contents:** Active processes | WebSocket connection indicator | Version number

---

## 10. SPACING & BORDER RADIUS SCALE

```css
--radius-sm:  8px;
--radius-md:  12px;
--radius-lg:  16px;
--radius-xl:  24px;
--radius-2xl: 32px;
--radius-full: 9999px;

--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
--space-12: 48px;
--space-16: 64px;
```

---

## 11. ANNOTATION CANVAS VISUAL STYLE

```css
/* Annotation canvas container */
.canvas-container {
  background: #0d1117;
  background-image:
    linear-gradient(rgba(79, 158, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(79, 158, 255, 0.03) 1px, transparent 1px);
  background-size: 20px 20px;
}

/* Bounding box style (Konva config) */
const boxStyle = {
  stroke: classColor,
  strokeWidth: 2,
  fill: classColor + '22',          /* 13% opacity fill */
  shadowBlur: 8,
  shadowColor: classColor,
  shadowOpacity: 0.5,
};

/* Selected box style */
const selectedBoxStyle = {
  ...boxStyle,
  strokeWidth: 2.5,
  shadowBlur: 16,
  shadowOpacity: 0.8,
  dash: [6, 3],                     /* dashed when selected */
};
```

---

## 12. STITCH UI GENERATION PROMPT

> **Copy this prompt directly into Stitch or any AI UI generator:**

---

**Design a glassmorphism UI for a computer vision annotation tool called VisionForge. The interface must feel like a deep-space command center — dark, layered, luminous.**

**Visual style:**

- Background: near-black (#020408) with subtle blue tint and a very faint grid pattern
- Three large, slowly-drifting blurred radial gradient blobs fixed behind everything: one blue (#4f9eff, 40% opacity, top-left), one violet (#a855f7, 35% opacity, mid-right), one cyan (#22d3ee, 30% opacity, bottom-center) — blur radius 120px each
- All cards, panels, modals, and sidebars use frosted glass: `backdrop-filter: blur(24px)`, background `rgba(10,25,60,0.45)`, border `1px solid rgba(100,160,255,0.15)`, with a subtle inner top highlight `inset 0 1px 0 rgba(255,255,255,0.08)`
- Text: primary `rgba(220,235,255,0.95)`, secondary `rgba(160,185,220,0.75)`, accent `#4f9eff`
- Font: Space Grotesk for UI, JetBrains Mono for code/metrics
- Neon accents: blue (#4f9eff), violet (#a855f7), cyan (#22d3ee) — used for active states, borders, glows
- All hover states add `box-shadow: 0 0 20px rgba(79,158,255,0.4)` neon glow and `translateY(-2px)` lift

**Layout:**

- Left sidebar: 220px glass panel, contains project nav icons + labels, active item has left blue neon bar + glass highlight
- Top header bar: 56px glass strip — breadcrumb | GPU status pill (green glow if active) | disk usage bar | dark/light toggle
- Bottom status bar: 32px — "3 processes running", WebSocket dot, version
- Main content: padded grid

**Pages to design:**

**1. DASHBOARD:** Hero area with animated counter showing total images/annotations. Project cards in a masonry glass grid — each card shows project name, type badge (neon outline), progress bar (blue to cyan gradient), thumbnail strip of recent images, last-modified time. Cards have parallax hover: lift + glow on hover, slight tilt on mouse position (3D transform). Empty state: centered illustration of a floating neural network with a glowing "Create your first project" magnetic button.

**2. ANNOTATION CANVAS:**

- Full-width dark canvas with subtle dot-grid pattern
- Left toolbar: vertical glass strip with SVG icon buttons for each tool (bbox, polygon, smart polygon, mask, keypoint, select, pan) — active tool has neon cyan glow ring
- Right panel: glass panel with annotation list (class color dot, label text, eye/trash icons), class management (color swatches, add class button), image tags input
- Bottom: image strip filmstrip (scrollable horizontal thumbnails of all project images), current image highlighted with neon border
- Top bar: undo/redo buttons, zoom controls, dataset split dropdown (Train/Val/Test), auto-save status, AI assist toggle (magic wand icon with violet glow when active)

**3. TRAINING DASHBOARD:**

- Split layout: left = config form (glass card), right = live metrics panel
- Config: model size selector as pill group (n/s/m/l/x), epoch/batch/lr inputs with glass input style, device toggle (GPU vs CPU vs Docker)
- Metrics panel: two Recharts line charts in glass cards (mAP50 and Loss), animated from left as data arrives. Below: scrollable terminal log with monospace font, green for success lines, amber for warnings, red for errors. The terminal has a dark glass background with slight scanline effect.
- Training active state: progress bar at top of screen (full width, blue-to-cyan gradient, pulsing glow), "Stop Training" button with neon red glow
- Completed state: large celebration banner slides down with mAP score in hero text

**4. DATASET HEALTH CHECK:**

- Stats dashboard with glass cards: class balance bar chart (horizontal bars with neon fill, one per class), annotation heatmap (grid overlay showing density — purple-to-yellow scale), image dimension scatter plot (blue dots), warning cards for issues (orange neon border)
- Top summary bar: large numbers for total images, annotated %, null images, classes — with count-up animation on enter

**Animations required:**

- Page transitions: shared element transitions between pages, content fades
- Card entrance: stagger fade-up (each card 80ms after previous)
- Background blobs: slow CSS animation drift (20s loop, translate X+Y by 30px)
- Parallax: dashboard hero text scrolls at 0.8x speed, background blobs at 0.2x speed
- Scroll-triggered: any section entering viewport triggers fade-up for all children
- Hover on annotation tool icons: magnetic attraction effect (element follows cursor slightly within button bounds)
- New annotation drawn: spring bounce to final size (scale 0.8 → 1.05 → 1.0)
- Training log lines: slide in from left, one at a time
- Metric chart lines: SVG path animation from left to right as data arrives

**Do not use:** flat design, harsh solid backgrounds, sharp corners on cards, white backgrounds, rounded rects without blur, standard Bootstrap or Material UI patterns. This should feel like no annotation tool the user has seen before.

---

*VisionForge — Where your data floats in zero gravity.*
