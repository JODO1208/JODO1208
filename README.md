<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="bilder/banner-still.svg">
  <img src="bilder/banner.svg" width="100%" alt="Ein Industrieroboter schreibt den Namen Jonas. Darunter laufen die Winkel seiner sechs Gelenke mit.">
</picture>

# Hi, ich bin Jonas 👋

Ich bin Maschinenbauer aus München und irgendwann bei Software und KI hängen geblieben. An der Uni Stuttgart habe ich am Institut für Steuerungstechnik der Werkzeugmaschinen und Fertigungseinrichtungen an Robotern gearbeitet, bei BMW habe ich einen KI-Agenten für die Produktkonfiguration entwickelt.

Hier liegt, was nebenher entsteht. Mehr zu mir gibt es auf [LinkedIn](https://www.linkedin.com/in/jonas-doiwa).

Der Roboter oben ist übrigens nicht von Hand animiert. Seine Gelenkwinkel rechnet die inverse Kinematik aus RoboSim, dem ersten Projekt hier.

## RoboSim

<a href="https://jodo1208.github.io/industrial-robot-simulator/">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="bilder/robosim-still.svg">
  <img src="bilder/robosim.svg" width="100%" alt="Ein Roboterarm holt ein Werkstück vom Tisch und legt es in eine Maschine. Rechts schlägt die Auslastung der sechs Gelenke aus.">
</picture>
</a>

An der Uni habe ich ein Dynamikmodell an einen ABB-Roboter angepasst. RoboSim ist mein eigener Simulator: Er plant Bahnen um Hindernisse herum, rechnet die Gelenkmomente und warnt vor Kollisionen. Läuft komplett im Browser.

**[Ausprobieren](https://jodo1208.github.io/industrial-robot-simulator/)** · [Code](https://github.com/JODO1208/industrial-robot-simulator) · TypeScript, React, Three.js

## Ladepunkte und Ladepreise

<a href="https://jodo1208.github.io/afir-ladesessions-explorer/">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="bilder/laden-still.svg">
  <img src="bilder/laden.svg" width="100%" alt="Deutschlandkarte, auf der von 2010 bis 2026 nach und nach 214.453 öffentliche Ladepunkte aufleuchten.">
</picture>
</a>

Welche Säule war zuletzt frei, und was kostet sie mit meiner Ladekarte? Die Karte zeigt beides für ganz Deutschland, soweit Daten vorliegen, und plant Ladestopps für eine Route.

**[Ausprobieren](https://jodo1208.github.io/afir-ladesessions-explorer/)** · [Repository](https://github.com/JODO1208/afir-ladesessions-explorer) · Python, JavaScript

## Hotel Agent Lab

<a href="https://github.com/JODO1208/hotel-agent-lab">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="bilder/hotel-still.svg">
  <img src="bilder/hotel.svg" width="100%" alt="Ein Gast fragt vor dem Hotel, ob er Samstag um halb elf noch Frühstück bekommt. Antwort: Ja, samstags gibt es das Buffet bis 11 Uhr.">
</picture>
</a>

Mein Lernprojekt zu KI-Agenten. Ich wollte nicht nur darüber lesen, sondern jeden Baustein selbst bauen, messen und verstehen. Als Übungsfeld dient ein erfundenes Hotel, dessen Rezeption ein Agent selbstständig führt.

**Das Besondere: Das ganze System läuft lokal.** Sprachmodell, Wissenssuche, Spracherkennung und Sprachausgabe arbeiten auf dem eigenen Rechner, ohne Cloud und ohne API-Schlüssel. Der Agent beantwortet Fragen, verteilt Aufgaben ans Team und meldet sich auch von sich aus bei Gästen. Bevor er etwas bucht, fragt er nach, und Notfälle gehen an Menschen.

Was ich daran lerne:

- **Agenten bauen:** Abläufe mit LangGraph, Werkzeugaufrufe, Gedächtnis und mehrere spezialisierte Agenten im Team
- **Wissen anbinden:** Antworten aus den Hoteldokumenten mit Quellenangabe (RAG)
- **Qualität messen:** feste Testfälle, simulierte Gäste und gezielte Angriffe auf den Agenten
- **Modelle anpassen:** ein kleines Sprachmodell auf dem Mac nachtrainieren und gegen das große antreten lassen

Im AI Lab der App lässt sich jeder Schritt des Agenten nachverfolgen, mit Erklärungen zum Mitlernen. Was funktioniert hat und was nicht, steht im [Lerntagebuch](https://github.com/JODO1208/hotel-agent-lab/blob/main/LEARNING_LOG.md).

[Code](https://github.com/JODO1208/hotel-agent-lab) · Python, FastAPI, LangGraph, Ollama mit Qwen3, React

---

<sub>Alle Bilder entstehen per Skript aus den Projekten selbst, siehe [werkstatt](werkstatt). Ladedaten: Bundesnetzagentur.de, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, zu Rasterpunkten zusammengefasst. Kartenumriss: Natural Earth.</sub>
