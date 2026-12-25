# ROT

A realistic first-person zombie wave shooter that runs in the browser, alone or in online co-op for up to four players. Made for PC, with keyboard and mouse or a gamepad.

![Lobby](docs/lobby.jpg)

## What is in it

- **Online co-op:** up to four players, with an invite link or a four-letter code, no account needed
- **8 maps:** The Village, The Barracks, The Hospital, The Shrine, The Castle, The Rooftops, The Cabin, The Carnival
- **13 operators:** eight of them unlock when you reach wave 10 on their own map
- **Weapons:** upgradable guns, a knife, a katana and a knight sword with their own heavy attacks
- **Heavy Hitter:** a secret weapon hidden in four pieces on every map
- **Bosses** every five waves, a trader, perks, dogs, weather
- **Progress:** 100 levels, ranks, achievements, personal bests

![Secret weapons](docs/secret-weapons.jpg)

## Play it

The game needs a web server, it does not start by double-clicking `index.html`. There is nothing to install or build.

**With GitHub Pages:** open *Settings*, then *Pages*, choose *Deploy from a branch*, pick `main` and `/ (root)`, and save. A few minutes later the game runs at `https://YOUR-NAME.github.io/REPOSITORY-NAME/`.

**On your own computer:** start any simple web server in this folder, for example `npx serve` or `python -m http.server`, and open the address it prints.

It needs a browser with WebGL 2 and a dedicated graphics card is recommended.

## Online co-op

1. In the lobby press **Invite players**, or a **+** next to your operator. This opens a squad.
2. Send the link (**Copy invite link**) or the four-letter code to your friends.
3. They open the link and press **Join**, or press **Join a squad** and type the code.
4. Everyone presses **Ready up**, and the squad leader presses **Start**.

- The browsers connect directly to each other (WebRTC), so the players in a squad can see each other's IP address. Play with people you trust.
- The free public [PeerJS](https://peerjs.com) server helps the players find each other. You can set your own server in `config.js`.
- Everyone in a squad needs the same version of the game. After an update, refresh the page with Ctrl+F5.
- On some strict networks, such as schools or offices, a direct connection may not be possible.

## Controls

| Key | Action |
|---|---|
| W A S D | move |
| Mouse | look, fire, aim |
| Left Shift, Space | sprint, jump |
| Q, E | lean |
| F | use, buy, talk, pick up |
| R, G, V | reload, grenade, quick melee |
| 1 2 3, mouse wheel | switch weapon |
| 4 | melee weapon |
| 5 | Heavy Hitter, once you have it |
| T | chat and commands, `/help` lists them |

Every key can be changed in *Settings*.

## Good to know

- Your progress is saved in your own browser. The leaderboards show your scores and those of the players you have been in a squad with.
- `js/` holds the source code, `a/` holds the models, textures and sounds. The code uses [three.js](https://threejs.org), loaded from a CDN.

## Credits

The models, textures and sound effects come from free sources. See [CREDITS.md](CREDITS.md). Some sounds are CC BY, so keep that file if you copy the project.
