const { proxyTmdb } = require("./_tmdbProxy");

module.exports = async function handler(req, res) {
  const { path, ...params } = req.query;
  const result = await proxyTmdb(path, params, process.env.TMDB_API_KEY);
  res.status(result.status).json(result.body);
};
