# Kundensuche in der Fahrertour – 09.12.2026

Vorbereitet auf `test-geschuetzte-zustellnachweise`, noch nicht veröffentlicht.

Über den Lieferstopps steht „Kunde in dieser Tour suchen“. Ein Teil des Namens genügt; auch der zweite Name eines gemeinsamen Stopps wird gefunden. Groß- und Kleinschreibung spielen keine Rolle. „Suche löschen“ zeigt wieder alle Stopps. Keine Treffer werden ausdrücklich angezeigt. Die Suche gilt ausschließlich für die ausgewählte eigene Tour und funktioniert mit bereits geladenen Tourdaten auch offline.

Nur die Anzeige wird gefiltert. Gespeicherte Reihenfolge, Routenplanung, Päckchenzahl, Kassenbeträge und Prüfung auf noch offene Stopps bleiben vollständig erhalten. Ein Zustellabschluss ist auch aus der gefilterten Ansicht möglich. Der Suchtext bleibt bei Hintergrundabgleich und Übertragung ausstehender Abschlüsse erhalten; bei Tourwechsel und Abmeldung wird er gelöscht. Kein Speichern des Suchtexts und keine zusätzliche Serverabfrage beim Tippen. Das Eingabefeld wird nicht bei jedem Buchstaben neu aufgebaut.

Mobil-Browserprüfung mit ausschließlich fiktiven Personen: Namens-/Zweitnamenssuche, kein Treffer und Zurücksetzen, unveränderte Reihenfolge und Summen, offene ausgeblendete Stopps verhindern Tourabschluss, Hintergrundabgleich mit Eingabefokus, Offline-Zustellabschluss samt späterer Übertragung, Tourwechsel und Ab-/Neuanmeldung.

Keine Datenbankmigration und keine neuen Berechtigungen. Originalnachweise, verschlüsselte Offline-Datenbank und Warteschlangen, Schlüssel, Retention und EU-D1 bleiben bestehen. Neue Offline-App-Version `driver-search-20261209`. Veröffentlichung erst nach ausdrücklicher Betreiberfreigabe und frischer verschlüsselter Sicherung mit isoliertem Restore-Test.
