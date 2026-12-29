# Bagou

Appli pour apprendre 13 langues depuis le français, pensée pour l'iPhone : anglais, espagnol, italien, allemand, portugais, néerlandais, suédois, norvégien, danois, polonais, russe, turc et indonésien.

Elle s'ouvre dans Safari, s'installe sur l'écran d'accueil et fonctionne hors ligne. Il n'y a ni compte, ni serveur, ni abonnement : la progression reste sur le téléphone.

## Installer sur l'iPhone

1. Ouvre le lien de l'appli dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil** (ou **Plus**, si l'option n'apparaît pas).
3. Laisse **Ouvrir comme app web** activé, puis touche **Ajouter**.
4. Ouvre Bagou depuis son icône et entre le code reçu avec le lien.

Utilise ensuite toujours l'icône : la progression faite dans Safari et celle de l'appli installée sont séparées.

## Ce que contient l'appli

| Partie | Contenu |
|---|---|
| Apprendre | 50 leçons par langue, des thèmes A1 aux thèmes B1 (environ 400 mots et phrases, un socle et non un niveau B1 complet), avec test de niveau |
| Vocabulaire par thème | Plus de 3 000 mots différents en **anglais, espagnol, allemand et portugais** : 145 séries d'une vingtaine de mots dans 26 thèmes, avec deux phrases d'exemple par série. Les neuf autres langues restent à environ 400 mots et phrases |
| Réviser | Révisions espacées sur 6 niveaux : cartes, écoute, oral, écriture ; vocabulaire personnel ; dictionnaire |
| Parler | Conversations à réponses libres, dialogues à rejouer, prononciation corrigée mot par mot |
| Explorer | Histoires, émissions audio, leçons sans les mains, jeux, grammaire, verbes, culture |
| Moi | Objectif de la semaine, série et jokers, statistiques, badges, attestations, réglages |

## À savoir

- **Le code d'accès** écarte les curieux. Ce n'est pas une protection forte : le site et ce dépôt sont publics. L'appli ne contient aucune donnée personnelle.
- **Les voix** sont celles du téléphone.
- **La reconnaissance vocale** peut rester muette dans l'appli installée sur certaines versions d'iOS ([défaut connu de WebKit](https://bugs.webkit.org/show_bug.cgi?id=321436)). Bagou passe alors à « enregistre-toi et compare ».
- **Les traductions** ont été rédigées avec une intelligence artificielle et n'ont pas été relues par des locuteurs natifs. Le bouton « Signaler une erreur » note les phrases douteuses.
- **Les conversations** suivent des scénarios écrits à l'avance ; ce n'est pas une intelligence artificielle.

## Modifier l'appli

Les cours sont de simples fichiers texte dans `src/langues/`. Le vocabulaire par thème est dans `src/mots/`, une ligne par mot : `français|image|anglais|espagnol|allemand|portugais`, avec ` ~ ` entre deux réponses acceptées. Ajoute les nouveaux mots à la fin d'une série : la progression des téléphones dépend de leur position.

Après une modification :

```bash
python3 outils/construire.py          # assemble index.html, sw.js et rappels/
npm i playwright                       # une seule fois, pour les tests
BAGOU_CODE=**** node tests/bout-en-bout.js
node tests/contenu.js
```

`index.html`, `sw.js`, `manifest.webmanifest` et `rappels/` sont produits par `outils/construire.py` : ne les modifie pas à la main.

La police Bitter (`src/police/`) est distribuée sous licence SIL Open Font.
