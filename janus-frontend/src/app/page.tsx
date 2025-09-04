import Link from "next/link";
import { auth0 } from "@/app/lib/auth0";
import TestList from "@/app/components/TestList"; // 追加

export default async function Home() {
  const session = await auth0.getSession();

  if (!session) {
    return (
      <main>
        <Link href="/auth/login?screen_hint=signup">Sign up</Link>
        <Link href="/auth/login">Log in</Link>
      </main>
    );
  }

  return (
    <>
      <h1>Welcome, {session.user.name}!</h1>
      <p>{session.tokenSet.accessToken}</p>
      <TestList /> {/* 追加 */}
      <Link href="auth/logout">logout</Link>
    </>
  );
}