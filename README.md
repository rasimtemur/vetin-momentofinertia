<img src="logo.svg" alt="Vetin Logo" height="60"/>

# Vetin | Moment of Inertia

**A browser-based computational tool for cross-section drawing and section property calculation, including centroidal and principal moments of inertia and axis transformation, with interactive 3D visualisation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-brightgreen.svg)](https://web.dev/progressive-web-apps/)
[![Languages](https://img.shields.io/badge/Languages-33-orange.svg)](#-multilingual-support)
[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Demo-www.rasimtemur.com-389fb6.svg)](https://www.rasimtemur.com/vetin/momentofinertia/)

> Developed by **Assoc. Prof. Rasim Temür** · İstanbul University-Cerrahpaşa, Department of Civil Engineering  
> Part of the **Vetin** initiative for the digitisation of academic instruction tools.

---

## 📸 Screenshots

<p align="center">
  <b>Main Interface</b><br>
  <img src="screenshots/screenshot-main.png" alt="Main Interface" width="800"/>
</p>

---

## 🌐 Online Access

> **[https://www.rasimtemur.com/vetin/momentofinertia/](https://www.rasimtemur.com/vetin/momentofinertia/)**

The application is accessible directly through a web browser without requiring any software installation, user registration, or server-side processing. All computations are performed client-side.

---

## 📋 Description

**Vetin Moment of Inertia** is an open-source, web-based software developed for educational use in mechanics of materials and structural analysis curricula. The application enables interactive construction of arbitrary composite cross-sections from rectangular, circular, half-circular, and quarter-circular primitives and computes the complete set of section properties required for structural analysis.

The computed section properties include the cross-sectional area, centroid coordinates, centroidal moments of inertia, product of inertia, principal moments of inertia and their orientation, and moments of inertia on an arbitrarily rotated axis system. A synchronised three-dimensional visualisation of the member is provided via WebGL rendering.

The software is intended to support both undergraduate instruction and self-directed learning by providing immediate, interactive visual feedback on cross-section geometry and its inertial properties.

**Key properties of the application:**

- Operates entirely within the client browser; no server-side computation is required
- Functions offline as a **Progressive Web App (PWA)**, compatible with major desktop and mobile platforms
- User interface is localised in **33 languages**
- Supports **composite cross-sections** constructed from multiple primitives
- Source code is freely distributed under the **MIT License**

---

## ⚙️ Functional Capabilities

### Cross-Section Drawing

The cross-section is constructed interactively on a grid canvas. Each primitive is placed by clicking and dragging:

| Tool | Description |
|------|-------------|
| **Rectangle** | Add a rectangular part |
| **Circle** | Add a full circular part |
| **Half Circle** | Add a semicircular part; the drag direction sets its orientation |
| **Quarter Circle** | Add a quarter-circular part; the drag direction sets its orientation |

Parts may touch but not overlap: an overlap is hatched in red, a warning is shown and no result is given until it is removed. There is no tool for drawing openings; openings stored in project files are still subtracted.

Drawing works with mouse, pen and touch: one finger uses the selected tool, two fingers pan and zoom.

Placed elements can be repositioned and resized via the **Edit** mode. The canvas supports **zoom**, **pan**, and **fit-to-screen** operations. Project state (all sections) can be saved to and loaded from a JSON file.

### Computed Section Properties

Upon modification of the cross-section, the following quantities are computed and updated instantaneously:

**Section Area**
- A — total net cross-sectional area

**Centroidal Moments of Inertia**
- I<sub>x</sub>, I<sub>y</sub> — second moments of area about the centroidal x- and y-axes
- I<sub>xy</sub> — centroidal product of inertia

**Principal Moments of Inertia**
- I<sub>1</sub>, I<sub>2</sub> — principal second moments of area
- φ — angle from the x-axis to principal axis 1 (the axis of I<sub>1</sub>, the largest moment); on the drawing the axes are labelled 1 and 2 accordingly

**Axis Transformation**
- I<sub>x'</sub>, I<sub>y'</sub>, I<sub>x'y'</sub> — moments of inertia on an axis system rotated by an arbitrary angle φ
- The rotated x′–y′ axes can be shown on the drawing

### Live Calculation Table

A panel below the drawing shows how the results are obtained and updates while parts are drawn or moved. Its four steps follow a hand calculation:

1. **Centroid** — A, x̄<sub>i</sub>, ȳ<sub>i</sub>, A·x̄<sub>i</sub>, A·ȳ<sub>i</sub> for each part, measured from point O marked on the drawing
2. **I<sub>x</sub>** and 3. **I<sub>y</sub>** — signed distances, each part's own moment of inertia with its formula, and the A·d² (Steiner) terms
4. **I<sub>xy</sub>** — own product of inertia and A·d<sub>x</sub>·d<sub>y</sub>

Pointing at a row highlights the part on the drawing and vice versa. Openings from project files appear as negative rows. The panel can be closed; the choice is remembered.

### Graphical Output

The main canvas renders the following overlays simultaneously, each toggleable independently:

| Overlay | Contents |
|---------|----------|
| **Centroidal Axes** | Centroidal x–y axis system |
| **Principal Axes** | Rotated axis system aligned with the principal inertia directions |
| **Dimension Lines** | Overall section dimensions |
| **Element Boundaries** | Individual primitive outlines |
| **Element Centroids** | Centroid marker, name and signed distances d<sub>x</sub>, d<sub>y</sub> of each primitive |
| **Geometric Centroid** | Centroid of the composite section |

### 3D Visualisation

An interactive three-dimensional view renders the cross-section extruded along the member axis using **Three.js (WebGL)**:

- Adjustable **bar length**
- Toggleable **wireframe** and **edge** display
- **Orbit control** — left-drag to rotate, right-drag to zoom
- Preset camera views: isometric, top, front, side
- **Fullscreen** support

### Data Export

- **SVG Export** — The current section drawing can be exported as a scalable vector graphics file, suitable for inclusion in reports and lecture materials.
- **Project Save / Load** — The complete project state (all sections) can be saved to a JSON file and reloaded in a subsequent session.

### Interface Options

- **Three display themes** — Light, Dark, and **Blueprint** (technical-drawing style); the choice is remembered, and until one is made the system light/dark preference is followed
- **Responsive layout** — Adjustable split between the drawing canvas and the 3D panel via a draggable resizer; below 900 px the panels stack vertically with the canvas on top
- **App switcher** — A 3×3 menu next to the logo links to the other vetin applications
- **Startup screen** — On launch, start a new model, open a project file, or load one of five ready examples, each illustrating a distinct concept: rectangle (I grows with h³), T-section (shifted centroid), I-beam (strong vs. weak axis), unequal L-angle (I<sub>xy</sub> ≠ 0, rotated principal axes) and semicircle (ȳ = 4r/3π). Card thumbnails are generated from the model geometry; the screen can be suppressed with “Don’t show again”

---

## 🌐 Multilingual Support

The user interface is fully localised in **33 languages**. The active language is selectable at runtime and persisted across sessions via `localStorage`:

| Code | Language | Code | Language | Code | Language |
|------|----------|------|----------|------|----------|
| `tr` | 🇹🇷 Turkish | `en` | 🇬🇧 English | `de` | 🇩🇪 German |
| `fr` | 🇫🇷 French | `es` | 🇪🇸 Spanish | `it` | 🇮🇹 Italian |
| `pt` | 🇧🇷 Portuguese | `ru` | 🇷🇺 Russian | `ro` | 🇷🇴 Romanian |
| `bg` | 🇧🇬 Bulgarian | `el` | 🇬🇷 Greek | `sl` | 🇸🇮 Slovenian |
| `sq` | 🇦🇱 Albanian | `hy` | 🇦🇲 Armenian | `ka` | 🇬🇪 Georgian |
| `he` | 🇮🇱 Hebrew | `ar` | 🇸🇦 Arabic | `fa` | 🇮🇷 Persian |
| `ur` | 🇵🇰 Urdu | `hi` | 🇮🇳 Hindi | `bn` | 🇧🇩 Bengali |
| `ne` | 🇳🇵 Nepali | `dz` | 🇧🇹 Dzongkha | `my` | 🇲🇲 Burmese |
| `th` | 🇹🇭 Thai | `id` | 🇮🇩 Indonesian | `tl` | 🇵🇭 Filipino |
| `zh` | 🇨🇳 Chinese | `ja` | 🇯🇵 Japanese | `ko` | 🇰🇷 Korean |
| `uz` | 🇺🇿 Uzbek | `tg` | 🇹🇯 Tajik | `ky` | 🇰🇬 Kyrgyz |

---

## 🛠️ Technical Implementation

The application is implemented using standard web technologies without dependency on a JavaScript framework:

| Technology | Role |
|-----------|------|
| **HTML5 / CSS3 / JavaScript (ES6+)** | Core application architecture |
| **HTML5 Canvas API** | Section drawing and property visualisation |
| **Three.js (WebGL)** | Interactive 3D member visualisation |
| **PolyBool.js** | Boolean operations for composite section geometry |
| **SVG (Scalable Vector Graphics)** | Vector export of section drawings |
| **Service Worker API** | Offline caching and PWA functionality |
| **Web App Manifest** | Home screen installation support |
| **localStorage API** | Persistence of user preferences (language, theme) |

---

## 📁 Project Structure

```
momentofinertia/
├── index.html              # Application entry point and HTML shell
├── manifest.json           # PWA manifest descriptor
├── sw.js                   # Service Worker (offline caching)
│
├── section.js              # Section properties: closed-form parts, parallel axis theorem (no DOM)
├── calc_table.js           # Live calculation table
├── script.js               # Canvas drawing, input handling, UI logic
├── script3d.js             # Three.js 3D visualisation module
├── poly_utils.js           # Polygon boolean operation utilities
│
├── translations.js         # Localisation string repository (33 languages)
│
├── style.css               # Base styles, themes (light / dark / blueprint)
│
├── vendor/                 # Local copies of Three.js r128 and PolyBool.js (offline use)
├── tests/                  # Automated tests (node tests/run.js; headless Chrome)
│
├── logo.svg                # Application logotype
├── icon.svg                # Source vector icon
├── IUC.svg                 # İstanbul University-Cerrahpaşa logo
├── icon-192.png            # PWA icon (192 × 192 px)
└── icon-512.png            # PWA icon (512 × 512 px)
```

---

## 🚀 Deployment and Local Execution

### Online Access (Recommended)

The application is hosted and publicly accessible at:  
**[https://www.rasimtemur.com/vetin/momentofinertia/](https://www.rasimtemur.com/vetin/momentofinertia/)**

### Local Execution

As the application comprises static files only, it may be served locally using any HTTP server:

```bash
# Clone the repository
git clone https://github.com/rasimtemur/vetin-momentofinertia.git
cd vetin-momentofinertia

# Python 3 — built-in HTTP server
python -m http.server 8000

# Node.js — via npx
npx serve .
```

Navigate to `http://localhost:8000` in a web browser to launch the application.

### Running the Tests

The tests need Node.js and a local Chrome/Chromium (path overridable via the `CHROME` environment variable); no packages are installed:

```bash
node tests/run.js
```

They check the computation core against textbook formulas and an independent brute-force count, load every startup example in the real application and compare the results with closed-form values, exercise mouse and touch drawing, the overlap warning and the narrow-screen layout, check that all startup-screen texts exist in every language, and exercise the language and theme persistence (shared `selectedLanguage` / `theme` keys, system-theme fallback).

### Installation as a Progressive Web App

On browsers supporting the PWA specification (Chromium-based browsers, Firefox, Safari on iOS), the application may be installed to the device home screen or desktop via the browser's **"Install"** or **"Add to Home Screen"** functionality, enabling offline access.

---

## 📖 Usage

0. **Choose a starting point** — The startup screen offers a new model, opening a project file, or one of the ready examples.
1. **Draw the cross-section** — Select a drawing tool from the toolbar and click-drag on the canvas to add rectangular or circular primitives.
2. **Edit elements** — Switch to **Edit** mode to reposition or resize individual elements by dragging their handles.
3. **Read the section properties** — The area (A), centroidal moments of inertia (I<sub>x</sub>, I<sub>y</sub>, I<sub>xy</sub>), and principal moments (I<sub>1</sub>, I<sub>2</sub>, φ) are updated immediately in the results panel.
4. **Inspect axis transformation** — Use the rotation slider or numerical input to specify an angle φ and read the transformed moments I<sub>x'</sub>, I<sub>y'</sub>, I<sub>x'y'</sub>. The **Transformation Axis** switch shows the rotated axes on the drawing.
5. **Activate the 3D view** — Toggle **3D View** to open the three-dimensional WebGL panel and inspect the member geometry.
6. **Export** — Save the section drawing as an SVG file, or save the complete project to a JSON file for later use.

---

## 📐 Computational Methodology

### Section Properties

The centroid and second moments of area of the composite section are computed by summation over all primitives, applying the **parallel axis theorem** for each element:

- **Centroid coordinates**

  x̄ = Σ(Aᵢ · x̄ᵢ) / ΣAᵢ,  &ensp; ȳ = Σ(Aᵢ · ȳᵢ) / ΣAᵢ

- **Centroidal second moments of area**

  I<sub>x</sub> = Σ(I<sub>xc,i</sub> + Aᵢ · dᵧ,ᵢ²),  &ensp; I<sub>y</sub> = Σ(I<sub>yc,i</sub> + Aᵢ · dₓ,ᵢ²),  &ensp; I<sub>xy</sub> = Σ(I<sub>xyc,i</sub> + Aᵢ · dₓ,ᵢ · dᵧ,ᵢ)

  where dₓ,ᵢ and dᵧ,ᵢ are the distances from the composite centroid to the centroid of element i.

The centroidal properties of each primitive are closed-form expressions (b·h³/12, π·r⁴/4, and for half and quarter circles the 4r/3π centroid offset, including the non-zero product of inertia of the quarter circle), so results agree with hand calculation for any size, including thin parts. If a project file contains openings, exact chords of the net section are integrated with Gauss–Legendre quadrature between all geometric breakpoints; this also covers openings that overlap each other or cross the section boundary.

### Principal Moments of Inertia

The principal second moments of area are obtained from the centroidal moments by the transformation:

- I<sub>1,2</sub> = (I<sub>x</sub> + I<sub>y</sub>)/2 ± √[((I<sub>x</sub> − I<sub>y</sub>)/2)² + I<sub>xy</sub>²]

- tan(2φ) = −2 I<sub>xy</sub> / (I<sub>x</sub> − I<sub>y</sub>)

### Axis Transformation

The moments of inertia on an axis system rotated by angle φ with respect to the centroidal axes are given by:

- I<sub>x'</sub> = (I<sub>x</sub> + I<sub>y</sub>)/2 + (I<sub>x</sub> − I<sub>y</sub>)/2 · cos(2φ) − I<sub>xy</sub> · sin(2φ)

- I<sub>y'</sub> = (I<sub>x</sub> + I<sub>y</sub>)/2 − (I<sub>x</sub> − I<sub>y</sub>)/2 · cos(2φ) + I<sub>xy</sub> · sin(2φ)

- I<sub>x'y'</sub> = (I<sub>x</sub> − I<sub>y</sub>)/2 · sin(2φ) + I<sub>xy</sub> · cos(2φ)

---

## 📜 License

This software is distributed under the **MIT License**.  
Full license terms are available in the [LICENSE](LICENSE) file.

---

## 👤 Developer

**Assoc. Prof. Rasim Temür**  
Department of Civil Engineering  
İstanbul University-Cerrahpaşa  
🌐 [rasimtemur.com](https://www.rasimtemur.com)

---

## 🔗 Vetin Project

Vetin is a collection of open-source, browser-based computational tools developed for use in civil and structural engineering education. Additional tools within the Vetin ecosystem are accessible at **[rasimtemur.com/vetin](https://www.rasimtemur.com/vetin)**.

---

<p align="center">
  <i>Developed in support of engineering education.</i><br>
  <a href="https://github.com/rasimtemur/vetin-momentofinertia">GitHub</a> ·
  <a href="https://opensource.org/licenses/MIT">MIT License</a> ·
  <a href="https://www.iuc.edu.tr">İstanbul University-Cerrahpaşa</a>
</p>
