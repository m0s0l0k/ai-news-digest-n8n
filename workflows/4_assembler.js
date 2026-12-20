// Nœud "Assembler" (Code, Run Once for All Items) : note Markdown classée par thème
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const ordre = ['Cybersécurité', 'IA', 'Cloud & Infrastructure', 'Microsoft & Systèmes', 'Logiciels & Développement', 'Réseaux & Télécoms', 'Matériel & Mobile', 'Juridique & Régulation', 'Business & Industrie', 'Autre', 'À vérifier'];
const articles = $('Préparer').all();
const groupes = {};
let ecartes = 0;
$input.all().forEach((item, i) => {
  const reponse = (item.json.text || '').trim();
  const a = articles[i].json;
  // Réponse vide ou hors format : on garde l'article, avec un extrait et un signalement
  if (!/RESUME:/i.test(reponse)) {
    (groupes['À vérifier'] ??= []).push(`### [${a.titre}](${a.lien})\n*${a.site}*\n\n⚠️ Résumé IA indisponible. Début de l'article : ${a.texte.slice(0, 300)}…`);
    return;
  }
  if (/PERTINENT:\s*non/i.test(reponse)) { ecartes++; return; }
  let theme = ((reponse.match(/THEME:\s*(.+)/i) || [, 'Autre'])[1]).trim();
  if (!ordre.includes(theme)) theme = 'Autre';
  const resume = reponse.split(/RESUME:\s*/i)[1].trim();
  (groupes[theme] ??= []).push(`### [${a.titre}](${a.lien})\n*${a.site}*\n\n${resume}`);
});
const contenu = ordre
  .filter(t => groupes[t])
  .map(t => `## ${t} (${groupes[t].length})\n\n${groupes[t].join('\n\n')}`)
  .join('\n\n') + `\n\n---\n*${ecartes} article(s) jugé(s) hors sujet et écarté(s).*`;
return [{ json: { contenu: contenu, fichier: `/vault/Veille/Veille ${date}.md` } }];
