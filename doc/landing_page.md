# LANDING PAGE DESIGN DOCUMENT
## Vision Forge — `/` Route

**Document Version:** 1.0  
**Last Updated:** 2026-04-27  
**Scope:** Landing page (`/`) for Vision Forge marketing & onboarding  
**Reference Design:** [Image 1] - Dark theme, GPU dashboard aesthetic

---

## 1. OVERVIEW

The landing page is the **first touchpoint** for Vision Forge. It must:
- ✅ Communicate the core value proposition in **<5 seconds**
- ✅ Showcase **3 key differentiators** (Local-first, Open-source, Developer-focused)
- ✅ Drive users toward **"Launch Workspace"** CTA
- ✅ Provide navigation to secondary resources (Docs, GitHub, About)
- ✅ Reflect the **professional, performance-oriented** brand aesthetic

**Design Philosophy:**
- Dark theme (near-black background: `#0F0F1E`)
- Neon purple/blue accents (`#7C3AED`, `#06B6D4`)
- Frosted glass panels with borders
- Smooth animations (Framer Motion)
- GPU/developer dashboard inspiration

---

## 2. PAGE HIERARCHY & STRUCTURE

```
Landing Page (/)
├── Navigation Bar (Fixed)
├── Hero Section
├── Live Inference Demo (Mock)
├── Features Section (5 cards)
├── Architecture Stack Section
├── Stats Section
├── CTA Section
├── Footer
└── Command Menu (Global)
```

---

## 3. DETAILED SECTION BREAKDOWN

### 3.1 NAVIGATION BAR (Fixed Header)

**Component:** `<Header />`  
**Behavior:** Sticky, fixed-top, transparent until scroll  
**Height:** 64px  
**Background:** `rgba(15, 15, 30, 0.8)` with backdrop blur

#### Layout:
```
┌────────────────────────────────────────────────────────────┐
│  [V Logo] Vision Forge    Features  Why  Docs  GitHub  [Get Started →] │
└────────────────────────────────────────────────────────────┘
```

#### Elements:

| Element | Type | Link | Action |
|---------|------|------|--------|
| Logo + Brand | Logo + Text | `/` | Highlight "Vision Forge" |
| Features | Link | `#features` | Scroll to features |
| Why Vision Forge | Link | `#why` | Scroll to differentiators |
| Docs | Link | `/docs` | Navigate to docs (external) |
| GitHub | Icon Link | `https://github.com/visionforge/...` | Open in new tab |
| Get Started | Button (CTA) | `/workspace` | Navigate to workspace |

**Interactions:**
- On scroll: Add subtle shadow + darken background
- On hover: Link underline animation (width: 0 → 100%)
- Mobile: Hamburger menu toggle (Accordion)

**Responsive:**
- Desktop: All items visible
- Tablet: Hide "Why" text, keep links
- Mobile: Hamburger menu (right-aligned)

---

### 3.2 HERO SECTION

**Component:** `<HeroSection />`  
**Height:** 90vh (full viewport minus nav)  
**Background:** Gradient dark → darker  
**Layout:** Two-column (Left: Copy, Right: Demo)

#### LEFT COLUMN (Content)

```
┌─────────────────────────────────────────┐
│ [BADGE] "OPEN SOURCE COMPUTER VISION"   │
│                                         │
│ Build. Annotate.                        │
│ Train. Deploy.                          │
│ All Locally.                            │ (Bold, size 72px)
│                                         │
│ Vision Forge is a local-first,          │
│ open source platform for computer       │
│ vision. Annotate data, create           │
│ datasets, and build models — on your    │
│ machine, your way.                      │
│                                         │
│ [Launch Workspace →] [View on GitHub ↗] │
│                                         │
│ ⭐ Star us on GitHub    12.4k            │
└─────────────────────────────────────────┘
```

**Typography:**
- **Badge:** `uppercase`, `text-xs`, `text-purple-400`, `border-purple-500`
- **Headline:** `text-6xl lg:text-7xl`, `font-bold`, White text
- **Accent Word:** "All Locally" → Purple (`#7C3AED`)
- **Body:** `text-lg`, `text-gray-300`, Line height: 1.6

**Buttons:**
- **Primary CTA:** "Launch Workspace" → Purple button, arrow icon
  - Hover: Glow effect + scale(1.05)
  - Click: Navigate to `/workspace`
  
- **Secondary CTA:** "View on GitHub" → Transparent border, white text
  - Hover: Fill with purple (10% opacity)
  - Click: Open GitHub in new tab

**Star Count:**
- Dynamic fetch from GitHub API (or hardcoded initially)
- Display: `⭐ 12.4k` (humanized)

---

#### RIGHT COLUMN (Demo Preview)

**Component:** `<DemoPreview />`  
**Content:** Frosted glass card with mock Command Center dashboard

```
┌─────────────────────────────────┐
│ 🔷 VISION FORGE    ⭙ ⊕ →       │
├─────────────────────────────────┤
│ [Dashboard] [Projects] [Dataset]│
│ [Annotate]  [Classes]  [Export] ��
│                                 │
│ ┌─────────────────────────────┐ │
│ │   Live Inference            │ │
│ │ [City street with cars]      │ │
│ │ [Bounding boxes overlaid]    │ │
│ └─────────────────────────────┘ │
│                                 │
│ Metrics:                        │
│ GPU Usage: 72%  FPS: 60         │
│ Memory: 8.2 GB  Inference: 18ms │
│                                 │
│ [Placeholder graphs]            │
└─────────────────────────────────┘
```

**Design Notes:**
- **Card Style:** Frosted glass (`backdrop-blur-md`), `border: 1px solid rgba(124, 58, 237, 0.3)`
- **Border Accent:** Purple neon (`#7C3AED`) top-left corner highlight
- **Demo Video/Image:** Static screenshot for now (animation later)
  - Show real cars being detected with bounding boxes
  - 3-4 neon-purple bounding boxes overlaid
  - Subtle animation: boxes pulse every 2s

- **Metrics Section:**
  - 4 stat cards in grid (2x2)
  - Each with icon + number + label
  - Use neon colors (purple, cyan, magenta)
  - Simulate live graphs (line charts with animated line drawing)

**Animation:**
- Fade in on load (opacity: 0 → 1, duration: 0.8s)
- Subtle float animation (translateY: 0 → 10px, cycle: 4s)

---

### 3.3 FEATURES SECTION

**Component:** `<FeaturesSection />`  
**Background:** Darker (#0A0A15)  
**Padding:** 100px vertical  
**Heading:** Centered

#### Heading
```
POWERFUL FEATURES
═══════════════════════════════════════════
Everything you need, without the cloud.
```

**Typography:**
- Overline: `text-purple-400`, `uppercase`, `text-xs`, `letter-spacing: 2px`
- Main: `text-4xl`, `font-bold`, White
- Subline: `text-xl`, `text-gray-400`

#### 5 Feature Cards (Bento Layout)

**Grid:** 5 columns on desktop, 2 on tablet, 1 on mobile  
**Card Height:** 280px  
**Gap:** 24px

```
┌──────────────────┬──────────────────┬──────────────────┬──────────────────┬──────────────────┐
│  Annotate with   │   Local First    │  Real-time Inf.  │ Export & Integ.  │  Open Source     │
│    Precision     │                  │                  │                  │                  │
├──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┤
│  [Icon: Cross]   │  [Icon: Server]  │  [Icon: Chart]   │  [Icon: Box]     │  [Icon: Code]    │
│                  │                  │                  │                  │                  │
│ Powerful annot.  │ All your data    │ Run models ...   │ Export datasets  │ Built by ...     │
│ tools for ...    │ stays on your    │ locally with     │ in YOLO, COCO,   │ the community.   │
│ detection,       │ machine. No      │ visualization    │ and more. Train  │ Contribute and   │
│ segmentation,    │ lock-in, no      │ and performance  │ your favorite    │ make it better.  │
│ classification.  │ cloud dependency │ metrics.         │ frameworks.      │                  │
└──────────────────┴──────────────────┴──────────────────┴──────────────────┴──────────────────┘
```

**Card Design:**
- **Background:** `rgba(124, 58, 237, 0.05)` (very subtle purple)
- **Border:** `1px solid rgba(124, 58, 237, 0.2)`
- **Border-radius:** `12px`
- **Padding:** 32px
- **Hover:** Border glow effect, slight lift (translateY: -4px)

**Icon Style:**
- **Size:** 48x48px
- **Color:** Neon purple (`#7C3AED`)
- **Icons:**
  1. Crosshair (annotation)
  2. Server/Database (local)
  3. Chart/Graph (real-time)
  4. Box/Package (export)
  5. Code brackets (open-source)

**Text:**
- **Title:** `text-lg`, `font-semibold`, White
- **Description:** `text-sm`, `text-gray-400`, Line-height: 1.6

---

### 3.4 ARCHITECTURE STACK SECTION

**Component:** `<ArchitectureSection />`  
**Layout:** Two-column (Left: Copy, Right: 3D-like visual)

#### LEFT COLUMN (Copy)
```
BUILT FOR DEVELOPERS
═════════════════════════════════════════════

Open. Extensible. Future-ready.

Vision Forge is designed to be modular,
extensible, and developer-friendly. Fork
it, extend it, and forge your own vision.

[Explore on GitHub ↗]
```

**Typography:**
- Overline: Purple, uppercase
- Headline: `text-4xl`, bold
- Body: `text-gray-400`

---

#### RIGHT COLUMN (Architecture Visual)

**Component:** `<ArchitectureStack />`  
**Style:** Isometric 3D-like stacked layers (CSS transform)

```
                    ┌─────────────────────┐
                    │  ANNOTATION ENGINE  │
                    └─────────────────────┘
                  ┌─────────────────────────────┐
                  │   DATA PIPELINE             │
                  └─────────────────────────────┘
                ┌─────────────────────────────────────┐
                │  MODEL TOOLKIT                      │
                └─────────────────────────────────────┘
              ┌─────────────────────────────────────────────┐
              │  LOCAL RUNTIME                              │
              └─────────────────────────────────────────────┘
```

**Implementation:**
- Use CSS `transform: perspective() rotateX() rotateY()`
- Each layer: 24px height, 4px bottom shadow, slight offset
- Colors:
  - Layer 1: Darker purple
  - Layer 2: Medium purple
  - Layer 3: Lighter purple
  - Layer 4: Cyan accent
- **On Hover:** Layers rotate slightly, shadow increases
- **Animation:** Subtle floating (sin wave, 3s cycle)

---

### 3.5 STATS SECTION

**Component:** `<StatsSection />`  
**Background:** Darker with subtle grid pattern  
**Layout:** 4-column grid (flex on mobile)

```
┌────────────────┬────────────────┬────────────────┬────────────────┐
│     100%       │  Local-First   │  All Formats   │ Built for Spd. │
│  Open Source   │  No Cloud Req. │ YOLO, COCO...  │ Optimized ...  │
└────────────────┴────────────────┴────────────────┴────────────────┘
```

**Card Design:**
- **Width:** 25% on desktop, 50% on tablet, 100% on mobile
- **Border:** Top border (4px) in neon purple
- **Padding:** 32px vertical, 16px horizontal
- **Text-align:** Center

**Typography:**
- **Number:** `text-5xl`, `font-bold`, Purple accent
- **Label:** `text-sm`, `text-gray-400`, `uppercase`

**Stats:**
1. `100%` → Open Source
2. `Local-First` → No Cloud Required
3. `All Formats` → YOLO, COCO, Pascal VOC & More
4. `Built for Speed` → Optimized for Local Performance

---

### 3.6 CTA SECTION (Footer Engagement)

**Component:** `<FooterCTA />`  
**Background:** Gradient (dark → darker with purple tint)  
**Height:** 200px  
**Content:** Centered

```
═════════════════════════════════════════════════════════════
Ready to forge the future of computer vision?
Join thousands of developers building the next generation 
of AI tools.

                    [Get Started Now →]
═════════════════════════════════════════════════════════════
```

**Typography:**
- **Headline:** `text-3xl`, `font-bold`, White
- **Subline:** `text-lg`, `text-gray-400`
- **Button:** Large CTA button (60px height), primary purple

---

### 3.7 FOOTER

**Component:** `<Footer />`  
**Background:** Nearly black (`#050510`)  
**Padding:** 60px vertical, 40px horizontal  
**Layout:** 4-column grid

```
┌────────────────┬────────────────┬────────────────┬────────────────┐
│  Product       │  Resources     │  Legal         │  Community     │
├────────────────┼────────────────┼────────────────┼────────────────┤
│ • Features     │ • GitHub       │ • License      │ • GitHub Stars │
│ • Docs         │ • Docs         │ • Privacy      │ • Contribute   │
│ • Roadmap      │ • Community    │ • Terms        │ • Discussions  │
│                │ • Blog         │                │                │
└────────────────┴────────────────┴────────────────┴────────────────┘

© 2024 Vision Forge. All rights reserved. | [GitHub Star Icon] 12.4k Stars
```

**Typography:**
- **Column Headers:** `text-sm`, `font-semibold`, White
- **Links:** `text-sm`, `text-gray-500`, hover → purple
- **Copyright:** `text-xs`, `text-gray-600`

**Responsive:**
- Desktop: 4 columns
- Tablet: 2 columns (2x2 grid)
- Mobile: 1 column (stacked)

---

## 4. GLOBAL COMPONENTS & INTERACTIONS

### 4.1 Command Menu (⌘K)

**Component:** `<CommandPalette />`  
**Trigger:** `⌘K` (Cmd+K on Mac) or `Ctrl+K` on Windows/Linux

**Features:**
- Search projects (from local storage)
- Quick actions:
  - "Create new project"
  - "Open workspace"
  - "View docs"
  - "Go to GitHub"
- **Style:** Modal overlay, dark theme, purple accents

---

### 4.2 Scroll Behavior

**Sections animate in on scroll:**
- Fade + slide up (opacity: 0, translateY: 40px → opacity: 1, translateY: 0)
- Duration: 0.6s
- Stagger: 100ms between cards

**Parallax effects (subtle):**
- Hero demo card: Slight translateY based on scroll position
- Architecture stack: Rotate based on viewport position

---

### 4.3 Theme & Colors

| Name | Hex | Usage |
|------|-----|-------|
| Background (Dark) | `#0F0F1E` | Main background |
| Background (Darker) | `#0A0A15` | Sections |
| Background (Darkest) | `#050510` | Footer |
| Primary (Purple) | `#7C3AED` | CTAs, accents |
| Secondary (Cyan) | `#06B6D4` | Alternative accent |
| Text (Primary) | `#FFFFFF` | Headlines, body |
| Text (Secondary) | `#A0AEC0` | Secondary text |
| Text (Tertiary) | `#718096` | Muted text |
| Border | `rgba(124, 58, 237, 0.2)` | Card borders |

---

## 5. RESPONSIVE DESIGN STRATEGY

| Breakpoint | Width | Adjustments |
|-----------|-------|-------------|
| Mobile | 375–599px | Single column, stack features, smaller fonts |
| Tablet | 600–1023px | 2 columns, moderate fonts |
| Desktop | 1024px+ | Full layout, 5-column features |

**Key Responsive Elements:**
- Hero: Left/right columns stack on mobile
- Feature cards: 5 columns → 2 columns → 1 column
- Footer: 4 columns → 2 columns → 1 column
- Nav: Full menu → hamburger menu

---

## 6. PERFORMANCE OPTIMIZATIONS

### Image & Media
- **Hero Demo:** WEBP format, lazy load with blur-up
- **Icons:** SVG (inline or sprite sheet)
- **Animations:** CSS + Framer Motion (GPU-accelerated)

### Code Splitting
- Landing page loads: `<Header />`, `<HeroSection />`, `<FeaturesSection />`
- Defer loading: `<ArchitectureSection />`, `<StatsSection />`, `<Footer />`

### Lazy Loading
- Intersection Observer for section animations
- Image lazy loading (native `loading="lazy"`)

### Bundle Size
- Tree-shaking unused shadcn components
- Avoid heavy dependencies (use native CSS where possible)

---

## 7. ACCESSIBILITY

### WCAG 2.1 AA Compliance
- **Color Contrast:** All text meets 4.5:1 ratio (dark text on light background, light on dark)
- **Focus States:** All interactive elements have visible focus rings
- **ARIA Labels:** 
  - Buttons: `aria-label="Navigate to workspace"`
  - Links: Descriptive text (e.g., "View on GitHub" not "Click here")
- **Keyboard Navigation:** Tab through all elements in logical order
- **Reduced Motion:** Respect `prefers-reduced-motion` media query

### Screen Reader Support
- Use semantic HTML (`<button>`, `<nav>`, `<section>`)
- Alternative text for icons
- Form labels (for future forms)

---

## 8. IMPLEMENTATION CHECKLIST

### Phase 1: Build (Week 1)
- [ ] Setup Next.js 15 with Tailwind CSS
- [ ] Create header/nav component
- [ ] Build hero section (copy + demo card layout)
- [ ] Create features grid (5 cards)
- [ ] Add basic responsive design

### Phase 2: Polish (Week 2)
- [ ] Add animations (Framer Motion)
- [ ] Implement architecture stack visual
- [ ] Add stats section
- [ ] Build footer with links
- [ ] Mobile responsiveness refinement

### Phase 3: Integration (Week 3)
- [ ] Fetch GitHub star count (GitHub API)
- [ ] Add Command Palette (⌘K)
- [ ] Setup navigation routing
- [ ] Connect CTAs to `/workspace` route
- [ ] Setup analytics (optional)

### Phase 4: QA & Deploy (Week 4)
- [ ] Performance testing (Lighthouse)
- [ ] Accessibility audit (axe DevTools)
- [ ] Cross-browser testing
- [ ] Mobile device testing
- [ ] Deploy to production

---

## 9. FILE STRUCTURE

```
apps/web/src/
├── app/
│   └── page.tsx                    # Landing page root
├── components/
│   ├── landing/
│   │   ├── Header.tsx
│   │   ├── HeroSection.tsx
│   │   ├── FeaturesSection.tsx
│   │   ├── ArchitectureSection.tsx
│   │   ├── StatsSection.tsx
│   │   ├── FooterCTA.tsx
│   │   └── Footer.tsx
│   ├── global/
│   │   ├── CommandPalette.tsx
│   │   └── Navbar.tsx
│   └── ui/
│       ├── Button.tsx
│       ├── Card.tsx
│       └── Badge.tsx
└── styles/
    └── landing.css                # Custom animations
```

---

## 10. FUTURE ENHANCEMENTS

### V1.1
- [ ] Testimonials section (community quotes)
- [ ] Animated GIF of actual workflow
- [ ] Live GitHub activity feed

### V1.2
- [ ] Interactive tour (Shepard.js or similar)
- [ ] Blog link section
- [ ] Newsletter signup modal

### V1.3
- [ ] Dark/Light theme toggle
- [ ] Localization support (i18n)
- [ ] A/B testing for CTAs

---

## CONCLUSION

This landing page is **designed to convert** developers who value **local-first, open-source tools**. By emphasizing the core differentiators (no cloud, full control, extensibility), we position Vision Forge as the **developer-owned alternative** to cloud-based platforms.

The dark, modern aesthetic with neon accents reflects the **GPU dashboard / developer tools** aesthetic that appeals to the target audience. Every section drives toward the ultimate CTA: **Launch Workspace**.

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-04-27 | System Architect | Initial comprehensive design doc |

