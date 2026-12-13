# Návrh zmeny štruktúry: odstránenie Flasku

## Cieľ

Nahradiť Flask aplikáciu klasickým webovým rozhraním v HTML a CSS a použiť **JavaScript** na interaktívne funkcie. Java a JavaScript sú rozdielne technológie; pre správanie priamo v prehliadači je vhodný JavaScript.

Pre túto osobnú Todo aplikáciu odporúčam najprv jednoduché riešenie bez backendu:

- HTML pre štruktúru stránok,
- CSS pre vzhľad a responzívne rozloženie,
- čistý JavaScript bez frameworku pre úlohy, kalendár, filtre a formuláre,
- `localStorage` pre uloženie úloh v danom prehliadači.

Takéto riešenie nepotrebuje Flask ani databázový server. Dáta však budú lokálne v konkrétnom prehliadači a nebudú sa automaticky synchronizovať medzi zariadeniami.

## Navrhovaná cieľová štruktúra

```text
PyWFP_Todo/
├── index.html                 # Dashboard
├── tasks.html                 # Zoznam a filtre úloh
├── css/
│   ├── dashboard.css
│   └── tasks.css
├── js/
│   ├── app.js                 # Inicializácia a spoločné UI
│   ├── storage.js             # Načítanie/uloženie a import/export dát
│   ├── tasks.js               # Pridanie, úprava, dokončenie, zmazanie, filtre
│   └── calendar.js            # Kalendár, čas a denný plán
├── static/
│   └── ...                    # Ikony a obrázky
└── README.md                  # Spustenie a záloha dát
```

Pri menšej aplikácii možno začať iba s `js/app.js` a rozdeliť ho na moduly až vtedy, keď bude potrebné. Nie je nutné zavádzať React, Vue ani zostavovací nástroj.

## Cieľový tok dát

```mermaid
flowchart LR
    U["Používateľ"] --> H["HTML stránky"]
    H --> J["JavaScript"]
    J --> V["DOM: prekreslenie obrazovky"]
    J <--> S["localStorage v prehliadači"]
    J --> C["CSS a statické súbory"]
```

Porovnanie s aktuálnym tokom:

```mermaid
flowchart LR
    B["Prehliadač"] -->|"HTTP požiadavka"| F["Flask routa v app.py"]
    F --> T["tasks.txt"]
    F --> R["Jinja šablóna"]
    R --> B

    B2["Prehliadač"] --> H["Statické HTML"]
    H --> J["JavaScript"]
    J <--> L["localStorage"]
    J --> D["Aktualizácia DOM"]
```

## Čo sa musí zmeniť

| Dnešné riešenie | Náhrada bez Flasku |
| --------------- | ------------------ |
| Flask routy `/` a `/tasks` | Súbory `index.html` a `tasks.html`; navigácia cez obyčajné odkazy. Filter možno držať v query parametri, napr. `tasks.html?view=today`. |
| Jinja značky `{{ ... }}`, `{% if %}`, `{% for %}` | JavaScript vykreslí dáta do DOM. Štruktúru opakovaných prvkov možno definovať pomocou HTML `<template>`. |
| `url_for(...)` v šablónach | Relatívne odkazy na stránky a súbory, napr. `tasks.html` alebo `css/dashboard.css`. |
| `load_todos()` a `save_todos()` v `app.py` | Funkcie v `js/storage.js`, ktoré pracujú s `localStorage`. |
| POST routy `/add`, `/edit/<idx>`, `/toggle/<idx>`, `/delete/<idx>`, `/reschedule/<idx>` | JavaScriptové obsluhy formulárov a tlačidiel; po zmene uložiť stav a aktualizovať zobrazenie. |
| Výpočty dashboardu v `index()` | Výpočet počtov, termínov, dokončenia a nadchádzajúcich úloh v JavaScripte. |
| Validácia termínu a URL v `app.py` | Opätovná validácia vo formulároch v JavaScripte. Pri čisto lokálnej aplikácii nie je serverová validácia, preto treba zároveň bezpečne vykresľovať text používateľa. |
| Súbor `tasks.txt` ako zapisovateľné úložisko aplikácie | `localStorage` a funkcia exportu/importu na zálohovanie. Prehliadač nemôže potichu zapisovať späť do ľubovoľného `tasks.txt`. |
| `app.run()` a Flask CLI | Statické servovanie cez VS Code Live Server, prípadne jednoduchý webový server. Aplikácia už nebude mať vlastný Python backend. |

### Dátový formát

Odporúčam zachovať súčasné polia úlohy, aby sa zachovalo správanie aplikácie:

```json
{
  "text": "Príklad úlohy",
  "done": false,
  "due_at": "2026-12-13T14:30",
  "description": "",
  "location": "",
  "url": ""
}
```

`due_at` môže zostať vo formáte `YYYY-MM-DDTHH:mm`. JavaScript tak môže porovnávať termíny a vykresliť ich v slovenskom formáte.

## Migrácia existujúcich úloh

Pred odstránením Flasku treba vyriešiť prevod dát. Súčasný `tasks.txt` obsahuje JSON po jednom zázname na riadok a môže obsahovať aj starší textový formát.

Odporúčaný postup:

1. Zálohovať pôvodný `tasks.txt`.
2. Pripraviť tlačidlo **Importovať úlohy**; používateľ vyberie súbor a JavaScript ho načíta cez File API.
3. Rozpoznať aktuálny JSON Lines formát a starší formát, overiť záznamy a uložiť ich do `localStorage`.
4. Pridať **Exportovať zálohu**, ktorý stiahne JSON súbor s úlohami.
5. Overiť, že počet, text, stav, termíny, popisy, miesto a URL po importe sú zachované.

Import/export je dôležitý, pretože `localStorage` je viazaný na origin a prehliadač. Vymazanie dát webu alebo použitie iného prehliadača môže znamenať stratu prístupu k uloženým úlohám.

## Odporúčané etapy

1. **Oddeliť statické súbory** – odstrániť Jinja syntax z `templates/dashboard.html` a `templates/index.html`; presunúť vložené štýly a skripty do súborov v `css/` a `js/`.
2. **Pripraviť úložisko** – implementovať načítanie, uloženie, validáciu, import a export; najprv otestovať na kópii dát.
3. **Prepojiť UI** – JavaScriptom vytvárať dashboard a zoznam úloh, vrátane filtrov.
4. **Presunúť akcie** – implementovať pridanie, úpravu, dokončenie, zmazanie a zmenu termínu bez POST požiadaviek.
5. **Zachovať pokročilé funkcie** – overiť kalendár, ovládanie klávesnicou, časové intervaly, presúvanie úloh na časovej osi a responzívne zobrazenie. Časť JavaScriptu v `templates/index.html` už tieto interakcie zabezpečuje; bude treba odstrániť Flask/Jinja závislosti a prepojiť ju s novým úložiskom.
6. **Odstrániť Flask** – až po overení novej aplikácie odstrániť Flask závislosti a starý spúšťací postup z dokumentácie. Ostatné ukážkové Flask súbory možno ponechať ako učebné príklady, alebo ich odstrániť samostatne.

## Spustenie po migrácii

Na vývoj odporúčam VS Code Live Server alebo iný statický server. Alternatívne možno použiť vstavaný server Pythonu:

```powershell
python -m http.server 8000
```

Toto nie je Flask ani aplikačný backend; iba servuje statické súbory. Aplikácia sa potom otvorí na `http://localhost:8000`. Pre jednoduchú distribúciu bez serverovej logiky možno statické súbory publikovať napríklad na GitHub Pages.

## Kedy by lokálne úložisko nestačilo

Ak bude požiadavkou synchronizácia medzi počítačom a mobilom, spoločný zoznam pre viacerých používateľov alebo prihlásenie, samotné HTML/CSS/JavaScript a `localStorage` nestačia. Vtedy treba aj naďalej nejaký backend alebo cloudové úložisko s API. Možno ho navrhnúť samostatne; pre súčasnú lokálnu Todo aplikáciu by to bola zbytočná zložitosť.

## Čo overiť pred dokončením

- všetky úlohy sa po obnovení stránky zachovajú,
- všetky filtre vracajú správne úlohy vrátane úloh po termíne,
- pridanie, úprava, dokončenie, zmazanie a preplánovanie fungujú,
- validácia termínu, 5-minútové intervaly a URL zostanú zachované,
- kalendár, denný plán, klávesnicové ovládanie a presúvanie úloh fungujú,
- používateľské texty sa vykresľujú bezpečne ako text, nie ako HTML,
- import a export zachovajú všetky polia úlohy,
- rozloženie funguje na mobilnom aj desktopovom zobrazení.

## Súvisiace súčasné súbory

- Hlavná Flask logika a routy: [`app.py`](./app.py)
- Dashboard šablóna: [`templates/dashboard.html`](./templates/dashboard.html)
- Zoznam úloh, formuláre a časť JavaScript interakcií: [`templates/index.html`](./templates/index.html)
- Štýly dashboardu: [`static/dashboard.css`](./static/dashboard.css)
- Závislosti: [`requirements.txt`](./requirements.txt)
- Súčasné pokyny na spustenie: [`Readme.md`](./Readme.md)
