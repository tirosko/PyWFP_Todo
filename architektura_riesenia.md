# Architektúra riešenia – Flask Todo

## Prehľad

Hlavnou aplikáciou projektu je `app.py`. Je to samostatná Flask aplikácia: vytvorí inštanciu Flasku, zaregistruje URL routy a spustí lokálny webový server. Todo dáta sa ukladajú do `tasks.txt`; HTML stránky sa vykresľujú zo šablón v `templates/` a statické súbory (napríklad CSS a ikony) sa načítavajú z `static/`.

Ostatné Python súbory používajúce Flask sú samostatné ukážky alebo alternatívne verzie. Pri spustení `app.py` sa automaticky nespúšťajú.

## Súbory používajúce Flask

| Súbor | Úloha |
| ----- | --- |
| `app.py` | Hlavná Todo aplikácia; routy, spracovanie úloh, vykreslenie šablón a ukladanie do `tasks.txt`. |
| `app_model.py` | Samostatná ukážka Flasku s Flask-SQLAlchemy a SQLite. |
| `app_final.py` | Jednoduchšia Todo ukážka, ktorá uchováva úlohy v pamäti procesu. |
| `app_r.py` | Ukážka deklarovania rout pomocou dekorátora `@app.route`. |
| `app_rf.py` | Ukážka registrácie rout pomocou `app.add_url_rule`. |
| `app0.py`, `app1.py`, `appx1.py` | Minimálne Flask príklady s jednoduchou domovskou stránkou. |

Flask a súvisiace závislosti sú uvedené v `requirements.txt`.

## Tok spustenia

Odporúčaný príkaz pre hlavnú aplikáciu podľa `Readme.md`:

```powershell
.\.venv\Scripts\python.exe app.py
```

```mermaid
flowchart TD
    A["Príkaz: python app.py"] --> B["Python načíta app.py"]
    B --> C["Načítajú sa importy a vytvorí sa Flask aplikácia"]
    C --> D["Nastaví sa cesta TODO_FILE a konfigurácia šablón"]
    D --> E["Pri načítaní modulu sa zaregistrujú routy"]
    E --> F{"Spúšťa sa app.py priamo?"}
    F -- Áno --> G["Timer otvorí prehliadač po 1 sekunde"]
    G --> H["app.run na 127.0.0.1:5000"]
    F -- "Flask CLI importuje app" --> H
    H --> I["Server čaká na HTTP požiadavky"]
```

Alternatívny príkaz uvedený v `web.txt`:

```powershell
flask --app app run --debug
```

Pri použití Flask CLI sa modul importuje, ale blok `if __name__ == "__main__":` sa nevykoná. Preto sa v tomto režime automaticky neotvorí prehliadač; server sa spustí v režime debug.

## Tok HTTP požiadavky

```mermaid
flowchart LR
    U["Prehliadač"] -->|"GET /"| R["Flask router"]
    R --> I["index() v app.py"]
    I --> L["load_todos()"]
    L <--> T["tasks.txt"]
    I --> D["Príprava súhrnov a úloh"]
    D --> V["dashboard.html"]
    V --> U

    U -->|"GET /tasks"| R
    R --> TS["tasks() v app.py"]
    TS --> L
    TS --> IDX["index.html"]
    IDX --> U

    U -->|"POST /add, /edit, /toggle, /delete, /reschedule"| R
    R --> P["Kontrola vstupu a úprava úloh"]
    P --> S["save_todos()"]
    S --> T
    S -->|"Redirect"| U
```

### Hlavné routy v `app.py`

| Cesta | Metóda | Účel |
| ----- | ------ | ---- |
| `/` | GET | Dashboard, súhrn úloh a najbližšie naplánované úlohy. |
| `/tasks` | GET | Zoznam úloh; filter sa určuje parametrom `view`. |
| `/add` | POST | Pridá úlohu a presmeruje na dashboard alebo zoznam. |
| `/edit/<idx>` | POST | Upraví existujúcu úlohu. |
| `/reschedule/<idx>` | POST | Zmení termín úlohy. |
| `/toggle/<idx>` | POST | Zmení stav dokončenia úlohy. |
| `/delete/<idx>` | POST | Odstráni úlohu. |
| `/favicon.ico` | GET | Vráti ikonu zo statického priečinka. |

## Väzby medzi komponentmi

- `app.py` vykresľuje `templates/dashboard.html` pre `/` a `templates/index.html` pre `/tasks`.
- Šablóny používajú URL routy aplikácie a statické súbory z `static/`.
- `load_todos()` načítava úlohy zo súboru `tasks.txt`; `save_todos()` ich zapisuje späť.
- Pridávanie, úprava, preplánovanie, prepínanie stavu a mazanie sú POST operácie. Po úspešnej zmene aplikácia presmeruje prehliadač na príslušný zoznam.
- `app_model.py` a ostatné ukážkové súbory majú vlastné Flask aplikácie a spúšťajú sa samostatne, napríklad `python app_model.py` alebo `flask --app app_r run --debug`.

## Použité Flask a Jinja šablóny

Flask používa na vykresľovanie HTML šablón Jinja. Hlavná aplikácia volá `render_template()` z Flasku:

| Šablóna | Použitie |
| ------- | -------- |
| `templates/dashboard.html` | Dashboard pre `GET /`; dostáva súhrnné počty, dnešný dátum a najbližšie úlohy. |
| `templates/index.html` | Zoznam úloh pre `GET /tasks`; dostáva úlohy, názov a filter aktuálneho zoznamu. |

V týchto šablónach sa používajú Jinja premenné (`{{ ... }}`), podmienky a cykly (`{% if %}`, `{% for %}`), ako aj filtre. Odkazy na routy a statické súbory sa vytvárajú cez Flaskov pomocník `url_for()`. Okrem vstavaných Jinja filtrov, napríklad `length`, `replace` a `tojson`, aplikácia registruje vlastný filter `format_due_at` na formátovanie termínu úlohy. Automatické escapovanie HTML chráni bežné vypisovanie hodnôt z úloh.

Šablóny momentálne nepoužívajú dedenie (`{% extends %}` a `{% block %}`) ani opakovane vkladané časti (`{% include %}`). Obe stránky majú vlastnú HTML štruktúru a navigáciu, preto by bolo vhodné zvážiť spoločnú `base.html` s blokmi pre titulok, obsah, štýly a skripty. Zdieľanú navigáciu alebo opakované časti rozhrania by bolo možné vyčleniť do `{% include %}` alebo Jinja makier. Znížilo by to duplicitu a uľahčilo úpravy; pri rozdielnom rozložení stránok by však spoločné mali zostať len skutočne zdieľané časti.

Ako ďalšie zlepšenie možno doplniť vlastné `404.html` a `400.html` šablóny pre chyby, ktoré aplikácia vracia cez `abort()`. Ostatné HTML súbory v `templates/` sú ukážkové alebo nepatria do hlavného toku aplikácie `app.py`.
