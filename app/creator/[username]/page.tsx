import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type CreatorProfilePageProps = {
  params: Promise<{ username: string }>;
};

async function CreatorProfileContent({
  params,
}: CreatorProfilePageProps) {
  const { username } = await params;
  const decodedUsername = decodeURIComponent(username);

  const supabase = await createClient();

  const { data: creator, error: creatorError } = await supabase
    .from("users")
    .select("id, username, avatar_url, bio, website_url, instagram_url, twitter_url")
    .eq("username", decodedUsername)
    .maybeSingle();

  if (creatorError || !creator) {
    notFound();
  }

  const { data: seriesList } = await supabase
    .from("series")
    .select("id, title, description, cover_image_url")
    .eq("creator_id", creator.id)
    .order("created_at", { ascending: false });

  const initial = (creator.username || "?").charAt(0).toUpperCase();

  return (
    <main className="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <section className="flex items-center gap-5">
        {creator.avatar_url ? (
          <img
            src={creator.avatar_url}
            alt={creator.username}
            className="w-20 h-20 rounded-full object-cover border border-neutral-700"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl font-bold text-amber-400">
            {initial}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">@{creator.username}</h1>
          <p className="text-sm text-neutral-400 mt-1">
            {seriesList?.length ?? 0}{" "}
            {seriesList?.length === 1 ? "Series" : "Series"}
          </p>
          {creator.bio && (
            <p className="text-sm text-neutral-300 mt-2 max-w-xl whitespace-pre-line">
              {creator.bio}
            </p>
          )}
          {(creator.website_url || creator.instagram_url || creator.twitter_url) && (
            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
              {creator.website_url && (
                <a
                  href={creator.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline underline-offset-4"
                >
                  Website
                </a>
              )}
              {creator.instagram_url && (
                <a
                  href={creator.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline underline-offset-4"
                >
                  Instagram
                </a>
              )}
              {creator.twitter_url && (
                <a
                  href={creator.twitter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline underline-offset-4"
                >
                  X / Twitter
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold border-b border-neutral-800 pb-2">
          Series
        </h2>

        {!seriesList || seriesList.length === 0 ? (
          <p className="text-sm text-neutral-400">
            No series published yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {seriesList.map((series) => (
              <Link
                key={series.id}
                href={`/series/${series.id}`}
                className="group rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden hover:border-amber-500/60 transition-colors"
              >
                {series.cover_image_url ? ( 
                  <img
                    src={series.cover_image_url}
                    alt={series.title}
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg-neutral-800 flex items-center justify-center text-xs text-neutral-500">
                    No Cover
                  </div>
                )}
                <div className="p-4 space-y-1">
                  <h3 className="font-semibold text-sm group-hover:text-amber-400 transition-colors">
                    {series.title}
                  </h3>
                  {series.description && (
                    <p className="text-xs text-neutral-400 line-clamp-2">
                      {series.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function CreatorProfilePage({
  params,
}: CreatorProfilePageProps) {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="border-b border-neutral-800 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="text-sm text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            ← Home
          </Link>
          <span className="text-sm font-semibold text-amber-400">
            Eden Comics
          </span>
        </div>
      </header>

      <Suspense
        fallback={
          <main className="max-w-4xl mx-auto px-4 py-10 text-sm text-neutral-400">
            Loading creator profile...
          </main>
        }
      >
        <CreatorProfileContent params={params} />
      </Suspense>
    </div>
  );
}
