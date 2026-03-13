const orderForm = document.getElementById("order-form");
const orderResult = document.getElementById("order-result");
const ordersList = document.getElementById("orders-list");
const orderSummary = document.getElementById("order-summary");
const inventoryList = document.getElementById("inventory-list");

orderForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(orderForm);
  const payload = {
    itemId: formData.get("itemId"),
    quantity: Number(formData.get("quantity")),
  };

  const response = await fetch("/order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json();

  renderOrderResult(result);
  await Promise.all([loadOrders(), loadInventory()]);
});

async function loadOrders() {
  const response = await fetch("/orders");
  const data = await response.json();

  orderSummary.innerHTML =
    `<span class="pill">Orders ${data.summary.totalOrders}</span>` +
    `<span class="pill">Accepted ${data.summary.acceptedOrders}</span>` +
    `<span class="pill">Revenue $${formatMoney(data.summary.revenue)}</span>` +
    `<span class="pill">Profit $${formatMoney(data.summary.projectedProfit)}</span>`;

  if (data.orders.length === 0) {
    ordersList.innerHTML = `<li class="empty">No tickets in the system yet.</li>`;
    return;
  }

  ordersList.innerHTML = data.orders
    .map(
      (order, index) => `
        <li class="order-card" style="animation-delay: ${index * 60}ms">
          <div class="order-top">
            <div>
              <div class="order-title">${escapeHtml(order.itemName)} x${order.quantity}</div>
              <div class="meta">${escapeHtml(order.reason)}${formatShortages(order.shortages)}</div>
            </div>
            <span class="status ${order.status}">${order.status}</span>
          </div>
          <div class="order-stats">
            <div class="stat">
              <span class="stat-label">Priority</span>
              <span class="stat-value">${order.priorityScore}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Price</span>
              <span class="stat-value">$${formatMoney(order.totalPrice)}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Profit</span>
              <span class="stat-value">$${formatMoney(order.estimatedProfit)}</span>
            </div>
          </div>
        </li>`,
    )
    .join("");
}

async function loadInventory() {
  const response = await fetch("/inventory");
  const data = await response.json();

  inventoryList.innerHTML = data.inventory
    .map(
      (item, index) => `
        <li class="inventory-card" style="animation-delay: ${index * 45}ms">
          <div class="inventory-top">
            <div>
              <div class="inventory-title">${escapeHtml(item.ingredient)}</div>
              <div class="meta">Reorder threshold ${item.reorderThreshold} ${escapeHtml(item.unit)}</div>
            </div>
            <span class="status ${item.status}">${item.status}</span>
          </div>
          <div class="inventory-stats">
            <div class="stat">
              <span class="stat-label">Stock</span>
              <span class="stat-value">${item.stock}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Unit</span>
              <span class="stat-value">${escapeHtml(item.unit)}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Buffer</span>
              <span class="stat-value">${item.stock - item.reorderThreshold}</span>
            </div>
          </div>
        </li>`,
    )
    .join("");
}

function renderOrderResult(result) {
  const statusClass = result.status === "accepted" ? "accepted" : "rejected";

  orderResult.innerHTML = `
    <div class="result-label">Latest Decision</div>
    <div class="order-top">
      <div>
        <div class="order-title">${escapeHtml(result.order.itemName)} x${result.order.quantity}</div>
        <div class="meta">${escapeHtml(result.order.reason)}</div>
      </div>
      <span class="status ${statusClass}">${result.status}</span>
    </div>
    <div class="pill-row">
      <span class="pill">Total $${formatMoney(result.order.totalPrice)}</span>
      <span class="pill">Profit $${formatMoney(result.order.estimatedProfit)}</span>
      <span class="pill">Demand ${result.order.demandLevel}</span>
    </div>`;
}

function formatShortages(shortages) {
  if (!shortages || shortages.length === 0) {
    return "";
  }

  const names = shortages.map((shortage) => shortage.ingredient).join(", ");
  return ` Short on ${escapeHtml(names)}.`;
}

function formatMoney(value) {
  return Number(value || 0).toFixed(2);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

Promise.all([loadOrders(), loadInventory()]);
