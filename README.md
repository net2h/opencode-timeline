# OpenCode Timeline

Panneau **Timeline** pour **OpenCode Desktop V2** : affiche, pour chaque action du modèle IA (Shell/Bash, lecture, édition, écriture, recherche, autres outils), **l'heure de début, l'heure de fin et la durée**, dans l'ordre du fil de conversation.

- Horaires en **heure locale française** `HH:mm:ss` (millisecondes en option).
- Distingue **en cours**, **terminé**, **échoué**, **annulé**, **état inconnu**.
- Rafraîchissement automatique, relecture de l'historique au montage, changement de session sans mélange.
- Filtres par type d'action et par statut.
- **Copier CSV / JSON** et **Exporter CSV / JSON**.
- UI discrète, thème clair/sombre via les variables `--v2-*`.
- **Aucun horodatage inventé** : quand la transcription n'en a pas, l'interface affiche « Heure inconnue ».

Le panneau est un **panneau latéral natif** (`Panel`, `region: "side"`), synchronisé avec la session affichée. Une commande `timeline.open` (`⌘⇧Y` / `Ctrl+Shift+Y`) et une entrée dans le menu `+` du panneau latéral permettent de l'ouvrir.

## Prérequis

| Élément | Valeur observée |
|---|---|
| OpenCode Desktop | **2.2.0** (`opencode v2.2.0`) |
| Paquet GUI | `@opencode/plugin@2.2.0` |
| Node | `v24.22.1` |
| OS de la machine de test | **macOS** |

L'API GUI utilisée est celle publiée par `@opencode/plugin/gui` 2.2.0. Aucune manipulation du DOM, aucun monkey-patch, aucune modification des fichiers internes d'OpenCode.

## Installation

Le plugin est enregistré dans `opencode.json` :

```jsonc
"plugins": [
  "/Users/nicolasnico/AI-Local/model-switch",
  "/Users/nicolasnico/AI-Local/opencode-timeline"
]
```

Sauvegarde : `opencode.json.bak-timeline`. `cli.json` **n'a pas été modifié**.

### Ouvrir le panneau

1. Ouvrir une session dans OpenCode Desktop.
2. `⌘⇧Y` / `Ctrl+Shift+Y`, ou la palette → **« Ouvrir le panneau Timeline »**, ou le menu **+** du panneau latéral → **Timeline**.

### Désinstallation

1. Retirer la ligne du plugin dans `opencode.json`.
2. Redémarrer OpenCode Desktop.
3. Supprimer le dossier du plugin si souhaité.

## Développement

```sh
npm test            # tests unitaires + intégration + fumée du bundle
npm run test:smoke  # fumée du bundle compilé
npm run typecheck   # tsc --noEmit
npm run build       # vite build → dist/gui-experimental.cjs
```

## Architecture

```
src/server.ts                 partie serveur (id `opencode-timeline`)
src/gui.tsx                   Plugin.define : i18n, préférences, Panel/Command/MenuItem/Style
src/gui/panel.tsx             contribution Panel (`main`, region `side`)
src/gui/session.ts            lecture SDK + abonnements aux événements
src/gui/store.ts              préférences et stockage mémoire
src/gui/timeline-panel.tsx    UI SolidJS : filtres, copie, export
src/gui/theme.ts              CSS via le registre Style
src/timeline/normalize.ts     messages SDK → événements
src/timeline/filter.ts        filtres purs
src/timeline/format.ts        horaires et durées
src/timeline/export.ts        CSV / JSON
```

### Source des données

Lecture de `server.data.session.message.list(sessionID)` :

- **outils assistant** : `time.created`, `time.ran`, `time.completed`, `state.status` ;
- **messages Shell** : `time.created`, `time.completed`, `status`, `exit` ;
- **compactages** : `time.created`.

Abonnements à `session.tool.*`, `session.shell.*`, `session.compaction.ended`, `session.execution.*`, `session.message.updated`, avec coalescence de 150 ms et nettoyage à la fermeture.

## Rapport de test (résultats réels)

### Tests automatisés — **37 / 37 réussis**

| Fichier | Cas | Résultat |
|---|---|---|
| `tests/normalize.test.mjs` | 9 | ✅ |
| `tests/format.test.mjs` | 8 | ✅ |
| `tests/filter.test.mjs` | 6 | ✅ |
| `tests/export.test.mjs` | 6 | ✅ |
| `tests/bundle.test.mjs` | 2 | ✅ |
| `tests/real-session.test.mjs` | 6 | ✅ |

Couverture : Shell terminé (début/fin/durée), action en cours sans fin, action échouée avec erreur, tour interrompu → annulé, horodatage absent jamais fabriqué, messages Shell `exited`/code 1/`killed`, identifiants uniques et tri stable, `mergeEvents` sans duplication, heure locale `HH:mm:ss` + ms + « Heure inconnue », filtres combinés, CSV (BOM UTF-8, en-tête, échappement, ISO 8601), JSON (métadonnées, epoch ms, ISO, durée, null), nom de fichier sûr et daté, bundle CJS exportant `Plugin.define`, `setup` enregistrant 4 contributions.

### Données réelles — sessions locales

Lecture **en lecture seule** de `/Users/nicolasnico/.local/share/opencode/opencode.db`.

| Session | Messages | Événements | Statuts | Types |
|---|---|---|---|---|
| `ses_e95d6e635ffevPlzqpbrxnkUL4` | 1 302 | 2 537 | 1 582 terminés, **955 échoués** | shell 175, read 97, write 913, edit 34, tool 16, compaction 3 |
| `ses_e88113bf7ffe5SF3FwR9jmOS62` | 431 | 835 | 790 terminés, 45 échoués | search 48, read 138, edit 98, shell 88, write 17, tool 15 |
| `ses_e7d93298dffdQydlP3r6RxAy08` | 229 | 516 | 514 terminés, **2 en cours** | shell 198, read 39, edit 17, write 28, search 3, tool 2 |

Vérifié : identifiants uniques, tri croissant, `end >= start`, durées calculables, `mergeEvents` sans doublon.

### Compilation

- `tsc --noEmit` → **OK**.
- `vite build` → `dist/gui-experimental.cjs` **20,75 kB** (gzip 7,07 kB), un seul fichier CommonJS.
- Externes : `effect`, `@opencode/plugin/gui`, `solid-js`, `solid-js/web`.

### Chargement dans OpenCode

Journal `/Users/nicolasnico/.local/share/opencode/log/opencode.log` : la partie serveur est chargée, **12 fois** au fil des redémarrages, **sans erreur**. `model-switch` reste chargé. JSON de configuration valide.

## Limites réelles

1. **Horodatage à côté de chaque action dans la conversation principale (Priorité 1)** : non disponible via une API publique 2.2.0. Les parties d'outil sont lisibles par le SDK, mais aucun point d'extension public n'injecte dans la ligne de conversation sans DOM. La Priorité 2 (panneau latéral natif) est implémentée.
2. **Environnement** : testé sur **macOS**, alors que l'exigence mentionnait Windows. Le code n'utilise que des API Web standard (`Date`, `Intl`, `navigator`) ; il est compatible Windows, mais l'exécution observée est macOS.
3. **« Annulé »** : déduit d'un tour interrompu (erreur contenant `abort`/`cancel`/`interrupt`). Les données réelles observées ne contenaient pas d'annulation ; le cas est couvert par les tests.
4. **Millisecondes** : disponibles et optionnelles.

## Confidentialité

Aucune télémétrie, aucune transmission externe. Les préférences sont stockées par le `Store` global d'OpenCode. Les exports sont écrits localement.
