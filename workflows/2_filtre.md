# Nœud "Filter" (conditions en AND)
1. `{{ $json.isoDate }}`  —  Date & Time : is after  —  `{{ $now.minus({ hours: 24 }) }}`
2. `{{ $json.link }}`  —  String : does not match regex  —
   `pop-culture|bons-plans|publicite|vroom|survoltes|humanoid|guide-dachat|cinema|series`
