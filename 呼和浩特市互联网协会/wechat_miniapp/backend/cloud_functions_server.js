// Example serverless adapter using serverless-http
const serverless = require('serverless-http');
const app = require('./server');
module.exports.handler = serverless(app);
