import { getShop, getOrders, publicShop } from "../../../lib/store";
import Dashboard from "./Dashboard";

export default async function OwnerDashboardPage({ params }) {
  const { id } = await params;
  const shop = getShop(id);
  if (!shop) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="text-2xl font-bold">Restaurant not found</h1>
        <a href="/owner" className="mt-6 inline-block text-orange-600 underline">Create one</a>
      </main>
    );
  }
  return <Dashboard shop={publicShop(shop)} initialOrders={getOrders(id)} />;
}
