const { fetchRatings } = require("./_omdbProxy");

module.exports = async function handler(req, res) {
  const result = await fetchRatings(req.query.imdb, process.env.OMDB_API_KEY);
  res.setHeader("Cache-Control", result.cache);
  res.status(result.status).json(result.body);
};
