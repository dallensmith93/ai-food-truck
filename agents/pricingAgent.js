class PricingAgent {
  getAdjustedPrice(menuItem, orders, quantity) {
    const acceptedOrders = orders.filter(
      (order) => order.status === "accepted" && order.itemId === menuItem.id,
    );
    const historicalDemand = acceptedOrders.reduce(
      (total, order) => total + Number(order.quantity || 0),
      0,
    );

    let multiplier = 1;
    if (historicalDemand >= 10) {
      multiplier = 1.25;
    } else if (historicalDemand >= 5) {
      multiplier = 1.12;
    } else if (historicalDemand === 0) {
      multiplier = 0.95;
    }

    const unitPrice = roundCurrency(menuItem.basePrice * multiplier);
    return {
      historicalDemand,
      multiplier,
      unitPrice,
      totalPrice: roundCurrency(unitPrice * quantity),
    };
  }
}

function roundCurrency(value) {
  return Number(value.toFixed(2));
}

module.exports = PricingAgent;
