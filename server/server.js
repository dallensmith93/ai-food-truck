const http = require("http");
const fs = require("fs");
const path = require("path");

const ManagerAgent = require("../agents/managerAgent");
const PricingAgent = require("../agents/pricingAgent");
const InventoryAgent = require("../agents/inventoryAgent");
const QueueAgent = require("../agents/queueAgent");
const DecisionEngine = require("../services/decisionEngine");

const ROOT_DIR = path.join(__dirname, "..");
const UI_DIR = path.join(ROOT_DIR, "ui");
const DATA_DIR = path.join(ROOT_DIR, "data");
const PORT = process.env.PORT || 3000;

const state = {
  menu: readJson("menu.json"),
  inventory: readJson("inventory.json"),
  orders: readJson("orders.json"),
};

const pricingAgent = new PricingAgent();
const inventoryAgent = new InventoryAgent();
const queueAgent = new QueueAgent();
const managerAgent = new ManagerAgent();
const decisionEngine = new DecisionEngine({
  pricingAgent,
  inventoryAgent,
  queueAgent,
  managerAgent,
});

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    if (req.method === "GET" && req.url === "/") {
      return serveFile(res, path.join(UI_DIR, "index.html"), "text/html; charset=utf-8");
    }

    if (req.method === "GET" && req.url === "/ui/dashboard.js") {
      return serveFile(
        res,
        path.join(UI_DIR, "dashboard.js"),
        "application/javascript; charset=utf-8",
      );
    }

    if (req.method === "GET" && req.url === "/orders") {
      return sendJson(res, 200, {
        orders: state.orders,
        summary: decisionEngine.getOrderSummary(state.orders),
      });
    }

    if (req.method === "GET" && req.url === "/inventory") {
      return sendJson(res, 200, inventoryAgent.getInventoryReport(state.inventory));
    }

    if (req.method === "POST" && req.url === "/order") {
      const payload = await readBody(req);
      const result = decisionEngine.processOrder(payload, state);

      if (result.status === "accepted") {
        state.orders = queueAgent.insertOrder(state.orders, result.order);
        state.inventory = inventoryAgent.consumeIngredients(
          state.inventory,
          result.order.ingredientsUsed,
        );
      } else {
        state.orders = [result.order, ...state.orders];
      }

      persistState();
      return sendJson(res, result.status === "accepted" ? 201 : 400, result);
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    sendJson(res, 500, { error: error.message || "Unexpected server error" });
  }
});

server.listen(PORT, () => {
  console.log(`AI Food Truck Manager listening on http://localhost:${PORT}`);
});

function persistState() {
  writeJson("inventory.json", state.inventory);
  writeJson("orders.json", state.orders);
}

function readJson(fileName) {
  const fullPath = path.join(DATA_DIR, fileName);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

function writeJson(fileName, value) {
  const fullPath = path.join(DATA_DIR, fileName);
  fs.writeFileSync(fullPath, `${JSON.stringify(value, null, 2)}\n`);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString("utf8");
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Request body must be valid JSON"));
      }
    });

    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function serveFile(res, filePath, contentType) {
  const contents = fs.readFileSync(filePath, "utf8");
  res.writeHead(200, { "Content-Type": contentType });
  res.end(contents);
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
