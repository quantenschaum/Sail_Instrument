# Sail Instrument Plugin for AvNav

The Sail Instrument plugin calculates sailing data from AvNav sensor inputs and provides instrument widgets and map overlays inspired by the [B&G SailSteer](https://www.bandg.com/de-de/blog/sailsteer-with-mark-chisnell/) display.

![sailinstrument](sailinstrument.png)

## What it provides

The plugin publishes derived values under `gps.sail_instrument.*`. Depending on available inputs and configuration, it can calculate:

- True and ground wind from apparent wind and boat-motion data.
- True heading and magnetic variation using the World Magnetic Model.
- Course through water, leeway, and current set and drift.
- Polar-based speeds, optimum VMC courses, and laylines.
- Depth below the surface and keel from transducer depth, transducer offset, and draught.

It can also optionally emit NMEA sentences for calculated values. See [Calculated Data](docs/3-Calculated-Data.md) for the input paths, output values, and calculation details.

## Widgets and overlays

Add and configure widgets through AvNav’s [Layout Editor](https://www.wellenvogel.net/software/avnav/docs/hints/layouts.html?lang=en#h2:LayoutEditor):

- **Sail Instrument** — a compact wind and course display with wind angles, heading, course, current, laylines, and polar information.
- **Sail Instrument map overlay** — places the instrument display on the map or at the boat position.
- **LayLines overlay** — draws predicted laylines from the boat and/or waypoint.
- **Time/distance to waypoint** — shows estimated time or distance, for the current tack, opposite tack, or both.
- **Wind Plot** — plots recent wind and sailing data, including wind-direction and tack history.
- **Compass widgets** — linear, round, and SVG compass displays.
- **Formatted-value widget** — displays AvNav values with configurable formatting. The plugin no longer includes a fuel gauge.

![overlay](overlay.png)
![windplot](windplot.png)
![compass](compass.png)

## Install

Install the plugin ZIP from AvNav’s **Plugins** page using **Upload**. The ZIP must contain one top-level plugin folder; no Debian package or `apt` installation is needed. See the [installation guide](docs/1-Installation.md) for details.

## Configure

- Configure calculations and optional NMEA output in the plugin settings on AvNav’s [Status page](https://www.wellenvogel.net/software/avnav/docs/userdoc/statuspage.html?lang=en).
- Add widgets and overlays in the Layout Editor, then adjust their individual display settings.
- Provide boat polar data in `avnav/user/viewer/polar.json` for polar speeds and optimum laylines. On first use, the plugin copies an example polar file if one is not present. Fixed tack and gybe angles can be used when you do not have polar data.
- Enable NMEA output only if you want the calculated data forwarded to connected devices; configure its sentence filter, talker ID, and priority to suit your setup.

The [configuration guide](docs/2-Configuration.md) describes the server settings, viewer widgets, and layline options.

## Documentation

- [Installation](docs/1-Installation.md)
- [Configuration](docs/2-Configuration.md)
- [Calculated data and NMEA output](docs/3-Calculated-Data.md)
- [Plugin status messages](docs/4-Plugin-Status.md)
