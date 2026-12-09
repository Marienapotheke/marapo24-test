# Eifel-Start, Rundfahrt und Stopps durch Ziehen verschieben – 09.12.2026

Vorbereitet auf `test-geschuetzte-zustellnachweise`, noch nicht veröffentlicht.

## Automatische Reihenfolge

Reguläre Fahrertouren werden mit Start und Rückkehr an der Marienapotheke, Friedrichstraße 14, 54470 Bernkastel-Kues, berechnet. Zusätzliche Touren ohne regulären Tourtyp bleiben offene Routen. Manuelle Reihenfolge und „Route umkehren“ bleiben ausdrücklich möglich.

Für Eifel muss der erste bestätigte offene Stopp in Andel oder Lieser liegen. Bei mehreren passenden Stopps entscheidet die geringere berechnete Straßenfahrzeit ab der Apotheke, bei Gleichstand die kürzere Strecke und dann die bisherige Reihenfolge. Die weitere Route wird ab diesem ersten Lieferstopp mit Rückkehr zur Apotheke optimiert. Nur tatsächlich enthaltene offene Stopps kommen infrage; keine künstlichen Stopps werden hinzugefügt.

Andel und Lieser werden anhand des Ortsnamens und PLZ 54470 erkannt. Steht nur „Bernkastel-Kues“ im Ort, erfolgt zusätzlich eine frische Prüfung der vollständigen Adresse samt Hausnummer beim bestehenden Geoapify-EU-Endpunkt. Nur bestätigte Ortsteilinformationen dürfen daraus einen Andel-Stopp machen. Der bisherige Koordinatencache allein enthält keine verlässliche Ortsteilinformation. Nicht eindeutig erkannte Ortsteile oder fehlende passende Startstopps erfordern eine ausdrückliche Entscheidung: „Ohne Startregel sortieren“ oder „Abbrechen und selbst einsortieren“. Diese Ausnahme gilt nur für die einzelne Anfrage. Nicht gefundene Adressen werden weiterhin einzeln geprüft; ausgelassene Stopps bleiben am Ende markiert.

Fremde Touren, beendete Touren, veraltete Reihenfolgen oder konkurrierende Päckchenänderungen werden serverseitig abgelehnt. Unvollständige, widersprüchliche oder nicht erreichbare Straßenvergleiche speichern keine neue Reihenfolge. Der bestehende Schutz des kostenlosen Kartenkontingents gilt auch für zusätzliche Ortsteil- und Straßenvergleiche. Nur Adressen beziehungsweise Koordinaten und anfrageinterne Zählindizes werden an Geoapify übermittelt; keine Kunden-/Fahrernamen, Telefonnummern, Beträge, Hinweise oder internen Tour-/Stoppkennungen.

## Verschieben durch Ziehen

Offene Stopps besitzen einen Griff „↕ Anfassen und ziehen“, bedienbar mit Finger, Stift und Maus. Außerhalb des Griffs bleibt normales Scrollen möglich; am oberen und unteren Bildschirmrand scrollt die Liste beim Ziehen mit. Loslassen speichert die vollständige neue Reihenfolge über die vorhandene versionsgesicherte Schnittstelle. Die Pfeile bleiben als Alternative erhalten. Nur der ausdrücklich verschobene Stopp verliert eine bisherige Kennzeichnung „Manuell einsortieren“.

Wie bei den bisherigen Pfeilen nur mit bestätigter Onlineverbindung und ohne ausstehende Vorgänge dieser Tour. Bei aktiver Kundensuche zunächst „Suche löschen“, damit sämtliche Positionen sichtbar sind. Abgeschlossene Stopps besitzen keinen Griff. Keine optimistische Änderung der angezeigten Reihenfolge. Ohne Speicherbestätigung wird der Serverstand erneut abgefragt und zur Prüfung aufgefordert; eine verlorene Antwort wird nicht als sichere Ablehnung oder sichere Speicherung ausgegeben. Abbruch, App-Wechsel und gleichzeitige Touränderungen werden berücksichtigt. Hintergrundabgleiche dürfen einen laufenden Griff nicht aus dem DOM entfernen; sie werden nach dem Loslassen dargestellt, und vor dem Speichern erfolgt erneut ein Abgleich.

## Anbieterfrage und Tests

Kein Anbieterwechsel und kein neues Abrechnungskonto. Betreiber wünscht dauerhaft kostenlose Nutzung ohne Hinterlegung einer Google-Abrechnung. Größte Tour etwa 35 Stopps. Google setzt auch für sein kostenloses Kontingent ein aktiviertes Abrechnungskonto voraus. TomTom Freemium ist ein möglicher Vergleichskandidat, noch nicht eingerichtet oder mit echten Daten getestet: [Tarif ohne Kreditkarte](https://docs.tomtom.com/platform/documentation/my-tomtom/plans-balance-and-top-ups), [Routing API und computeBestOrder](https://docs.tomtom.com/routing-api/documentation/tomtom-maps/v1/calculate-route), [Preise](https://docs.tomtom.com/pricing). Die separate TomTom Waypoint Optimization API hat andere Grenzen; diese nicht mit Calculate Route gleichsetzen. Openrouteservice/HeiGIT bietet kostenlose Optimierung, untersagt in seinen [Nutzungsbedingungen](https://account.heigit.org/info/tos) jedoch die Übermittlung personenbezogener Daten; daher keine stillschweigende Umstellung echter Lieferdaten.

Backendtests ausschließlich mit fiktiven Personen und Straßen sowie synthetischen Koordinaten: Andel/Lieser-Wahl anhand gezielt gegensätzlicher Fahrzeiten, bestätigter Ortsteil bei bereits gecachter Bernkastel-Kues-Adresse, fehlende/unklare Startpunkte, ausdrückliche Ausnahme, andere Touren, Rückkehr zur Apotheke, Anbieterfehler, Datenschutz und konkurrierende Änderungen. Mobil-Browserablauf mit echten Touch-Pointerereignissen: Ziehen, Abbruch, unveränderte nichttriviale Summen, abgeschlossener Originalnachweis, Suche/Offline-Sperre, verlorene Bestätigung und Eifel-Rückfrage mit beiden Entscheidungen.

Keine Migration, keine Änderungen an Originalnachweisen oder Kundenprofilen, keine Änderung der verschlüsselten Offline-Datenbank oder Warteschlangen. Neue Offline-App-Version `eifel-drag-20261209`. Veröffentlichung erst nach ausdrücklicher Betreiberfreigabe, frischer verschlüsselter Sicherung mit isoliertem Restore-Test und erfolgreicher Gesamtprüfung.

Anbieterformat für den neuen Straßenvergleich anhand der [Geoapify Route Matrix-Dokumentation](https://apidocs.geoapify.com/docs/route-matrix/) geprüft. Zusätzliche Vergleiche zählen gegen das vorhandene kostenlose Kontingent.
