"use strict";

// Minimal request logger. Never logs request bodies or tokens.
const requestLogger = (req, res, next) => {
  if (process.env.NODE_ENV === "test") return next();

  const startedAt = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startedAt;
    const queryIndex = req.originalUrl.indexOf("?");
    const path = queryIndex === -1 ? req.originalUrl : req.originalUrl.slice(0, queryIndex);
    console.log(`${req.method} ${path} ${res.statusCode} ${duration}ms`);
  });

  next();
};

module.exports = requestLogger;
