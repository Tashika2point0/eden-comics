import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type EpisodeItem = {
  id: string;
  episode_number: number;
  title: string;
};

type CreatorInfo = {
  username: string | null;
  avatar_url: string | null;
};

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ seriesId: string }>;
}) {
  const { seriesId } = await params;
  const supabase = await createClient();

  const { data: series, error: seriesError } = await supabase
    .from("series")
    .select(
      `
      id,
      title,
      description,
      cover_image_url,
      users (
        username,
        avatar_url
      )
    `
    )
    .eq("id", seriesId)
    .single();

  if (seriesError || !series) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-6 gap-4">
        <p className="text-lg font-medium">Series not found.</p>
        <Link href="/" className="text-sm text-amber-400 underline">
          Back to Browse Series
        </Link>
      </div>
    );
  }

  const { data: episodes, error: episodesError } = await supabase
    .from("episodes")
    .select("id, episode_number, title, is_published")
    .eq("series_id", series.id)
    .eq("is_published", true)    
    .order("episode_number", { ascending: true });

  const creatorObj = Array.isArray(series.users)
    ? series.users[0]
    : (series.users as CreatorInfo | null);
  const creatorName = creatorObj?.username || "eden_creator";
  const creatorAvatar = creatorObj?.avatar_url || null;
  const episodeList = (episodes ?? []) as EpisodeItem[];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-20 bg-neutral-950/90 backdrop-blur border-b border-neutral-800 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-sm text-neutral-300 hover:text-white transition"
          >
            ← Browse Series
          </Link>
          <Link
            href="/studio"
            className="text-xs sm:text-sm px-4 py-2 rounded bg-amber-500 text-black font-medium hover:bg-amber-400 transition"
          >
            Creator Studio
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 flex flex-col sm:flex-row gap-6">
          <div className="w-full sm:w-48 aspect-[4/3] rounded-lg bg-neutral-800 flex items-center justify-center overflow-hidden shrink-0">
            {series.cover_image_url ? (
              <img
                src={series.cover_image_url}
                alt={series.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs uppercase tracking-widest text-neutral-400 px-3 text-center">
                {series.title}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {creatorName ? (
  <Link
    href={`/creator/${encodeURIComponent(creatorName)}`}
    className="inline-flex items-center gap-2 text-xs text-amber-400 font-medium hover:text-amber-300 transition-colors"
  >
    {creatorAvatar ? (
      <img
        src={creatorAvatar}
        alt={creatorName}
        className="h-6 w-6 rounded-full object-cover border border-neutral-700 shrink-0"
      />
    ) : (
      <div className="h-6 w-6 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-medium text-amber-400">
        {creatorName?.charAt(0).toUpperCase() || "?"}
      </div>
    )}
    <span>@{creatorName}</span>
  </Link>
) : (
  <div className="inline-flex items-center gap-2 text-xs text-amber-400 font-medium">
    {creatorAvatar ? (
      <img
        src={creatorAvatar}
        alt={creatorName}
        className="h-6 w-6 rounded-full object-cover border border-neutral-700 shrink-0"
      />
    ) : (
      <div className="h-6 w-6 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-medium text-amber-400">
        {creatorName?.charAt(0).toUpperCase() || "?"}
      </div>
    )}
    <span>@{creatorName}</span>
  </div>
)}
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              {series.title}
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed">
              {series.description || "Vertical webtoon series on Eden Comics."}
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            Episodes ({episodeList.length})
          </h2>

          {episodesError ? (
            <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
              Could not load episodes: {episodesError.message}
            </div>
          ) : episodeList.length === 0 ? (
            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-6 text-sm text-neutral-400">
              No episodes published for this series yet.
            </div>
          ) : (
            <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden">
              {episodeList.map((ep) => (
                <Link
                  key={ep.id}
                  href={`/read/${ep.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-neutral-800/70 transition"
                >
                  <div>
                    <span className="text-xs text-neutral-400 block">
                      Episode {ep.episode_number}
                    </span>
                    <span className="font-medium text-white">{ep.title}</span>
                  </div>
                  <span className="text-xs font-medium text-amber-400 shrink-0">
                    Read →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
