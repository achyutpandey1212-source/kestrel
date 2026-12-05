export const SIMULATOR_PRESETS = {
  payment_500: {
    source: 'simulator',
    service: 'payment-service',
    environment: 'production',
    commitSha: 'a4f91c2',
    errorMessage: "TypeError: Cannot read properties of undefined (reading 'id') in Stripe invoice webhook",
    stackTrace: `TypeError: Cannot read properties of undefined (reading 'id')
    at handleInvoicePaymentFailed (/app/src/controllers/checkout.js:42:34)
    at processWebhookEvent (/app/src/controllers/checkout.js:18:15)
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
    at next (/app/node_modules/express/lib/router/route.js:149:13)
    at Route.dispatch (/app/node_modules/express/lib/router/route.js:119:3)
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
    at /app/node_modules/express/lib/router/index.js:284:15
    at Function.process_params (/app/node_modules/express/lib/router/index.js:346:12)
    at next (/app/node_modules/express/lib/router/index.js:280:10)
    at rawBodyParser (/app/src/middleware/stripeVerify.js:24:7)
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`,
  },

  db_pool_exhausted: {
    source: 'simulator',
    service: 'orders-api',
    environment: 'production',
    commitSha: 'e82c0b7',
    errorMessage: 'MongoServerSelectionError: connection pool exhausted after 10000ms waiting for available socket',
    stackTrace: `MongoServerSelectionError: connection pool exhausted after 10000ms
    at checkoutConnection (/app/node_modules/mongodb/lib/cmap/connection_pool.js:261:19)
    at getOrdersForAnalytics (/app/src/db/pool.js:88:22)
    at async /app/src/routes/analytics.js:31:18
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
    at next (/app/node_modules/express/lib/router/route.js:149:13)
    at /app/src/middleware/rateLimit.js:19:9
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`,
  },

  jwt_auth_crash: {
    source: 'simulator',
    service: 'auth-gateway',
    environment: 'production',
    commitSha: '7bc3d11',
    errorMessage: 'JsonWebTokenError: jwt malformed — unhandled rejection crashed worker process',
    stackTrace: `JsonWebTokenError: jwt malformed
    at module.exports [as verify] (/app/node_modules/jsonwebtoken/verify.js:75:17)
    at verifyAccessToken (/app/src/middleware/auth.js:27:25)
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
    at next (/app/node_modules/express/lib/router/route.js:149:13)
    at Route.dispatch (/app/node_modules/express/lib/router/route.js:119:3)
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`,
  },
};
