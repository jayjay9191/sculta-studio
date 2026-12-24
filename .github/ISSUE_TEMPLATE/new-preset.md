---
name: New Parametric Preset
about: Propose or submit a new watertight Sculta-Pipe parametric model for the gallery
title: "[Preset] "
labels: preset, enhancement
---

### Model Name & Category
- **Name (EN / ZH):**
- **Category:** Mechanical / Enclosure / Industrial / Architectural

### Sculta-Pipe Script
Make sure key dimensions at the top include `# @range(min, max, step) @label(...)` annotations and pass `npm test` (`strict: true` watertightness across all slider extremes).

```sculta
units("mm")
# Paste your script here
```
