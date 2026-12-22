import { createServerFn } from "@tanstack/react-start";
import { cartReminderAt } from "./whatsapp";
import { bagChangeSchema, changeBag } from "./bag";
export const getBag = createServerFn({ method: "GET" }).handler(async () => {
  const { currentBag } = await import("./bag.server");
  return (await currentBag()).items;
});
export const updateBag = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => bagChangeSchema.parse(input))
  .handler(async ({ data }) => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const { readAvailability } = await import("./availability.server");
    const availability = data.action === "clear" || (data.action === "set" && data.quantity === 0) ? {} : await readAvailability(bag.db);
    const items = changeBag(bag.items, data, availability);
    const increasing = items.some(item => item.quantity > (bag.items.find(old => old.productId === item.productId)?.quantity ?? 0));
    if (increasing) {
      const { checkExcelStock } = await import('./excel-stock.server');
      await checkExcelStock(bag.db, items);
    }
    const { error } = await bag.db.from("shopping_bags").update({ items, whatsapp_reminder_at: items.length ? cartReminderAt(new Date()) : null, updated_at: new Date().toISOString() }).eq("id", bag.id);
    if (error) throw error;
    return items;
  });
