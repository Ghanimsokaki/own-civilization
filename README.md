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

Open `index.html` in a browser to play. Worlds saved there stay in that browser.

## Saving worlds to Vercel Blob storage

The Vercel project `civilowni` already has a public Blob store, `worldseed-worlds`,
connected to it. The steps below are for setting it up again in another project.

When the game runs on Vercel, the **Save / Load** button stores worlds in
[Vercel Blob](https://vercel.com/docs/vercel-blob), so they are there on every
device that opens the site.

1. Import this repository into Vercel (Add New, then Project). No build settings
   are needed: `index.html` is served as is and `api/` holds the functions.
2. In the project, open **Storage**, create a **Blob** store and connect it to
   the project. This adds the `BLOB_READ_WRITE_TOKEN` environment variable.
3. Redeploy. The Save / Load window now says worlds are saved in Vercel Blob.

If you made the store **private**, also set the environment variable
`BLOB_ACCESS=private`. Public stores need nothing else.

### API

| Route | Does |
| --- | --- |
| `GET /api/worlds` | List saved worlds |
| `POST /api/worlds` | Save `{ id, name, data }` |
| `GET /api/worlds/:id` | Load one world |
| `DELETE /api/worlds/:id` | Delete one world |

Each save is one JSON file under `worlds/` in the store. Anyone who can open the
deployed site can see, load and delete the saved worlds there.
