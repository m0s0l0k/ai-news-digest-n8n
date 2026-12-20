# Prompt du nœud "Doublons" (Basic LLM Chain, un seul appel)
Réglages : Ollama Chat Model gemma4:12b, Sampling Temperature 0, Keep Alive 10m
Settings du nœud : On Error = Continue (en cas d'échec, la note est produite sans fusion)

Principe : l'IA désigne seulement les groupes de numéros ; elle ne réécrit aucun contenu.
La fusion est réalisée par le code (nœud Assembler), qui valide chaque numéro.

---

Voici une liste numérotée d'articles de veille.
Identifie les groupes d'articles qui traitent du MÊME événement ou de la MÊME annonce (pas seulement du même sujet général).

Réponds UNIQUEMENT avec une ligne par groupe, contenant les numéros séparés par des virgules. Exemple :
3,7
12,15,20

S'il n'y a aucun doublon, réponds : AUCUN
N'écris rien d'autre.

Articles :
{{ $json.liste }}
