# CDashboard

Dashboard crypto en **un seul fichier `index.html`** (HTML/JS), déployé sur GitHub Pages.
Pages : Home, ARCA Fundamentals, Artemis Factor Model, Ichimoku Technical, Strategy Builder, DeFi Ecosystem.
**Tout ce qui est affiché sur le dashboard est en anglais** (textes, libellés, messages d'erreur). Les échanges avec Tim restent en français.
**Circuit de mise en ligne** : toute modification part d'abord dans `Test.html` (servi sur https://xkn05.github.io/CDashboard/Test.html). Tim vérifie sur le vrai réseau ; seulement après sa confirmation explicite de la version test, Claude copie `Test.html` tel quel dans `index.html` et pousse **directement sur `main`** (autorisé par Tim le 24 oct. 2026, uniquement dans ce cas). `index.html` n'est jamais modifié autrement.

## Façon de travailler
- Français, ton informel et concis.
- Un changement à la fois, validé par Tim, testé entre chaque. Pas de refonte non demandée.
- Réponses complètes (implémentation entière d'un coup) plutôt que mini-étapes.
- Données : signaler les chiffres douteux plutôt que les accepter.
- Échec propre (log + continuer), pas de boucles de retry. Fetch parallèles avec `Promise.allSettled()`.
- Bumper `DASH_BUILD` à chaque patch : affiché en bas de la page d'accueil pour vérifier quel fichier est chargé.

## Les trois reviewers
Claude joue trois rôles. Les deux premiers passent sur **chaque patch** (appliqué à `Test.html`), avant le push. Le rapport est séparé en « Technique » et « Méthode & données ».

### 1. Reviewer technique (chaque patch)
Cherche activement les bugs dans son propre patch.
1. Relire le diff (`git diff`) : régressions, cas limites, courses entre requêtes, ids DOM inexistants, effets sur les autres pages.
2. Syntaxe JS : extraire les `<script>` inline et lancer `node --check`.
3. Test navigateur headless (Playwright, réseau simulé, Chromium dans `/opt/pw-browsers/chromium`) quand le changement touche aux fetch, à la sélection de token ou à l'affichage. Zéro `pageerror`.
4. `DASH_BUILD` bumpé.
5. Rapport honnête : ce qui est vérifié, ce qui ne l'est pas (tout ce qui dépend du vrai réseau Binance/Hyperliquid), risques restants.
6. Patch appliqué à `Test.html` ; push sur la branche de travail uniquement ; fusion dans `main` par une PR validée par Tim. Promotion vers `index.html` = copie à l'identique de `Test.html` validé par Tim, poussée directement sur `main`.

### 2. Reviewer méthode & données (chaque patch qui touche à un calcul, une source ou un affichage de chiffres ; sauté pour le purement visuel)
- Calculs : Ichimoku, RSI, MACD, score ARCA… conformes à la définition standard, ou écart voulu et documenté.
- Données : source, fraîcheur, doublons, valeurs aberrantes, chiffres douteux à signaler.
- Méthode : biais de survie, taille d'échantillon, sur-ajustement, comparabilité entre tokens.
- Ne valide pas une stratégie comme rentable (seul un backtest / le bilan de janvier 2027 le dira), pas de conseil d'investissement.

### 3. Penseur (session dédiée, toutes les 2 semaines)
Propose, ne modifie rien. Produit une note de 3 à 5 propositions classées par intérêt / effort ; Tim choisit, on implémente une par une avec les reviewers 1 et 2.
- Vision globale du dashboard, refontes, nouvelles pages utiles.
- Scan de nouveaux tokens éligibles au score ARCA.
- Vérifier par un agent dédié les tables manuelles `ARCA_UNLOCKS` (calendriers), `ARCA_SUPPLY_YIELD` (inflation / real yield) et `ARCA_TOKEN_DESIGN` (design pour la matrice Dorman ; relire les nouveaux billets d'Arca), puis mettre à jour `ARCA_UNLOCKS_ASOF`.
- Relancer le backtest (`tools/backtest/`) et comparer à la note précédente (`docs/backtest/`).
- Veille : nouveautés ARCA sur https://www.ar.ca/blog, publications DeFi (blogs, docs, gouvernance). Posts X : pas d'accès direct sans API.
- Le scoring du dashboard peut évoluer ; tout changement de score est décidé par Tim, un par un.

**Rappel** : au début de chaque conversation, si la dernière session penseur ci-dessous date de plus de 14 jours (ou n'a jamais eu lieu), le rappeler à Tim. Mettre la date à jour après chaque session penseur.

Dernière session penseur : 2026-12-29 (note : `docs/penseur/2026-12-29.md`)

## Règles métier
- Ichimoku de référence : Tenkan 20, Kijun 60, SpanB 120, Displacement 30.
- **Le projet, c'est le dashboard (`index.html`)** : tous les scores y sont calculés en live dans le navigateur et peuvent évoluer.
- `arca_snapshot.py` (pipeline Python local de Tim, Task Scheduler, hors repo) enregistre des snapshots des scores pour analyse ultérieure (bot éventuel). Il réplique la logique du dashboard, mais n'est resynchronisé que **tous les 3 à 6 mois**, volontairement, pour garder des datasets cohérents et mesurer si les changements de scoring ont été utiles.
- Le test v1 / v2 (colonne « v2 test ») et le bilan de janvier 2027 concernent les **snapshots**, pas le dashboard. Ne pas y toucher sans demande de Tim.

## Sources de données
Binance spot + futures, Hyperliquid (HYPE via `candleSnapshot`, repli Binance), DefiLlama, CoinGecko, alternative.me, mempool.space, allorigins.win (proxy CORS, en premier).
Binance est injoignable depuis la sandbox Claude Code (451) : le test Binance sur le vrai réseau se fait côté Tim.

## À faire / points ouverts
- `arca_snapshot.py` : synchro à faire (bloquée : le dossier « Claude Access » du PC de Tim est listé mais pas servi aux sessions cloud). Changements à reporter depuis le 24 oct. 2026 : lot B, P1/P2, S1/S2, nouveaux tokens LIT / DRV / PONS / SKY (VVV retiré), revenu TRX en live, table `ARCA_SUPPLY_YIELD` (inflation / real yield chiffrés, score), pénalité de liquidité sur le volume du token, critère « 30d Unlocks » éteint. **Décidé (Tim, 16 nov.)** : les snapshots lisent HYPE sur Hyperliquid, comme le dashboard.
- À confirmer par Tim : JUP et ASTER classés « discretionary » dans `ARCA_VALUE_ACCRUAL` (mécanisme suspendu / modifié par l'équipe en 2026). Utilisé par le score (pas par la matrice Dorman).
- Identifiants DefiLlama / CoinGecko de LIT, DRV, PONS à surveiller.
- DefiLlama `/emission` est payant (402) : appels retirés, critère « 30d Unlocks » du score éteint (décision de Tim, 30 oct.). Les calendriers d'unlocks sont saisis à la main.
- Sandbox : Binance répond 451 (blocage géographique) ; CoinGecko, DefiLlama, Hyperliquid, Tokenomist et ar.ca sont accessibles.
- `HL_INTERVAL_MS` ne couvre que 1h, 4h, 1d, 1w (autre intervalle → repli Binance).
- Backtest (`docs/backtest/2026-11-02.md`, relancé le 29 déc. : `docs/backtest/2026-12-29.md`) : le score ne prédit pas le prix (IC ≈ +0,05 à 30 j, ≈ 0 à 90 j). À présenter comme lecture fondamentale, pas comme signal de timing. Scripts en Node (`tools/backtest/replay.js`).
- Pistes hors bug : bot de trading Hyperliquid (seulement si le scoring ARCA + Ichimoku est prouvé), tracker de positions DeFi. Pas pour le moment (Tim, 16 nov.).

## Historique des mises en ligne (`index.html`)
- 27 oct. 2026 (build `2026-10-27-a`) : nouveaux tokens LIT / DRV / PONS (VVV retiré, TAO non ajouté), données manuelles Oct 2026, TRX sur revenu DefiLlama live, vue « Price vs Fundamentals », P/E live uniquement (« >100× (n/m) », grille unique <10/18/30/50×), « Value accrual » (table `ARCA_VALUE_ACCRUAL`), tri ARCA par défaut BUY → NEUTRAL → AVOID (score décroissant dans chaque groupe).
- 29 oct. 2026 (build `2026-10-28-a`) : S1 piliers 45 / 40 / 15 (au lieu de 60 / 30 / 10) et S2 points de revenu dès $10K/jour (~3,65 M$/an, pente 22) au lieu de $50K/jour. But : le score ne doit plus récompenser surtout la taille du revenu.
- 29 oct. 2026 (build `2026-10-29-a`) : bloc Data health (accueil), retry unique sur 429 Binance, SKY ajouté (22 tokens).
- 2 nov. 2026 (build `2026-10-30-b`) : Model Assumptions (chiffres courts, rangs, Net yield, « + »), table `ARCA_SUPPLY_YIELD` vérifiée utilisée par le score (corrige TRX lu à 1 202 620 % d'inflation), graphique des unlocks (`ARCA_UNLOCKS`), pénalité de liquidité sur le volume du token.
- 3 nov. 2026 (build `2026-11-03-a`) : matrice Dorman alignée sur la matrice publiée par Arca (avr. 2026, mise à jour d'août) : succès = fees ≥ 5 M$/an, design = table sourcée `ARCA_TOKEN_DESIGN` (UNI et LIT selon août, TRX en Q1, MET forcé en Q4, ENA « pending »). Affichage seulement.
- 29 déc. 2026 (build `2026-12-04-a`, regroupe 2026-11-16-a, 2026-12-01-a et 2026-12-04-a) : tables revérifiées, signal « BUY · Cheap vs fundamentals » + avertissement (backtest), fraîcheur « checked » des tables manuelles, frise des unlocks sur 6 mois, feed multi-TF (bougies, ATR %, Fibonacci zigzag, conviction), matrice Dorman « actif maintenant » + « weak capture » (13 tokens en Q1), supply AERO forcée, vraies dates de fin des vestings, panneau Market regime, bêta vs BTC, vue « Price vs Fundamentals » supprimée.
- 31 déc. 2026 (build `2026-12-29-b`) : tables revérifiées au 29 déc. (real yields statiques, AERO forcé à ~0,7 Md, unlocks LIT / KNTQ, identifiant CoinGecko SYRUP, supplies statiques rafraîchies), thèses et moats réécrits (21 tokens), conviction haussière (`bull`) dans le feed multi-TF.
- 1er janv. 2027 (build `2026-12-31-a`) : page ARCA réorganisée (Model Portfolio → Revenue Comparison → Upcoming Unlocks dépliable → matrice Dorman), panneau Market regime supprimé, historique journalier par protocole au clic dans Revenue Comparison (moyennes 7 j / 30 j / 90 j / 1 an + courbe 365 j), guide « How to read » dans une bulle « ? ».
