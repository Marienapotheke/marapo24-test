# Gemeinsames Tourstartfenster – vorbereitet, noch nicht live

Anlass: Auf „Handy schwarz“ wurde beim Tourstart eine wiederholte Eingabe von Auto und Startkilometern gemeldet. Keine Änderung der laufenden Fahrt, Fahrerdaten oder gespeicherten Kilometer vorgenommen. Die Untersuchung erfolgt am bisherigen Code und mit fiktiven Daten; der konkrete Bildschirmablauf auf dem Fahrerhandy wurde nicht beobachtet.

## Gefundener Ablauf

„Tour starten“ ließ sich ohne Fahrzeug öffnen. Der Dialog verlangte bereits Kilometer und Handy, während die Fahrzeugauswahl außerhalb des modalen Fensters lag. Erst beim Bestätigen prüfte die Warteschlange das Auto. Zum Nachholen musste der Fahrer das Fenster schließen und erneut öffnen; dabei wurden Kilometer und Handy gelöscht. Zusätzlich wurde vor den noch fehlenden Auswahlfeldern das Kilometerfeld fokussiert. Das erklärt einen reproduzierbaren Weg zu mehrfachen Eingaben.

## Korrektur

Fahrzeug, Handyfarbe und Startkilometer erscheinen zusammen im selben Startfenster. Eine bereits getroffene Fahrzeugauswahl wird übernommen; fehlt sie, kann sie direkt dort ergänzt werden. Alle drei Pflichtangaben werden vor dem Speichern geprüft. Fehlende Auswahl lässt bereits eingetragene Kilometer stehen. Hintergrundanzeige, Offline-Ereignisse und Auswahllisten setzen diese Dialogwerte nicht zurück.

Bestätigte Werte werden vor dem asynchronen Zugriff auf die verschlüsselte Warteschlange festgehalten. Doppeltes Bestätigen erzeugt nur einen Startvorgang. Tour, Konto und Sitzung werden beim Fortsetzen geprüft. Die ursprüngliche Abschlusskennung bleibt bei einer verlorenen Serverbestätigung für die sichere Wiederholung gleich. Bei einem Speicherfehler bleibt das Fenster mit den Eingaben offen; bewusstes Abbrechen darf die Eingabe verwerfen.

Beim Tourende bleibt ausschließlich das bisherige Endkilometerfeld. Mitarbeiter-Mitnahme zeigt weiterhin weder Fahrzeug-, Handy- noch Kilometerauswahl. Keine neue Startlogik auf dem Server, kein zusätzliches Datenfeld, keine Migration und keine Änderung bestehender Nachweise. TomTom, Straßen-/Ortserkennung und Eifel-Regeln bleiben unverändert. Neue vollständige Offline-App-Version bei späterer Veröffentlichung: `tour-start-20261211`; bestehende verschlüsselte Datenbank und Warteschlangen unverändert.

## Prüfung und Veröffentlichung

Mobiler Browserablauf mit fiktiven Daten: Start ohne vorgewähltes Auto, Kilometer zuerst eingeben, fehlendes Auto und Handy nacheinander ergänzen, Kilometer bleiben erhalten; Hintergrundaktualisierung während des geöffneten Dialogs; zweimaliges Bestätigen, Offline-Start, Neustart der App sowie verlorene Antwort und Wiederholung mit derselben Abschlusskennung. Genau ein Startvorgang mit demselben Auto, Handy und Kilometerstand. Bestehender Büro-/Mitnahmeablauf zusätzlich erfolgreich. 13 gezielte Backend-/Offline-/Synchronisationsprüfungen erfolgreich.

Änderung zunächst ausschließlich vorbereitet und im Arbeitszweig geprüft. Für diese zusätzliche Tourstartkorrektur vor Veröffentlichung Betreiberfreigabe einholen; danach frische verschlüsselte Sicherung mit isoliertem Restore-Test und Live-/Archivvergleich wie bisher. Keine Tests mit produktiven Kundendaten, main/v3 unverändert.
