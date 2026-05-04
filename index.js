
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const https = require("https");

const client = new Anthropic();

// Store for price alerts
const priceAlerts = new Map();

// Simulated cryptocurrency prices (in real app, fetch from API)
const cryptoPrices = {
  BTC: 45230.5,
  ETH: 2450.75,
  BNB: 312.4,
  XRP: 2.18,
  ADA: 0.98,
  SOL: 198.5,
  DOGE: 0.142,
  AVAX: 38.2,
};

// Tool definitions for the AI
const tools = [
  {
    name: "get_current_prices",
    description:
      "Get the current prices of various cryptocurrencies in USD",
    input_schema: {
      type: "object",
      properties: {
        symbols: {
          type: "array",
          items: {
            type: "string",
          },
          description:
            'List of cryptocurrency symbols (e.g., ["BTC", "ETH"]) or "all" for all prices',
        },
      },
      required: ["symbols"],
    },
  },
  {
    name: "set_price_alert",
    description:
      "Set a price alert for a cryptocurrency. Alerts when price goes above or below specified target",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "Cryptocurrency symbol (e.g., BTC, ETH)",
        },
        target_price: {
          type: "number",
          description: "Target price in USD to trigger the alert",
        },
        alert_type: {
          type: "string",
          enum: ["above", "below"],
          description:
            'Alert when price goes above or below the target price',
        },
      },
      required: ["symbol", "target_price", "alert_type"],
    },
  },
  {
    name: "get_alerts",
    description: "Get all active price alerts",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "remove_alert",
    description: "Remove a specific price alert",
    input_schema: {
      type: "object",
      properties: {
        alert_id: {
          type: "string",
          description: "The ID of the alert to remove",
        },
      },
      required: ["alert_id"],
    },
  },
  {
    name: "check_alerts",
    description:
      "Check if any price alerts have been triggered based on current prices",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "get_price_change",
    description:
      "Get price change information for a cryptocurrency (simulated as random change)",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "Cryptocurrency symbol",
        },
      },
      required: ["symbol"],
    },
  },
];

// Tool execution functions
function getCurrentPrices(symbols) {
  if (symbols[0] === "all") {
    return Object.entries(cryptoPrices).map(([symbol, price]) => ({
      symbol,
      price,
      timestamp: new Date().toISOString(),
    }));
  }

  return symbols.map((symbol) => ({
    symbol: symbol.toUpperCase(),
    price: cryptoPrices[symbol.toUpperCase()] || null,
    timestamp: new Date().toISOString(),
  }));
}

function setPriceAlert(symbol, targetPrice, alertType) {
  const alertId = `alert_${Date.now()}`;
  priceAlerts.set(alertId, {
    id: alertId,
    symbol: symbol.toUpperCase(),
    targetPrice,
    alertType,
    createdAt: new Date().toISOString(),
    triggered: false,
  });

  return {
    success: true,
    alertId,
    message: `Alert set for ${symbol} at $${targetPrice} (${alertType})`,
  };
}

function getAlerts() {
  return Array.from(priceAlerts.values());
}

function removeAlert(alertId) {
  const exists = priceAlerts.has(alertId);
  if (exists) {
    priceAlerts.delete(alertId);
  }
  return {
    success: exists,
    message: exists ? `Alert ${alertId} removed` : `Alert ${alertId} not found`,
  };
}

function checkAlerts() {
  const triggeredAlerts = [];

  for (const [alertId, alert] of priceAlerts.entries()) {
    const currentPrice = cryptoPrices[alert.symbol];

    if (currentPrice === undefined) continue;

    const isTriggered =
      (alert.alertType === "above" && currentPrice >= alert.targetPrice) ||
      (alert.alertType === "below" && currentPrice <= alert.targetPrice);

    if (isTriggered && !alert.triggered) {
      alert.triggered = true;
      triggeredAlerts.push({
        alertId,
        symbol: alert.symbol,
        currentPrice,
        targetPrice: alert.targetPrice,
        alertType: alert.alertType,
        message: `ALERT: ${alert.symbol} price is ${alert.alertType} $${alert.targetPrice}!`,
      });
    } else if (!isTriggered && alert.triggered) {
      alert.triggered = false;
    }
  }

  return {
    triggered: triggeredAlerts,
    totalActive: priceAlerts.size,
  };
}

function getPriceChange(symbol) {
  const current = cryptoPrices[symbol.toUpperCase()];
  if (!current) {
    return { error: `Symbol ${symbol