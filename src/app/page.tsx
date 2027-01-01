import AuthScreen from "@/components/AuthScreen";
import { getCurrentProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const profile = await getCurrentProfile();
  return <AuthScreen signedIn={!!profile} />;
}
