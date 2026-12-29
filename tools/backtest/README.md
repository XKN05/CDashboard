# Backtest du score ARCA

Rejoue le vrai code du dashboard (`Test.html`) à des dates passées, avec des réponses d'API reconstituées « telles qu'à la date » (horloge du navigateur figée, historiques tronqués).

1. `node record.js ../../Test.html` (Node Playwright; `record.py` is the older Python version) : enregistre les URLs appelées par la page ARCA (`urls.json`).
2. `python3 download.py` : met en cache les historiques DefiLlama et CoinGecko (CoinGecko gratuit = 365 jours max ; relancer si des 429 restent).
3. `node replay.js ../../Test.html 2026-01-01,2026-02-01,...` (`replay.py` = older Python version) : score et signal par token et par date (`scores.json`).
4. `python3 analyze.py` : performance à 30 / 90 j par signal et par tranche de score.

Limites : tables manuelles (inflation, value accrual, risk flags) = valeurs d'aujourd'hui (biais d'anticipation) ; univers = tokens actuels (biais de survie) ; Binance non utilisé (prix CoinGecko).
