import { redirect } from "next/navigation";

export default function VideoRoute() {
  redirect("/workspace?tool=video");
}
