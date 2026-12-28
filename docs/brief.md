# Brief

| Field | Value |
|---|---|
| Size | tool |
| Blueprint | site |
| Stack | web |
| Owner | elyesa |

## Problem

Somebody who hears of umpty finds a list of repositories, most of them unfinished, and no place to say what is missing without an account.

## Users

People who look for a program, or miss one. They know nothing about umpty, and most of them come once.

## Prior art

| Tool | Used or read | Gets right | Gets wrong | We take |
|---|---|---|---|---|
| The page of an organization on GitHub | Used | Always up to date | Does not tell finished from unfinished, and a wish needs a repository first | The names and descriptions, read from there |
| [orgroll](https://github.com/umpty/orgroll) | Used | Every repository with its state | Made for people who follow the work, not for a first visit | Reading from GitHub in a workflow |

## What makes this one worth using

The first screen is one question with a place to answer it. Below it is only what is released, and nobody has to keep that list.

## Stack

`web`: it runs in the browser and needs no server of its own.

## Scope

- One page: the face with the line for a wish, and the shelf.
- The shelf fills itself from GitHub.
- The form works without scripts, for issues now and for formbox when its address is set.

## Non goals

- News, documentation or pages about single programs. Each program has its README.
- Unreleased work. That is on orgroll.
- Counting visitors.

## Updates

A reload is the update. The page stores the names of new releases that it found, and when it asked. Losing that costs one more request.

## Budgets

| Budget | Target | Measured by |
|---|---|---|
| Whole site, compressed | 60 kB | `make lint` |
| Requests to others | none while the shelf is less than an hour old, then one question to the API of GitHub an hour | `test/e2e/site.ts` and `test/e2e/shelf.spec.ts` |

## Entry points

- The wish and the mail address. The page sends them as form data and never shows them again. GitHub and formbox judge them.
- Names, descriptions and marks from GitHub. Names have to match a pattern, text is escaped, and marks are shown as images, in which nothing can run.
- The answer of the form service. Only its status is read.
- The answer of GitHub in the browser. Names have to match a pattern and belong to umpty, text is only ever text, and marks are images.

## Deviations

From the blueprint: no content file, because the page has three sentences. The others are in `CONTRIBUTING.md`.

## Done

- The page answers at <https://umpty.org/> and fits from 320 to 1920 pixels in Chromium, Firefox and WebKit.
- A wish typed there is the title of a new issue, with and without scripts.
- A visitor sees a new release at most an hour after it is there, also when the workflow of the site is late.
