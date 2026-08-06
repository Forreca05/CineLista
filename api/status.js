// Diz ao frontend se a API key está configurada no servidor, sem nunca a revelar.
module.exports = function handler(req, res) {
  res.status(200).json({ configured: !!process.env.TMDB_API_KEY });
};
