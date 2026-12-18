import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function EpisodeReaderPage({
  params,
}: {
  params: Promise<{ episodeId: string }>;
}) {
  const { episodeId } = await params;
  const supabase = await createClient();

  const { data: episode, error: epError } = await supabase
    .from("episodes")
    .select("*, series(id, title)")
    .eq("id", episodeId)
    .eq("is_published", true)  
    .single();

  if (epError || !episode) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-6">
        <p className="text-lg font-medium">Episode not found.</p>
        <Link href="/studio" className="mt-4 text-sm text-amber-400 underline">
          Back to Creator Studio
        </Link>
      </div>
    );
  }

  const { data: pages } = await supabase
    .from("episode_pages")
    .select("*")
    .eq("episode_id", episodeId)
    .order("page_order", { ascending: true });

const { data: allEpisodes } = await supabase
    .from("episodes")
    .select("id, episode_number, title")
    .eq("series_id", episode.series_id)
    .eq("is_published", true)
    .order("episode_number", { ascending: true });
  const currentIndex =
    allEpisodes?.findIndex((ep) => ep.id === episode.id) ?? -1;
  const prevEpisode =
    currentIndex > 0 && allEpisodes ? allEpisodes[currentIndex - 1] : null;
  const nextEpisode =
    allEpisodes && currentIndex >= 0 && currentIndex < allEpisodes.length - 1
      ? allEpisodes[currentIndex + 1]
      : null;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-20 bg-neutral-950/90 backdrop-blur border-b border-neutral-800 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="truncate">
            <Link
              href={"/series/" + episode.series_id}
              className="text-xs text-neutral-400 hover:text-amber-400 uppercase tracking-wider truncate transition"
            >
              ← {episode.series?.title || "Back to Series"}
            </Link>
            <h1 className="text-sm sm:text-base font-semibold truncate">
              Ep. {episode.episode_number}: {episode.title}
            </h1>
          </div>
          <Link
            href="/studio"
            className="shrink-0 text-xs px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 transition"
          >
            Creator Studio
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto bg-black">
        {pages && pages.length > 0 ? (
          <div className="flex flex-col">
            {pages.map((page) => (
              <img
                key={page.id}
                src={page.image_url}
                alt={`Page ${page.page_order}`}
                className="w-full h-auto block select-none"
                loading={page.page_order <= 2 ? "eager" : "lazy"}
              />
            ))}
          </div>
        ) : (
          <div className="py-24 text-center text-neutral-500">
            No panels uploaded for this episode yet.
          </div>
        )}
      </main> 
      <footer className="max-w-2xl mx-auto px-4 py-10 flex items-center justify-between gap-4 border-t border-neutral-900">
        {prevEpisode ? (
          <Link
            href={"/read/" + prevEpisode.id}
            className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-sm transition"
          >
            ← Ep. {prevEpisode.episode_number}
          </Link>
        ) : (
          <span className="px-4 py-2 text-sm text-neutral-600">← First</span>
        )}

        <Link
          href={"/series/" + episode.series_id}
          className="text-xs text-neutral-400 hover:text-white underline transition"
        >
          All Episodes
        </Link>

        {nextEpisode ? (
          <Link
            href={"/read/" + nextEpisode.id}
            className="px-4 py-2 rounded bg-amber-500 text-black font-medium hover:bg-amber-400 text-sm transition"
          >
            Ep. {nextEpisode.episode_number} →
          </Link>
        ) : (
          <span className="px-4 py-2 text-sm text-neutral-600">Latest</span>
        )}
      </footer>
        ) : (
          <span />
        )}
      </footer>
    </div>
  );
}
