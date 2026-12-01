<p align="center">
  <img src="pythonloop/dist/gymtype-favicon.png" width="64" height="64" alt="GymType logo">
</p>

<h1 align="center">GymType</h1>

<p align="center">Five-minute Python typing drills to keep your coding brain from getting rusty.</p>

<p align="center">
  <a href="https://gymtype.dev/"><strong>Start practising</strong></a>
  · <a href="https://gymtype.dev/examples">See a worked example</a>
  · <a href="https://gymtype.dev/python-practice.html">Browse the guides</a>
</p>

## How it works

1. **Pick a pattern.** Start with lists or searching, or work on recursion, backtracking, and other patterns you want to keep fresh.
2. **Read the worked example.** See why the solution works before typing it out.
3. **Type the solution.** Character-by-character feedback catches slips as you go. Finish the drill and the next one is ready.

The pixel-art scenery scrolls at your typing pace. You can pause it any time, and practice progress stays in your browser.

## Run it locally

The practice site ships as static files. From the repo root, serve them with Python 3 and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --directory pythonloop/dist
```

To rebuild the UI and run its tests, use Node.js and npm.

```sh
cd pythonloop
npm ci
npm run build
npm test
```

## Explore the code

| Path | What's inside |
| --- | --- |
| [`pythonloop/dist/`](pythonloop/dist/) | The browser app, drill data, and public practice guides |
| [`pythonloop/src/`](pythonloop/src/) | React and TypeScript components for the practice UI |
| [`pythonloop/content.py`](pythonloop/content.py) | Python tooling for generating exercise content |
| [`gymtype-newsletter/`](gymtype-newsletter/) | The separate Cloudflare Worker for newsletter signup and delivery |

Found a typo in a walkthrough or have a drill idea? [Open an issue](https://github.com/elishaROBINSON/gym-type/issues/new). A sample input and expected output are especially helpful for new drills.

GymType's original code and documentation are [MIT licensed](LICENSE). Third-party artwork and dependencies retain their [own licenses](THIRD_PARTY_NOTICES.md).
