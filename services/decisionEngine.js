class DecisionEngine {
  constructor({ pricingAgent, inventoryAgent, queueAgent, managerAgent }) {
    this.pricingAgent = pricingAgent;
    this.inventoryAgent = inventoryAgent;
    this.queueAgent = queueAgent;
    this.managerAgent = managerAgent;
  }

  processOrder(payload, state) {
    const itemId = String(payload.itemId || "").trim();
    const quantity = Number(payload.quantity || 1);
    const menuItem = state.menu.find((item) => item.id === itemId);

    const ingredientsUsed = menuItem
      ? multiplyIngredients(menuItem.ingredients, quantity)
      : {};
    const pricing = menuItem
      ? this.pricingAgent.getAdjustedPrice(menuItem, state.orders, quantity)
      : {
          historicalDemand: 0,
          multiplier: 1,
          unitPrice: 0,
          totalPrice: 0,
        };
    const estimatedCost = menuItem ? roundCurrency(menuItem.costToMake * quantity) : 0;
    const estimatedProfit = roundCurrency(pricing.totalPrice - estimatedCost);
    const inventoryCheck = this.inventoryAgent.canFulfillOrder(
      state.inventory,
      ingredientsUsed,
    );
    const decision = this.managerAgent.reviewOrder({
      menuItem,
      quantity,
      inventoryCheck,
      estimatedProfit,
    });

    const order = {
      id: `ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      itemId,
      itemName: menuItem ? menuItem.name : itemId,
      quantity,
      status: decision.accepted ? "accepted" : "rejected",
      reason: decision.reason,
      unitPrice: pricing.unitPrice,
      totalPrice: pricing.totalPrice,
      estimatedCost,
      estimatedProfit,
      demandLevel: pricing.historicalDemand,
      priceMultiplier: pricing.multiplier,
      ingredientsUsed,
      shortages: inventoryCheck.shortages,
      priorityScore: decision.accepted
        ? this.queueAgent.prioritizeOrder({
            quantity,
            totalPrice: pricing.totalPrice,
            estimatedProfit,
          })
        : 0,
      createdAt: new Date().toISOString(),
    };

    return {
      status: order.status,
      order,
    };
  }

  getOrderSummary(orders) {
    const accepted = orders.filter((order) => order.status === "accepted");
    const rejected = orders.filter((order) => order.status === "rejected");

    return {
      totalOrders: orders.length,
      acceptedOrders: accepted.length,
      rejectedOrders: rejected.length,
      revenue: roundCurrency(
        accepted.reduce((total, order) => total + Number(order.totalPrice || 0), 0),
      ),
      projectedProfit: roundCurrency(
        accepted.reduce((total, order) => total + Number(order.estimatedProfit || 0), 0),
      ),
    };
  }
}

function multiplyIngredients(ingredients, quantity) {
  return Object.fromEntries(
    Object.entries(ingredients).map(([ingredient, units]) => [ingredient, units * quantity]),
  );
}

function roundCurrency(value) {
  return Number(value.toFixed(2));
}

module.exports = DecisionEngine;
