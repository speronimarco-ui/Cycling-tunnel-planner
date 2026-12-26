/* Translations. The English text is the key; each row holds Italian, French, Spanish, German.
   {x} marks a value filled in later. No DOM, no network: runs in the browser and in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TunnelText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LANGS = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español', de: 'Deutsch' };
  const ORDER = ['it', 'fr', 'es', 'de'];
  // Keys whose English text is not the key itself.
  const EN = { 'chip.bypassed': 'Bypassed' };
  const ROWS = {
    // page
    'Language': ['Lingua', 'Langue', 'Idioma', 'Sprache'],
    'Results can be wrong.': ['I risultati possono essere sbagliati.', 'Les résultats peuvent être erronés.', 'Los resultados pueden ser erróneos.', 'Die Ergebnisse können falsch sein.'],
    'This app relies on public databases, so tunnels, bike bans or closures may be missing. Always follow the road signs.': [
      'L’app si basa su database pubblici: gallerie, divieti per le bici o chiusure possono mancare. Segui sempre la segnaletica stradale.',
      'L’application s’appuie sur des bases de données publiques : des tunnels, des interdictions aux vélos ou des fermetures peuvent manquer. Respectez toujours la signalisation routière.',
      'La aplicación se basa en bases de datos públicas: pueden faltar túneles, prohibiciones para bicicletas o cierres. Respeta siempre las señales de tráfico.',
      'Die App stützt sich auf öffentliche Datenbanken. Tunnel, Radfahrverbote oder Sperrungen können fehlen. Beachte immer die Verkehrszeichen.'],
    'New route': ['Nuovo percorso', 'Nouveau trajet', 'Nueva ruta', 'Neue Route'],
    'Know the tunnels before you ride': ['Conosci le gallerie prima di partire', 'Repérez les tunnels avant de rouler', 'Conoce los túneles antes de salir', 'Kenne die Tunnel, bevor du losfährst'],
    'Check a bike route for tunnels that are long, dark or closed to bikes.': [
      'Controlla se un percorso in bici passa per gallerie lunghe, buie o vietate alle bici.',
      'Vérifiez si un itinéraire à vélo passe par des tunnels longs, sombres ou interdits aux vélos.',
      'Comprueba si una ruta en bici pasa por túneles largos, oscuros o prohibidos para bicicletas.',
      'Prüfe eine Radroute auf Tunnel, die lang, dunkel oder für Fahrräder gesperrt sind.'],
    'Choose a GPX file': ['Scegli un file GPX', 'Choisissez un fichier GPX', 'Elige un archivo GPX', 'GPX-Datei auswählen'],
    'or drop it anywhere on this page': ['o trascinalo in un punto qualsiasi della pagina', 'ou déposez-le n’importe où sur cette page', 'o suéltalo en cualquier parte de esta página', 'oder irgendwo auf dieser Seite ablegen'],
    'Settings': ['Impostazioni', 'Réglages', 'Ajustes', 'Einstellungen'],
    'Too long above': ['Troppo lunga oltre', 'Trop long au-delà de', 'Demasiado largo a partir de', 'Zu lang ab'],
    'Your speed in tunnels': ['La tua velocità in galleria', 'Votre vitesse dans les tunnels', 'Tu velocidad en los túneles', 'Dein Tempo im Tunnel'],
    'Version': ['Versione', 'Version', 'Versión', 'Version'],
    'Tunnel data ©': ['Dati sulle gallerie ©', 'Données sur les tunnels ©', 'Datos de los túneles ©', 'Tunneldaten ©'],
    'OpenStreetMap contributors': ['i contributori di OpenStreetMap', 'les contributeurs d’OpenStreetMap', 'los colaboradores de OpenStreetMap', 'OpenStreetMap-Mitwirkende'],
    'Your route\'s coordinates are sent to a public OpenStreetMap server for the lookup. Ratings are estimates and don\'t cover traffic, closures or roadworks.': [
      'Le coordinate del percorso vengono inviate a un server pubblico di OpenStreetMap per la ricerca. Le valutazioni sono stime e non considerano traffico, chiusure o lavori in corso.',
      'Les coordonnées de votre itinéraire sont envoyées à un serveur public OpenStreetMap pour la recherche. Les évaluations sont des estimations et ne tiennent pas compte du trafic, des fermetures ni des travaux.',
      'Las coordenadas de tu ruta se envían a un servidor público de OpenStreetMap para la búsqueda. Las valoraciones son estimaciones y no tienen en cuenta el tráfico, los cierres ni las obras.',
      'Die Koordinaten deiner Route werden für die Abfrage an einen öffentlichen OpenStreetMap-Server gesendet. Die Bewertungen sind Schätzungen und berücksichtigen weder Verkehr noch Sperrungen oder Baustellen.'],
    'Route map': ['Mappa del percorso', 'Carte de l’itinéraire', 'Mapa de la ruta', 'Routenkarte'],
    'Elevation profile': ['Profilo altimetrico', 'Profil altimétrique', 'Perfil de altitud', 'Höhenprofil'],
    'Elevation': ['Altitudine', 'Altitude', 'Altitud', 'Höhe'],
    'Close': ['Chiudi', 'Fermer', 'Cerrar', 'Schließen'],
    'Black or empty? Google may have no photos here.': ['Nero o vuoto? Google potrebbe non avere foto di questo punto.', 'Noir ou vide ? Google n’a peut-être pas de photos ici.', '¿Negro o vacío? Puede que Google no tenga fotos aquí.', 'Schwarz oder leer? Vielleicht hat Google hier keine Fotos.'],
    'Zoom in': ['Ingrandisci', 'Zoom avant', 'Acercar', 'Vergrößern'],
    'Zoom out': ['Riduci', 'Zoom arrière', 'Alejar', 'Verkleinern'],

    // progress and errors
    'No route found in this file. Use a GPX file.': ['Nessun percorso trovato in questo file. Usa un file GPX.', 'Aucun itinéraire trouvé dans ce fichier. Utilisez un fichier GPX.', 'No se ha encontrado ninguna ruta en este archivo. Usa un archivo GPX.', 'In dieser Datei wurde keine Route gefunden. Verwende eine GPX-Datei.'],
    'The OpenStreetMap servers are not answering, so this route has NOT been checked. Choose the file again in a minute.': [
      'I server di OpenStreetMap non rispondono, quindi questo percorso NON è stato controllato. Scegli di nuovo il file tra un minuto.',
      'Les serveurs OpenStreetMap ne répondent pas : cet itinéraire n’a PAS été vérifié. Choisissez à nouveau le fichier dans une minute.',
      'Los servidores de OpenStreetMap no responden, así que esta ruta NO se ha comprobado. Vuelve a elegir el archivo dentro de un minuto.',
      'Die OpenStreetMap-Server antworten nicht. Diese Route wurde NICHT geprüft. Wähle die Datei in einer Minute erneut aus.'],
    'Looking for tunnels…': ['Ricerca delle gallerie…', 'Recherche des tunnels…', 'Buscando túneles…', 'Tunnel werden gesucht…'],
    'Checking the roads around them…': ['Controllo delle strade vicine…', 'Vérification des routes voisines…', 'Comprobando las carreteras cercanas…', 'Umliegende Straßen werden geprüft…'],
    '({i} of {n})': ['({i} di {n})', '({i} sur {n})', '({i} de {n})', '({i} von {n})'],

    // results
    'Avoid': ['Da evitare', 'À éviter', 'Evitar', 'Meiden'],
    'Caution': ['Attenzione', 'Prudence', 'Precaución', 'Vorsicht'],
    'Low risk': ['Basso rischio', 'Risque faible', 'Riesgo bajo', 'Geringes Risiko'],
    'Bypassed': ['Aggirata', 'Contourné', 'Rodeado', 'Umfahren'],
    'chip.bypassed': ['Aggirate', 'Contournés', 'Rodeados', 'Umfahren'],
    'Need care': ['Richiedono attenzione', 'À surveiller', 'Requieren atención', 'Achtung nötig'],
    'Show tunnels': ['Mostra gallerie', 'Afficher les tunnels', 'Mostrar túneles', 'Tunnel anzeigen'],
    '1 tunnel to avoid': ['1 galleria da evitare', '1 tunnel à éviter', '1 túnel que evitar', '1 Tunnel zu meiden'],
    '{n} tunnels to avoid': ['{n} gallerie da evitare', '{n} tunnels à éviter', '{n} túneles que evitar', '{n} Tunnel zu meiden'],
    'Some tunnels need a closer look': ['Alcune gallerie vanno controllate meglio', 'Certains tunnels méritent un examen attentif', 'Algunos túneles requieren más atención', 'Einige Tunnel solltest du genauer prüfen'],
    'Only low-risk tunnels found': ['Trovate solo gallerie a basso rischio', 'Uniquement des tunnels à faible risque', 'Solo se han encontrado túneles de riesgo bajo', 'Nur Tunnel mit geringem Risiko gefunden'],
    'No tunnels mapped on this route': ['Nessuna galleria mappata su questo percorso', 'Aucun tunnel cartographié sur cet itinéraire', 'No hay túneles registrados en esta ruta', 'Keine Tunnel auf dieser Route verzeichnet'],
    'And 1 more that needs care.': ['E un’altra che richiede attenzione.', 'Et 1 autre à aborder avec prudence.', 'Y 1 más que requiere atención.', 'Und 1 weiterer, der Vorsicht erfordert.'],
    'And {n} more that need care.': ['E altre {n} che richiedono attenzione.', 'Et {n} autres à aborder avec prudence.', 'Y {n} más que requieren atención.', 'Und {n} weitere, die Vorsicht erfordern.'],
    'Consider a different road.': ['Valuta un’altra strada.', 'Envisagez une autre route.', 'Plantéate otra carretera.', 'Erwäge eine andere Straße.'],
    'Based on OpenStreetMap data.': ['In base ai dati di OpenStreetMap.', 'D’après les données d’OpenStreetMap.', 'Según los datos de OpenStreetMap.', 'Basierend auf OpenStreetMap-Daten.'],
    'A tunnel could still be missing from the map data.': ['Una galleria potrebbe comunque mancare nei dati della mappa.', 'Un tunnel peut malgré tout manquer dans les données cartographiques.', 'Aun así, podría faltar algún túnel en los datos del mapa.', 'In den Kartendaten könnte trotzdem ein Tunnel fehlen.'],
    'Your route': ['Il tuo percorso', 'Votre itinéraire', 'Tu ruta', 'Deine Route'],
    'Distance': ['Distanza', 'Distance', 'Distancia', 'Strecke'],
    'Uphill': ['Salita', 'Montée', 'Subida', 'Bergauf'],
    'Downhill': ['Discesa', 'Descente', 'Bajada', 'Bergab'],
    'Tunnels': ['Gallerie', 'Tunnels', 'Túneles', 'Tunnel'],
    'Total length': ['Lunghezza totale', 'Longueur totale', 'Longitud total', 'Gesamtlänge'],
    'Time inside': ['Tempo all’interno', 'Temps à l’intérieur', 'Tiempo dentro', 'Zeit im Tunnel'],
    'The map server stopped answering halfway. Tunnels next to your route may be listed as if you ride through them, and ways around them are missing.': [
      'Il server della mappa ha smesso di rispondere a metà. Alcune gallerie accanto al percorso possono comparire come se le attraversassi, e mancano le strade per aggirarle.',
      'Le serveur cartographique a cessé de répondre en cours de route. Des tunnels voisins de votre itinéraire peuvent apparaître comme si vous les traversiez, et les moyens de les contourner manquent.',
      'El servidor de mapas ha dejado de responder a mitad. Los túneles junto a tu ruta pueden aparecer como si los atravesaras, y faltan las vías para rodearlos.',
      'Der Kartenserver hat mittendrin nicht mehr geantwortet. Tunnel neben deiner Route können so aufgeführt sein, als würdest du hindurchfahren, und Umfahrungen fehlen.'],
    'Check again': ['Controlla di nuovo', 'Vérifier à nouveau', 'Comprobar de nuevo', 'Erneut prüfen'],
    'The route has 1 straight jump of over 1 km (at {km}). If this is a recorded ride, a tunnel there may be missed.': [
      'Il percorso ha 1 salto in linea retta di oltre 1 km (al {km}). Se è un’uscita registrata, una galleria in quel punto potrebbe non essere rilevata.',
      'L’itinéraire comporte 1 saut en ligne droite de plus de 1 km (au {km}). S’il s’agit d’une sortie enregistrée, un tunnel à cet endroit peut passer inaperçu.',
      'La ruta tiene 1 salto en línea recta de más de 1 km (en el {km}). Si es una salida grabada, puede que no se detecte un túnel en ese punto.',
      'Die Route hat 1 geradlinigen Sprung von über 1 km (bei {km}). Bei einer aufgezeichneten Fahrt kann dort ein Tunnel übersehen werden.'],
    'The route has {n} straight jumps of over 1 km (first at {km}). If this is a recorded ride, a tunnel there may be missed.': [
      'Il percorso ha {n} salti in linea retta di oltre 1 km (il primo al {km}). Se è un’uscita registrata, una galleria in quei punti potrebbe non essere rilevata.',
      'L’itinéraire comporte {n} sauts en ligne droite de plus de 1 km (le premier au {km}). S’il s’agit d’une sortie enregistrée, un tunnel à ces endroits peut passer inaperçu.',
      'La ruta tiene {n} saltos en línea recta de más de 1 km (el primero en el {km}). Si es una salida grabada, puede que no se detecte un túnel en esos puntos.',
      'Die Route hat {n} geradlinige Sprünge von über 1 km (der erste bei {km}). Bei einer aufgezeichneten Fahrt kann dort ein Tunnel übersehen werden.'],
    'Your route goes around it': ['Il tuo percorso la aggira', 'Votre itinéraire le contourne', 'Tu ruta lo rodea', 'Deine Route führt daran vorbei'],
    'Nothing unusual recorded': ['Nessuna particolarità registrata', 'Rien de particulier signalé', 'Nada inusual registrado', 'Nichts Auffälliges verzeichnet'],
    'Your route runs so close to another way that it may not enter this tunnel. Check the map.': [
      'Il tuo percorso è così vicino a un’altra strada che potrebbe non entrare in questa galleria. Controlla la mappa.',
      'Votre itinéraire passe si près d’une autre voie qu’il n’entre peut-être pas dans ce tunnel. Vérifiez la carte.',
      'Tu ruta pasa tan cerca de otra vía que puede que no entre en este túnel. Comprueba el mapa.',
      'Deine Route verläuft so nah an einem anderen Weg, dass sie vielleicht nicht durch diesen Tunnel führt. Prüfe die Karte.'],
    'Road {refs}': ['Strada {refs}', 'Route {refs}', 'Carretera {refs}', 'Straße {refs}'],
    'Not recorded in the map data: {list}': ['Non indicato nei dati della mappa: {list}', 'Non renseigné dans les données cartographiques : {list}', 'No consta en los datos del mapa: {list}', 'In den Kartendaten nicht verzeichnet: {list}'],
    'Another way runs alongside and may avoid the tunnel:': ['Un’altra via corre accanto e potrebbe evitare la galleria:', 'Une autre voie longe le tunnel et permet peut-être de l’éviter :', 'Otra vía discurre al lado y podría evitar el túnel:', 'Ein anderer Weg verläuft daneben und umgeht vielleicht den Tunnel:'],
    'Street View at the entrance': ['Street View all’ingresso', 'Street View à l’entrée', 'Street View en la entrada', 'Street View an der Einfahrt'],
    'Map data': ['Dati mappa', 'Données de la carte', 'Datos del mapa', 'Kartendaten'],
    'Elevation from {min} to {max} metres. The tunnels are listed in the panel.': ['Altitudine da {min} a {max} metri. Le gallerie sono elencate nel pannello.', 'Altitude de {min} à {max} mètres. Les tunnels sont listés dans le panneau.', 'Altitud de {min} a {max} metros. Los túneles aparecen en el panel.', 'Höhe von {min} bis {max} Meter. Die Tunnel sind im Bereich nebenan aufgeführt.'],
    '{e} m at {km}': ['{e} m al {km}', '{e} m au {km}', '{e} m en el {km}', '{e} m bei {km}'],
    'Unnamed tunnel': ['Galleria senza nome', 'Tunnel sans nom', 'Túnel sin nombre', 'Unbenannter Tunnel'],

    // reasons, from core.js
    'Bicycles are banned here (bicycle=no)': ['Vietata alle bici (bicycle=no)', 'Interdit aux vélos (bicycle=no)', 'Prohibido para bicicletas (bicycle=no)', 'Für Fahrräder verboten (bicycle=no)'],
    'Cyclists must use the separate path, not this road': ['I ciclisti devono usare il percorso separato, non questa strada', 'Les cyclistes doivent emprunter la voie séparée, pas cette route', 'Los ciclistas deben usar la vía separada, no esta carretera', 'Radfahrende müssen den separaten Weg benutzen, nicht diese Straße'],
    'This is a motorway': ['È un’autostrada', 'C’est une autoroute', 'Es una autopista', 'Das ist eine Autobahn'],
    'Motor-vehicles-only road': ['Strada riservata ai veicoli a motore', 'Route réservée aux véhicules à moteur', 'Vía reservada a vehículos de motor', 'Nur für Kraftfahrzeuge'],
    'Closed to all vehicles, bicycles included': ['Chiusa a tutti i veicoli, bici comprese', 'Fermé à tous les véhicules, vélos compris', 'Cerrado a todos los vehículos, bicicletas incluidas', 'Für alle Fahrzeuge gesperrt, auch für Fahrräder'],
    'No public access (access={v})': ['Accesso al pubblico vietato (access={v})', 'Accès interdit au public (access={v})', 'Sin acceso público (access={v})', 'Kein öffentlicher Zugang (access={v})'],
    'Longer than your {m} m limit': ['Più lunga del tuo limite di {m} m', 'Dépasse votre limite de {m} m', 'Supera tu límite de {m} m', 'Länger als dein Limit von {m} m'],
    'Unlit': ['Non illuminata', 'Non éclairé', 'Sin iluminación', 'Unbeleuchtet'],
    'lighting': ['illuminazione', 'éclairage', 'iluminación', 'Beleuchtung'],
    'speed limit': ['limite di velocità', 'limitation de vitesse', 'límite de velocidad', 'Tempolimit'],
    'Cyclists must dismount': ['Bici da condurre a mano', 'Cyclistes : pied à terre', 'Los ciclistas deben desmontar', 'Radfahrende müssen absteigen'],
    'No motor traffic': ['Senza traffico motorizzato', 'Sans circulation motorisée', 'Sin tráfico motorizado', 'Kein Kraftverkehr'],
    'Trunk road: fast, heavy traffic': ['Strada a grande scorrimento: traffico veloce e intenso', 'Grand axe routier : trafic rapide et dense', 'Vía principal de alta capacidad: tráfico rápido e intenso', 'Fernstraße: schneller, dichter Verkehr'],
    'Main road (primary)': ['Strada principale', 'Route principale', 'Carretera principal', 'Hauptstraße'],
    'Secondary road': ['Strada secondaria', 'Route secondaire', 'Carretera secundaria', 'Nebenstraße'],
    'Speed limit {v} km/h': ['Limite di velocità {v} km/h', 'Vitesse limitée à {v} km/h', 'Límite de velocidad {v} km/h', 'Tempolimit {v} km/h'],
    'Bike lane on one side only': ['Corsia ciclabile su un solo lato', 'Bande cyclable d’un seul côté', 'Carril bici solo en un lado', 'Radstreifen nur auf einer Seite'],
    'Has a bike lane': ['Con corsia ciclabile', 'Avec bande cyclable', 'Con carril bici', 'Mit Radstreifen'],
    'Has a separated bike track': ['Con pista ciclabile separata', 'Avec piste cyclable séparée', 'Con carril bici separado', 'Mit getrenntem Radweg'],
    'Open-sided gallery or cover, so probably some daylight': ['Galleria aperta di lato o copertura: probabile un po’ di luce naturale', 'Galerie ouverte sur le côté ou couverture : sans doute un peu de lumière du jour', 'Galería abierta por un lado o cubierta: probablemente entra algo de luz natural', 'Seitlich offene Galerie oder Überdachung, daher wohl etwas Tageslicht'],

    // kinds of way, for alternatives without a name
    'cycleway': ['pista ciclabile', 'piste cyclable', 'vía ciclista', 'Radweg'],
    'footway': ['percorso pedonale', 'chemin piéton', 'vía peatonal', 'Fußweg'],
    'pedestrian': ['area pedonale', 'zone piétonne', 'zona peatonal', 'Fußgängerzone'],
    'path': ['sentiero', 'sentier', 'sendero', 'Pfad'],
    'track': ['strada sterrata', 'chemin rural', 'camino rural', 'Feld- oder Waldweg'],
    'bridleway': ['ippovia', 'allée cavalière', 'camino para caballos', 'Reitweg'],
    'service': ['strada di servizio', 'voie de service', 'vía de servicio', 'Zufahrtsweg'],
    'residential': ['strada residenziale', 'rue résidentielle', 'calle residencial', 'Wohnstraße'],
    'living street': ['zona residenziale', 'zone de rencontre', 'calle residencial compartida', 'verkehrsberuhigter Bereich'],
    'unclassified': ['strada minore', 'petite route', 'carretera menor', 'kleine Straße'],
    'tertiary': ['strada locale', 'route locale', 'carretera local', 'Ortsverbindungsstraße'],
    'secondary': ['strada secondaria', 'route secondaire', 'carretera secundaria', 'Nebenstraße'],
    'primary': ['strada principale', 'route principale', 'carretera principal', 'Hauptstraße']
  };

  // msg: a key, or [key, values] as core.js returns when a message holds a number.
  function translate(lang, msg, values) {
    if (Array.isArray(msg)) [msg, values] = msg;
    const i = ORDER.indexOf(lang), row = Object.hasOwn(ROWS, msg) && ROWS[msg];
    const text = i >= 0 && row ? row[i] : Object.hasOwn(EN, msg) ? EN[msg] : msg;
    return text.replace(/\{(\w+)\}/g, (m, k) => (values && k in values ? values[k] : m));
  }
  // The first language we have among those the browser prefers.
  const choose = wanted => wanted.map(l => String(l).slice(0, 2).toLowerCase()).find(l => Object.hasOwn(LANGS, l)) || 'en';
  return { LANGS, ORDER, ROWS, translate, choose };
});
