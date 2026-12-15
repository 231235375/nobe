import { redirect } from "next/navigation";

export default function CutoutRoute() {
  redirect("/workspace?tool=cutout");
}
