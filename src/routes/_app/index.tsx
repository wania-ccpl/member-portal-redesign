import { createFileRoute } from "@tanstack/react-router";
import { GuestDeskHome } from "@/components/home/guest-home";

export const Route = createFileRoute("/_app/")({
  staticData: { title: "Home", back: false },
  component: Screen,
});

/** Home: the same at every screen size (the three-user flow's banners, free tools, locked services, sign up). */
function Screen() {
  return <GuestDeskHome />;
}
