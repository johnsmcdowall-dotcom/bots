import { OrderBoard } from "@/components/admin/OrderBoard";
import { listOrders } from "@/lib/data/orders";
import { listWalkIns } from "@/lib/data/walkins";
import { getBusinessSettings } from "@/lib/data/business";
import { londonDateISO } from "@/lib/timezone";

export default async function AdminOrdersPage() {
  const todayISO = londonDateISO();
  const [orders, business, walkIns] = await Promise.all([listOrders({}), getBusinessSettings(), listWalkIns(todayISO)]);
  return (
    <OrderBoard
      initialOrders={orders}
      minPrepMinutes={business.minPrepMinutes}
      currentWaitMinutes={business.currentWaitMinutes}
      initialWalkIns={walkIns}
      slotIntervalMinutes={business.slotIntervalMinutes}
    />
  );
}
