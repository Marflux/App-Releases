# Apps von Marflux

Fertige Android-Apps zum Installieren.

<!-- liste -->
| App | Was sie macht | Version | Laden |
|---|---|---|---|
| **App Share** | Installierte Apps teilen, sichern und wiederherstellen | [1.0.1](https://github.com/Marflux/App-Releases/releases/tag/appshare-v1.0.1) | [APK (1 MB)](https://github.com/Marflux/App-Releases/releases/download/appshare-v1.0.1/AppShare-1.0.1.apk) |
| **BG Studio** | Hintergrund entfernen und Fotos bearbeiten | [2.6.1](https://github.com/Marflux/App-Releases/releases/tag/remove-bg-v2.6.1) | [APK (73 MB)](https://github.com/Marflux/App-Releases/releases/download/remove-bg-v2.6.1/BGStudio-2.6.1.apk) |
| **Kiki TV** | Fernsehen auf Handy und Android TV | [1.7.3](https://github.com/Marflux/App-Releases/releases/tag/kiki-tv-v1.7.3) | [APK (16 MB)](https://github.com/Marflux/App-Releases/releases/download/kiki-tv-v1.7.3/KikiTV-1.7.3.apk) |
| **Konverto** | Dateien umwandeln, komprimieren und bearbeiten | [1.6.0](https://github.com/Marflux/App-Releases/releases/tag/konverto-v1.6.0) | [APK (111 MB)](https://github.com/Marflux/App-Releases/releases/download/konverto-v1.6.0/Konverto-1.6.0.apk) |
| **Loadify** | Videos, Bilder und Musik aus Social Media laden | [1.1.0](https://github.com/Marflux/App-Releases/releases/tag/loadify-v1.1.0) | [APK (104 MB)](https://github.com/Marflux/App-Releases/releases/download/loadify-v1.1.0/Loadify-1.1.0.apk) |
| **Lyra** | Live-Lyrics für Handy und Android Auto | [1.24.0](https://github.com/Marflux/App-Releases/releases/tag/lyra-v1.24.0) | [APK (1 MB)](https://github.com/Marflux/App-Releases/releases/download/lyra-v1.24.0/Lyra-1.24.0.apk) |
| **Mock GPS** | Standort simulieren, GPS prüfen und Kompass kalibrieren | [1.2.1](https://github.com/Marflux/App-Releases/releases/tag/mockgps-v1.2.1) | [APK (4 MB)](https://github.com/Marflux/App-Releases/releases/download/mockgps-v1.2.1/MockGPS-1.2.1.apk) |
| **Omni Keyboard** | Handy als Tastatur und Maus für den PC | [2.4.0](https://github.com/Marflux/App-Releases/releases/tag/omni-keyboard-v2.4.0) | [APK (12 MB)](https://github.com/Marflux/App-Releases/releases/download/omni-keyboard-v2.4.0/OmniKeyboard-2.4.0.apk) |
| **Omni Keyboard** | Handy als Tastatur und Maus für den PC (ab 2.5, ersetzt die alte App) | [2.5.0](https://github.com/Marflux/App-Releases/releases/tag/omni-v2.5.0) | [APK (12 MB)](https://github.com/Marflux/App-Releases/releases/download/omni-v2.5.0/OmniKeyboard-2.5.0.apk) |
| **Polykey** | Tastatur mit 98 Sprachen, Zwischenablage und Übersetzer | [1.15](https://github.com/Marflux/App-Releases/releases/tag/polykey-v1.15) | [APK (56 MB)](https://github.com/Marflux/App-Releases/releases/download/polykey-v1.15/Polykey-1.15.apk) |
| **ReTag** | Musik-Tags und Cover bearbeiten | [1.6](https://github.com/Marflux/App-Releases/releases/tag/retag-v1.6) | [APK (2 MB)](https://github.com/Marflux/App-Releases/releases/download/retag-v1.6/ReTag-1.6.apk) |
| **Sticker Maker** | Sticker für WhatsApp machen | [1.3](https://github.com/Marflux/App-Releases/releases/tag/wa-stickermaker-v1.3) | [APK (37 MB)](https://github.com/Marflux/App-Releases/releases/download/wa-stickermaker-v1.3/StickerMaker-1.3.apk) |
| **TikTok Plus** | Zusatzfunktionen für TikTok | [5.12](https://github.com/Marflux/App-Releases/releases/tag/tiktok-plus-v5.12) | [APK (1 MB)](https://github.com/Marflux/App-Releases/releases/download/tiktok-plus-v5.12/TikTokPlus-5.12.apk) |
| **Virtual Phone** | Virtuelle Android-Handys auf dem Handy | [1.6](https://github.com/Marflux/App-Releases/releases/tag/virtual-phone-v1.6) | [APK (43 MB)](https://github.com/Marflux/App-Releases/releases/download/virtual-phone-v1.6/VirtualPhone-1.6.apk) |
| **Zwilly** | Apps doppelt nutzen | [1.13](https://github.com/Marflux/App-Releases/releases/tag/zwilly-v1.13) | [APK (6 MB)](https://github.com/Marflux/App-Releases/releases/download/zwilly-v1.13/Zwilly-1.13.apk) |
<!-- ende -->

**Installieren:** APK laden, öffnen und „Installation aus dieser Quelle“ erlauben. Neue Versionen meldet jede App danach selbst.

Alle Versionen stehen unter [Releases](https://github.com/Marflux/App-Releases/releases).

<details>
<summary>So ist das Repo aufgebaut</summary>

- Jede App hat einen Ordner. `app.conf` nennt Paketname und Schlüssel-Fingerabdruck, `update.json` die neueste Version. Nur diese eine Datei fragt die App ab.
- `tools/release.sh` im Repo der App lädt eine neue Version als Branch `neu/<app>` hoch, mit der APK in `<app>/neu/` (in Stücken, weil Git keine Dateien über 100 MB nimmt).
- Der Workflow prüft Paketname, Version, Schlüssel und Prüfsumme (`.github/pruefen.sh`), legt das Release an, trägt es in `update.json` ein und löscht den Branch.
- Hier liegen nur fertige Apps, kein Quellcode.

</details>
