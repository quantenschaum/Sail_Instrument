SHELL=/bin/bash

sailinstrument.zip: sailinstrument
	rm -f $@
	zip -r $@ $<

sailinstrument: pyproject.toml $(wildcard plugin.* *.py *.*js *.css *.json *.svg *.md icons/*)
	mkdir -p $@
	cp -rv * $@ || true
	rm -rf $@/__* $@/*/__*
	sed -i 's/^__version__.*/__version__ = $(shell grep version $< | cut -d' ' -f3)/' $@/plugin.py

clean:
	rm -rf sailinstrument.zip sailinstrument __pycache__
