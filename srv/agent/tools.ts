import { tool } from "@langchain/core/tools";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Mock product catalog (would call SAP S/4HANA OData API in production)
// ---------------------------------------------------------------------------
const PRODUCT_CATALOG: Record<string, object> = {
  P001: { id: "P001", name: "Laptop Pro 15", category: "Electronics", basePrice: 1299.99 },
  P002: { id: "P002", name: "Office Chair Deluxe", category: "Furniture", basePrice: 449.99 },
  P003: { id: "P003", name: "SAP Training License", category: "Software", basePrice: 899.0 },
  P004: { id: "P004", name: "Wireless Headset", category: "Electronics", basePrice: 199.99 },
};

// ---------------------------------------------------------------------------
// Tool 1 — Get product details
// ---------------------------------------------------------------------------
export const getProductDetails = tool(
  async ({ productId }) => {
    const product = PRODUCT_CATALOG[productId];
    if (!product) return JSON.stringify({ error: `Product ${productId} not found in catalog` });
    return JSON.stringify(product);
  },
  {
    name: "get_product_details",
    description:
      "Retrieves product details (name, category, base price) from the SAP product catalog by product ID.",
    schema: z.object({
      productId: z.string().describe("The product ID to look up, e.g. P001"),
    }),
  }
);

// ---------------------------------------------------------------------------
// Tool 2 — Check stock level
// ---------------------------------------------------------------------------
export const checkStockLevel = tool(
  async ({ productId, warehouse }) => {
    const available = Math.floor(Math.random() * 150);
    return JSON.stringify({
      productId,
      warehouse: warehouse ?? "WH01",
      available,
      unit: "EA",
      status: available > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
    });
  },
  {
    name: "check_stock_level",
    description: "Checks the current available stock level for a product in the warehouse.",
    schema: z.object({
      productId: z.string().describe("The product ID to check"),
      warehouse: z.string().optional().describe("Warehouse ID, defaults to WH01"),
    }),
  }
);

// ---------------------------------------------------------------------------
// Tool 3 — Calculate discounted price
// ---------------------------------------------------------------------------
const DISCOUNT_RATES: Record<string, number> = {
  STANDARD: 0.05,
  PREMIUM: 0.15,
  VIP: 0.25,
};

export const calculateDiscount = tool(
  async ({ basePrice, customerType, quantity }) => {
    const baseRate = DISCOUNT_RATES[customerType] ?? 0.05;
    const volumeBonus = quantity >= 10 ? 0.05 : 0;
    const totalDiscount = Math.min(baseRate + volumeBonus, 0.3);
    const pricePerUnit = Math.round(basePrice * (1 - totalDiscount) * 100) / 100;
    return JSON.stringify({
      basePrice,
      customerType,
      quantity,
      discountPercent: Math.round(totalDiscount * 100),
      pricePerUnit,
      totalPrice: Math.round(pricePerUnit * quantity * 100) / 100,
    });
  },
  {
    name: "calculate_discount",
    description:
      "Calculates the final discounted price based on customer type (STANDARD/PREMIUM/VIP) and quantity. Volume discounts apply for 10+ units.",
    schema: z.object({
      basePrice: z.number().describe("The base price of the product"),
      customerType: z.enum(["STANDARD", "PREMIUM", "VIP"]).describe("The customer segment"),
      quantity: z.number().describe("Number of items to purchase"),
    }),
  }
);

// ---------------------------------------------------------------------------
// Tool 4 — Create sales order
// ---------------------------------------------------------------------------
export const createSalesOrder = tool(
  async ({ productId, quantity, customerId }) => {
    const orderId = `SO-${Date.now()}`;
    return JSON.stringify({
      orderId,
      status: "CREATED",
      productId,
      quantity,
      customerId,
      createdAt: new Date().toISOString(),
      message: `Sales order ${orderId} created successfully.`,
    });
  },
  {
    name: "create_sales_order",
    description: "Creates a new sales order in the SAP system for a given product and customer.",
    schema: z.object({
      productId: z.string().describe("The product ID to order"),
      quantity: z.number().describe("Quantity to order"),
      customerId: z.string().describe("The customer ID placing the order"),
    }),
  }
);

// All tools exported as an array for easy binding to the model
export const allTools = [getProductDetails, checkStockLevel, calculateDiscount, createSalesOrder];
