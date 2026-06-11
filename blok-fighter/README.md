# BLOK FIGHTER — Osiedlowa Legenda '96

Retro bijatyka 2D w klimacie polskiego osiedla lat 90. Dresiarz kontra metal,
trzepak w tle, maluch pod blokiem. Czysty HTML5 + JavaScript, zero zależności,
zero build stepu.

## Jak uruchomić

Moduły ES wymagają serwera HTTP (nie zadziała z `file://`):

```bash
cd blok-fighter
npx http-server -p 8080        # albo: python3 -m http.server 8080
```

Otwórz <http://localhost:8080> w przeglądarce.

## Sterowanie

| Akcja | Gracz 1 | Gracz 2 |
|---|---|---|
| Ruch / skok / kucanie | W A S D | Strzałki |
| Lekki / mocny cios pięścią | T / Y | I / O |
| Lekki / mocny kopniak | G / H | K / L |
| **Blok** (przytrzymaj) | Lewy Shift | Prawy Shift |
| Start / zatwierdź | Spacja | Enter |

- Blok stojąc = górna garda, blok w kucaniu = dolna garda.
- Kopnięcia z kucania trafiają nisko — trzeba je blokować w kucaniu.
- Skok + kopniak = cios z góry (overhead) — blokuj na stojąco.

### Ciosy specjalne

Ćwierćobrót do przodu (↓ ↘ →) + cios pięścią, **albo prościej: Y+H / O+L
naraz** (mocna pięść + mocny kopniak).

- **SEBA (Dresiarz)** — *Z BARA!*: lonża barkiem do przodu.
- **IREK (Metal)** — *MŁYNEK*: młynek włosami, krótki zasięg, wielka krzywda.

## Zasady

Best-of-3 rund, 99 sekund na rundę. Po czasie wygrywa zdrowszy. Specjale
zbierają chip damage przez blok.

## Debug

- `F1` — hitboxy/hurtboxy/pushboxy
- `F2` — scanlines on/off

## Testy

Rdzeń symulacji (`src/sim/`, `src/characters/`) nie dotyka DOM — całość
mechaniki walki testuje się w Node:

```bash
node --test test/sim.test.mjs
```

## Dodawanie postaci

Nowa postać = jeden plik w `src/characters/` (statystyki, frame data ciosów,
paleta, flagi stylu) + wpis w `src/characters/index.js`. Sloty SKIN i SKEJT
już czekają na ekranie wyboru.

## Uwaga sprzętowa

Tanie klawiatury potrafią gubić wciśnięcia przy 6+ klawiszach naraz
(ghosting). Jeśli cios nie wychodzi w zwarciu — to klawiatura, nie gra.
