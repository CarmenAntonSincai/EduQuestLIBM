# EduQuestLIBM

Auxiliar didactic pentru elevii din clasele primare.
Aplicaţie dezvoltată de elevii de liceu cu asistenţă AI.

**EduQuest Primar** este un joc educațional pentru copiii din ciclul primar, construit de elevii clasei a X-a la Informatică, cu sprijinul agenților AI.

Copiii aleg una dintre cele 7 lumi (Matematică, Limba engleză, Științele naturii, Limba franceză, Informatică, Istorie, Geografie), joacă misiuni scurte și adună XP, stele și stickere. Un buton „Ascultă” citește textele cu voce tare, iar la limbile străine pronunță cuvintele.

Aceasta este **schița de pornire** a proiectului: fiecare lume are o misiune demo completă, iar celelalte misiuni sunt marcate „În curând” și vor fi construite de elevi.

## Structura

```
index.html            pagina principală: harta celor 7 lumi
echipa.html           cine ce construiește, reguli, calendar
css/eduquest.css      stilurile comune și culorile lumilor
js/motor.js           motorul jocului (tipuri de exerciții, XP, stele, progres)
js/tipuri/            tipurile noi de exerciții, câte un fișier
  litera-lipsa.js     modelul pentru tipurile noi
discipline/           câte un fișier HTML pentru fiecare lume (fișierul elevului)
codequest/            jocurile CodeQuest, câte un fișier HTML autonom
fise/                 fișele de lucru ale elevilor
```

## Jocurile CodeQuest

Pe pagina principală apar și patru jocuri întregi, făcute de elevi și aduse la același design (culori turcoaz, galben, portocaliu și mov, fundal de caiet cu pătrățele, personaj ghid, insigne):

| Joc | Disciplina | Fișierul |
| --- | --- | --- |
| 🌍 Expediția Naturii cu Domnul Gabi | Științe ale naturii, clasa a III-a | `codequest/biologie.html` |
| 💬 English Adventure cu robotul Byte | Limba engleză, clasa a III-a | `codequest/engleza.html` |
| 🎴 Cartonașele magice cu bufnița Ofi | Matematică, cele patru operații | `codequest/matematica3.html` |
| 🛡️ Misiunea Cyber cu Agentul Scut | Informatică, clasele V–VIII | `codequest/informatica_cyber.html` |

Un joc nou se adaugă în folderul `codequest/` și pe o linie în lista de jocuri din `index.html`.

## Cine ce construiește

| Elev | Lumea | Fișierul | Tip nou de exercițiu | Fișa de lucru |
| --- | --- | --- | --- | --- |
| Elevul 1 | Matematică | `discipline/matematica.html` | `calcul` | [fisa-matematica](fise/fisa-matematica.html) |
| Elevul 2 | Limba engleză | `discipline/engleza.html` | `dictare` | [fisa-engleza](fise/fisa-engleza.html) |
| Elevul 3 | Științele naturii | `discipline/stiinte.html` | `sortare` | [fisa-stiinte](fise/fisa-stiinte.html) |
| Elevul 4 | Limba franceză | `discipline/franceza.html` | `memorie` | [fisa-franceza](fise/fisa-franceza.html) |
| Elevul 5 | Informatică | `discipline/informatica.html` | `robot-bucle` | [fisa-informatica](fise/fisa-informatica.html) |
| Elevul 6 | Istorie și Geografie | `discipline/istorie.html`, `discipline/geografie.html` | `axa` sau `harta` | [istorie](fise/fisa-istorie.html), [geografie](fise/fisa-geografie.html) |

## Cum rulezi proiectul pe calculator

Deschide `index.html` în browser. Pentru ca butoanele și progresul să funcționeze la fel ca pe internet, e mai bine să pornești un server local din folderul proiectului:

```
python -m http.server 8000
```

apoi deschide http://localhost:8000. În Visual Studio Code poți folosi extensia Live Server.

## Cum publici pe GitHub Pages

1. În depozit: **Settings → Pages**.
2. La **Source** alege **Deploy from a branch**, ramura `main`, folderul `/ (root)` (sau folderul în care se află proiectul).
3. După un minut, site-ul apare la adresa afișată acolo.

## Cum se adaugă o misiune

În fișierul lumii, în lista `misiuni`, se copiază misiunea demo și se schimbă textele. Tipurile de provocări disponibile sunt `grila`, `af`, `scurt`, `ordine`, `perechi` și `robot`, plus tipurile din `js/tipuri/`. Dacă datele au greșeli, pagina lumii arată sus un panou roșu cu problema și locul ei.

## Cum se adaugă un tip nou de exercițiu

Se copiază `js/tipuri/litera-lipsa.js` sub un nume nou, se schimbă numele tipului și cele patru funcții (`valideaza`, `start`, `deseneaza`, `actiune`), apoi fișierul se încarcă în pagina lumii, după `motor.js`.

## Date personale

Aplicația nu are conturi și nu trimite date nicăieri. Progresul copilului rămâne doar în browserul lui (localStorage).
