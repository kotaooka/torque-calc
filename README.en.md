<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>Bolt Tightening Torque Calculator (torque-calc)</h1>

<p><b>A web tool that finds the recommended tightening torque and clamp force of a bolt from its thread, property class and friction coefficient with the VDI 2230 method.</b><br>
A chart shows how far the clamp force moves with friction and torque scatter, and the tool also makes torque tables for each property class.</p>

<p>
<a href="https://kotaooka.github.io/torque-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/torque-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/torque-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/torque-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-main.png" width="800" alt="Calculation screen: recommended tightening torque for M10, 8.8, with the chart of torque versus clamp force">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** All calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Your inputs are saved in this browser and restored the next time you open it.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app. On a phone, the recommended torque is shown right below the thread and property class.

## Features

### Calculation

1. **Choose the bolt**: thread (coarse M3 to M39, 16 fine threads, or enter the nominal diameter and pitch) and property class (steel 4.6 to 12.9, stainless steel A2 and A4-50/70/80, or enter the yield strength)
2. **Bearing face and clearance hole**: the bearing face diameter of a hex bolt (ISO 4014, ISO 4017) and the clearance hole diameter of JIS B 1001 (fine, medium, coarse) are filled in automatically. For socket head cap screws, flange bolts and the like, enter the diameter
3. **Friction coefficient**: the default is 0.12 (the same as common torque tables). You can choose a VDI 2230 friction class (A to D) or enter the minimum and maximum
4. **Tightening conditions**: enter the yield utilization ν (default 90 %) and the torque scatter of the tightening tool (default ±5 %)

| Output | Description |
|---|---|
| Recommended tightening torque | The torque at which the equivalent stress reaches ν times the yield strength at the minimum friction coefficient (MA of VDI 2230) |
| How to set the torque | Use the recommended torque as the target (as in manufacturers' torque tables), or make the upper torque limit equal to the recommended torque |
| Clamp force | Permissible assembly preload, clamp force range from friction and torque scatter (max ÷ min = tightening factor αA), clamp force at yield |
| Yield utilization | Equivalent stress at assembly ÷ yield strength, at the minimum and maximum clamp force |
| Torque coefficient K | K of T = K·F·d in JIS B 1083 |
| Charts | Torque versus clamp force (lines for minimum and maximum friction, clamp force at yield, torque range), and the torque breakdown (part that becomes clamp force, thread friction, head friction) |
| Units | N·m and kN, kgf·cm and kgf, or kgf·m and kgf (1 kgf = 9.80665 N) |
| Export | Copy the results for Excel |

### Torque table

Choose the property class, clearance hole class and yield utilization to get a table of tightening torque (or clamp force) for every coarse or fine thread size at friction coefficients from 0.08 to 0.30. Click a row to open the Calculation tab with that thread. The table can be copied for Excel.

![Torque table](docs/screenshots/en-table.png)

<img src="docs/screenshots/en-mobile.png" width="260" alt="Phone screen (dark)">

## Calculation definitions

- Permissible assembly preload FMzul = As × ν × Rp ÷ √(1 + 3 × [1.5 × (d2 ÷ dS) × (P ÷ (π d2) + 1.155 μ)]²) (VDI 2230 Part 1:2015, equation (R7), with the torsional stress reduction factor kτ = 0.5)
- Tightening torque M = F × (0.16 P + 0.58 d2 μ + DKm ÷ 2 × μ), DKm = (dw + dh) ÷ 2 (the same friction coefficient for the thread and the head)
- The recommended tightening torque is calculated at the minimum friction coefficient (the condition that gives the highest clamp force for a given torque)
- The yield strength Rp is the minimum value of JIS B 1051 (ISO 898-1) and JIS B 1054-1 (ISO 3506-1:2009)

For what the formulas mean, a worked example and typical friction coefficients, see the Guide tab of the tool.

## Notes on use

- The tool gives a torque at which the bolt does not yield during tightening. It does not check the strength of the internal thread (nut or tapped hole), the surface pressure under the head, or external loads, fatigue and loosening in service
- It cannot be used as is for reduced-shank bolts, prevailing torque nuts, or angle-controlled and yield-controlled tightening
- Electroplated 12.9 bolts (and 10.9 under some conditions) can suffer delayed fracture from hydrogen embrittlement
- When a drawing, specification or customer standard specifies a tightening torque, follow it
- Use the results as input for your own judgment

## Verification

`tests/test.js` (run by GitHub Actions on every push) checks the following.

- Stress area: matches the values in the table of ISO 898-1 (coarse M3 to M39, and M10×1.25)
- Permissible assembly preload and tightening torque: compared with 258 values in Bossard's published torque tables based on VDI 2230:2015 (technical data F.053 to F.055; coarse M4 to M39 at μ 0.08 and 0.14, nine fine threads at μ 0.12, each for 8.8, 10.9 and 12.9). Some table values match neither truncation nor rounding (probably from differences such as rounding of dimensions when the tables were made), so a value counts as a match if it lies within "table value − 0.5 of the last digit − 0.3 %" to "table value + 1 of the last digit + 0.3 %". All values fall in this range. The differences are −2.15 % to +1.07 %, and the largest is the torque for M4, 8.8, μ 0.08 (table 2.3 N·m, calculated 2.25 N·m)
- Range calculation, switching how the torque is set, the strength ratio of stainless steel, and handling of input errors
- English version: missing or unused translations, generated files up to date, no Japanese left in the English page, matching `{0}` placeholders

## For developers

The file layout, tests and how to publish are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)
