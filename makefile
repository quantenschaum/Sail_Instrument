SHELL=/bin/bash

sailinstrument.zip: sailinstrument
	rm -f $@
	zip -r $@ $<

sailinstrument: pyproject.toml $(wildcard plugin.* *.py *.*js *.css *.json *.svg *.md icons/* lib/*)
	mkdir -p $@
	cp -rv * $@ || true
	rm -rf $@/__* $@/*/__*
	sed -i 's/^__version__.*/__version__ = $(shell grep version $< | cut -d' ' -f3)/' $@/plugin.py

.PHONY: check clean

check: $(wildcard *.mjs lib/*.mjs)
	eslint --no-eslintrc --env browser,node,es6 --parser-options '{"sourceType":"module","ecmaVersion":2022}' --rule 'no-undef:error' --rule 'no-unused-vars:warn' --rule 'no-unreachable:error' --rule 'no-dupe-keys:error' --rule 'valid-typeof:error' --rule 'no-redeclare:error' --rule 'no-self-assign:error' --rule 'no-duplicate-case:error' --rule 'no-fallthrough:error' --rule 'no-unsafe-finally:error' --rule 'no-constant-condition:error' $^
	for f in $^; do node --check "$$f" || exit; done
	node --input-type=module -e 'globalThis.window = { location: { search: "" } }; await import("./plugin.mjs");'

clean:
	rm -rf sailinstrument.zip sailinstrument __pycache__
