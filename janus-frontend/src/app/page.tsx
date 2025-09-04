"use client";

import { useUser } from "@auth0/nextjs-auth0";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const { user, isLoading, error } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.push('/servers');
    }
  }, [user, isLoading, router]);

  if (isLoading) return <div className="p-4">Loading...</div>;
  if (error) return <div className="p-4 text-red-500">Error: {error.message}</div>;

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Janus</h1>
          <p className="text-gray-600 mb-8">
            Discord風の教育プラットフォームへようこそ
          </p>
          {!user ? (
            <a
              href="/api/auth/login"
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded transition duration-200"
            >
              ログイン
            </a>
          ) : (
            <div>
              <p className="text-green-600 mb-4">
                ログイン済み: {user.name || user.email}
              </p>
              <p className="text-gray-500">サーバー一覧にリダイレクト中...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}