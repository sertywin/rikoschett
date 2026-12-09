# Fremde Bibliotheken

| Datei | Was | Version | Lizenz |
|---|---|---|---|
| `peerjs.min.js` | [PeerJS](https://peerjs.com), Online-Verbindung per WebRTC | 1.5.4, unverändert aus dem npm-Paket | MIT, siehe [peerjs-LICENSE.txt](peerjs-LICENSE.txt) |

Die Datei liegt hier selbst, damit beim Laden keine Anfrage an ein CDN geht. Prüfsumme (SHA-384, wie vorher im `integrity`-Attribut): `nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR`.
Für die Verbindung selbst fragen die Browser weiter den öffentlichen PeerJS-Server (0.peerjs.com), der die beiden Seiten zusammenbringt; die Spieldaten gehen danach direkt zwischen den Browsern.
