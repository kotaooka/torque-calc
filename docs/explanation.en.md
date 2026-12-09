# About the Bolt Tightening Torque Calculator

From the thread, property class and friction coefficient of a bolt, this tool finds the recommended tightening torque and the clamp force with the method of VDI 2230 Part 1:2015. Many manufacturers' torque tables (Bossard, Würth and others) are made with the same method. With a hex bolt, a medium clearance hole and ν = 90 %, the tool gives the same values as those tables.

## How the recommended torque is found

1. At the minimum friction coefficient, find the clamp force at which the equivalent stress (tensile stress plus torsional stress from tightening) reaches ν times the yield strength. This is the **permissible assembly preload** FMzul
2. At the same minimum friction coefficient, find the torque needed to reach FMzul. This is the **recommended tightening torque** MA

The default friction coefficient of 0.12 is the single μ that many manufacturers' torque tables use. When you enter a range, the recommended torque is set by the minimum μ, so the lower the bottom of the range, the lower the recommended torque.

The minimum friction coefficient is used because, at the same torque, lower friction gives a higher clamp force and brings the bolt closer to yield. On the high-friction side, the same torque gives a lower clamp force (see "Clamp force range" below).

### Permissible assembly preload

```
FMzul = As × ν × Rp ÷ √(1 + 3 × [1.5 × (d2 ÷ dS) × (P ÷ (π × d2) + 1.155 × μG)]²)
```

- As: stress area = π/4 × dS², dS = (d2 + d3) ÷ 2
- d2: pitch diameter = d − 0.649519 P, d3: minor diameter of the external thread = d − 1.226869 P (ISO 724)
- Rp: minimum yield strength (lower yield strength ReL, 0.2 % proof strength Rp0.2, or Rpf)
- ν: yield utilization. VDI 2230 usually uses 0.9
- The 3 × [ ]² term under the root converts the torsional stress into the equivalent (von Mises) stress. It includes the torsional stress reduction factor kτ = 0.5, which assumes that the bolt as a whole holds even if its surface yields slightly during tightening
- 1.155 is 1 ÷ cos 30° (half of the 60° flank angle of a metric thread). It converts the thread friction coefficient to the direction of the bolt axis

### Tightening torque and clamp force

```
M = F × (0.16 P + 0.58 d2 μG + DKm ÷ 2 × μK)
```

- 0.16 P: the part that becomes clamp force through the lead of the thread (P ÷ 2π)
- 0.58 d2 μG: thread friction (d2 ÷ 2 × 1.155 μG)
- DKm ÷ 2 × μK: head (bearing) friction. DKm = (dw + dh) ÷ 2 is the effective diameter for the friction under the head
- μG is the thread friction coefficient and μK the head (bearing) friction coefficient. This tool uses the same value for both (as the manufacturers' torque tables do)

The torque coefficient K = T ÷ (F × d) of JIS B 1083 is the part in brackets of this formula divided by the nominal diameter. With a coarse thread and μ around 0.12, it is about 0.15 to 0.18.

### Example: M10 coarse, 8.8, μ 0.12, hex bolt, medium clearance hole

| Value | Calculation |
|---|---|
| d2 / d3 / dS | 9.026 / 8.160 / 8.593 mm |
| As | 58.0 mm² |
| Value under the root | 1.128 |
| FMzul | 58.0 × 0.9 × 640 ÷ 1.128 = 29.6 kN |
| DKm | (14.63 + 11) ÷ 2 = 12.8 mm |
| Part in brackets | 0.24 + 0.628 + 0.769 = 1.637 mm |
| MA | 29.6 × 1.637 = 48.5 N·m |

The manufacturers' table (VDI 2230:2015) gives 29.6 kN and 48 N·m. Rounded to the digits of the table, the calculated values match.

## Clamp force range

Even at the same torque, the clamp force changes with the friction coefficient and the torque scatter.

- Maximum clamp force: torque at the upper limit, minimum friction
- Minimum clamp force: torque at the lower limit, maximum friction

Only about a tenth of the applied torque becomes clamp force. The rest is lost to thread and head friction. If the friction coefficient varies by a factor of two (0.08 to 0.16), the clamp force also varies by almost a factor of two. Maximum ÷ minimum corresponds to the **tightening factor αA** of VDI 2230, which is usually about 1.4 to 1.8 for torque-controlled tightening. To make the clamp force more uniform, narrowing the friction range (by fixing the surface treatment and lubrication) is the most effective step.

### Torque scatter and how the torque is set

- **Recommended torque as target**: the same as the manufacturers' torque tables. When the torque scatters upward, the yield utilization goes slightly above ν (about 95 % instead of 90 % at ±5 %). The ν = 0.9 of VDI 2230 allows for an upward scatter of this size
- **Recommended torque as upper limit**: lowers the target to MA ÷ (1 + scatter). Upward scatter does not exceed ν, but the lower limit of the clamp force also goes down

For the torque scatter, enter the accuracy of the tightening tool (the permissible deviation of a torque wrench to JIS B 4652 or ISO 6789-1, or the process capability of a nutrunner).

## Units

Torque can be shown in N·m, kgf·cm or kgf·m, and force in kN or kgf. The conversion uses 1 kgf = 9.80665 N (1 kgf·m = 9.80665 N·m, 1 kgf·cm = 0.0980665 N·m).

## Property classes and yield strength

| Class | Minimum yield strength [MPa] | Standard |
|---|---|---|
| 4.6 / 5.6 | 240 / 300 (lower yield strength ReL) | JIS B 1051 (ISO 898-1) |
| 4.8 / 5.8 / 6.8 | 340 / 420 / 480 (Rpf) | ISO 898-1 |
| 8.8 | 640 (up to 16 mm) / 660 (over 16 mm) | ISO 898-1 |
| 9.8 | 720 (up to 16 mm only) | ISO 898-1 |
| 10.9 / 12.9 | 940 / 1100 | ISO 898-1 |
| A2, A4-50 / -70 / -80 | 210 / 450 / 600 | JIS B 1054-1 (ISO 3506-1:2009) |

- Rpf is the stress at a permanent elongation of 0.0048d in a tensile test on the finished bolt. Classes 4.8, 5.8 and 6.8 have no distinct yield point, so this value is used
- The stainless classes -70 and -80 are specified up to a nominal diameter of 24 mm. Larger sizes are shown as "Out of range" (the range may have changed with the 2020 revision of ISO 3506-1. Check the edition of the standard for the size you use)

## Friction coefficient

Table A5 of VDI 2230 Part 1 divides friction coefficients into the following classes. The examples are rough guides. Even with the same surface treatment, the value changes a lot with the lubricant, the mating material and the number of times the bolt is tightened.

| Class | Range | Examples |
|---|---|---|
| A | 0.04 to 0.10 | Solid lubricants (such as MoS₂ paste) or lubricated surfaces |
| B | 0.08 to 0.16 | Phosphate coating with oil, zinc plating or zinc flake with integrated lubricant, and so on. Common for mass-produced bolts |
| C | 0.14 to 0.24 | Unlubricated zinc plating or black oxide, lubricated stainless steel, and so on |
| D | 0.20 to 0.35 | Unlubricated stainless steel, combinations with aluminum, and so on |

- When you specify the friction coefficient for mass production, the range guaranteed by the bolt manufacturer (for example 0.09 to 0.14 for zinc flake) is the most reliable value to enter
- To measure it, the torque/clamp force test of JIS B 1084 (ISO 16047) measures the thread and head friction coefficients separately
- When the same bolt is tightened again, the surfaces are smoothed and the friction coefficient changes. Take care when reusing bolts

## Bearing face and clearance hole

- For the bearing face diameter dw of a hex bolt, the tool uses the minimum of ISO 4014 and ISO 4017 (product grade A up to M24, B from M27). Hex bolts with fine threads (ISO 8765) have the same head
- The clearance hole diameter is class 1 (fine), class 2 (medium) or class 3 (coarse) of JIS B 1001. Manufacturers' torque tables use class 2
- For a hexagon socket head cap screw (ISO 4762), a flange bolt, or a nut turned on a washer, enter the outer diameter of the turning face that bears on the part as the bearing face diameter. The larger the bearing face, the larger the head friction, and the more torque is needed for the same clamp force
- Some JIS hex bolts (JIS B 1180, annex) have widths across flats that differ from ISO for M10, M12, M14 and M22 (17, 19, 22 and 32 mm). In that case, enter the bearing face diameter again as well

## What the tool does not check

This tool gives a tightening torque at which the bolt itself does not yield. It does not check the following. Where needed, check them with the VDI 2230 calculation or by testing.

- **Strength of the internal thread (nut or tapped hole)**: whether the property class of the nut matches the bolt, and whether a tapped hole in aluminum or cast iron has enough length of engagement to keep the threads from stripping
- **Surface pressure under the head**: whether the clamped parts (especially aluminum, plastic or painted surfaces) are indented under the bearing face. Indentation reduces the clamp force after tightening
- **External loads, fatigue and loosening in service**: whether the clamp force is enough against external loads (slip and joint separation), whether the bolt fails by fatigue under cyclic loads, and how much clamp force is lost by embedding
- **Reduced-shank bolts**: the stress area is set by the cross section of the shank, so this formula cannot be used as is
- **Prevailing torque nuts** (nylon insert nuts and all-metal lock nuts): the prevailing torque adds to the tightening torque. Add it when you specify the torque
- **Angle-controlled and yield-controlled tightening**: this tool covers only torque-controlled tightening (stopping in the elastic range)

## Notes

- Electroplated 12.9 bolts can break from hydrogen embrittlement hours to days after tightening. Depending on conditions, it can also happen with 10.9. Check the type of plating and whether the parts were baked
- Unlubricated stainless steel galls (seizes) easily. The bolt can stop turning while it is being tightened, or the thread can be damaged. Using a lubricant or changing the nut material is the usual remedy
- When a drawing, specification or customer standard specifies a tightening torque, follow it
