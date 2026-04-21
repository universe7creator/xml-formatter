/**
 * Health Check Endpoint
 */

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  res.status(200).json({
    status: 'healthy',
    service: 'xml-formatter',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: '100%'
  });
};
