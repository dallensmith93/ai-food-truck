class ManagerAgent {
  reviewOrder({ menuItem, quantity, inventoryCheck, estimatedProfit }) {
    if (!menuItem) {
      return {
        accepted: false,
        reason: "Unknown menu item",
      };
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return {
        accepted: false,
        reason: "Quantity must be a positive integer",
      };
    }

    if (!inventoryCheck.canFulfill) {
      return {
        accepted: false,
        reason: "Insufficient inventory",
      };
    }

    if (estimatedProfit <= 0) {
      return {
        accepted: false,
        reason: "Order is not profitable",
      };
    }

    return {
      accepted: true,
      reason: "Order accepted",
    };
  }
}

module.exports = ManagerAgent;
