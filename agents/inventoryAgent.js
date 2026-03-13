class InventoryAgent {
  canFulfillOrder(inventory, ingredientsNeeded) {
    const shortages = [];

    for (const [ingredient, requiredUnits] of Object.entries(ingredientsNeeded)) {
      const record = inventory[ingredient];
      const availableUnits = record ? Number(record.stock || 0) : 0;

      if (availableUnits < requiredUnits) {
        shortages.push({
          ingredient,
          requiredUnits,
          availableUnits,
        });
      }
    }

    return {
      canFulfill: shortages.length === 0,
      shortages,
    };
  }

  consumeIngredients(inventory, ingredientsNeeded) {
    const nextInventory = structuredClone(inventory);

    for (const [ingredient, requiredUnits] of Object.entries(ingredientsNeeded)) {
      nextInventory[ingredient].stock -= requiredUnits;
    }

    return nextInventory;
  }

  getInventoryReport(inventory) {
    const items = Object.entries(inventory).map(([ingredient, record]) => ({
      ingredient,
      stock: record.stock,
      unit: record.unit,
      status: record.stock <= record.reorderThreshold ? "low" : "ok",
      reorderThreshold: record.reorderThreshold,
    }));

    return {
      inventory: items,
      lowStock: items.filter((item) => item.status === "low"),
    };
  }
}

module.exports = InventoryAgent;
