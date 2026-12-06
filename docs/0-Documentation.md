# Sail Instrument Manual

- [Installation](1-Installation.md)
- [Configuration and widgets](2-Configuration.md)
- [Calculated data and NMEA output](3-Calculated-Data.md)
- [Plugin status](4-Plugin-Status.md)

The Sail Instrument plugin for [AvNav](https://www.wellenvogel.net/software/avnav/docs/beschreibung.html?lang=en) derives sailing values from available AvNav navigation data. It publishes them under `gps.sail_instrument.*` and can optionally emit NMEA sentences. It also registers sailing instruments, map overlays, compass widgets, a history plot, and a formatted-value widget.

The plugin calculates values when the needed inputs are available; it is not a general replacement for every function of the separate [more_nmea plugin](https://github.com/kdschmidt1/avnav-more-nmea-plugin).

![Sail Instrument widget](../sailinstrument.png)
