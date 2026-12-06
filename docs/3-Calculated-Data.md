# Calculated data and NMEA output

The plugin reads available AvNav navigation values, computes missing sailing values, and publishes the available input and result values under `gps.sail_instrument.*`. It does not use values that it previously wrote as inputs, and it does not overwrite values supplied by other sources. It can optionally emit NMEA sentences for calculated data.

## Inputs

These are the AvNav paths read by the plugin. Inputs are optional: a result is only available when its required values are present. The plugin can also use values decoded from its own NMEA output when `nmea_decode` is enabled.

| Quantity | AvNav path |
| --- | --- |
| `TME` | `gps.time` |
| `LAT`, `LON` | `gps.lat`, `gps.lon` |
| `COG`, `SOG` | `gps.track`, `gps.speed` |
| `HDC`, `DEV`, `HDM`, `VAR`, `HDT` | `gps.headingCompass`, `gps.magDeviation`, `gps.headingMag`, `gps.magVariation`, `gps.headingTrue` |
| `STW` | `gps.waterSpeed` |
| `SET`, `DFT` | `gps.currentSet`, `gps.currentDrift` |
| `AWA`, `AWS` | `gps.windAngle`, `gps.windSpeed` |
| `TWA`, `TWS`, `TWD` | `gps.trueWindAngle`, `gps.trueWindSpeed`, `gps.trueWindDirection` |
| `GWA`, `GWS`, `GWD` | `gps.groundWindAngle`, `gps.groundWindSpeed`, `gps.groundWindDirection` |
| `LEE` | `gps.leewayAngle` |
| `HEL` | `gps.heelAngle`, `gps.transducers.ROLL`, or `gps.signalk.navigation.attitude.roll` (Signal K roll is converted from radians to degrees) |
| `DBS`, `DBT`, `DBK` | `gps.depthBelowWaterline`, `gps.depthBelowTransducer`, `gps.depthBelowKeel` |
| `BRG` | `gps.wp.course` |

When heel is not supplied, the plugin does not estimate it from a polar file. If `LEE` is not supplied, leeway is estimated from measured heel, STW, and `lee_factor` using `LEE = LEF * HEL / STW^2` (with the result limited to ±30°); otherwise the calculation uses zero leeway. A supplied `LEE` takes precedence. The code derives `LEF` from the configured factor by dividing by `1.94384^2` for its internal speed units.

## Derived values

The plugin fills in missing values where the inputs permit. Common results include:

- **Heading and course:** magnetic and true heading (`HDM`, `HDT`), course through water (`CTW`), and leeway (`LEE`). If `VAR` is missing and latitude and longitude are available, magnetic variation is calculated with the bundled `WMM2025.COF` coefficient file.
- **Wind:** apparent, true, and ground wind directions, angles, and speeds (`AWD`/`AWA`/`AWS`, `TWD`/`TWA`/`TWS`, and `GWD`/`GWA`/`GWS`). When no apparent or true wind input is available, `ground_wind` can supply a test value as `direction,speed` in degrees and knots.
- **Current:** current set and drift (`SET`, `DFT`) from ground track and water track, or the reverse when current and water-track data are supplied.
- **Depth:** depth below surface (`DBS`) from transducer depth plus the configured transducer offset (`DOT`), and depth below keel (`DBK`) from surface depth minus draught (`DRT`). Negative `depth_transducer` or `draught` settings disable the corresponding calculation.
- **Sailing performance and laylines:** VMG and VMC when their inputs are available; layline directions and speeds; and, when enabled and supported by the polar, polar speed (`VPOL`), normalized polar data (`POLAR`), and optimum VMC courses (`VMCA`, `VMCB`).

Filtered direction/speed pairs are published with an `F` suffix, for example `TWDF` and `TWSF`. All available values are exposed under the plugin namespace; the plugin does not directly write calculated values to the corresponding standard AvNav paths.

### Calculation relationships

Except for magnetic heading (`HDM`), directions are measured clockwise from true north. Wind directions describe where wind comes from, while course and current directions describe where motion goes. Angles are relative to heading. Vector addition is used for speed calculations.

- `HDT = HDM + VAR`; `HDM = HDC + DEV`
- `CTW = HDT + LEE`
- `[SET, DFT] = [COG, SOG] + [CTW, -STW]`
- `[TWA, TWS] = [AWA, AWS] + [LEE, -STW]`
- `[GWD, GWS] = [AWA + HDT, AWS] + [COG, -SOG]`
- `[TWD, TWS] = [GWD, GWS] + [SET, DFT]`
- `VMG = STW * cos(TWD - CTW)`
- `VMC = SOG * cos(BRG - COG)`

Angles in these expressions are in degrees. In the vector expressions, each pair is direction and speed.

## Polar data and laylines

The configured polar file (by default `polar.json`) is stored in AvNav's `user/viewer` directory and copied from the plugin if it is missing. The supported fields used by the plugin are:

- `TWS`: wind-speed axis in knots
- `beat_angle` and `run_angle`: upwind and downwind optimum angles for each `TWS` entry, in degrees
- `TWA`: wind-angle axis in degrees
- `STW`: speed matrix indexed by `TWA` and `TWS`, in knots

By default, layline angles come from the beat/run angle tables. `laylines_polar` selects optimization from the speed matrix instead; the speed matrix is also used if the relevant angle table is absent. Fixed `tack_angle` and `gybe_angle` settings override their respective polar angles. `calc_vmc` enables waypoint-specific VMC optimization. Current correction requires available filtered set and drift; `laylines_leeway` supplies the assumed upwind and downwind corrections used for the corrected layline directions.

Polar angle-table interpolation and the normalized polar display use NumPy; speed-matrix interpolation and optimum VMC search use SciPy. If an optional library needed for a feature is unavailable, the plugin reports the limitation in its status. Fixed-angle laylines do not require polar interpolation.

## NMEA output

Set `nmea_write` to enable output. A sentence is emitted only when all of its required values are available and at least one of those values was calculated during the current update. The talker ID comes from `nmea_id`; AvNav adds the checksum. `nmea_priority` sets the source priority. With `nmea_decode` enabled, AvNav is allowed to parse the plugin's own emitted sentences.

The sentence types defined by the current implementation are:

| Sentence | Values used |
| --- | --- |
| `VDR` | Filtered current set and drift (`SETF`, `DFTF`) |
| `HDM` | Magnetic heading (`HDM`) |
| `HDT` | True heading (`HDT`) |
| `HDG` | Compass heading, deviation, and variation (`HDC`, `DEV`, `VAR`) |
| `VHW` | True and magnetic heading, and water speed (`HDT`, `HDM`, `STW`) |
| `MWD` | Filtered true-wind direction and speed (`TWDF`, `TWSF`) |
| `MWV` | Filtered true-wind angle/speed (`TWAF`, `TWSF`) or apparent-wind angle/speed (`AWAF`, `AWSF`) |
| `DBS`, `DBT`, `DBK` | Depth below surface, transducer, or keel |
| `DPT` | Requires `DBT` and `DOT`; the current sentence template uses `DBK` for its depth field. |

Use `nmea_filter` to select sentence identifiers. A comma-separated list such as `$HDT,$MWV` allows those sentence types; prefix an identifier with `^` to exclude it, for example `^$HDG`. An empty filter allows all generated types. The filter also accepts a two-character talker ID or a combined five-character talker and sentence identifier.
