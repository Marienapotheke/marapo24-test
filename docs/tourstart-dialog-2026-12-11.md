# Gemeinsames Tourstartfenster – veröffentlicht am 11.12.2026

Anlass: Auf „Handy schwarz“ wurde beim Tourstart eine wiederholte Eingabe von Auto und Startkilometern gemeldet. Keine Änderung der laufenden Fahrt, Fahrerdaten oder gespeicherten Kilometer vorgenommen. Die Untersuchung erfolgt am bisherigen Code und mit fiktiven Daten; der konkrete Bildschirmablauf auf dem Fahrerhandy wurde nicht beobachtet.

## Gefundener Ablauf

„Tour starten“ ließ sich ohne Fahrzeug öffnen. Der Dialog verlangte bereits Kilometer und Handy, während die Fahrzeugauswahl außerhalb des modalen Fensters lag. Erst beim Bestätigen prüfte die Warteschlange das Auto. Zum Nachholen musste der Fahrer das Fenster schließen und erneut öffnen; dabei wurden Kilometer und Handy gelöscht. Zusätzlich wurde vor den noch fehlenden Auswahlfeldern das Kilometerfeld fokussiert. Das erklärt einen reproduzierbaren Weg zu mehrfachen Eingaben.

## Korrektur

Fahrzeug, Handyfarbe und Startkilometer erscheinen zusammen im selben Startfenster. Eine bereits getroffene Fahrzeugauswahl wird übernommen; fehlt sie, kann sie direkt dort ergänzt werden. Alle drei Pflichtangaben werden vor dem Speichern geprüft. Fehlende Auswahl lässt bereits eingetragene Kilometer stehen. Hintergrundanzeige, Offline-Ereignisse und Auswahllisten setzen diese Dialogwerte nicht zurück.

Bestätigte Werte werden vor dem asynchronen Zugriff auf die verschlüsselte Warteschlange festgehalten. Doppeltes Bestätigen erzeugt nur einen Startvorgang. Tour, Konto und Sitzung werden beim Fortsetzen geprüft. Die ursprüngliche Abschlusskennung bleibt bei einer verlorenen Serverbestätigung für die sichere Wiederholung gleich. Bei einem Speicherfehler bleibt das Fenster mit den Eingaben offen; bewusstes Abbrechen darf die Eingabe verwerfen.

Beim Tourende bleibt ausschließlich das bisherige Endkilometerfeld. Mitarbeiter-Mitnahme zeigt weiterhin weder Fahrzeug-, Handy- noch Kilometerauswahl. Keine neue Startlogik auf dem Server, kein zusätzliches Datenfeld, keine Migration und keine Änderung bestehender Nachweise. TomTom, Straßen-/Ortserkennung und Eifel-Regeln bleiben unverändert. Neue vollständige Offline-App-Version bei späterer Veröffentlichung: `tour-start-20261211`; bestehende verschlüsselte Datenbank und Warteschlangen unverändert.

## Prüfung und Veröffentlichung

Mobiler Browserablauf mit fiktiven Daten: Start ohne vorgewähltes Auto, Kilometer zuerst eingeben, fehlendes Auto und Handy nacheinander ergänzen, Kilometer bleiben erhalten; Hintergrundaktualisierung während des geöffneten Dialogs; zweimaliges Bestätigen, Offline-Start, Neustart der App sowie verlorene Antwort und Wiederholung mit derselben Abschlusskennung. Genau ein Startvorgang mit demselben Auto, Handy und Kilometerstand. Bestehender Büro-/Mitnahmeablauf zusätzlich erfolgreich. 13 gezielte Backend-/Offline-/Synchronisationsprüfungen erfolgreich.

Nach gesonderter Betreiberfreigabe, vollständiger Prüfung und frischer verschlüsselter Sicherung mit isoliertem Restore veröffentlicht. Nachsicherung und Archivvergleich erfolgreich. Keine Tests mit produktiven Kundendaten, main/v3 unverändert.

## Gemeinsames Tourstartfenster – 11.12.2026, aktueller Betriebsstand

Nach ausdrücklicher Betreiberfreigabe „ja freigabe erteilt, bitte live schalten“ veröffentlicht: Code `e9eeb33f1a0ad86fa148e76da686944618cf4c5c`; [GitHub-Gesamtprüfung 48772315681](https://github.com/Marienapotheke/marapo24-test/actions/runs/48772315681) erfolgreich mit 248 Prüfungen (36 Grundprüfungen, 17 Emulatorprüfungen, ein v3-Browserablauf, 159 Backend-/PDF-/Offlineprüfungen, 24 Sicherungs-/Restore-/Retentionsprüfungen und elf Cloudflare-Browserabläufe). Wiederholung nach Zeitüberschreitung im bestehenden Zieh-Test erfolgreich; dieser bestand auch isoliert. Gezielt lokal 13 Backend-/Offlineprüfungen, zwei Browserabläufe sowie zusätzlicher 412-Pixel-Handyablauf und Zieh-Test erfolgreich. Worker-Version `9fbea6f4-3940-4efd-955f-260191f023a9`.

Fahrzeug, Handyfarbe und Startkilometer gemeinsam im Startfenster auswählen und bestätigen. Bereits gewähltes Auto wird übernommen; ein fehlendes lässt sich direkt im Fenster ergänzen. Fehlende Auswahl oder Hintergrundabgleich löscht die eingegebenen Kilometer nicht. Festgehaltene Eingaben, Sitzungsabgleich und Bestätigungssperre verhindern doppelte Startvorgänge; verlorene Antworten werden mit derselben Abschlusskennung wiederholt. Mitarbeiter-Mitnahme bleibt ohne Fahrzeug-, Handy- und Kilometerangaben; Tourende hat weiterhin nur den Endkilometerstand. [Untersuchung und Prüfungen](tourstart-dialog-2026-12-11.md).

Verschlüsselte Betriebssicherung auf S1 vor Veröffentlichung um 12:32 Uhr und danach um 12:34 Uhr (Europe/Berlin), beide erfolgreich isoliert wiederhergestellt. Alle 3197 ursprünglichen Zustellnachweise, 160 Marien-Abrechnungen, 8 Cusanus-Abrechnungen, 18 Zustellkorrekturen, 8 Fahrerzuordnungsnachweise, 1 Kilometerkorrekturen und 1 Kundenfotoarchive bytegenau erhalten. Historien von 209 abgeschlossenen Stopps erhalten. 30 öffentliche Dateien und ausführbarer Worker entsprechen dem geprüften Paket; 31 unangemeldete API-Zugriffe gesperrt.

Backend bytegleich zum bisherigen Live-TomTom-Stand; keine Migration. Alle Schlüsselbindungen einschließlich TomTom, Live-Einstellungen, gesamtes Schema, Nachweisverschlüsselung, EU-D1, Retention, verschlüsselte Offline-Datenbank und Warteschlangen unverändert. Keine künstlichen Produktivdaten und keine Änderung an Gabis gespeicherter Fahrt; main/v3 unverändert, kein Merge. TomTom, Straßen-/Ortserkennung und Eifel-Regeln bleiben erhalten.

Neue vollständige Offline-App-Version `tour-start-20261211`. Auf den Fahrerhandys laufende Eingaben speichern, ausstehende Vorgänge vollständig übertragen, alle MARAPO24-Fenster schließen und im WLAN neu öffnen. Vor Abfahrt „Für Funklöcher vorbereitet“ prüfen. Browserdaten nicht löschen.
