# Next Wave Learning

Free, hands-on courses for people who want to build with AI. Short lessons, each with a video, a transcript and a build task.

Live site: https://fdexgtm-learn.vercel.app/

## Courses

- **Forward Deployed Engineering** (`/fde`): working with customers, scoping and shipping AI systems in the field.
- **GTM Engineering** (`/gtm`): automation, data and AI workflows for go-to-market teams.
- **AI Engineering** (`/ai`): building with models, agents and evals.
- **Research** (`/research`): reading and applying recent AI papers.

Extra pages: `/topics`, `/resources`, `/search`.

## Stack

Plain static HTML, CSS and a little JavaScript. No build step, no framework.
Lesson videos are mp4 files with VTT captions under `assets/`. Optional sign-in uses a Firebase web config in `assets/config.js` (a public browser key; set up your own project to use it).

## Run locally

```
git clone https://github.com/Kulraj69/fdexgtm-learn.git
cd fdexgtm-learn
python3 -m http.server 8000
# or: npx serve .
```

Open http://localhost:8000.

## Deploy

Any static host works. On Vercel, import the repo with the "Other" framework preset and no build command.

## Contributing

Issues and pull requests are welcome: fixes, new lessons, translations.

## License

MIT. See `LICENSE`. Parts of the lesson content were made with AI assistance.
