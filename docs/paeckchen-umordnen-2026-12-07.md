# Offene Päckchen vor Tourstart einer anderen Tour zuordnen

Vorbereitet am 07.12.2026 im bestehenden Zweig `test-geschuetzte-zustellnachweise`. Noch nicht veröffentlicht; keine produktive Änderung und keine Datenbankmigration. main/v3 unverändert.

## Vereinbarte Bedienung

Jede aktive Bürokraft sowie der aktuell zugewiesene Fahrer können bei einem noch offenen Päckchen „Anderer Tour zuordnen“ wählen. Quell- und Zieltour müssen bereits angelegt sein, dasselbe Datum haben und noch nicht gestartet sein. Es werden auch noch nicht übernommene Zielvorbereitungen angeboten. Eine fehlende Zieltour vorher im Büro anlegen beziehungsweise vom Fahrer übernehmen lassen. Persönliche Mitarbeiter-Mitnahmen bleiben als bereits vorhandene Touren nach denselben Bedingungen auswählbar. Die bestehende Beschränkung von Samstagstouren auf Privatkunden bleibt wirksam.

Die Zieltour wird ausdrücklich gewählt; die Liste nennt Tour und zugewiesene Person. Das vorhandene Päckchen wird mit derselben Kennung am Ende der Zieltour eingeordnet. Namen einschließlich zweitem Namen, Anschrift, Telefon, Apotheke, Betrag, Zahlungsgrund, Lieferhinweis, Empfängerart und Päckchenzahl bleiben erhalten. Die bisherige Reihenfolge aller anderen Stopps beider Touren bleibt erhalten. Die Päckchen- und Sollbetragssummen wechseln zur Zieltour; die Gesamtsumme beider Touren ändert sich nicht. Beide Touren bleiben offen. Eine anschließend leere reguläre Vorbereitung kann wie bisher separat zurückgenommen werden, sofern keine Nachweise ihre Aufbewahrung erfordern.

Nur online. Vor Zuordnung auf allen beteiligten Fahrergeräten ausstehende Vorgänge übertragen; auch dort darf die Tour noch nicht offline gestartet sein. Eine lokal ausstehende Aktion der beteiligten Touren sperrt den Knopf. Laufende Päckchenbearbeitung zuerst speichern oder abbrechen. Ein Server kann einen noch nicht übertragenen Offline-Start auf einem anderen Gerät nicht erkennen; vorhandene verschlüsselte Warteschlangen und ihre Bestätigungsregeln werden deshalb nicht geändert. Ein Tourende mit einem noch offenen hinzugefügten Stopp bleibt serverseitig gesperrt.

Zustell-/Entfernungs-/Foto- und archivierte Betragsnachweise werden nicht umgehängt. Normale Päckchenänderungen aus der Vorbereitung bleiben samt bisherigem Verlauf erhalten. Die neue Zuordnung steht im Büro beim Päckchen im aufklappbaren Korrekturverlauf mit bisheriger/neuer Tour, angemeldetem Zugang und Speicherzeitpunkt. Keine Übernahme der Tourhistorie in Kundenprofile oder originale Zustellnachweise/PDFs. Bei verlorener Serverantwort bleibt dieselbe Bestätigung für die identische Wiederholung erhalten; ein Päckchen wird dadurch nicht erneut verschoben. Auch eine spätere weitere Zuordnung oder das Entfernen der leeren ursprünglichen Vorbereitung macht eine bereits gespeicherte identische Bestätigung nicht zu einem neuen Vorgang.

## Technischer Schutz

Keine neue Tabelle, Migration oder Änderung bestehender SQL-Schutzregeln. Eine begrenzte eigene API liefert nur Ziel-Tourmetadaten und niemals die Kundenliste eines anderen Fahrers. Eine reine Fahrersitzung erhält auch bei zusätzlich vorhandenen Bürorechten des Kontos keine Büroprivilegien.

Die Speicherung erfolgt als D1-Batch atomar: vorhandenen Stopp umhängen, offene Reihenfolge der Quelle aktualisieren, vorhandene Zielreihenfolge um den Stopp ergänzen. Die bisherige Bearbeitungsversion wird erhöht und eine Zuordnung im vorhandenen Päckchenverlauf ergänzt. Vollständiger ursprünglicher Stoppdatenstand, Quell-/Zieltourstatus, Datum, Startkennungen, beide Aktivitätsversionen, beide erwarteten Fahrerzuweisungen, aktuelle Berechtigung und das Fehlen geschützter Nachweise werden beim Speichern erneut geprüft. Gewinnt eine konkurrierende Änderung zuerst, bleibt die Verschiebung vollständig ohne Wirkung. Ein Fehler innerhalb des Batches rollt Päckchen, Verlauf und Reihenfolgen gemeinsam zurück.

Ursprüngliches Päckchen-Anlagedatum, bestehende Archivdaten, Unterschriften, Retention, Kundenprofile, Offline-Datenbankkennung, Verschlüsselung, Schlüsselbindungen und D1-EU bleiben unverändert. Neue vollständige Offline-App-Version `package-transfer-20261207`.

## Prüfung und Veröffentlichung

Der bisherige Live-Stand `00422303-46ac-4a07-8357-cff0615f8661` wurde am 07.12.2026 lesend bestätigt; alle 28 öffentlichen Dateien entsprechen dem letzten veröffentlichten Paket. Dabei keine produktiven Kunden-/Tourdatensätze gelesen oder verändert.

Fiktive Prüfungen umfassen unveränderte Geschäftsdaten und ursprüngliche Kennung, Päckchen-/Betragssummen, vorhandene Zielreihenfolge, Büro/zugewiesenen Fahrer und eng begrenzte Fahrersitzung, fremde/gesperrte Zugänge, keine fremden Kundendaten in der Zielauswahl, Datum und Samstagseinschränkung, konkurrierende Zuordnungen, Start/Bearbeitung während der Vorbereitung, komplette Rücknahme fehlgeschlagener Batches, Vorbereitungs-Korrekturen, späteren Zustellabschluss sowie Trennung der Zuordnungshistorie vom Originalnachweis. Browserablauf prüft Büro-/Fahrerbedienung, identische Wiederholung nach verlorener Antwort, direkte Bürohistorie, Zugang des neuen Fahrers, Offline-Sperre und zwischenzeitlich gestartetes Ziel.

Lokal erfolgreich: **215 Prüfungen** (36 Grundprüfungen, 146 Cloudflare-Backend-/PDF-/Offlineprüfungen, 24 Sicherungs-/Restore-/Retentionsprüfungen und neun Browserabläufe). Büro-/Fahrerdarstellung mit ausschließlich fiktiven Daten visuell kontrolliert. [GitHub-Gesamtprüfung 47869220580](https://github.com/Marienapotheke/marapo24-test/actions/runs/47869220580) desselben festgeschriebenen Quellstands `91fefe42a118f54e2d739d85e480bdb04c6b3bd2` anschließend erfolgreich mit **233 Prüfungen** (zusätzlich 17 Emulatorprüfungen und ein v3-Browserablauf). Produktionspaket mit 31 Prüfsummen festgeschrieben; noch nicht veröffentlicht.

Vor einer Veröffentlichung: erfolgreiche Gesamtprüfung, konkrete Betreiberfreigabe und frische verschlüsselte Betriebssicherung mit isoliertem Wiederherstellungstest. Danach öffentliche Dateien, API-Sperren, unverändertes Schema, Bindings/EU/Retention und Originalarchive vergleichen. Kein Merge nach main/v3.
