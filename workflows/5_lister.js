// Nœud "Lister" (Code, Run Once for All Items)
// Lit la réponse structurée de l'IA (pertinent, theme, resume) et prépare une liste numérotée
const prep = $('Préparer').all();
const articles = [];
let ecartes = 0;
$input.all().forEach((item, i) => {
  const a = prep[i].json;
  // Réponse structurée (champ "output") ; secours : JSON contenu dans un texte
  let o = item.json.output;
  if (!o && item.json.text) {
    try { o = JSON.parse(item.json.text.replace(/```json|```/g, '').trim()); } catch (e) {}
  }
  // Réponse absente ou invalide : l'article est conservé et signalé
  if (!o || typeof o.resume !== 'string' || !o.resume.trim()) {
    articles.push({ ...a, theme: 'À vérifier', resume: `⚠️ Résumé IA indisponible. Début de l'article : ${a.texte.slice(0, 300)}…` });
    return;
  }
  if (o.pertinent === false || o.pertinent === 'false') { ecartes++; return; }
  articles.push({ titre: a.titre, lien: a.lien, site: a.site, theme: (o.theme || 'Autre').trim(), resume: o.resume.trim() });
});
const liste = articles.map((a, i) => `${i + 1}. ${a.titre} — ${a.resume.slice(0, 200)}`).join('\n');
return [{ json: { articles, ecartes, liste } }];
