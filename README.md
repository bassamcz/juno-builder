# Juno

https://juno.bassam.cz

![Juno's first screen: a question box above an old TV in a wheat field](screenshot.webp)

You sign in with your own AI, say what component you need, and it builds it in a live preview. It runs on your AI, through [AI Connect](https://github.com/tensorpass/aiconnect). There is no server and no API key in this repo.

## How it works

- **One tool.** The model shows its work with `show_component` and gets back what to fix. See `src/store.ts`.
- **Rules picked for the request.** The page reads your words and adds notes on how that kind of thing is built well, such as a checkout or a calendar. See `src/rules.ts`.
- **A kit.** Styles, moves, 87 icons and 81 photos and faces are in `src/design.ts` and `photos/`. The page adds the parts a component uses, so the model does not write them. The photos and faces are AI generated.
- **A check before you see it.** The page opens the component at phone size, presses its buttons and sends its forms. What fails goes back to the model to fix, five tries at most. See `src/frame.ts`.
- **Think longer.** The model looks at its own result a second time before it reaches you.
- **Remix.** Open a finished piece and ask for a change to it.

You take the code home as one HTML file. Chats stay in your browser.

## Run it

```bash
npm install
npm run build
npx serve .
```

The site key in `index.html` belongs to juno.bassam.cz and also works on localhost. Get your own with `npx @tensorpass/aiconnect site-key your-domain.com`.

Licences of the packages and the font: `THIRD-PARTY.txt`.
