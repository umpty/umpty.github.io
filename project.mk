BUDGET := 60

.PHONY: variants shelf

test: variants

variants:
	SERVICE= npx --no -- vite build --outDir dist-issue
	SERVICE=https://ask.umpty.org/f/test npx --no -- vite build --outDir dist-service

shelf:
	.github/shelf.sh shelf
