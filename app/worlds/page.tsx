import { redirect } from "next/navigation";

// TEMPORARY: Redirect to home while existing stories are hidden
export default function WorldsPage() {
  redirect("/");
}
