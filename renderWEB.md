# Vlastný Flask web na bezplatnom Renderi

Tento návod opisuje nasadenie Flask aplikácie z tohto repozitára na Render. Render vytvorí verejnú adresu v tvare `nazov-sluzby.onrender.com` a po prepojení s GitHubom môže aplikáciu automaticky nasadiť po každom pushi do zvolenej vetvy.

> **Upozornenie:** Bezplatný plán je určený najmä na učenie, skúšanie a hobby projekty, nie na produkčné aplikácie. Limity a ceny sa môžu meniť; pred nasadením si over aktuálne podmienky v [dokumentácii bezplatného plánu Renderu](https://render.com/docs/free).

## Čo treba pripraviť

1. **Zdrojový kód v Git repozitári.** Render musí vedieť načítať projekt z GitHubu (alebo iného podporovaného Git poskytovateľa). Pred nasadením odošli aktuálny kód do vzdialeného repozitára.
2. **Flask vstupný bod.** V projekte je `app.py` a v ňom objekt Flask aplikácie s názvom `app`. Preto bude príkaz na spustenie používať `app:app` (súbor:objekt).
3. **Závislosti.** V koreňovom `requirements.txt` už sú Flask a ďalšie knižnice. Treba doň doplniť produkčný server Gunicorn:

   ```text
   gunicorn==23.0.0
   ```

   Gunicorn je potrebný preto, že vývojový server Flask (`app.run`) nie je určený na produkčné nasadenie.

   Na Windows ho môžeš do lokálneho virtuálneho prostredia nainštalovať takto:

   ```powershell
   cd C:\Users\tibor\Documents\ProgramovanieHPZBG9\PyWFP_Todo
   .\.venv\Scripts\Activate.ps1
   python -m pip install gunicorn==23.0.0
   ```

   Verziu tiež pridaj do `requirements.txt`, aby ju Render nainštaloval počas nasadenia. Lokálne spustenie Gunicornu na Windows môžeš otestovať príkazom:

   ```powershell
   gunicorn app:app --bind 127.0.0.1:8000
   ```

4. **Súbory aplikácie.** Skontroluj, že `app.py`, `requirements.txt`, priečinky `templates` a `static` sú súčasťou repozitára.

## Nasadenie krok za krokom

1. Prihlás sa alebo vytvor účet na [Render](https://dashboard.render.com/register).
2. V Render Dashboard vyber **New → Web Service** a prepoj GitHub účet.
3. Vyber tento repozitár a vetvu, ktorú chceš nasadzovať.
4. Vo formulári služby nastav:

   | Nastavenie | Hodnota |
   | --- | --- |
   | Language / Runtime | Python 3 |
   | Build Command | `pip install -r requirements.txt` |
   | Start Command | `gunicorn app:app --bind 0.0.0.0:$PORT` |
   | Instance Type / Plan | Free |

   Render poskytuje port v premennej prostredia `PORT`. Aplikácia musí počúvať na `0.0.0.0`, aby bola dostupná z internetu.
5. Zvoľ región a klikni na **Deploy Web Service**.
6. V časti **Events** alebo **Logs** sleduj zostavenie a spustenie. Po úspešnom nasadení otvor adresu služby `https://<nazov-sluzby>.onrender.com`.
7. Otestuj hlavné stránky, pridanie, úpravu, dokončenie a vymazanie úlohy. Pri chybe skontroluj logy služby a či je `gunicorn` v `requirements.txt`.

Po prepojení s GitHubom sa nové zmeny spravidla nasadzujú automaticky po pushi do nastavenej vetvy.

## Dôležité obmedzenia bezplatného plánu

- **Aplikácia uspí po 15 minútach bez návštevnosti.** Prvá návšteva po uspatí ju znovu spustí; načítanie môže trvať približne minútu.
- **Lokálne súbory nie sú trvalé.** Bezplatná web service nemá trvalý disk. Súbory aplikácie menené za behu sa môžu stratiť po reštarte, uspávaní alebo novom nasadení.
- **Mesačný limit bezplatných hodín je spoločný pre workspace.** Po jeho vyčerpaní môžu byť bezplatné webové služby pozastavené do začiatku ďalšieho mesiaca. Sleduj využitie v Render Dashboarde.
- Bezplatná služba sa môže reštartovať a má aj limity prenosu dát a zostavovania. Pred zverejnením služby si pozri aktuálne podmienky Renderu.

## Osobitne dôležité pre túto Todo aplikáciu

Aplikácia momentálne ukladá úlohy do `tasks.txt` v priečinku aplikácie. Na Renderi sa tento súbor po reštarte alebo novom nasadení môže vymazať. Preto:

- nasadenie v súčasnej podobe je vhodné na ukážku alebo testovanie, **nie na spoľahlivé uchovávanie úloh**;
- pred reálnym používaním treba úložisko prerobiť na databázu, napríklad PostgreSQL, a aplikáciu upraviť tak, aby s databázou pracovala;
- bezplatná PostgreSQL databáza Renderu má limity vrátane limitovanej kapacity a po 30 dňoch expiruje; nie je vhodná ako dlhodobé zálohované úložisko. Over si aktuálne obmedzenia a zváž platený plán alebo inú vhodnú databázu.

Webová stránka na Renderi **nemôže zapisovať do lokálneho úložiska tvojho počítača**. Z pohľadu prehliadača je možné uložiť úlohy iba do úložiska konkrétneho prehliadača pomocou `localStorage`, napríklad:

```javascript
localStorage.setItem("tasks", JSON.stringify(tasks));
const savedTasks = JSON.parse(localStorage.getItem("tasks") || "[]");
```

`localStorage` je vhodné na lokálnu Todo aplikáciu bez synchronizácie. Údaje však zostanú iba v danom prehliadači a na danom zariadení; môžu sa stratiť po vymazaní údajov stránok alebo preskupení prehliadača.

Rozdelenie možností úložiska:

| Typ úložiska | Kam sa údaje ukladajú | Pretrvávajú po reštarte Renderu |
| --- | --- | --- |
| Lokálny `tasks.txt` na Renderi | Dočasný disk Render služby | Nie |
| `localStorage` v prehliadači | Počítač alebo telefón používateľa | Áno, dovtedy, kým údaje prehliadača zostanú uložené |
| PostgreSQL na Renderi | Serverová databáza | Áno, pri platnom trvalom úložisku |

Nasadzovaná aplikácia by preto mala buď použiť serverovú databázu pre spoločné a trvalé úlohy, alebo prepnúť na `localStorage`, ak majú úlohy zostať iba lokálne v prehliadači používateľa.

## Užitočné oficiálne odkazy

- [Nasadenie Flask aplikácie na Render](https://render.com/docs/deploy-flask)
- [Web Services a konfigurácia portu](https://render.com/docs/web-services)
- [Bezplatný plán a jeho obmedzenia](https://render.com/docs/free)
- [Nastavenie verzie Pythonu](https://render.com/docs/python-version)

*Informácie overené 13. 12. 2026.*
