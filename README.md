# Worldseed

A god sandbox game. Shape a pixel world, place tribes, watch kingdoms grow, sail
and go to war, write your own world events, and talk to kingdom leaders.

What you can do:

- **Shape the world:** raise or sink land, make whole islands, grow forests, rain. Start
  from a random world or an empty ocean.
- **Place peoples:** Humans, Sylvans, Grunts and Stonefolk build cities, sail settler,
  trade, fishing and war ships, and fight wars on land and sea.
- **Speak through Monoliths:** kingdoms hear you in the Talk tab only if a Monolith
  stands in their lands. Leaders answer and follow orders if their faith is strong.
- **Unleash beasts:** a Dragon, a Kraken and a Behemoth. Warriors band together to slay them.
- **Wrath and grace:** fire, lightning, meteors, plague, earthquakes, volcanoes,
  tornadoes, madness, blessings, harmony and golden ages.
- **Write events** that fire on demand or every few years, and save worlds to load later.

Open `index.html` in a browser to play.

## Saving and sharing worlds

**Save / Load** keeps each player's worlds in their own browser, in IndexedDB. Nobody
else can see or change them.

On the Vercel site, a saved world can also be **shared**. Shared worlds go to
[Vercel Blob](https://vercel.com/docs/vercel-blob) storage, where every player can load
them. Each browser holds a secret key, and only the browser that shared a world can
replace or delete it.

The Vercel project `civilowni` has a public Blob store, `worldseed-worlds`, connected to
it. To set this up in another project:

1. Import this repository into Vercel. No build settings are needed: `index.html` is
   served as is and `api/` holds the functions.
2. In the project, open **Storage**, create a **Blob** store and connect it. This adds
   the `BLOB_READ_WRITE_TOKEN` environment variable.
3. Redeploy.

If the store is **private**, also set the environment variable `BLOB_ACCESS=private`.

### API

| Route | Does |
| --- | --- |
| `GET /api/worlds` | List shared worlds |
| `POST /api/worlds` | Share `{ id, key, name, data }`; `key` is the sharing browser's secret |
| `GET /api/worlds/:id` | Load one shared world |
| `DELETE /api/worlds/:id` | Stop sharing it; send the secret in the `X-Owner-Key` header |

Each shared world is one JSON file under `worlds/` in the store. Its file name holds a
hash of the owner's key, never the key itself.
