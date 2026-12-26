# Warsaw

**Warsaw** is a 3D open-world action & cinematic arena-combat game built with Three.js and Web Audio.

## Features
- **Costa Rica Opening Campaign (Mission 01):** Walkable route from **Puerto Solís** (`Clínica Solís`, `Escuela del Mar`, `Café Brisa`), **Calle del Mercado**, **Sendero Verde** rainforest trail, **Río Claro** bridge, **Manglares (Mangroves)**, **Mirador Volcán (Highlands)**, and **Casa Segura** safehouse.
- **Cinematic Arena Combat Mode:** Side-on 2.5D fighting-game duels with 4 martial arts styles (**Flowing Crane**, **Iron Tide**, **Boa Lock**, **Viper Tempo**), frame data, input buffering, counters, throws, signature moves, finishers, and a reduced-gore toggle.
- **28 Weapons & Gadgets:** Hand-to-hand combos, melee weapons, pistols, SMGs, shotguns, rifles, **Scoped Sniper** (`2x`/`4x` zoom), **Frag Grenades**, **Molotov Cocktails**, **Remote Charges (C4)**, and **RPG-7**.
- **5 Vehicle Classes:** Fast Cars, Speedboat, Fishing Ship, Propeller Aircraft, and Jet (plus Helicopter, Motorcycle, Truck, and Tank), with a 3-station procedural car radio.
- **Save & Discovery System:** Persistent checkpoints, weapon inventory, and hidden murals/secrets/Easter eggs via `localStorage`.

## Vehicles and police

Press F near a vehicle to enter. If someone is driving, the driver steps out first. Use the wheel to switch between pistols and SMGs, hold right-click to aim, and fire with left-click or J. Press F again to exit.

Police patrols deploy two officers on foot during a pursuit. They return fire after you attack police. Cover blocks their shots. Bribe police with B or toggle police with P.

## Run Locally
```bash
npm install
npm start
```
Then open `http://127.0.0.1:3000/`.
