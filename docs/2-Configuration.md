# Configuration and widgets

## Server settings

Configure the plugin on AvNav's [Status page](https://www.wellenvogel.net/software/avnav/docs/userdoc/statuspage.html?lang=en), in the PluginHandler section. Settings take effect as the plugin applies its configuration.

### Calculation and history

| Setting | Default | Purpose |
| --- | --- | --- |
| `period` | `1` | Calculation interval in seconds. |
| `smoothing_aw` | `15` | Exponential smoothing time in seconds for apparent wind. |
| `smoothing_tw` | `300` | Smoothing time for true wind. |
| `smoothing_sd` | `600` | Smoothing time for current set and drift. |
| `smoothing_cog` | `10` | Smoothing time for COG and SOG. |
| `smoothing_ctw` | `10` | Smoothing time for CTW and STW. |
| `smoothing_hdt` | `5` | Smoothing time for HDT and STW. |
| `hist_max_age` | `3600` | Maximum age of the in-memory history in seconds. Set to `0` to disable history. |
| `allow_fallback` | `True` | Use COG as HDT and SOG as STW when the corresponding inputs are unavailable. |
| `vmin` | `0.2` | Minimum speed threshold used for displaying the COG marker and current vector. |

The smoothing values are time constants, not a shared 0-to-1 smoothing factor. The plugin smooths direction and speed together as a vector. The code describes `vmin` as knots, but the comparison is performed directly against the AvNav `SOG` value; no conversion is applied.

### Wind, leeway, and laylines

| Setting | Default | Purpose |
| --- | --- | --- |
| `ground_wind` | empty | Optional ground wind as `direction,speed` (direction in degrees, speed in knots). Used only when no apparent- or true-wind input is available. |
| `lee_factor` | `10` | Boat-specific leeway factor. Leeway is estimated from measured heel and STW when available; it is not inferred from a heel polar. |
| `tack_angle` | `0` | Fixed tack angle in degrees. A value greater than zero replaces the polar-derived upwind angle. |
| `gybe_angle` | `0` | Fixed gybe angle in degrees. A value greater than zero replaces the polar-derived downwind angle. |
| `polar_file` | `polar.json` | Polar filename in AvNav's `user/viewer` data directory. |
| `polar_factor` | `1` | Multiplier applied to the computed `VPOL` value. |
| `laylines_polar` | `False` | Derive layline angles from the speed matrix instead of the `beat_angle` / `run_angle` tables. The speed matrix is also used when the applicable angle table is missing. |
| `laylines_current` | `False` | Correct laylines for current when filtered set and drift are available. |
| `laylines_leeway` | `0,0` | Assumed upwind and downwind leeway corrections in degrees, entered as `upwind,downwind`. |
| `calc_vmc` | `False` | Optimize the VMC courses from the polar when a waypoint bearing is available. |
| `show_polar` | `True` | Publish a normalized polar diagram for the current wind speed. |

The default polar file is copied from the plugin into `user/viewer` on first use if it is missing. Its `TWS` axis and speed values are in knots; `TWA` and the beat/run angles are in degrees. The speed matrix is named `STW`. If you have no polar data, fixed tack and gybe angles can still provide layline angles, but polar speed and VMC calculations need polar data.

### Magnetic variation and depth

| Setting | Default | Purpose |
| --- | --- | --- |
| `wmm_file` | `WMM2025.COF` | Coefficient file used by the World Magnetic Model when AvNav does not provide magnetic variation. |
| `wmm_period` | `600` | Minimum interval in seconds between magnetic-variation recalculations. |
| `depth_transducer` | `-1` | Transducer depth below the water surface in metres; a negative value disables the calculation. |
| `draught` | `-1` | Draught in metres; a negative value disables the calculation. |

The WMM file is in the plugin's `lib` directory. Magnetic variation is calculated only when variation is not already available and latitude and longitude are present.

### NMEA output

| Setting | Default | Purpose |
| --- | --- | --- |
| `nmea_write` | `False` | Enable output of supported sentences. |
| `nmea_filter` | empty | Optional allow/deny filter for sentence identifiers. Empty means all generated sentence types are allowed. |
| `nmea_priority` | `10` | Source priority passed to AvNav for emitted sentences. |
| `nmea_id` | `SI` | Two-character NMEA talker ID. |
| `nmea_decode` | `True` | Allow AvNav to decode the plugin's emitted sentences back into standard data paths. |

See [Calculated data and NMEA output](3-Calculated-Data.md#nmea-output) for the sentence list and filter syntax.

## Viewer widgets and overlays

Add these through AvNav's [Layout Editor](https://www.wellenvogel.net/software/avnav/docs/hints/layouts.html?lang=en#h2:LayoutEditor):

- **SailInstrument** — sailing display with wind, heading/course, current, laylines, and polar information.
- **SailInstrumentOverlay** — map overlay that places the sailing display at the boat position.
- **LayLinesOverlay** — map overlay for laylines at the boat and/or waypoint; its layout parameters control opacity, length, overlap, and which end points are shown.
- **time/distance to WP** — shows distance or time for the current tack, opposite tack, or total route. When layline intersections are available it estimates the legs along those laylines; otherwise it uses direct waypoint distance and VMC.
- **WindPlot** — plots recent wind, course, speed, current, heel, or depth data when available. Its history and range can be set in the layout.
- **0LinearCompass**, **0RoundCompass**, **0RoundCompass2**, and **0SVGCompass** — compass display variants.
- **0Widget** — general value display with numeric, time, and position formats, optional thresholds, and a color bar.

The plugin does not provide a fuel-gauge widget.

![Sail Instrument widget](../sailinstrument.png)

![Wind Plot widget](../windplot.png)

![Laylines map overlay](../overlay.png)
