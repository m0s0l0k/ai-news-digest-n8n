# Nœud "Filter" (conditions combinées en AND)

| # | Valeur testée | Opérateur | Valeur de référence | Rôle |
|---|---|---|---|---|
| 1 | `{{ $json.isoDate }}` | Date & Time : is after | `{{ $now.minus({ hours: 24 }) }}` | Articles des dernières 24 h |
| 2 | `{{ $json.link }}` | String : does not match regex | `pop-culture\|bons-plans\|publicite\|vroom\|survoltes\|humanoid\|guide-dachat\|guide-achat\|cinema\|series` | Exclut les rubriques hors sujet |
| 3 | `{{ $json.title }}` | String : does not match regex | `[Ss]ponso\|SPONSO\|[Pp]artenariat\|[Pp]ublicit\|[Bb]on plan\|[Pp]romo` | Exclut les contenus sponsorisés et promotionnels |
