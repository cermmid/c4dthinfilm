# Thin Film w Redshift — Build Guide dla Cinema 4D 2026

Odtworzenie efektu z presetu **`Redshift_Presets.xgr`** (spektralny thin-film,
autor **@karpik.visual**) w **nowym node editorze Redshifta w Cinema 4D 2026**.

> **Dlaczego rebuild, a nie konwersja?**
> `.xgr` to *legacy* graf oparty na XPresso (`GvNodeMaster`). C4D 2026 ma już
> tylko nowy node space Redshifta i nie otworzy tego pliku. Nie istnieje też
> eksporter, który zserializowałby stary graf do nowego formatu poza C4D.
> Oryginał to ~200 węzłów (ręczna, spektralna symulacja interferencji), więc
> zamiast przeklikiwać je „na ślepo", odtwarzamy **ten sam efekt wizualny**
> w postaci małej, przenośnej grupy węzłów.

> **Który wariant wybrać?**
> - **[Sekcja A — Rampa jako kolor (zalecane)](#a--samodzielna-rampa-kolor-do-podpięcia-gdziekolwiek)** — samodzielna grupa, która zwraca **kolor** opalizacji. Wpinasz go gdziekolwiek: Reflection Color, Coat Color, Emission… Tak działa oryginał karpika (CubicPulse → RS Color Make = kolor).
> - **[Sekcja B — Wbudowany Thin Film](#b--wariant-z-wbudowanym-thin-film)** — fizyczny thin-film w Standard Material. Prostszy, ale „zamknięty" w materiale.

---

## A — Samodzielna rampa (kolor) do podpięcia gdziekolwiek

Cel: jedna grupa węzłów z **wyjściem koloru**, sterowana suwakami
**Film Width / Offset / Power / Scale**, którą przeciągasz na dowolne wejście
koloru w Standard Material.

### A.1. Idea

Kolor opalizacji = **odczyt z gradientu (RS Ramp)** w pozycji zależnej od
**kąta patrzenia** (lub grubości / dowolnego sygnału). Sama rampa zastępuje
3 grupy `CubicPulse` z oryginału — to ona koduje odpowiedź spektralną R/G/B.

> ### ⚠️ Najczęstszy błąd: gdzie i czym mnożyć
> **Liczba cykli powstaje PRZED rampą, na skalarnym (Float) sygnale Drivera —
> nigdy na kolorowym wyjściu rampy.** RS Math Mul ma dwa tryby i to one są
> źródłem problemu:
> - **Float Mul za rampą** → traktuje kolor jako 1 liczbę → wyjście **czarno-białe**.
> - **Vector Mul za rampą** → mnoży kolor po składowych → tylko **jasność/saturacja**, zero cykli.
>
> Dlatego **× Film Width** wstawiasz w trybie **Float**, na wyjściu Drivera
> (Fresnel daje skalar → po Float Mul nadal skalar). Za rampą **nie wstawiasz
> żadnego Mul do cykli**.
>
> I drugie: samo `× N` daje 0–N, ale rampa **klampuje** (powyżej 1 = ostatni
> kolor), więc bez **zawijania** (krok 5) nadal zobaczysz jeden przelew, a nie
> N cykli.

### A.2. Węzły (po kolei)

1. **Driver — sygnał wejściowy** (skalar). Wybierz jedno:
   - **RS Fresnel** (`Nodes ▸ Other ▸ Fresnel`) — output ~0 na wprost, ~1 pod kątem. Klasyczna opalizacja zależna od kąta (jak bańka).
   - **RS State ▸ Facing Ratio** — to samo, inaczej liczone.
   - **RS Curvature** — opalizacja na krawędziach.
   - **dowolna tekstura grubości** (mapa skali szarości) — jeśli chcesz sterować grubością mapą.
2. **RS Math Mul — tryb FLOAT** — `Input1` = Driver (skalar),
   `Input2` = **Film Width** (np. `3`). To jest jedyne miejsce sterujące
   **liczbą cykli**. Wyjście dalej skalarne.
3. **RS Math Add — tryb FLOAT** — `Input1` = wyjście Mul, `Input2` = **Offset**
   (przesuwa barwy; np. `0`).
4. **RS Math Power — tryb FLOAT** *(opcjonalnie)* — `Base` = wyjście Add,
   `Exponent` = **Power** (kontrast/ostrość przejść; np. `0.7`).
5. **Zawijanie w pętlę (banding)** — żeby kolory się **powtarzały** N razy,
   a nie rozciągały raz na 0–1. Dwie drogi:
   - **a)** w węźle **RS Ramp** włącz **Wrap / Repeat** na wejściu (jeśli Twój
     build go ma) — wtedy wartości >1 zawijają się same. Najprościej.
   - **b)** jeśli nie ma Wrap: wstaw **RS Math Sin (Float)** →
     **RS Math Range / Change Range** z `Old Min/Max = -1..1`,
     `New Min/Max = 0..1`. Daje gładką oscylację 0→1→0 powtórzoną tyle razy,
     ile wynosi Film Width (dokładnie jak `Sin`+`Range` w oryginale karpika).
   > Wszystkie węzły w krokach 2–5 są **Float** — operują na jednej liczbie
   > (pozycji w rampie), nie na kolorze.
6. **RS Ramp** (`Nodes ▸ Color ▸ Ramp`), tryb **Color**: `Input` (skalar) =
   wynik kroku 5. Ustaw kolory opalizacji (patrz A.4).
7. **Output koloru rampy** = gotowy sygnał. **Tu kończy się grupa — za rampą
   nic do cykli.** (Ewentualny Vector Mul/Color Correct tutaj to tylko
   świadoma korekta jasności/saturacji.)

### A.3. Graf

```
Driver (RS Fresnel / Curvature / tekstura)   ← SKALAR
        │
   RS Math Mul  (FLOAT)  × Film Width   ← Film Width = liczba cykli (skalar!)
        │
   RS Math Add  (FLOAT)  + Offset       ← Offset = przesunięcie barw
        │
   RS Math Power (FLOAT) ^ Power (opcj.) ← Power = kontrast przejść
        │
   [zawijanie: RS Ramp Wrap/Repeat  LUB  Sin(Float) → Range(-1..1→0..1)]
        │            ↑ wszystko powyżej działa na JEDNEJ liczbie (Float)
   RS Ramp (Color)  ──► tu skalar zmienia się w KOLOR
        │
   ●── OUTPUT COLOR ──►  wepnij w: Reflection ▸ Color
                                    Coat ▸ Color
                                    Emission ▸ Color
                                    Base ▸ Color  (płaski wariant)
       (za rampą ŻADNEGO Mul do cykli — to tylko psuje kolor)
```

### A.4. Kolory rampy (soap bubble / Newton series)

Tryb interpolacji **Smooth**. Knoty (pozycja → kolor), pierwszy i ostatni
identyczne dla bezszwowej pętli:

| Poz. | Kolor (RGB 0–1) | Opis |
|---|---|---|
| 0.00 | (0.85, 0.10, 0.55) | magenta |
| 0.16 | (0.20, 0.20, 0.95) | niebieski |
| 0.33 | (0.10, 0.85, 0.90) | cyan |
| 0.50 | (0.20, 0.90, 0.25) | zielony |
| 0.66 | (0.95, 0.90, 0.15) | żółty |
| 0.83 | (0.95, 0.45, 0.10) | pomarańcz / czerwień |
| 1.00 | (0.85, 0.10, 0.55) | magenta (= 0.00) |

### A.5. Zrób z tego grupę i wypromuj suwaki

1. Zaznacz węzły z kroków 2–6 (bez Drivera, żeby driver był wymienny) →
   RMB → **Group Nodes**.
2. Na grupie wypromuj **wejścia**: Film Width, Offset, Power, oraz wejście
   Drivera; i **wyjście**: Color. (RMB na porcie → **Expose** / przeciągnij do
   krawędzi grupy.)
3. **Scale** zrealizuj jako mnożnik na samym Driverze **przed** grupą
   (np. tekstura × Scale), albo jako dodatkowy wypromowany `Mul` wewnątrz.
4. **Save Node as Asset** → grupa ląduje w Asset Browser i wpinasz ją w każdym
   materiale.

### A.6. Gdzie wpiąć wyjście (gotowe przepisy)

- **Reflection ▸ Color** + `Metalness = 1`, `Roughness ~0.15` → opalizujący metal / olej.
- **Coat ▸ Color** + `Coat Weight = 1` na ciemnej bazie → lakier z tęczowym połyskiem (bez ruszania bazy).
- **Emission ▸ Color** (+ niski Weight) → świecąca opalizacja.
- **Base ▸ Color** → płaski, malarski efekt bez fizyki odbić.

> Wskazówka: dla realizmu wpinaj w **Coat Color** lub **Reflection Color** —
> opalizacja powinna żyć w warstwie odbiciowej, nie w diffuse.

---

## B — Wariant z wbudowanym Thin Film

> Poniżej oryginalny wariant fizyczny (wszystko w Standard Material). Wybierz
> go, jeśli nie potrzebujesz przenośnego wyjścia koloru.

---

## 0. Co robi oryginalny shader (dla kontekstu)

Inwentaryzacja z pliku `.xgr`:

| Grupa / węzeł | Ilość | Rola |
|---|---|---|
| RSMath Sub / Mul / Div / Add | 51 / 51 / 23 / 13 | rdzeń obliczeń interferencji |
| RSMathRange | 14 | remapy zakresów |
| RSMathAbs / Sign / Sin | 11 / 11 / 3 | faza fali + symetria |
| **CubicPulse** | 3 grupy | krzywe spektralne R / G / B (kolor opalizacji) |
| Constant | 7 | stałe (m.in. `faloff_length_r`) |
| RS Color Make / Vector To Scalar / MulVector / RangeVector | po 1 | składanie koloru, operacje wektorowe |
| Grupa **RS Thin Film** | 1 | wejścia użytkownika: **Film Width, Scale, Offset, Power** |

Sens: kolor interferencji zależy od **grubości warstwy** i **kąta patrzenia**.
Trzy `CubicPulse` przybliżają piki spektralne R/G/B, `Sin`/`Abs`/`Sign` budują
falę, a `Range`/`Power` sterują kontrastem i zakresem przejść kolorów.

Cztery kontrolki, które chcemy zachować:

| Parametr | Znaczenie |
|---|---|
| **Film Width** | bazowa grubość warstwy (gdzie wypada przelew kolorów) |
| **Scale** | jak mocno grubość zmienia się po powierzchni / z teksturą |
| **Offset** | przesunięcie bazowej grubości (przestrajanie barw) |
| **Power** | kontrast / ostrość przejść między kolorami |

---

## 1. Materiał bazowy

1. **Create ▸ Material ▸ Redshift ▸ Standard Material** (lub `Cmd/Ctrl+N`
   w Material Managerze → Redshift Standard).
2. Dwuklik → otwiera się **Redshift Node Editor**. Zobaczysz węzeł
   **Standard Material** połączony z **Output**.
3. W ustawieniach Standard Material rozwiń sekcję **Thin Film**.

> W Redshift 2026 thin-film jest fizyczny i wbudowany — nie trzeba budować fali
> z węzłów Sin/Abs jak w oryginale.

---

## 2. Włączenie i kalibracja Thin Film

W węźle **Standard Material**:

| Parametr | Wartość startowa | Uwagi |
|---|---|---|
| **Thin Film ▸ Thickness** | `350` nm | odpowiednik *Film Width / Offset* |
| **Thin Film ▸ IOR** | `1.33` | 1.33 = bańka mydlana, ~1.5 = lakier/olej |

Tło pod warstwą (wybierz wariant):

- **Bańka mydlana / szkło:**
  `Base ▸ Color` ciemny lub czarny, `Base ▸ Weight` ~0.05,
  włącz **Transmission ▸ Weight = 1.0**, `Refraction IOR = 1.33`.
- **Plama oleju / opalizujący metal:**
  `Base ▸ Color` ciemny, `Metalness = 1.0`,
  `Reflection ▸ Roughness` ~0.1–0.3.

Wyrenderuj kulę w IPR — powinieneś już widzieć opalizację. Dalej dodajemy
4 kontrolki karpika.

---

## 3. Kontrolka **Film Width** i **Offset** (bazowa grubość)

Te dwie sterują tym, *gdzie* wypada przelew barw — czyli wartością `Thickness`.

1. Dodaj **RS Math ▸ Add** (`Nodes ▸ Math ▸ Add`).
2. `Input1` = **Film Width** (np. `300`), `Input2` = **Offset** (np. `50`).
3. Połącz `Out` → **Standard Material ▸ Thin Film ▸ Thickness**.

> Najwygodniej: zaznacz oba pola `Input` i przez prawy przycisk
> **Expose as Port** / wypromuj do węzła **Group**, żeby mieć je jako suwaki.

---

## 4. Kontrolka **Scale** (zmienność grubości po powierzchni)

To daje nierównomierną grubość → tęczowe smugi zamiast jednolitego koloru.

1. Źródło zmienności — wybierz jedno:
   - **RS Noise** (`Nodes ▸ Texture ▸ Maxon Noise` / RS Noise) — losowe smugi, albo
   - **RS Curvature** — opalizacja na krawędziach, albo
   - własna **tekstura grubości** (mapa skali szarości).
2. Dodaj **RS Math ▸ Mul**: `Input1` = wyjście noise/tekstury,
   `Input2` = **Scale** (np. `150`).
3. Wstaw to do łańcucha grubości:
   ```
   Noise/Tekstura ─► Math(Mul: Scale) ─┐
                                        ├─► Math(Add) ─► Thin Film Thickness
                         (Film Width) ──┤
                            (Offset) ───┘
   ```
   tzn. rozbuduj `Add` z kroku 3 na **dwa** Add (lub Math z 3 wejściami):
   `FilmWidth + Offset + (Noise * Scale)`.

---

## 5. Kontrolka zależności od kąta (CubicPulse + `faloff_length`)

W oryginale `CubicPulse` + `faloff_length_r` dawały zmianę barwy zależną od
**kąta patrzenia** (jak w realnej bańce — brzegi mienią się inaczej niż środek).

1. Dodaj **RS State** i ustaw output na **Facing Ratio** (Fresnel/incidence),
   albo użyj **RS Fresnel**.
2. Dodaj **RS Ramp** (`Nodes ▸ Color ▸ Ramp`): `Input` = Facing Ratio.
   - Ramp pozwala dokładnie wyrzeźbić, jak grubość rośnie ku brzegom
     (odpowiednik kształtu `CubicPulse`).
3. Wyjście Ramp dodaj do łańcucha grubości jako kolejny składnik `Add`
   (albo pomnóż przez osobny suwak „Angle Amount").

Łańcuch grubości po tym kroku:
```
FilmWidth + Offset + (Noise * Scale) + (FacingRamp * AngleAmount)  ─► Thickness
```

---

## 6. Kontrolka **Power** (kontrast / ostrość przejść)

`Power` w oryginale zwiększał kontrast pików spektralnych.

1. Dodaj **RS Color Correct** (lub **RS Math ▸ Power**) **na sygnale grubości**
   tuż przed wejściem `Thickness`:
   - w Color Correct ustaw **Gamma** sterowaną suwakiem **Power**
     (Gamma < 1 = ostrzejsze, mocniejsze przejścia; > 1 = łagodniejsze), lub
   - **RS Math ▸ Power**: `Base` = znormalizowana grubość (0–1), `Exponent` = Power,
     potem przeskaluj z powrotem do nm przez `Mul`.
2. Alternatywnie wzmocnij sam kolor: wypnij wynik thin-filmu (jeśli korzystasz
   z osobnej warstwy Coat) przez Color Correct z podbiciem **Saturation/Contrast**.

---

## 7. Finalny graf (docelowo ~8–10 węzłów)

```
                         ┌──────────── Film Width ──────────┐
                         │              Offset ──────────────┤
RS Noise / Curvature ─► Math(Mul: Scale) ───────────────────┤
RS State (Facing) ─► RS Ramp ─► Math(Mul: AngleAmount) ──────┤
                                                             ▼
                                                    Math(Add: suma)
                                                             ▼
                                          RS Color Correct (Gamma = Power)
                                                             ▼
                                    Standard Material ▸ Thin Film ▸ Thickness
                                    Standard Material ▸ Thin Film ▸ IOR = 1.33
                                                             ▼
                                                          Output
```

Wszystkie cztery suwaki (**Film Width, Scale, Offset, Power**) + `AngleAmount`
wypromuj do węzła **Group** (zaznacz węzły → RMB → **Group Nodes**, potem
**Expose** wejścia), żeby mieć panel kontrolny jak w oryginalnym presecie.

---

## 8. Zapis jako wczytywalny asset 2026

1. Zaznacz cały graf (lub grupę) → RMB → **Save Material as Asset** /
   przeciągnij materiał do **Asset Browser** (User/Local DB).
2. Albo zapisz samą grupę: zaznacz węzeł Group → RMB → **Save Node as Asset**.
3. Od teraz przeciągasz go z Asset Browser do dowolnej sceny 2026 — to już
   natywny format nowego node editora.

---

## 9. Wartości startowe (preset „soap bubble")

| Parametr | Wartość |
|---|---|
| Thin Film IOR | 1.33 |
| Film Width | 300 nm |
| Offset | 50 nm |
| Scale | 150 |
| Power (Gamma) | 0.7 |
| AngleAmount | 120 |
| Base Weight | 0.05 |
| Transmission Weight | 1.0 |
| Refraction IOR | 1.33 |

Dla „oil slick": IOR 1.5, Metalness 1.0, Base Color ciemny, Transmission 0,
Reflection Roughness 0.2.

---

## 10. Jeśli zależy Ci na 1:1 z oryginałem

Najszybsza droga do dokładnie tego samego grafu to poproszenie autora
**@karpik.visual** o wersję presetu dla nowego node editora (assets `.c4d`
lub plik z Asset Browser). Niniejszy przewodnik odtwarza **efekt wizualny**
i logikę kontrolek, a nie bit-w-bit oryginalną sieć ~200 węzłów.
