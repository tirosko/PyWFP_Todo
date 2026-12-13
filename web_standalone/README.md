# Todo bez Flasku

Táto samostatná verzia používa iba HTML, CSS, JavaScript a Python štandardnú knižnicu na servovanie statických súborov. Nie je to Flask aplikácia a nevyžaduje inštaláciu balíkov.

## Spustenie vo Windows

Dvojklikni na `spustit.bat`. Spúšťač použije existujúce `.venv` v koreňovom priečinku repozitára, ak je k dispozícii; inak skúsi `py -3` alebo `python`. Otvorí sa `http://127.0.0.1:8000/`. Zastavenie servera: `Ctrl+C` v okne spúšťača.

Ak port 8000 už používa iný program, server vypíše chybu. Zastav program, ktorý port používa, alebo zmeň hodnotu `PORT` v `spustit.py`.

## Údaje a zálohovanie

Úlohy sa ukladajú do `localStorage` v aktuálnom prehliadači. Tlačidlá **Importovať** a **Exportovať zálohu** umožňujú preniesť úlohy medzi prehliadačmi alebo obnoviť údaje zo zálohy.

Načítajú sa:

- JSON pole úloh vytvorené exportom,
- súbor JSON Lines z existujúceho `tasks.txt`,
- podporovaný starší textový formát `stav;text` alebo `stav;YYYY-MM-DDTHH:mm;text`.

Import nahrádza aktuálne úlohy a pri neprázdnom zozname si vyžiada potvrdenie. Pred prvým importom si ponechaj kópiu pôvodného `tasks.txt`.

## Rozdiely oproti Flask verzii

Táto alternatíva obsahuje pridávanie, úpravu, dokončenie, zmazanie, termíny, filtre, import a export. Dáta sa nesynchronizujú medzi zariadeniami. Pokročilý kalendár, denná časová os a presúvanie úloh z pôvodnej verzie zatiaľ nie sú súčasťou tejto samostatnej ukážky.
