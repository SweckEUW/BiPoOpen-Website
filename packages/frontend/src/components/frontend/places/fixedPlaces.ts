// Feste Orte mit Kurznamen. Spiele an diesen Orten heissen ueberall nur noch so (Spiel, Karte, Profil).
// Gilt auch rueckwirkend: Spiele mit genauem Standort im Umkreis bekommen den Namen, sobald der Ort hier steht.
//
// Neuer Ort: Zeile ergaenzen. Koordinaten z.B. aus Google Maps (Rechtsklick auf das Haus, erste Zahl = lat).
// radius: Umkreis in Metern (Standard DEFAULT_RADIUS), z.B. groesser fuer eine Festwiese.

export type FixedPlace = { name: string; address: string; lat: number; lng: number; radius?: number };

export const DEFAULT_RADIUS = 60;

export const FIXED_PLACES: FixedPlace[] = [
    { name: 'Stammhaus', address: 'Kaspar-von-Zumbusch-Straße 6, 33378 Rheda-Wiedenbrück', lat: 51.83249, lng: 8.31731 },
    { name: 'Simons Bude', address: 'Varenseller Straße 8, 33378 Rheda-Wiedenbrück', lat: 51.83828, lng: 8.31605 },
    { name: 'Gunters Höhle', address: 'Lange Straße 11a, 33378 Rheda-Wiedenbrück', lat: 51.83363, lng: 8.30834 },
    { name: 'Matthias’ Kaschemme', address: 'Blumenweg 13a, 33378 Rheda-Wiedenbrück', lat: 51.83833, lng: 8.30374 },
    { name: 'Leon & Michelles Liebesnest', address: 'Mettelstraße 17, 33378 Rheda-Wiedenbrück', lat: 51.82521, lng: 8.30388 },
    { name: 'Patricks Palast', address: 'Markt 9, 33378 Rheda-Wiedenbrück', lat: 51.83422, lng: 8.31022 },
    { name: 'Jerome & Sallys Ranch', address: 'Heinrich-Püts-Straße 51, 33378 Rheda-Wiedenbrück', lat: 51.82958, lng: 8.30801 },
    { name: 'Schlautis Spelunke', address: 'Klingelbrink 17, 33378 Rheda-Wiedenbrück', lat: 51.83316, lng: 8.31037 },
    { name: 'Fritz’ Kabuff', address: 'Lange Straße 1, 33378 Rheda-Wiedenbrück', lat: 51.83349, lng: 8.30772 },
    { name: 'Pohlmanns Residenz', address: 'Am Sandberg 21, 33378 Rheda-Wiedenbrück', lat: 51.8451, lng: 8.31061 },
];
