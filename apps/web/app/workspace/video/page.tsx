import { redirect } from "next/navigation";

export default function VideoPage() {
  redirect("/workspace?tool=video");
}
