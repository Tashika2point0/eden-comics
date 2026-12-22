import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type EpisodeSummary = {
  id: string;
  episode_number: number;
  title: string;
};

type CreatorSummary = {
  username: string | null;
  avatar_url: string | null;
};

type SeriesRow = {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  episodes: EpisodeSummary[] | null;
  users: CreatorSummary | CreatorSummary[] | null;
};

export default async function HomePage() {
  const supabase = await createClient();

  const { data: seriesList, error } = await supabase
        .from("series")
        .select(
          `
          id,
          title,
          description,
          cover_image_url,
          episodes (
            id,
            episode_number,
            title
          ),
          users (
            username,
            avatar_url
          )
          `
        )
        .order("created_at", { ascending: false });

  const comics = (seriesList ?? []) as SeriesRow[];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-20 bg-neutral-950/90 backdrop-blur border-b border-neutral-800 px-4 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-xl font-bold tracking-tight text-white">
              Eden Comics
            </Link>
            <p className="text-xs text-neutral-400">
              Vertical-scroll Christian webcomics
            </p>
          </div>
          <Link
            href="/studio"
            className="text-xs sm:text-sm px-4 py-2 rounded bg-amber-500 text-black font-medium hover:bg-amber-400 transition"
          >
            Creator Studio
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Browse Series</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Tap a series to explore episodes or jump straight into reading.
          </p>
        </div>

        {error ? (
          <div className="p-4 rounded border border-red-800 bg-red-950/40 text-sm text-red-200">
            Could not load series right now: {error.message}
          </div>
        ) : comics.length === 0 ? (
          <div className="p-10 rounded-lg border border-neutral-800 bg-neutral-900/50 text-center space-y-3">
            <p className="text-neutral-300 font-medium">No series published yet.</p>
            <Link
              href="/studio"
              className="inline-block px-4 py-2 rounded bg-amber-500 text-black text-sm font-medium"
            >
              Create Your First Series
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {comics.map((item) => {
              const sortedEpisodes = [...(item.episodes ?? [])].sort(
                (a, b) => a.episode_number - b.episode_number
              );
              const firstEpisode = sortedEpisodes[0];
              const latestEpisode =
                sortedEpisodes.length > 1
                  ? sortedEpisodes[sortedEpisodes.length - 1]
                  : null;
              const creatorObj = Array.isArray(item.users)
                ? item.users[0]
                : item.users;
              const creatorName = creatorObj?.username || "eden_creator";
const creatorAvatar = creatorObj?.avatar_url || null;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-neutral-800 flex items-center justify-center overflow-hidden">
                      {item.cover_image_url ? (
                        <img
                          src={item.cover_image_url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs uppercase tracking-widest text-neutral-400 px-4 text-center">
                          {item.title}
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                        <Link
  href={`/creator/${encodeURIComponent(creatorName)}`}
  className="flex items-center gap-2 min-w-0 hover:text-amber-400 transition-colors"
>
                      {creatorAvatar ? (
                        <img
                          src={creatorAvatar}
                          alt={creatorName}
                          className="h-5 w-5 rounded-full object-cover border border-neutral-700 shrink-0"
                        />
                      ) : (
                        <div className="h-5 w-5 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-[10px] font-semibold text-neutral-300 shrink-0">
                          {creatorName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="truncate">@{creatorName}</span>
                    </Link>
                        <span>
                          {sortedEpisodes.length}{" "}
                          {sortedEpisodes.length === 1 ? "Episode" : "Episodes"}
                        </span>
                      </div>

                      <h2 className="text-lg font-semibold text-white">
                        {item.title}
                      </h2>

                      <p className="text-sm text-neutral-300 line-clamp-2">
                        {item.description || "Vertical webtoon series on Eden Comics."}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 space-y-2">
                    <div className="flex items-center gap-2">
                      {firstEpisode ? (
                        
                          <Link
     href={"/read/" + firstEpisode.id}
                className="flex-1 text-center px-3 py-2 rounded bg-amber-500 text-black font-medium hover:bg-amber-400 transition-colors"
              >
              
                          Ep. {firstEpisode.episode_number}
                        </Link>
                      ) : (
                        <span className="flex-1 text-center px-3 py-2 rounded bg-neutral-800 text-neutral-500 text-sm">
                          No Episodes Yet
                        </span>
                      )}

                      {latestEpisode && (
                        <Link
                          href={"/read/" + latestEpisode.id}
                          className="flex-1 text-center px-3 py-2 rounded bg-neutral-800 text-amber-400 border border-amber-500/40 text-sm font-medium hover:bg-neutral-700 transition"
                        >
                          Latest (Ep. {latestEpisode.episode_number})
                        </Link>
                      )}
                    </div>

                    <Link
                      href={"/series/" + item.id}
                      className="block w-full text-center px-3 py-2 rounded border border-neutral-700 hover:bg-neutral-800 text-sm transition"
                    >
                      View All Episodes
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
