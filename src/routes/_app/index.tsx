import { createFileRoute } from "@tanstack/react-router";
import { NavyDeskHome, NavyPhoneHome } from "@/components/home/navy-home";
import { useMediaQuery } from "@/lib/use-media-query";

export const Route = createFileRoute("/_app/")({
  staticData: { title: "Home", back: false, tabbar: true, band: true },
  component: Screen,
});

/** Home: phones get the app layout (own navy header, tiles), laptops the tile dashboard. */
function Screen() {
  const phone = useMediaQuery("(max-width: 767px)");
  return phone ? <NavyPhoneHome /> : <NavyDeskHome />;
}
