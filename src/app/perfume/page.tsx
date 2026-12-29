import type { Metadata } from "next";
import { getProducts } from "@/lib/api";
import { byType, packSize } from "@/lib/catalog";
import { lineUp } from "@/lib/data/scents";
import { PerfumeView } from "@/components/perfume/PerfumeView";
import { StillChoosing } from "@/components/perfume/StillChoosing";

export const metadata: Metadata = {
  title: "All Our Perfumes: What Is Inside and Who They Suit",
  description:
    "See all the Meraki Blends eau de parfums in one line. Open any bottle to see its notes, how long it lasts and the person it suits, in 100 ml and 50 ml.",
  alternates: { canonical: "/perfume" },
};

export default async function PerfumePage() {
  const products = await getProducts();
  const minis = byType(products, "minis").sort((a, b) => (packSize(b) ?? 0) - (packSize(a) ?? 0))[0];

  return (
    <>
      <PerfumeView perfumes={lineUp(products)} />
      {minis && <StillChoosing minis={minis} />}
    </>
  );
}
