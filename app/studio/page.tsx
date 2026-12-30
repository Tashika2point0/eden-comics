"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type SeriesItem = {
  id: string;
  title: string;
  description?: string | null;
  cover_image_url?: string | null;
};
type EpisodeItem = {
  id: string;
  series_id: string;
  title: string;
  episode_number?: number | null;
  is_published?: boolean | null;
};
type EpisodePageItem = {
  id: string;
  episode_id: string;
  page_order: number;
  image_url: string;
};

export default function StudioPage() {  
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [seriesList, setSeriesList] = useState<SeriesItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [agreedToTermsAt, setAgreedToTermsAt] = useState<string | null>(null);
const [termsChecked, setTermsChecked] = useState(false);
// Creator profile state
const [penName, setPenName] = useState("");
const [bio, setBio] = useState("");
const [websiteUrl, setWebsiteUrl] = useState("");
const [instagramUrl, setInstagramUrl] = useState("");
const [twitterUrl, setTwitterUrl] = useState("");  
const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
const [avatarFile, setAvatarFile] = useState<File | null>(null);
const [savingProfile, setSavingProfile] = useState(false);
  // Create series state
  const [seriesTitle, setSeriesTitle] = useState("");
  const [seriesDescription, setSeriesDescription] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [creatingSeries, setCreatingSeries] = useState(false);
  const [updatingCover, setUpdatingCover] = useState(false);
  const [editSeriesTitle, setEditSeriesTitle] = useState("");
  const [editSeriesDescription, setEditSeriesDescription] = useState("");
  const [updatingSeries, setUpdatingSeries] = useState(false);
  const [deletingSeries, setDeletingSeries] = useState(false);
  // Publish episode state
  const [selectedSeriesId, setSelectedSeriesId] = useState("");
  const [episodeNumber, setEpisodeNumber] = useState(1);
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [panelFiles, setPanelFiles] = useState<File[]>([]);
  const [publishingEpisode, setPublishingEpisode] = useState(false);
const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  // Episode edit state
  const [editingEpisodeId, setEditingEpisodeId] = useState<string | null>(null);
  const [editEpisodeTitle, setEditEpisodeTitle] = useState("");
  const [editEpisodeNumber, setEditEpisodeNumber] = useState<string>("1");
  const [savingEpisodeEdit, setSavingEpisodeEdit] = useState(false);
  // Panel management state
  const [managingEpisodeId, setManagingEpisodeId] = useState<string | null>(null);
  const [episodePanels, setEpisodePanels] = useState<EpisodePageItem[]>([]);
  const [loadingPanels, setLoadingPanels] = useState(false);
  const [savingPanels, setSavingPanels] = useState(false);
  const [uploadingPanels, setUploadingPanels] = useState(false);
  async function loadStudioData() {
    const { data: userData } = await supabase.auth.getUser();
    const currentUserId = userData?.user?.id ?? null;
    setUserId(currentUserId);
    if (currentUserId) {
      const { data: profileData } = await supabase
        .from("users")
        .select("agreed_to_terms_at, username, avatar_url, bio, website_url, instagram_url, twitter_url")
        .eq("id", currentUserId)
        .maybeSingle();

      setAgreedToTermsAt(profileData?.agreed_to_terms_at ?? null);
      setPenName(profileData?.username ?? "");
      setAvatarUrl(profileData?.avatar_url ?? null);
      setBio(profileData?.bio ?? "");
      setWebsiteUrl(profileData?.website_url ?? "");
    setInstagramUrl(profileData?.instagram_url ?? "");
    setTwitterUrl(profileData?.twitter_url ?? "");

    }

    const { data: seriesData } = await supabase
      .from("series")
      .select("id, title, description, cover_image_url")
      .order("title", { ascending: true });

    const list = seriesData ?? [];
    setSeriesList(list);
    if (list.length > 0 && !selectedSeriesId) {
      setSelectedSeriesId(list[0].id);
    }
  }
async function loadEpisodes(seriesId: string) {
  if (!seriesId) {
    setEpisodes([]);
    return;
  }

  const { data, error } = await supabase
    .from("episodes")
    .select("*")
    .eq("series_id", seriesId)
    .order("episode_number", { ascending: true });

  if (error) {
    setErrorMessage(error.message);
    return;
  }

  setEpisodes(data ?? []);
}

useEffect(() => {
  loadEpisodes(selectedSeriesId);
}, [selectedSeriesId]);
  useEffect(() => {
    const current = seriesList.find((s) => s.id === selectedSeriesId);
    setEditSeriesTitle(current?.title ?? "");
    setEditSeriesDescription(current?.description ?? "");
  }, [selectedSeriesId, seriesList]);
  useEffect(() => {
    loadStudioData();
  }, []);
  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (!userId) {
      setErrorMessage("Please sign in before updating your creator profile.");
      return;
    }

    const cleanPenName = penName.trim();
    if (!cleanPenName) {
      setErrorMessage("Please enter a creator pen name.");
      return;
    }

    setSavingProfile(true);
    try {
      let nextAvatarUrl = avatarUrl;

      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop()?.toLowerCase() || "png";
        const filePath = `avatars/${userId}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("comic-assets")
          .upload(filePath, avatarFile, { upsert: true });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const { data: publicUrlData } = supabase.storage
          .from("comic-assets")
          .getPublicUrl(filePath);

        if (avatarUrl) {
          const marker = "/comic-assets/";
          const idx = avatarUrl.indexOf(marker);
          if (idx !== -1) {
            const oldPath = avatarUrl.slice(idx + marker.length);
            await supabase.storage.from("comic-assets").remove([oldPath]);
          }
        }

        nextAvatarUrl = publicUrlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("users")
        .update({
          username: cleanPenName,
          avatar_url: nextAvatarUrl,
          bio: bio.trim() || null,
          website_url: websiteUrl.trim() || null,
       instagram_url: instagramUrl.trim() || null,
       twitter_url: twitterUrl.trim() || null,
        })
        .eq("id", userId);

      if (updateError) {
        if (updateError.code === "23505") {
          throw new Error("That pen name is already taken. Please choose another.");
        }
        throw new Error(updateError.message);
      }

      setPenName(cleanPenName); 
      setBio(bio.trim());
      setWebsiteUrl(websiteUrl.trim());
      setInstagramUrl(instagramUrl.trim());
      setTwitterUrl(twitterUrl.trim());
      setAvatarUrl(nextAvatarUrl);
      setAvatarFile(null);
      setStatusMessage("Creator profile updated.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update profile.";
      setErrorMessage(message);
    } finally {
      setSavingProfile(false);
    }
  }
async function handleUpdateSeries(e?: React.FormEvent) {
    e?.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (!userId || !selectedSeriesId) {
      setErrorMessage("Please select a series first.");
      return;
    }

    const cleanTitle = editSeriesTitle.trim();
    if (!cleanTitle) {
      setErrorMessage("Please enter a series title.");
      return;
    }

    setUpdatingSeries(true);
    try {
      const { error } = await supabase
        .from("series")
        .update({
          title: cleanTitle,
          description: editSeriesDescription.trim() || null,
        })
        .eq("id", selectedSeriesId)
        .eq("creator_id", userId);

      if (error) throw new Error(error.message);

      setSeriesList((prev) =>
        prev.map((item) =>
          item.id === selectedSeriesId
            ? {
                ...item,
                title: cleanTitle,
                description: editSeriesDescription.trim() || null,
              }
            : item
        )
      );
      setStatusMessage("Series updated.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update series.";
      setErrorMessage(message);
    } finally {
      setUpdatingSeries(false);
    }
  }

  async function handleDeleteSeries() {
    setStatusMessage(null);
    setErrorMessage(null);

    if (!userId || !selectedSeriesId) {
      setErrorMessage("Please select a series first.");
      return;
    }

    const confirmed = window.confirm(
      "Delete this series and its episodes? This cannot be undone."
    );
    if (!confirmed) return;

    setDeletingSeries(true);
    try {
      const { error } = await supabase
        .from("series")
        .delete()
        .eq("id", selectedSeriesId)
        .eq("creator_id", userId);

      if (error) throw new Error(error.message);

      const remaining = seriesList.filter((item) => item.id !== selectedSeriesId);
      setSeriesList(remaining);
      setSelectedSeriesId(remaining[0]?.id ?? "");
      setEpisodes([]);
      setStatusMessage("Series deleted.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete series.";
      setErrorMessage(message);
    } finally {
      setDeletingSeries(false);
    }
  }
 function startEditingEpisode(ep: EpisodeItem) {
    setEditingEpisodeId(ep.id);
    setEditEpisodeTitle(ep.title);
    setEditEpisodeNumber(String(ep.episode_number ?? 1));
    setStatusMessage(null);
    setErrorMessage(null);
  }

  async function handleSaveEpisodeEdit() {
    if (!editingEpisodeId || !selectedSeriesId) return;

    const cleanTitle = editEpisodeTitle.trim();
    if (!cleanTitle) {
      setErrorMessage("Please enter an episode title.");
      return;
    }

    const num = Number(editEpisodeNumber);
    if (!Number.isFinite(num) || num < 1) {
      setErrorMessage("Episode number must be 1 or higher.");
      return;
    }

    setSavingEpisodeEdit(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const { error } = await supabase
        .from("episodes")
        .update({
          title: cleanTitle,
          episode_number: num,
        })
        .eq("id", editingEpisodeId)
        .eq("series_id", selectedSeriesId);

      if (error) throw new Error(error.message);

      await loadEpisodes(selectedSeriesId);
      setEditingEpisodeId(null);
      setStatusMessage("Episode updated.");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update episode."
      );
    } finally {
      setSavingEpisodeEdit(false);
    }
  } 
 async function loadEpisodePanels(episodeId: string) {
    setLoadingPanels(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from("episode_pages")
        .select("id, episode_id, page_order, image_url")
        .eq("episode_id", episodeId)
        .order("page_order", { ascending: true });

      if (error) throw new Error(error.message);
      setEpisodePanels((data ?? []) as EpisodePageItem[]);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load panels."
      );
    } finally {
      setLoadingPanels(false);
    }
  }

  async function toggleManagePanels(episodeId: string) {
    if (managingEpisodeId === episodeId) {
      setManagingEpisodeId(null);
      setEpisodePanels([]);
      return;
    }
    setManagingEpisodeId(episodeId);
    await loadEpisodePanels(episodeId);
  }

  async function handleMovePanel(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= episodePanels.length) return;

    const reordered = [...episodePanels];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const normalized = reordered.map((panel, i) => ({
      ...panel,
      page_order: i + 1,
    }));

    setEpisodePanels(normalized);
    setSavingPanels(true);
    setErrorMessage(null);

    try {
      for (const panel of normalized) {
        const { error } = await supabase
          .from("episode_pages")
          .update({ page_order: panel.page_order })
          .eq("id", panel.id);
        if (error) throw new Error(error.message);
      }
      setStatusMessage("Panel order updated.");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reorder panels."
      );
    } finally {
      setSavingPanels(false);
    }
  }

  async function handleAddPanels(episodeId: string, files: FileList | null) {
    if (!files || files.length === 0 || !userId) return;

    setUploadingPanels(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const startOrder =
        episodePanels.reduce((max, p) => Math.max(max, p.page_order), 0) + 1;

      const rowsToInsert: {
        episode_id: string;
        page_order: number;
        image_url: string;
      }[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `episodes/${userId}/${episodeId}/page-${startOrder + i}-${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("comic-assets")
          .upload(path, file);

        if (uploadError) throw new Error(uploadError.message);

        const { data: publicUrlData } = supabase.storage
          .from("comic-assets")
          .getPublicUrl(path);

        rowsToInsert.push({
          episode_id: episodeId,
          page_order: startOrder + i,
          image_url: publicUrlData.publicUrl,
        });
      }

      const { error: insertError } = await supabase
        .from("episode_pages")
        .insert(rowsToInsert);

      if (insertError) throw new Error(insertError.message);

      await loadEpisodePanels(episodeId);
      setStatusMessage("Panels added.");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload panels."
      );
    } finally {
      setUploadingPanels(false);
    }
  }

  async function handleDeletePanel(panel: EpisodePageItem) {
    const confirmed = window.confirm(
      `Delete panel #${panel.page_order}? This cannot be undone.`
    );
    if (!confirmed) return;

    setSavingPanels(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const marker = "/comic-assets/";
      const idx = panel.image_url.indexOf(marker);
      if (idx !== -1) {
        const storagePath = panel.image_url
          .slice(idx + marker.length)
          .split("?")[0];
        if (storagePath) {
          await supabase.storage.from("comic-assets").remove([storagePath]);
        }
      }

      const { error } = await supabase
        .from("episode_pages")
        .delete()
        .eq("id", panel.id);
      if (error) throw new Error(error.message);

      const remaining = episodePanels
        .filter((p) => p.id !== panel.id)
        .map((p, i) => ({ ...p, page_order: i + 1 }));

      for (const p of remaining) {
        await supabase
          .from("episode_pages")
          .update({ page_order: p.page_order })
          .eq("id", p.id);
      }

      setEpisodePanels(remaining);
      setStatusMessage("Panel deleted.");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete panel."
      );
    } finally {
      setSavingPanels(false);
    }
  } 
  async function handleCreateSeries(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (!userId) {
      setErrorMessage("Please sign in before creating a series.");
      return;
    }

    if (!seriesTitle.trim()) {
      setErrorMessage("Please enter a series title.");
      return;
    }
    if (!agreedToTermsAt && !termsChecked) {
   setErrorMessage("Please accept the Creator Disclosure & Pen-Name Privacy Agreement before creating a series.");
   return;
 }

    setCreatingSeries(true);
    try {
      if (!agreedToTermsAt) {
        const agreedTimestamp = new Date().toISOString();
        const { error: termsError } = await supabase
          .from("users")
          .update({ agreed_to_terms_at: agreedTimestamp })
          .eq("id", userId);

        if (termsError) {
          throw new Error(termsError.message);
        }

        setAgreedToTermsAt(agreedTimestamp);
      }
      let coverImageUrl: string | null = null;

      if (coverFile) {
        const ext = coverFile.name.split(".").pop()?.toLowerCase() || "png";
        const filePath = `covers/${userId}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("comic-assets")
          .upload(filePath, coverFile, { upsert: false });

        if (uploadError) {
          throw new Error(`Cover upload failed: ${uploadError.message}`);
        }

        const { data: publicUrlData } = supabase.storage
          .from("comic-assets")
          .getPublicUrl(filePath);

        coverImageUrl = publicUrlData.publicUrl;
      }

      const { data: created, error: insertError } = await supabase
        .from("series")
        .insert({
          creator_id: userId,
          title: seriesTitle.trim(),
          description: seriesDescription.trim() || null,
          cover_image_url: coverImageUrl,
        })
        .select("id, title")
        .single();

      if (insertError) {
        throw new Error(`Error creating series: ${insertError.message}`);
      }

      setSeriesTitle("");
      setSeriesDescription("");
      setCoverFile(null);
      setStatusMessage(`Created series "${created.title}".`);
      await loadStudioData();
      if (created?.id) {
        setSelectedSeriesId(created.id);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create series."
      );
    } finally {
      setCreatingSeries(false);
    }
  }

  async function handlePublishEpisode(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (!selectedSeriesId) {
      setErrorMessage("Please select a series first.");
      return;
    }

    if (!episodeTitle.trim()) {
      setErrorMessage("Please enter an episode title.");
      return;
    }

    if (panelFiles.length === 0) {
      setErrorMessage("Please select at least one comic panel.");
      return;
    }

    setPublishingEpisode(true);
    try {
      const { data: episodeRow, error: epError } = await supabase
        .from("episodes")
        .insert({
  series_id: selectedSeriesId,
  episode_number: Number(episodeNumber) || 1,
  title: episodeTitle.trim(),
  is_published: true, // or false to save as Draft first
})
        .select("id")
        .single();

      if (epError || !episodeRow) {
        throw new Error(
          `Error creating episode: ${epError?.message || "Unknown error"}`
        );
      }

      const sortedFiles = [...panelFiles].sort((a, b) =>
        a.name.localeCompare(b.name)
      );

      for (let i = 0; i < sortedFiles.length; i++) {
        const file = sortedFiles[i];
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        const storagePath = `episodes/${userId}/${episodeRow.id}/page-${i + 1}-${Date.now()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from("comic-assets")
          .upload(storagePath, file, { upsert: false });

        if (uploadErr) {
          throw new Error(
            `Panel ${i + 1} upload failed: ${uploadErr.message}`
          );
        }

        const { data: urlData } = supabase.storage
          .from("comic-assets")
          .getPublicUrl(storagePath);

        const { error: pageErr } = await supabase
          .from("episode_pages")
          .insert({
            episode_id: episodeRow.id,
            page_order: i + 1,
            image_url: urlData.publicUrl,
          });

        if (pageErr) {
          throw new Error(`Error saving page ${i + 1}: ${pageErr.message}`);
        }
      }

      setEpisodeTitle("");
      setPanelFiles([]);
      setEpisodeNumber((prev) => Number(prev || 1) + 1);
      setStatusMessage(
        `Published episode with ${sortedFiles.length} panel(s).`
      );
      await loadEpisodes(selectedSeriesId);    
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to publish episode."
      );
    } finally {
      setPublishingEpisode(false);
    }
  }
async function handleUpdateSeriesCover(file: File) {
    if (!selectedSeriesId || !userId) return;
    setUpdatingCover(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `covers/${userId}/${selectedSeriesId}-${Date.now()}.${ext}`;
      const bucket = "comic-assets";

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      const coverUrl = publicUrlData.publicUrl;

      const { error: updateError } = await supabase
        .from("series")
        .update({ cover_image_url: coverUrl })
        .eq("id", selectedSeriesId);

      if (updateError) throw updateError;

      setSeriesList((prev) =>
        prev.map((s) =>
          s.id === selectedSeriesId ? { ...s, cover_image_url: coverUrl } : s
        )
      );
      setStatusMessage("Series cover updated.");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update cover."
      );
    } finally {
      setUpdatingCover(false);
    }
  }
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="border-b border-neutral-800 px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Eden Comics — Creator Studio</h1>
            <p className="text-xs text-neutral-400">
              Create a new series and batch-upload vertical-scroll comic panels.
            </p>
          </div>
          <Link
            href="/"
            className="text-xs px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700"
          >
            Browse Home
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {errorMessage && (
          <div className="p-4 rounded border border-red-800 bg-red-950/50 text-sm text-red-200">
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="p-4 rounded border border-emerald-800 bg-emerald-950/50 text-sm text-emerald-200">
            {statusMessage}
          </div>
        )}
<section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Creator Profile (Pen Name)</h2>
              <p className="text-xs text-neutral-400">
                Displayed publicly on your series while keeping your private account details hidden.
              </p>
            </div>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={penName || "Creator avatar"}
                className="h-12 w-12 rounded-full object-cover border border-neutral-700"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-sm font-semibold text-neutral-300">
                {(penName || "C").charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Public Pen Name
              </label>
              <input
                type="text"
                value={penName}
                onChange={(e) => setPenName(e.target.value)}
                placeholder="Enter your pen name"
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
              />
            </div>
<div>
            <label className="block text-sm text-neutral-300 mb-1">
              Creator Bio (optional)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell readers a bit about yourself and your comics..."
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>
            <div>
            <label className="block text-sm text-neutral-300 mb-1">
              Website URL (optional)
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourwebsite.com"
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-300 mb-1">
              Instagram URL (optional)
            </label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/yourhandle"
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-300 mb-1">
              X / Twitter URL (optional)
            </label>
            <input
              type="url"
              value={twitterUrl}
              onChange={(e) => setTwitterUrl(e.target.value)}
              placeholder="https://x.com/yourhandle"
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>
            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Creator Avatar (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-neutral-300 file:mr-4 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-neutral-800 file:text-neutral-200 hover:file:bg-neutral-700"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 rounded bg-white text-black text-sm font-medium hover:bg-neutral-200 disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </section>
        <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
          <h2 className="text-lg font-semibold">1. Create a New Series</h2>
          <form onSubmit={handleCreateSeries} className="space-y-4">
            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Series Title
              </label>
              <input
                type="text"
                value={seriesTitle}
                onChange={(e) => setSeriesTitle(e.target.value)}
                placeholder="Enter series title"
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={seriesDescription}
                onChange={(e) => setSeriesDescription(e.target.value)}
                placeholder="Series synopsis..."
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Cover Image (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-neutral-300 file:mr-4 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-neutral-800 file:text-neutral-200 hover:file:bg-neutral-700"
              />
            </div>
{!agreedToTermsAt && (
        <label className="flex items-start gap-2.5 rounded border border-neutral-800 bg-neutral-950/70 p-3 text-xs text-neutral-300">
          <input
            type="checkbox"
            checked={termsChecked}
            onChange={(e) => setTermsChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-neutral-600 bg-neutral-900"
          />
          <span>
            I confirm I hold the rights or permissions to publish this series, will follow Eden Comics content guidelines, and understand my chosen pen name is displayed publicly while private account details remain protected under the Creator Disclosure &amp; Pen-Name Privacy Agreement.
          </span>
        </label>
      )}
            <button
              type="submit"
              disabled={creatingSeries}
              className="px-4 py-2 rounded bg-white text-black text-sm font-medium hover:bg-neutral-200 disabled:opacity-50"
            >
              {creatingSeries ? "Creating..." : "Create Series"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 space-y-4">
          <h2 className="text-lg font-semibold">2. Publish an Episode</h2>
          <form onSubmit={handlePublishEpisode} className="space-y-4">
            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Select Series
              </label>
              <select
                value={selectedSeriesId}
                onChange={(e) => setSelectedSeriesId(e.target.value)}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
              >
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
{selectedSeriesId && (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 space-y-4">
          <h3 className="text-base font-semibold">Edit Selected Series</h3>

          <div>
            <label className="block text-sm text-neutral-300 mb-1">Title</label>
            <input
              type="text"
              value={editSeriesTitle}
              onChange={(e) => setEditSeriesTitle(e.target.value)}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-300 mb-1">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={editSeriesDescription}
              onChange={(e) => setEditSeriesDescription(e.target.value)}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUpdateSeries}
              disabled={updatingSeries}
              className="rounded bg-amber-500 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {updatingSeries ? "Saving..." : "Save Series Changes"}
            </button>

            <button
              type="button"
              onClick={handleDeleteSeries}
              disabled={deletingSeries}
              className="rounded border border-red-500/60 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-950/50 disabled:opacity-50"
            >
              {deletingSeries ? "Deleting..." : "Delete Series"}
            </button>
          </div>
        </div>
      )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-neutral-300 mb-1">
                  Episode Number
                </label>
                <input
                  type="number"
                  min={1}
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(Number(e.target.value))}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm text-neutral-300 mb-1">
                  Episode Title
                </label>
                <input
                  type="text"
                  value={episodeTitle}
                  onChange={(e) => setEpisodeTitle(e.target.value)}
                  placeholder="Episode 1: ..."
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-neutral-300 mb-1">
                Comic Panels (select in order)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setPanelFiles(Array.from(e.target.files ?? []))
                }
                className="block w-full text-sm text-neutral-300 file:mr-4 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-neutral-800 file:text-neutral-200 hover:file:bg-neutral-700"
              />
              {panelFiles.length > 0 && (
                <p className="text-xs text-neutral-400 mt-1">
                  {panelFiles.length} panel(s) selected
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={publishingEpisode}
              className="px-4 py-2 rounded bg-amber-500 text-black text-sm font-medium hover:bg-amber-400 disabled:opacity-50"
            >
              {publishingEpisode ? "Publishing..." : "Publish Episode"}
            </button>
          </form>
        </section>
        <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 space-y-3">
  <div className="flex items-center justify-between gap-3">
  <h2 className="text-base font-semibold">Episodes in Selected Series</h2>
  <label className="inline-flex items-center gap-2 rounded border border-neutral-700 px-3 py-1.5 text-xs cursor-pointer hover:bg-neutral-800">
    <span>{updatingCover ? "Uploading..." : "Replace Cover"}</span>
    <input
      type="file"
      accept="image/*"
      className="hidden"
      disabled={updatingCover || !selectedSeriesId}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) void handleUpdateSeriesCover(file);
        e.currentTarget.value = "";
      }}
    />
  </label>
</div>
  {episodes.length === 0 ? (
    <p className="text-sm text-neutral-400">No episodes for this series yet.</p>
  ) : (
    episodes.map((ep) => (
      <div
        key={ep.id}
       className="flex flex-col gap-3 rounded border border-neutral-800 bg-neutral-950 px-3 py-2" 
      >
        <div className="flex flex-wrap items-center justify-between gap-3"><div>
          <p className="text-sm font-medium">
            {ep.episode_number ? `Ep. ${ep.episode_number} — ` : ""}
            {ep.title} </p>
          <p className={`text-xs font-medium ${ep.is_published === false ? "text-amber-400" : "text-emerald-400"}`}>
  {ep.is_published === false ? "Draft" : "Published"}
</p>
        </div>
        <div className="flex gap-2">
          <button
  type="button"
  onClick={() => startEditingEpisode(ep)}
  className="rounded border border-neutral-600 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800"
>
  Edit
</button>
     <button
              type="button"
              onClick={() => void toggleManagePanels(ep.id)}
              className="rounded border border-neutral-600 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800"
            >
              {managingEpisodeId === ep.id ? "Close Panels" : "Panels"}
            </button>     
          <button
            type="button"
            onClick={async () => {
              await supabase
                .from("episodes")
                .update({ is_published: !(ep.is_published ?? true) })
                .eq("id", ep.id);
              await loadEpisodes(selectedSeriesId);
            }}
            className="rounded border border-neutral-700 px-2.5 py-1 text-xs hover:bg-neutral-800"
          >
            {ep.is_published === false ? "Publish" : "Unpublish"}
          </button>
          <button
            type="button"
onClick={async () => {
  const confirmed = window.confirm(
    `Delete "${ep.title || "this episode"}"? This cannot be undone.`
  );
  if (!confirmed) return;

  const { data: pages } = await supabase
    .from("episode_pages")
    .select("image_url")
    .eq("episode_id", ep.id);

  const filePaths = (pages ?? [])
    .map((p) => {
      const val = p.image_url;
      if (!val) return null;
      const marker = "/comic-assets/";
      const idx = val.indexOf(marker);
      return idx !== -1 ? val.slice(idx + marker.length).split("?")[0] : val;
    })
    .filter((path): path is string => Boolean(path));

  if (filePaths.length > 0) {
    await supabase.storage.from("comic-assets").remove(filePaths);
  }

  await supabase.from("episode_pages").delete().eq("episode_id", ep.id);
  await supabase.from("episodes").delete().eq("id", ep.id);
  await loadEpisodes(selectedSeriesId);
}}
className="rounded border border-red-800 px-2.5 py-1 text-xs text-red-300 hover:bg-red-950/40"
>
Delete
</button>
</div>
</div>
{editingEpisodeId === ep.id && (
  <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-neutral-700 bg-neutral-900/70 p-3">
    <input
      type="number"
      min={1}
      value={editEpisodeNumber}
      onChange={(e) => setEditEpisodeNumber(e.target.value)}
      placeholder="Ep #"
      className="w-20 rounded border border-neutral-700 bg-neutral-950 px-2 py-1.5 text-sm text-white"
    />
    <input
      type="text"
      value={editEpisodeTitle}
      onChange={(e) => setEditEpisodeTitle(e.target.value)}
      placeholder="Episode title"
      className="min-w-[200px] flex-1 rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-sm text-white"
    />
    <button
      type="button"
      disabled={savingEpisodeEdit}
      onClick={() => void handleSaveEpisodeEdit()}
      className="rounded bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-200 disabled:opacity-50"
    >
      {savingEpisodeEdit ? "Saving..." : "Save"}
    </button>
    <button
      type="button"
      disabled={savingEpisodeEdit}
      onClick={() => setEditingEpisodeId(null)}
      className="rounded border border-neutral-600 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800 disabled:opacity-50"
    >
      Cancel
    </button>
  </div>
)}            
{managingEpisodeId === ep.id && (
          <div className="mt-2 space-y-3 rounded border border-neutral-700 bg-neutral-900/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-neutral-200">
                Manage Panels ({episodePanels.length})
              </p>
              <label className="cursor-pointer rounded bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-200">
                {uploadingPanels ? "Uploading..." : "Add Panels"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingPanels}
                  className="hidden"
                  onChange={(e) => {
                    void handleAddPanels(ep.id, e.target.files);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>

            {loadingPanels ? (
              <p className="text-xs text-neutral-400">Loading panels...</p>
            ) : episodePanels.length === 0 ? (
              <p className="text-xs text-neutral-400">No panels in this episode yet.</p>
            ) : (
              <div className="space-y-2">
                {episodePanels.map((panel, idx) => (
                  <div
                    key={panel.id}
                    className="flex items-center justify-between gap-3 rounded border border-neutral-800 bg-neutral-950 p-2"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 text-xs font-semibold text-neutral-400">
                        #{panel.page_order}
                      </span>
                      <img
                        src={panel.image_url}
                        alt={`Panel ${panel.page_order}`}
                        className="h-14 w-14 rounded object-cover"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={savingPanels || idx === 0}
                        onClick={() => void handleMovePanel(idx, -1)}
                        className="rounded border border-neutral-700 px-2 py-1 text-xs text-neutral-200 hover:bg-neutral-800 disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={savingPanels || idx === episodePanels.length - 1}
                        onClick={() => void handleMovePanel(idx, 1)}
                        className="rounded border border-neutral-700 px-2 py-1 text-xs text-neutral-200 hover:bg-neutral-800 disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        disabled={savingPanels}
                        onClick={() => void handleDeletePanel(panel)}
                        className="rounded border border-red-800 px-2.5 py-1 text-xs text-red-300 hover:bg-red-950/60 disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}    
      </div>
    ))
  )}
</section>      </main>
    </div>
  );
}
