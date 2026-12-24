# Fairway Wind · V1.5.4

## Fresh 5 · Experimental Magnus carry

Select Fresh 5 in Baseline model. Enter negative bars for backspin or positive for topspin, or select Auto spin. With zero applied spin, both carry controls at zero and the Fresh 4 headwind multiplier at 1× the pull matches Fresh 4. Settings stores four independent rates (3% each) and separate backspin weights for headwinds (1 and 1.5) and tailwinds (2 and 3). Reset Fresh 5 calibration and save to restore defaults.

For s = absolute bars / 9, extra forward yards = aiming yards × rate / 100 × response × absolute longitudinal effective mph / 10. Topspin uses s. Backspin uses diminishing lift L = s − 0.5s² and increasing drag Q = s². The sign of the effective longitudinal wind selects the weights and its magnitude scales the response once.

- Headwind response = −headLift × L − headDrag × Q. The defaults give −s − s². The lift penalty represents the assumed carry cost of a higher flight into wind. Total loss accelerates even as lift saturates.
- Tailwind response = lift × L − (drag − lift / 2) × Q. The saved drag setting includes the quadratic part of lift, preserving previous calibrations. Defaults give 2s − 3s², peaking at three bars and crossing zero at six.

These are empirical carry weights, not measured aerodynamic forces. Older backups use default headwind weights until edited.

 Fresh 4 effective wind adds one mph per downhill percentage point and subtracts one uphill, floored at zero with calm staying calm. Direct crosswind gives zero spin carry. Geometric carry stays separate. The original aim determines the fixed spin offset used in the headwind solve, combined pull, dynamic sizing and downstream curl geometry. No extra spin hang time is assumed. These curves and crossover are experimental and await gameplay validation.

An independent, offline-capable Golf Clash wind calculator for iPhone, iPad and desktop. The dense bag matrix, direction controls and shot sliders follow the supplied Aktolu screenshot. The interface, icons and calculation code are original.

## Full-distance experiment

Choose **Experimental · full-distance 1:1** under Baseline model to start every positive-distance shot at wind divided by the club accuracy divisor. Both wind components use that full baseline. Actual yards determine physical width. Only movement along the shot line resizes the rings during the pull. Elevation is a separate forward/back pull. Select Standard club calibration to return to the previous model with the same inputs.

## Checkpoint Challenge

Select Experimental · Checkpoint Challenge under Baseline model. Tap a category and use Edit club to enter the club and level assigned by the game, or move Accuracy to the displayed stat. Reset accuracy restores that club level. Challenge equipment is saved separately with no perks. The full-distance bag experiment uses the same compact chart and includes bag perks. Both views keep aiming yards for spin and physical ring widths.

## Ring-size data

Driver, wood, long iron, short iron and wedge use the revised v28 workbook (`golf_clash_wind_model_v28_all_anchors_updated(1).xlsx`)’s Calculator!E10:E13 values for each category, divided by 10. Those cells look up the Club Anchors target numerators and divide them by 9, so the equivalent calculation uses the stored numerators divided by 90. The driver interpolates its minimum and maximum widths and scales proportionally below the minimum. Rough iron and sand wedge retain their existing coefficients. This update migrates saved default coefficients while preserving custom coefficient pairs. The app retains its current power-ball distances and wind logic.

## Fresh

Fresh uses the full distance chart and a baseline of 1 ring per MPH at 100 accuracy and the P0 category reference distance. The distance factor is actual aiming yards divided by reference yards. Power-ball bonuses raise slider and chart distances. Entered yards are used directly. Accuracy scales the pull by the ratio of the 100-accuracy ring width to the equipped club’s unpenalized ring width at the same distance. Rough irons and sand wedges use their own reference distances and ring curves. Their physical ring widths are 25% larger than the unpenalized curve in all Fresh modes, including ring offsets and dynamic pulls. Apply a single 0.75 multiplier to the otherwise unpenalized wind ring count before dynamic resizing. A 10-ring wind baseline becomes 7.5 rings. Physical ring widths still govern the subsequent yardage conversion, geometric carry, and resizing. Fresh counts changing ring widths along the pull when Dynamic ring sizes is enabled.

### Fresh 2 · Linear wind

Select **Fresh 2 · Linear wind** under Baseline model. The wind shares change linearly between the compass axes. At 22.5° the split is 75% tailwind and 25% crosswind. At 45° it is 50% each, giving a combined wind-only pull of about 70.7% of the pre-split magnitude before dynamic ring sizing. Cardinal directions stay at 100% on their own axis. The same shares feed the primary pull and secondary spin and curl, including the headwind share in the elevation blend. The normal-pull arrow uses the flat linear vector, which can point at a different angle from the recorded wind. Both Fresh modes share the same club, elevation and secondary correction settings.

### Fresh 3 · Proportional aim

Fresh 3 uses Fresh 2’s linear split and elevation model. It divides the desired landing distance by one plus the net carry fraction, using the net longitudinal displacement in yards divided by the original aiming yards. It also scales lateral displacement by the same aim ratio and counts rings along the move from the original target. Headwinds increase the size of the pull and tailwinds decrease it under the proportional model. A net carry loss of 100% or more has no finite positive solution. Spin and curl retain Fresh 2’s secondary model at the original aiming distance.

### Fresh 4 · Trig + headwind solver

Fresh 4 saves a headwind multiplier beside elevation (0.50–2.00× in 0.01 steps, ±0.05 buttons, 1.00× for legacy behavior and 1.30× default). Each solver candidate multiplies only the negative longitudinal wind by this factor after the trig split, before spin. Lateral wind can change indirectly through the solved distance. The same factor applies to the flat comparison. The 30% boost is experimental. Strong winds can exceed the solver’s range.

Fresh 4 uses Fresh’s sine and cosine wind split. For any headwind component, it solves the wind and spin correction by recalculating wind and ring width at each candidate distance. Each half-point of elevation adds or subtracts 0.5 mph from nonzero wind before the trig split. Effective wind has a floor of zero, and calm air stays calm. This replaces the hang-time multiplier in Fresh 4. Fresh 4 saves its own experimental geometric carry slider (0–100% in five-point steps, default 10%). It adds aiming yards × signed elevation fraction × slider fraction once along the shot line before ring sizing. This works even in calm air. Set 0% for the previous wind-only behavior. Other Fresh models retain their saved coefficient. The existing dynamic ring sizing converts that combined correction into the final pull. In Fresh 4, blank means zero spin by default. Enable Auto spin to apply the capped longitudinal rollout recommendation at the original aim. A manual value replaces Auto for the selected club, and 0 disables spin carry. With nonzero effective wind, each topspin bar adds 0.5 × |cos θ| rings of forward carry. Each backspin bar adds 0.5 × cos θ rings in tailwinds and cos θ rings in headwinds. These experimental amounts use the 100-accuracy width at the original aim. Spin yards stay fixed through the headwind iterations. The flat comparison holds applied bars fixed. Fresh 4 estimates the landing angle from solved lateral drift and the forward distance to the adjusted aim. Bounce drift uses that lateral drift and the existing airborne fraction. Curl has no independent carry effect. These assumptions need gameplay validation. Extreme inputs can have no converging solution.

### Experimental secondary wind, spin and curl

Fresh corrects the first landing with its primary pull, then estimates the spin and curl needed for the rest of the shot. Let R be the existing wind-only rings after the selected Fresh model's wind adjustment, S the ring width at the aim point in yards per ring, θ the original wind angle, and D the actual aiming yards. Primary lateral displacement is X = R × S × sin(θ) and longitudinal displacement is Y = R × S × cos(θ). Fresh 2 uses its signed linear shares in place of the sine and cosine. Tailwind and rightward wind are positive. The secondary model uses neither independent geometric carry nor the dynamically integrated pull.

Let p be the rollout fraction, b the first-bounce allocation, and f the forward velocity factor. Baseline rollout is D × p, the first-to-second landing segment is D × p × b, and the remaining distance is D × p × (1 − b). Starting defaults are 30% rollout, 60% first-bounce allocation, and 1.00 for forward velocity, giving 18% of carry before the second landing and 12% afterward.

- **Longitudinal**. Secondary displacement is Y × p × b from airborne wind plus Y × p × f from the estimated change in landing velocity. At the defaults the sum is 48% of Y. Spin opposes this displacement. Topspin and backspin each convert at one physical ring per bar by default, with separate calibration. Predicted rollout is baseline rollout plus secondary displacement plus any correction from applied spin.
- **Lateral**. Deviation is D × p × sin(atan2(X, D)) from the landing angle plus X × p × b from airborne wind. This is approximately 48% of X at small angles. The default is two physical rings per sidespin bar at the club’s effective accuracy. Each curl unit defaults to one ring measured at 100 accuracy for that category and aiming distance. Both the landing-angle and airborne curl components use that same reference width. In combined mode, an entered sidespin amount can still change the remaining curl through its own accuracy-dependent displacement. Curl only uses curl for the entire deviation. Sidespin only shows any leftover error. Combined uses entered sidespin first, then calculates curl for the residual, including opposite curl if sidespin overcorrects.

In Fresh 1–3, an empty applied top/backspin field models the recommendation up to nine bars. In sidespin-only mode, an empty applied sidespin field models the recommendation up to five bars. In combined mode, an empty sidespin field means zero bars and curl handles the full lateral deviation. Theoretical recommendations are reported before limits. Available spin bars can vary by club, perks or ball. The database contains ratings and power levels, but the app has no verified conversion from those values to available bars. Enter the bars you can apply to see the remaining error. Curl is shown in experimental units and the lateral error estimate assumes the recommended curl is applied.

Saved yard-based curl calibrations revert to the new one-ring default. Advanced settings provides seven persisted controls for rollout, first bounce allocation, forward velocity, topspin conversion, backspin conversion, sidespin conversion and curl conversion. Reset Fresh spin and curl settings restores their defaults when saved. The assumptions apply to all seven categories and require gameplay validation, including whether spin and curl can correct the finish without moving the first landing.

### Experimental geometric and hang-time elevation

The Fresh slider runs from −50% to +50% in 0.5-point steps. Positive is downhill, negative is uphill. Fresh stores its elevation separately and defaults to 0%, including when opening older saves. **Settings → Fresh geometric carry coefficient** defaults to 100%. Set it between 0% and 100% to test how much independent carry the aiming guide already handles.

First calculate the flat baseline using the club, ball, actual aiming distance and existing ring widths. Given aiming distance D, starting ring width S, fractional elevation E and fractional geometric coefficient K, theoretical geometric carry is D × E. Applied carry is D × E × K, or D × E × K ÷ S in starting rings. Independently, multiply flat wind rings by 1 + E and resolve them into lateral (sine) and longitudinal (cosine) components. Angles 0°, 90°, 180° and 270° represent tailwind, rightward crosswind, headwind and leftward crosswind, respectively. Add applied geometric carry rings to the longitudinal component. The pull points 180° opposite the combined displacement. Dynamic sizing counts the varying ring widths along this combined path. With dynamic sizing off, counts use the starting width. A zero vector has zero rings and no pull bearing.

For a moving headwind in Fresh through Fresh 3, the model adds an empirical longitudinal adjustment before sizing the rings. Let H be the magnitude of the headwind share, given by the absolute cosine in Fresh and the linear share in Fresh 2. Let t be the angular distance into the headwind half of the compass divided by 22.5°, capped at 1. Blend from geometric carry G to −G × H using t²(3 − 2t). For uphill shots, cap the headwind-aligned offset at the magnitude of the adjusted longitudinal wind so the full headwind correction cannot reverse it. The breakdown shows the signed difference between the blended offset and G. Tailwind, direct crosswind and calm shots use G directly. This preserves continuity across the crosswind boundary for nonzero winds, but inside the transition band the preserved crosswind behavior can dominate. The ring count need not move monotonically with angle there, and the calm-air rule is a separate case. The 22.5° blend is an experimental choice.

Recorded wood shots went from 3.60 to 3.74 seconds at 135 yards (+3.89%, theoretical carry +5.250 yards) and from 4.37 to 4.53 seconds at 179 yards (+3.66%, +6.554 yards). Fresh through Fresh 3 treat that hang-time change as linear in both wind exposure and theoretical carry and applies the same relationship to every club. The game’s built-in carry compensation and the relationship outside these wood examples still need gameplay validation.

## Carry & Drift

Use Edit club to set rings per MPH for the equipped club in its bag. Leave the field blank for 1:1. This rate applies with club ring-width calibration enabled, before accuracy, distance, elevation, dynamic sizing, and the headwind or tailwind multiplier.

Choose **Experimental · Carry & Drift** under Baseline model. The standard distance columns show lateral rings first, longitudinal rings second, and the equivalent single-pull count last. The chart and compass show a purple single-pull arrow. The selected shot displays its single-pull bearing, measured clockwise from the original shot line. Both routes aim for the same endpoint, accounting for ring resizing along their respective paths when enabled. By default, each club category uses its own 100-accuracy reference ring width. Dividing that width by reference yards gives the sideways rate, and headwind and tailwind rates each default to twice that. Adjust Club-calibrated headwind multiplier and Club-calibrated tailwind multiplier independently under Advanced settings. Each multiplier applies to every category’s own sideways rate. Uncheck Use club ring-width calibration in Carry & Drift under Advanced settings to use editable percentage rates. The fallback defaults are 1% carry loss per MPH of headwind, 0.5% gain per MPH of tailwind, and 0.88% sideways drift per MPH of crosswind. Edit these rates under Advanced settings. Carry & Drift defaults to a linear wind split, allocating 50% sideways and 50% along the shot line at 45°. Uncheck Linear wind split in Carry & Drift to use sine and cosine. These are experimental estimates. All three percentages apply to the aiming distance for that chart cell, multiplied by aiming distance divided by the club category’s reference distance. With dynamic sizing off, a shot at half the reference distance needs half the wind rings.

The wind adjustment is zero at 10 MPH and changes by 2.235 percentage points per MPH above or below 10. For example, 18.1 MPH adds 18.1% to the baseline wind pull. The same factor applies to both wind components, with the headwind or tailwind multiplier applied to the along-shot component in club calibration. The signed displacements in yards appear in Pull details. The starting ring width comes from the club category, effective accuracy and aiming yards. Dynamic sizing counts wind rings along the lateral leg and then the longitudinal leg. In Carry & Drift, elevation also scales sideways drift before ring conversion. The default sensitivity is 1, so +10% elevation increases sideways drift by 10% and −10% decreases it by 10%. Set Carry & Drift lateral elevation sensitivity to 0 in Advanced settings for the earlier behavior. Elevation scales signed carry change by 1 + elevation. Downhill increases the magnitude of headwind carry loss and tailwind carry gain. Uphill reduces both. A straight crosswind has zero longitudinal carry correction.

## Ring offset

In Shot setup, enter +15 to count 15 rings out from the equipped club’s minimum, or −15 to count back from its full distance. Fresh and the other views use the resulting aiming yards. The calculation follows changing ring width and uses actual club accuracy, perks, and power-ball distance. A positive count cannot start from a zero-yard minimum because its starting rings have zero width. In that case count back from full distance or set a positive minimum in Edit club. Clear the field or use the aiming yards or distance slider to resume direct distance entry.

## During play

Choose one of five bags and tap a club row. Edit club selects the club and level and accepts optional stat overrides. Blank overrides use the dataset. Enter the displayed wind in mph. Wind angle is the direction it blows toward, clockwise from the shot line. The compass shows wind in green, its opposite bearing in dashed slate and the adjusted pull in purple. At 0° wind the pull arrow points back toward the tee.

Min through Full interpolate between the bag slot's minimum and individual club power, both scaled for the ball. Max uses the ball-scaled category reference maximum. Selected uses the slider across each club's own range. Manual yards override the selected club only and represent actual yards, already including any ball benefit. Moving the distance slider clears manual yardages in the active bag. Power-ball selection never scales a manually entered distance twice. Full and Max can coincide. All rows display final rings.

Settings contains calibration, integration, decimal places and JSON backup/restore. Export includes all five bags and preferences. Import validates the backup before replacement. Restore default settings followed by Save resets experimental settings while retaining bags. Local storage is device- and browser-specific. Export before clearing website data.

## Installation

Open the deployed HTTPS project page in Safari. Use Share → Add to Home Screen, enable Open as Web App if offered, then Add. Open the icon on each device while online and wait for “Offline ready”. Use Settings → Export backup and import the file on the second device to transfer bags. Desktop browsers can open the URL directly or use their install action.

## Model

The engine uses JavaScript double precision. Only presentation rounds values. With category intercept I, positive coefficient C, accuracy A, reference maximum H, actual distance D and wind W:

    k = (I − C A) / 10
    M = (I − C A) / (I − 100 C)
    R = (W / (B M)) (D / H)
    L = R sin(θ)
    G = R cos(θ)
    Second pull = −R E (positive toward the hole)
    Q = hypot(L,G)

θ is converted to radians, E is fractional elevation. Apply the lateral pull first. The second pull combines longitudinal wind rings and signed elevation rings. Both legs follow the original shot axes. Dynamic sizing counts wind rings along each leg in order. Only the wind step uses ring-size integration. Starting width is kD. Define a=kL, b=kG and h=hypot(a,b). Relative width at t is hypot(at,1−bt). Ending width equals starting width times relative width at 1. With integration enabled, the integral of Q divided by relative width over [0,1] equals Q/h times log((1+end+h)/(1+end−h)), where end is relative width at 1. The implementation rationalizes the denominator and uses log1p for numerical stability. For h ≤ 1e−10 the limiting value Q is used. A closest approach below 1e−7 of the original distance suppresses the integrated result and displays a tee warning. Zero wind/distance produces zero rings and an undefined bearing shown as a dash.

With integration disabled the final magnitude is Q. Additional rings equal final minus Q, isolating ring resizing from elevation. The physical target movement opposes (L,G). Signed displayed components are minus (L,G) multiplied by final/Q. Positive components mean right and forward. Pull bearing adds 180° to atan2(L,G) and wraps clockwise into [0°,360°). Angle change is signed relative to the uncorrected opposite bearing. In the other views, downhill adds forward displacement and uphill subtracts it, even in a pure crosswind. The separate elevation term affects the pull only. Spin retains its existing wind-component calculation.

## Source and verification record

- All 61 clubs and 446 club-level records in the seven Golf Clash Notebook category files are included, with the six supplied stats per level. Includes starter clubs and five Golden clubs. Stats are factual extracts with the original MIT notice in NOTEBOOK-LICENSE. Completeness is relative to the source snapshot. Current game inventories, special-event clubs and subsequent balance changes require in-game verification. [Pinned source](https://github.com/golf-clash-notebook/golf-clash-notebook.github.io/tree/484e5f890fa84c59a2bd445cda8e9b1ca106f388/modules/site/src/main/resources/microsite/data/clubs).
- Category reference maxima (240, 180, 135, 90, 45, 135, 120 yd) agree with Notebook's Club.scala. Legacy P0–P5 bonuses (0, 3, 5, 7, 10, 13%) agree with its wind.scala. [Club categories and ball model](https://github.com/golf-clash-notebook/golf-clash-notebook.github.io/tree/484e5f890fa84c59a2bd445cda8e9b1ca106f388/modules/site/src/main/scala/golfclash/notebook).
- Default minimums of 180, 135, 90 and 45 yd for driver through short iron follow the [community distance discussion](https://www.reddit.com/r/GolfClash/comments/hqhci9/). Notebook's chart uses an approximate 0.66 for long irons (89.1 yd). For wedges, rough irons and sand wedges the app uses zero as a modeling endpoint. Notebook uses quarter-power as a chart sampling point. Physical lower bounds for these three categories remain unverified. Edit club permits changing the minimum in each bag.
- The [original community ring measurements](https://www.reddit.com/r/GolfClash/comments/dse44t/ring_size_yard_technical/) still supply the rough-iron and sand-wedge coefficients. The supplied v28 workbook supplies the other five categories’ default ring widths.
- Mathematical and browser tests validate implementation. Actual landing accuracy, elevation behavior, and the wind model need measured shots. Spin, secondary wind, curl and rollout predictions in Fresh remain experimental. Club spin, curl and guide ratings are available in Edit club.

## Development, tests and hosting

No build or runtime dependencies. Serve this directory with Python 3 using `python -m http.server 8175`, and open localhost:8175. Run `node --test tests/*.test.mjs` for calculation tests. Install Python Playwright and Chromium for the browser suite. With the server running, execute `CHROMIUM=/path/to/chromium python tests/browser.py`. Set CALCULATOR_URL to test a project subpath. Browser tests use a disposable profile and exercise offline reload and persistence.

Publish the root of the main branch with GitHub Settings → Pages → Deploy from a branch → main → /(root). The .nojekyll file enables ordinary static hosting. The HTTPS project address uses the owner's github.io host and /golf-clash-calculator/. For new releases update the service worker cache version and asset list and update the changelog. Updates are checked when the app opens or returns to the foreground, and can also be checked from the footer. A complete downloaded update activates automatically. engine.mjs is independent of the UI and can be extended and tested separately.

## Bag perks

Select Perks on a bag and enter the name and signed changes shown on your perk card. Each of the three slots (Star, Tri and Shield) can affect multiple club categories. Switch the category or slot before saving to enter more effects. Clear this slot unequips a perk. Bonuses and penalties add in stat units and effective stats floor at zero. Power and accuracy feed the wind model. Other stats appear in Edit club. Manual overrides represent final stats and take precedence over perk adjustments. Existing bags and backups load with empty slots.

Above 100 accuracy, Fresh 4 uses a positive, diminishing-width extension of the workbook’s ring-width curve. It matches the workbook slope at 100. The workbook supplies anchors at 0 and 100, so the extension above 100 is an estimate. Other models extrapolate linearly and display an out-of-model message when the predicted width becomes nonpositive. No level-specific perk values are prefilled. Source: [Golf Clash perk types](https://playdemic.helpshift.com/hc/en/6-golf-clash/faq/1478-what-are-perks-in-golf-clash/).

B is reference MPH per ring at 100 accuracy. Rough irons use 2 from player calibration. Sand wedges provisionally use 2. The B52 uses a fixed 1 MPH per ring. Other long irons and remaining categories default to 1. Adjust B independently per category in Settings.

## Spin corrections

In views other than Fresh, the landing heading uses the wind displacement that the ring pull cancels. The experimental approximation assumes constant horizontal acceleration, the first bounce on the original line, and rollout initially following the landing heading. Divide sideways wind displacement by carry plus longitudinal wind displacement to get the landing slope. Multiply by first-to-second-bounce yards to estimate the sideways offset at the next bounce, then divide by 0.66% of carry per side bar (66% of the top/backspin conversion). The wind adjustment uses 20% of the existing along-shot and cross-shot wind displacement components. Along-shot yards convert to top/backspin at 1% of carry per bar. Cross-shot yards add to the landing-heading offset before converting to sidespin. Each club row shows spin for its selected yardage.

The default post-landing distance is 33% of first-bounce carry for every club. Under the assumed 2.0/5.0 guide split, 40% of that distance is from first to second bounce and 60% is after the second bounce. The chart displays the estimated sideways offset at the second bounce and converts it to modeled sidespin. The override changes the first-to-second-bounce yardage. These percentages are model assumptions.

Scale the combined sidespin by 1 plus signed top/backspin bars divided by 9. Backspin is positive. Bound the multiplier from 0 to 2 and the output to 5 bars in either direction.

**Reset shot** sets wind, angle and elevation to zero, selects P0 and restores the slider to 100%. It clears manual aiming yards in the active bag and the bounce-distance override.

### Fresh 4 ring pull start

Choose **Bullseye** for passes of one yellow radius and four outer rings or **Near yellow edge** for passes of two yellow radii and four outer rings. For a longer pull, reset the reference to the same starting band at the end of each pass. For separate lateral and longitudinal moves, start each leg using the selected reference.

The workbook's Calculator cells E17–E18 define an outer ring as `T × 9/92` and the yellow diameter as `T × 20/92`. Fresh interpolates the existing average width `T / 10` at the shot accuracy and integrates it along the movement path. Each band width is a constant fraction of that local width, so the integrated travel can be counted against the yellow and outer boundaries in order. The wind solver and shot aim in yards retain their original physical model. The workbook does not give separate widths for rough irons or sand wedges, so those clubs retain their existing counting method.
