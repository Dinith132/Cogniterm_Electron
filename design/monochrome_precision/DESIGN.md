---
name: Monochrome Precision
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1c1b1d'
  surface-container: '#201f22'
  surface-container-high: '#2a2a2c'
  surface-container-highest: '#353437'
  on-surface: '#e5e1e4'
  on-surface-variant: '#c4c7c8'
  inverse-surface: '#e5e1e4'
  inverse-on-surface: '#313032'
  outline: '#8e9192'
  outline-variant: '#444748'
  surface-tint: '#c6c6c7'
  primary: '#ffffff'
  on-primary: '#2f3131'
  primary-container: '#e2e2e2'
  on-primary-container: '#636565'
  inverse-primary: '#5d5f5f'
  secondary: '#c8c6c9'
  on-secondary: '#303033'
  secondary-container: '#47464a'
  on-secondary-container: '#b6b4b8'
  tertiary: '#ffffff'
  on-tertiary: '#32302d'
  tertiary-container: '#e7e1dd'
  on-tertiary-container: '#676460'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c7'
  on-primary-fixed: '#1a1c1c'
  on-primary-fixed-variant: '#454747'
  secondary-fixed: '#e4e1e5'
  secondary-fixed-dim: '#c8c6c9'
  on-secondary-fixed: '#1b1b1e'
  on-secondary-fixed-variant: '#47464a'
  tertiary-fixed: '#e7e1dd'
  tertiary-fixed-dim: '#cbc6c1'
  on-tertiary-fixed: '#1d1b19'
  on-tertiary-fixed-variant: '#494643'
  background: '#131315'
  on-background: '#e5e1e4'
  surface-variant: '#353437'
typography:
  display:
    fontFamily: Geist
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.5rem
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Geist
    fontSize: 1.125rem
    fontWeight: '500'
    lineHeight: 1.5rem
    letterSpacing: -0.02em
  title-sm:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: '500'
    lineHeight: 1.25rem
    letterSpacing: -0.01em
  body-default:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.25rem
    letterSpacing: -0.005em
  body-sm:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.125rem
    letterSpacing: 0em
  caption:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
    letterSpacing: 0.01em
  code-default:
    fontFamily: JetBrains Mono
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.25rem
    letterSpacing: -0.01em
  code-sm:
    fontFamily: JetBrains Mono
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
    letterSpacing: 0em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-md: 1.5rem
  gutter-lg: 2rem
  margin: 1rem
  margin-md: 2rem
  margin-lg: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system delivers a hyper-disciplined, developer-first aesthetic grounded in radical monochrome minimalism. Inspired directly by Geist and shadcn/ui principles, the interface eliminates chromatic distraction to elevate code, data density, and interaction states.

### Core Tenets
- **Absence of Chroma**: Pure black, white, and balanced zinc grays. Color is never used for accents, badges, or decoration. State and hierarchy are expressed exclusively through luminance contrast, iconography, weight, and subtle opacity transitions.
- **Architectural Line Work**: Structural depth is achieved via precise 1px borders rather than diffused shadows or blur filters. Surfaces fit together like technical drafting components.
- **Utilitarian Rigor**: Dense, readable typographic rhythm with tight line heights, engineered for developer tooling, command bars, telemetry dashboards, and cloud infrastructure control planes.

## Colors

The palette operates under absolute chromatic restraint, utilizing precise steps on the zinc gray spectrum to build hierarchy against deep obsidian surfaces.

### Surface Tiers
- **Canvas Base**: `#09090b` (Primary viewport and application background)
- **Surface Level 1**: `#0c0c0e` (Panels, persistent sidebars, and tab containers)
- **Surface Level 2**: `#121215` (Cards, dialogs, popovers, and floating sheets)
- **Surface Muted / Hover**: `#18181b` (Interactive row hover, badge backgrounds, selected states)
- **Border Default**: `#27272a` (Subtle 1px structure across all containers and dividers)
- **Border Active / Focus**: `#3f3f46` (Active outlines, keyboard focus rings)

### Text & Icon Tokens
- **Foreground Primary**: `#fafafa` (Headings, active icons, primary button labels)
- **Foreground Muted**: `#a1a1aa` (Subtitles, metadata, secondary labels, inactive iconography)
- **Foreground Dim**: `#71717a` (Placeholders, disabled text, terminal timestamp offsets)

### Status Representation (Zero-Chroma)
Do not introduce red, yellow, green, or blue. Communicate status via luminance and Lucide-styled iconography:
- **Success**: Solid circle check icon in `#fafafa` with standard foreground label.
- **Warning**: Triangle alert outline icon with subtle pulse in `#a1a1aa`.
- **Critical / Error**: Distinct octagonal cross icon (`XCircle`) in `#fafafa` with bold text weight.
- **Running / Progress**: Rotating mechanical loader icon (`Loader2`) at 50% opacity.

## Typography

Typography focuses on immediate legibility, high data density, and strict baseline alignment. Geist provides neutral, modern geometric tracking for structural UI, while JetBrains Mono handles all telemetry, hashes, command strings, and code spans.

- Keep heading weights restrained to medium (`500`) and semi-bold (`600`); never use black or ultra-bold weights.
- Always apply tight negative letter spacing (`-0.01em` to `-0.03em`) on display and heading tiers to ensure the characteristic modern technical lockup.
- Set secondary details, timestamps, and card descriptions in `body-sm` with color `#a1a1aa`.
- Monospace tokens must strictly align to code snippets, inline keys (`<kbd>`), and tabular numbers inside data grids.

## Layout & Spacing

The layout is built on a technical fluid grid anchored by strict edge padding and compact vertical cadences.

### Grid & Structure
- **Desktop (1024px+)**: Max-width container at `1280px` or full-bleed modular layouts. 12-column system with `2rem` gutters and `3rem` canvas margins.
- **Tablet (768px - 1023px)**: 8-column layout with `1.5rem` gutters and `2rem` canvas margins. Sidebars collapse to icon-only rails.
- **Mobile (< 768px)**: 4-column layout with `1rem` gutters and `1rem` margins. Complex tables and multi-column forms collapse into single-column vertical stacks.

### Density & Rhythms
Use compact padding schemes (`space-xs` and `space-sm`) inside interactive components such as inputs, buttons, and table rows to ensure high density. Reserve `space-lg` and `space-xl` for sectional divides and card interior perimeters.

## Elevation & Depth

This system intentionally rejects heavy drop shadows, colored glow overlays, and saturated ambient blur. Hierarchy is established exclusively through surface tonal shifts and 1px hairline borders.

### Rules of Elevation
1. **The Hairline Boundary**: Every card, popover, modal, dropdown menu, and input relies on a `1px solid #27272a` boundary. Depth comes from crisp edges against the `#09090b` canvas.
2. **Surface Stacking**:
   - Level 0 (Canvas): `#09090b`
   - Level 1 (Panels, Nav): `#0c0c0e` with a 1px border.
   - Level 2 (Floating Popovers, Command Menus, Dialogs): `#121215` with a 1px border.
3. **Floating Overlays & Modals**: For components breaking the plane (dialogs, dropdown menus, hovercards), use a deep, almost invisible black occlusion shadow: `0 4px 20px -2px rgba(0, 0, 0, 0.7)`. The backdrop overlay is pure `#000000` set to `70%` opacity with no blur filter.

## Shapes

The geometric signature is compact, technical, and precise. A uniform `6px` radius (`roundedness: 1`) governs buttons, inputs, badges, and segmented toggles. Larger surface containers like cards, code execution panels, and dialog sheets use `8px` (`rounded-lg`), retaining structural sharpness without aggressive curves.

- Never use fully pill-shaped (`rounded-full`) borders for actionable buttons or form fields. 
- Circular styling is strictly preserved for circular user avatars and spinning progress loaders.

## Components

### Buttons
- **Primary**: Background `#fafafa`, text `#09090b` (`font-weight: 500`). Hover: `#e4e4e7`. Active: `#d4d4d8`.
- **Secondary / Outline**: Background `transparent`, border `1px solid #27272a`, text `#fafafa`. Hover: Background `#18181b`, border `#3f3f46`.
- **Ghost**: Background `transparent`, text `#a1a1aa`. Hover: Background `#18181b`, text `#fafafa`.
- **Destructive**: Background `transparent`, border `1px solid #27272a`, text `#a1a1aa`. Hover: Background `#18181b`, text `#fafafa`. (Zero red; communicate destructive consequence strictly via prompt dialogs).

### Input Fields & Textareas
- Height: `36px` (`2.25rem`). Border: `1px solid #27272a`. Background: `transparent` or `#0c0c0e`.
- Text: `#fafafa`, placeholder: `#71717a`.
- Focus state: `1px solid #fafafa`, with zero glow ring.

### Data Tables
- Header row: Background `transparent`, text `#a1a1aa` (`font-size: 12px`, uppercase, medium weight).
- Row border: Bottom border `1px solid #27272a`.
- Interactive row hover: `#18181b` with smooth immediate transition.
- Monospace font applied automatically to numbers, IP addresses, dates, and ID hashes.

### Badges & Chips
- Structure: Height `20px`, padding `0 6px`, radius `6px`.
- **Default**: Background `#18181b`, border `1px solid #27272a`, text `#a1a1aa` (`font-size: 11px`).
- **High-contrast**: Background `#fafafa`, text `#09090b`, no border.
- **Neutral Outline**: Background `transparent`, border `1px solid #27272a`, text `#fafafa`.

### Checkboxes & Switches
- **Checkbox**: `16px x 16px`, border `1px solid #27272a`, radius `4px`. Checked state: background `#fafafa`, checkmark icon `#09090b`.
- **Switch**: Width `36px`, height `20px`, track background `#18181b`, border `1px solid #27272a`. Thumb: `16px` white circle (`#fafafa`), sliding smoothly from left to right on toggle.

### Monospaced Code Blocks & Terminal
- Background: `#0c0c0e`. Border: `1px solid #27272a`.
- Top header: Height `36px`, border-bottom `1px solid #27272a`, displays filename in `caption` font with a copy button (ghost icon button).
- Text: `#fafafa` with line numbers in `#71717a`.