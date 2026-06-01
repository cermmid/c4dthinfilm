# Thin Film w Redshift — Build Guide dla Cinema 4D 2026

Odtworzenie efektu z presetu **`Redshift_Presets.xgr`** (spektralny thin-film,
autor **@karpik.visual**) w **nowym node editorze Redshifta w Cinema 4D 2026**.

> **Dlaczego rebuild, a nie konwersja?**
> `.xgr` to *legacy* graf oparty na XPresso (`GvNodeMaster`). C4D 2026 ma już
> tylko nowy node space Redshifta i nie otworzy tego pliku. Nie istnieje też
> eksporter, który zserializowałby stary graf do nowego formatu poza C4D.
> Oryginał to ~200 węzłów (ręczna, spektralna symulacja interferencji), więc
> zamiast przeklikiwać je „na ślepo", odtwarzamy **ten sam efekt wizualny**
> natywnym, fizycznym thin-filmem Redshifta — kilka węzłów zamiast dwustu.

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
