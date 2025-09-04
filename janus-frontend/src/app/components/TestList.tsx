"use client";

import { useEffect, useState } from "react";
import { useUser } from "@auth0/nextjs-auth0";

interface TestItem {
  id: number;
  title: string;
  description?: string;
  created_at: string;
}

export default function TestList() {
  const { user, isLoading, error: userError } = useUser();
  const [testItems, setTestItems] = useState<TestItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);

  useEffect(() => {
    if (user && !isLoading) {
      const fetchTestItems = async () => {
        setIsLoadingData(true);
        setError(null);
        
        try {
          console.log("Fetching access token via /api/auth/access_token...");
          const tokenRes = await fetch('/api/auth/access_token');
          if (!tokenRes.ok) {
            const errText = await tokenRes.text();
            throw new Error(`Failed to get access token: ${tokenRes.status} ${errText}`);
          }
          const tokenJson = await tokenRes.json();
          const token = tokenJson?.access_token;
          if (!token) throw new Error('No access token in response');

          console.log("Access token obtained, making API request...");
          try {
            // decode JWT payload without verifying — only for debugging aud/iss/sub
            const parts = token.split('.');
            if (parts.length >= 2) {
              const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
              console.log('Decoded token payload (aud/iss/sub):', { aud: payload.aud, iss: payload.iss, sub: payload.sub });
            }
          } catch (e) {
            console.warn('Could not decode token payload for debug:', e);
          }
          const response = await fetch("http://localhost:8000/api/v1/test", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });

          console.log("API response status:", response.status);

          if (!response.ok) {
            const errorText = await response.text();
            console.error("API error response:", errorText);
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
          }

          const data = await response.json();
          console.log("API response data:", data);
          setTestItems(data);
        } catch (e: any) {
          console.error("Error fetching test items:", e);
          setError(e.message);
        } finally {
          setIsLoadingData(false);
        }
      };

      fetchTestItems();
    }
  }, [user, isLoading]);

  if (isLoading) return <div>Loading user...</div>;
  if (userError) return <div>User error: {userError.message}</div>;
  if (!user) return <div>Please log in to see test items.</div>;
  if (error) return <div>Error: {error}</div>;
  if (isLoadingData) return <div>Loading test items...</div>;

  return (
    <div>
      <h2>Test Items</h2>
      {testItems.length === 0 ? (
        <p>No test items found.</p>
      ) : (
        <ul>
          {testItems.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              {item.description && <p>{item.description}</p>}
              <small>Created: {new Date(item.created_at).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}