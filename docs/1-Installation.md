## Installation

Install the plugin as an AvNav user plugin from its ZIP file:

1. Download the plugin ZIP from the [Sail Instrument releases](https://github.com/kdschmidt1/Sail_Instrument/releases). The ZIP must contain exactly one top-level folder with the plugin files inside it.
2. In AvNav, open the **Plugins** page and use **Upload** to select the ZIP. AvNav installs it as a user plugin.

No Debian package or `apt` installation is required. For development, the repository makefile builds `sailinstrument.zip` with `make sailinstrument.zip`; upload that ZIP the same way.

### Polar File

On first use, the plugin copies `polar.json` to `user/viewer` in AvNav's data directory if the file is missing. You can then manage it through AvNav's [Files/Download page](https://www.wellenvogel.net/software/avnav/docs/userdoc/downloadpage.html?lang=en), in the [User Files section](https://www.wellenvogel.net/software/avnav/docs/userdoc/downloadpage.html?lang=en#h3:UserFiles).


