// Nœud "Assembler" (Code, Run Once for All Items)
// Fusionne les doublons désignés par l'IA, classe par thème et produit la note Markdown
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const ordre = ['Cybersécurité', 'IA', 'Cloud & Infrastructure', 'Microsoft & Systèmes', 'Logiciels & Développement', 'Réseaux & Télécoms', 'Matériel & Mobile', 'Juridique & Régulation', 'Business & Industrie', 'Autre', 'À vérifier'];
const { articles, ecartes } = $('Lister').first().json;
const reponse = $json.text || '';

// 1. Lire les groupes proposés par l'IA, en vérifiant chaque numéro
const groupes = [];
const vus = new Set();
for (const ligne of reponse.split('\n')) {
  const nums = (ligne.match(/\d+/g) || [])
    .map(n => parseInt(n, 10) - 1)
    .filter(n => n >= 0 && n < articles.length && !vus.has(n));
  if (nums.length >= 2) { nums.forEach(n => vus.add(n)); groupes.push(nums); }
}
// 2. Les articles sans doublon forment chacun leur propre groupe
articles.forEach((a, i) => { if (!vus.has(i)) groupes.push([i]); });

// 3. Pour chaque groupe : le résumé le plus complet + toutes les sources
const sections = {};
for (const g of groupes) {
  const membres = g.map(i => articles[i]);
  const principal = membres.reduce((x, y) => (y.resume.length > x.resume.length ? y : x));
  const theme = ordre.includes(principal.theme) ? principal.theme : 'Autre';
  const sources = membres.length > 1
    ? `*Sources : ${membres.map(m => `[${m.site}](${m.lien})`).join(', ')}*`
    : `*${principal.site}*`;
  (sections[theme] ??= []).push(`### [${principal.titre}](${principal.lien})\n${sources}\n\n${principal.resume}`);
}

const fusions = groupes.filter(g => g.length > 1).length;
const contenu = ordre
  .filter(t => sections[t])
  .map(t => `## ${t} (${sections[t].length})\n\n${sections[t].join('\n\n')}`)
  .join('\n\n')
  + `\n\n---\n*${articles.length} article(s) retenu(s), ${fusions} sujet(s) fusionné(s), ${ecartes} article(s) hors sujet écarté(s).*`;
return [{ json: { contenu: contenu, fichier: `/vault/Veille/Veille ${date}.md` } }];
