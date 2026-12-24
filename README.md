# Aura Judge

Tell it one thing that happened to you. A staircase decides how much aura you lost or gained, five points a step.

**Try it:** https://itsak7m.github.io/aura-judge/

- One page of plain HTML, CSS and JavaScript. No libraries, no server.
- What you write never leaves your device.
- The same story always gets the same verdict. If it doesn't get your story, it asks instead of making a number up.
- Reads Jordanian Arabic, English and a mix of both, and answers in the language it was told in.
- Installs as an app and works without internet.

## Add a story

Every story is one entry in `js/cases.js`: the words that give it away, its points, and two lines for the verdict, in both languages.

## Run it

```
python -m http.server 4173
node test/judge.test.mjs
```

[@just_ameer7](https://www.instagram.com/just_ameer7)
