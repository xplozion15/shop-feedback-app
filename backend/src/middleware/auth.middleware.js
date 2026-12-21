export function authMiddleware(req, res, next) {
  // JWT verification will be added before protected routes are introduced.
  next();
}
