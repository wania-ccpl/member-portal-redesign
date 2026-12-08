import { createFileRoute } from "@tanstack/react-router";
import { GuestDeskHome } from "@/components/home/guest-home";
import { NavyDeskHome, NavyPhoneHome } from "@/components/home/navy-home";
import { useMediaQuery } from "@/lib/use-media-query";

export const Route = createFileRoute("/_app/")({
  staticData: { title: "Home", back: false, tabbar: true, band: true },
  component: Screen,
});

/**
 * Home: phones get the app layout (own navy header, tiles), tablets the tile dashboard, laptops (>= 1024px) the
 * visitor's Home of the new flow (banners, free tools, locked services, sign up).
 */
function Screen() {
  const phone = useMediaQuery("(max-width: 767px)");
  const laptop = useMediaQuery("(min-width: 1024px)");
  return phone ? <NavyPhoneHome /> : laptop ? <GuestDeskHome /> : <NavyDeskHome />;
}
