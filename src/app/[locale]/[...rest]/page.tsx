import { notFound } from "next/navigation";

/** Renders the localized 404 page for any unknown path under /[locale]. */
export default function CatchAllPage() {
  notFound();
}
