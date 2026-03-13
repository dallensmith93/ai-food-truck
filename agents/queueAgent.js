class QueueAgent {
  prioritizeOrder(order) {
    const priceWeight = order.totalPrice;
    const marginWeight = order.estimatedProfit * 1.5;
    const volumePenalty = order.quantity > 3 ? 2 : 0;
    return Number((priceWeight + marginWeight - volumePenalty).toFixed(2));
  }

  insertOrder(existingOrders, order) {
    const accepted = existingOrders.filter((entry) => entry.status === "accepted");
    const rejected = existingOrders.filter((entry) => entry.status !== "accepted");
    const nextAccepted = [...accepted, order].sort(
      (left, right) => right.priorityScore - left.priorityScore,
    );

    return [...nextAccepted, ...rejected];
  }
}

module.exports = QueueAgent;
