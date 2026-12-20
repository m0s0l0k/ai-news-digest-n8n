// Nœud "Lister" (Code, Run Once for All Items)
// Interprète les réponses de l'IA (pertinence, thème, résumé) et prépare une liste numérotée
const prep = $('Préparer').all();
const articles = [];
let ecartes = 0;
$input.all().forEach((item, i) => {
  const reponse = (item.json.text || '').trim();
  const a = prep[i].json;
  // Réponse vide ou hors format : l'article est conservé et signalé
  if (!/RESUME:/i.test(reponse)) {
    articles.push({ ...a, theme: 'À vérifier', resume: `⚠️ Résumé IA indisponible. Début de l'article : ${a.texte.slice(0, 300)}…` });
    return;
  }
  if (/PERTINENT:\s*non/i.test(reponse)) { ecartes++; return; }
  const theme = ((reponse.match(/THEME:\s*(.+)/i) || [, 'Autre'])[1]).trim();
  const resume = reponse.split(/RESUME:\s*/i)[1].trim();
  articles.push({ titre: a.titre, lien: a.lien, site: a.site, theme, resume });
});
const liste = articles.map((a, i) => `${i + 1}. ${a.titre} — ${a.resume.slice(0, 200)}`).join('\n');
return [{ json: { articles, ecartes, liste } }];
