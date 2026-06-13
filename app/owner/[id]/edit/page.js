import { getShop, publicShop } from "../../../../lib/store";
import EditForm from "./EditForm";

export default async function EditPage({ params }) {
  const { id } = await params;
  const shop = getShop(id);
  if (!shop) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="text-2xl font-bold">Restaurant not found</h1>
      </main>
    );
  }
  return <EditForm shop={publicShop(shop)} />;
}
