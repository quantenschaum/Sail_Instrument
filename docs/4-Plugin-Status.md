# Plugin status

Open AvNav's [Status page](https://www.wellenvogel.net/software/avnav/docs/userdoc/statuspage.html?lang=en) and find the Sail Instrument entry in the PluginHandler section.

During normal operation, the plugin updates a status named `NMEA` once per calculation cycle. Its text has this form:

```text
input:<quantities> output:<quantities> NMEA:<sentence types> history:<count> <messages>
```

- `input` lists the input quantities available for that cycle.
- `output` lists quantities computed during that cycle; values already available as inputs are not repeated in this list.
- `NMEA` lists sentence types emitted during that cycle. It is empty when NMEA output is disabled, filtered out, or no eligible sentence can be produced.
- `history` is the number of samples currently held in the plugin's in-memory history. Samples require `gps.time`; they are limited by `hist_max_age` and are not persisted across a plugin restart.
- The trailing messages explain calculation choices or missing optional inputs. Examples include `fallback HDT=COG`, `fallback STW=SOG`, `variation from WMM`, `no TWS`, `laylines from table`, `laylines from polar`, `laylines over ground`, and `numpy/scipy not available`.

The plugin also reports `STARTED` while starting and `ERROR` when a calculation cycle raises an exception. Check AvNav's server log for the associated error details. Status values and messages depend on the available inputs and configuration, so a fixed list of quantities should not be expected for every installation.
