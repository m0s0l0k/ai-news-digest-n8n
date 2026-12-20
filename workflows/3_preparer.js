// Nœud "Préparer" (Code, Run Once for Each Item) : une fiche propre par article
const nettoyer = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const texte = nettoyer($json['content:encoded']) || $json.contentSnippet || '';
const site = (($json.link || '').match(/^https?:\/\/(?:www\.)?([^\/]+)/) || [, 'inconnu'])[1];
return { json: {
  titre: $json.title,
  lien: $json.link,
  site: site,
  texte: texte.slice(0, 4000),
  type_texte: texte.length > 800 ? 'article complet' : 'chapeau court'
}};
