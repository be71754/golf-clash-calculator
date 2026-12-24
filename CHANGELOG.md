# Changelog

## V1.5.4

Fresh 4 adds an independent geometric carry slider. The experimental 10% default includes a small uphill loss or downhill gain even in calm air. Choose 0% for V1.5.3 behavior.

## V1.5.3

Fresh 4 adds a saved headwind multiplier with quick controls, default 1.30×. Select 1.00× to reproduce V1.5.2.

## V1.5.2

Fresh 4 now applies 0% geometric carry while retaining elevation-adjusted wind. Other models keep their saved calibration.

## V1.5.1

Fresh 5 uses shared backspin lift and drag curves. Add adjustable headwind weights and increase carry loss from the first bar. Preserve tailwind calibration, topspin and zero-spin pulls.

## V1.5.0

Add optional Fresh 5 with adjustable spin carry curves, elevation-adjusted wind and separate calibration reset. Preserve Fresh 4 and refresh the offline cache.

## V1.4.50

Fresh 4 adds half a 100-accuracy ring of carry per backspin bar in direct tailwind, scaled by cosine for quartering tailwinds.

## V1.4.49

Show the total spin-adjusted Fresh 4 pull in the result card and beside the applied spin controls. Keep carry yards in the breakdown.

## V1.4.48

Fresh 4 starts from zero applied spin. Auto spin is opt-in. The pull summary shows the applied bars and signed carry in yards.

## V1.4.47

Fresh 4 includes applied top/backspin in the first landing, headwind solution, pull angle and dynamic ring counts. Curl uses the revised aim and lateral drift.

## V1.4.46

Use the 100-accuracy ring width to convert lateral displacement to curl in every Fresh mode, including the landing-angle and bounce-wind components.

## V1.4.45

Fresh 4 keeps ring widths positive and decreasing above 100 accuracy, including when setting aim by ring offset.

## V1.4.44

Use the revised workbook's driver, wood, long iron, short iron and wedge ring anchors. Saved factory defaults migrate to the new values.

## V1.4.43

Fresh 4 counts yellow and outer rings separately for driver through wedge. Choose a bullseye or near-yellow-edge start.

## V1.4.42

Show landing-angle and airborne bounce-wind contributions beneath total curl in Fresh views. Combined mode shows contributions before applied sidespin.

## V1.4.41

Apply the 25% recovery lie penalty directly to wind rings and retain the wider physical rings.

## V1.4.40

Use club-specific recovery wind calculations and widen physical rough iron and sand wedge rings by 25% in Fresh modes.

## V1.4.39

In Fresh 4, adjust effective wind by 0.5 mph per half-point of elevation. Keep geometric carry and dynamic ring sizing.

## V1.4.38

Solve Fresh 4 headwind before applying geometric elevation carry.

## V1.4.37

Remove the directional elevation blend from Fresh 4 and its headwind solver.

## V1.4.36

Expand Fresh elevation to −50% through +50% in half-point steps.

## V1.4.35

Use sine and cosine for Fresh 4’s primary and secondary wind split. Keep the headwind-only solver.

## V1.4.34

Limit Fresh 4’s iterative wind correction to headwinds with net carry loss. Use Fresh 2 pulls for tailwinds and crosswinds.

## V1.4.33

Add Fresh 4 with wind and elevation recalculated at the solved target distance.

## V1.4.32

Add Fresh 3 with proportional aim and dynamic ring counting based on Fresh 2.

## V1.4.31

Use one ring per curl unit in Fresh and Fresh 2. Retain one ring per top/backspin bar and two rings per sidespin bar.

## V1.4.30

Add Fresh 2 with a linear wind split for the primary pull and secondary spin and curl. Preserve the original Fresh trig model.

## V1.4.29

Replace the Fresh spin and curl panels with a coordinated secondary wind model. Add separate spin calibrations, three lateral correction methods, applied spin inputs, and rollout and residual diagnostics.

## V1.4.28

Convert signed ring offsets from club minimum or full distance into aiming yards.

## V1.4.27

Add independent experimental secondary wind and curl in Fresh.

## V1.4.26

Give the three compass arrows equal reach and keep the dashed reference visible when the pulls align.

## V1.4.25

Show wind direction, unadjusted pull and adjusted pull on the compass.

## V1.4.24

Blend Fresh elevation into an empirical headwind correction and show its difference from the integrated flat pull.

## V1.4.23

Separate geometric carry and hang-time wind exposure in Fresh and combine them before dynamic ring sizing.

## V1.4.22

Use Calculator!E10:E13 divided by 10 for workbook ring widths.

## V1.4.21

Use the supplied workbook’s outer-ring anchors for driver, wood, long iron, short iron and wedge.

## V1.4.20

Use long-iron wind displacement for recovery shots in Fresh.

## V1.4.19

Enable dynamic ring sizing in Fresh.

## V1.4.18

Add Fresh, a distance-scaled 1:1 model with category ring-width accuracy adjustment.

## V1.4.17

Add a per-club Carry & Drift rings-per-MPH override in Edit club.

## V1.4.16

Restore the standard long iron baseline to 1 MPH per ring at 100 accuracy and reference distance. Migrate the former 0.7 default in saved settings.

## V1.4.15

Scale signed Carry & Drift carry displacement with elevation so downhill strengthens both headwind and tailwind.

## V1.4.14

Add a single-pull direction arrow to the compass and club chart.

## V1.4.13

Show the equivalent single pull alongside the lateral and longitudinal pulls.

## V1.4.12

Apply the wind-speed adjustment around 10 MPH to all Carry & Drift wind components.

## V1.4.11

Apply elevation to lateral drift in Carry & Drift with adjustable sensitivity.

## V1.4.10

Expose separate headwind and tailwind multipliers for club ring-width calibration. Both default to 2×.

## V1.4.9

Calibrate Carry & Drift from each category’s reference ring width, with 1:1 sideways and 2:1 longitudinal at 100 accuracy and reference distance.

## V1.4.8

Add a linear wind split to Carry & Drift with a sine and cosine option in Advanced settings.

## V1.4.7

Scale crosswind, headwind and tailwind ring pulls by aim relative to category reference distance in Carry & Drift.

## V1.4.6

Scale crosswind drift with aiming distance, defaulting to 0.88% per MPH.

## V1.4.5

Add four wind directions per quadrant for 32 quick picks at 11.25° intervals.

## V1.4.4

Set the default crosswind drift to 1.33 yards per MPH and convert saved custom rates to the new units.

## V1.4.3

Add a Carry & Drift view with adjustable wind rates, yard-to-ring conversion and the standard distance chart.

## V1.4.2

Display lateral rings first and longitudinal rings second in every view. Count dynamic wind rings along the two legs in sequence and include elevation once in the longitudinal leg.

## V1.4.1

Show elevation as a separate pull along the shot line in all models. Wind pull magnitude and bearing are independent of elevation.

## V1.4.0

Add a compact experimental bag chart, a selected-club accuracy slider, and an independent perk-free Checkpoint Challenge setup.

## V1.3.9

Add a reversible full-distance baseline experiment with club accuracy and longitudinal ring resizing.

## V1.3.8

Restore The B52 to 1 MPH per ring at 100 accuracy and reference distance in every bag.

## V1.3.7

Calculate longitudinal elevation displacement independently of wind direction and show it in pull details.

## V1.3.6

Show the original opposing pull alongside the wind and corrected pull on the dial, with signed angle change and final rings. Based on the V1.3.3 directional elevation engine.

## V1.3.3 · 2026-11-29

Add a Reset shot button for shot inputs and distance overrides.

## V1.3.2 · 2026-11-29

Scale sidespin by recommended top/backspin and cap it at five bars.

## V1.3.1 · 2026-11-29

Set the default long-iron calibration to 0.7 MPH per ring and migrate the former default in saved settings.

## V1.3.0 · 2026-11-29

Show per-club spin using 20% of the directional wind displacement, with the landing-heading offset included in sidespin.

## V1.2.6 · 2026-11-28

Label wind bearings and keep direct headwind and tailwind exactly free of lateral displacement.

## V1.2.5 · 2026-11-28

Check for updates on launch and foreground, refresh cached assets, and automatically activate a complete update.

## V1.2.4 · 2026-11-28

Correct sidespin to 66% of the top/backspin yards per bar.

## V1.2.3 · 2026-11-28

Show the sideways offset in yards at the second bounce and use that distance for sidespin.

## V1.2.2 · 2026-11-28

Estimate post-landing travel from carry and show the two bounce segments. Use the estimate by default for sidespin.

## V1.2.1 · 2026-11-28

Estimate landing heading from the ring pull and convert it to sidespin using bounce-to-cup distance. Use measured finish error for top/backspin.

## V1.2.0 · 2026-11-28

Add a spin chart for landing alignment and headwind or tailwind corrections.

## V1.1.1 · 2026-11-28

Calibrate rough iron and provisionally sand wedge to 2 MPH per ring. Each category has an editable reference MPH per ring.

## V1.1.0 · 2026-11-28

Three configurable perk slots per bag, signed stat changes per club category, and accuracy overrides above 100.

## V1.0.0 · 2026-11-27

Initial implementation of the seven-category bag matrix, sourced club levels, manual calibration, directional elevation and continuous ring-size model. Includes five local bags, JSON transfer, standalone/offline mode and automated engine and browser tests.
