import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useLikes, LIKED_ITEMS_QK } from "@/contexts/LikesContext";
import { UpdateCard } from "@/components/UpdateCard";
import { RegulationCard } from "@/components/RegulationCard";
import type { Update } from "@workspace/api-client-react";
import type { LikedItems, LikedNews } from "@/lib/likesTypes";
import { Heart, Loader2, Newspaper, Activity, ExternalLink, Building2, Zap, Scale } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn, decodeHtml } from "@/lib/utils";
import { Link } from "wouter";
import { supabase } from "@/lib/supabaseClient";

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { authorization: `Bearer ${token}` } : {};
}

type Tab = "updates" | "news" | "regulations";

function LikedNewsCard({ item }: { item: LikedNews }) {
  const { isLiked, toggle } = useLikes();
  const liked = isLiked("news", item.id);

  return (
    <div className="group relative flex flex-col bg-card rounded-2xl border border-border p-5 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5">

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          {item.highInterest && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border bg-amber/10 border-amber/30 text-amber">
              <Zap className="w-3 h-3" />
              High Interest
            </span>
          )}
          <span className="text-xs px-2.5 py-1 rounded-full border bg-secondary border-border text-muted-foreground font-medium capitalize">
            {item.credibilityRating}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground">
            {item.publishedAt
              ? formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })
              : formatDistanceToNow(new Date(item.detectedAt), { addSuffix: true })}
          </span>
          <button
            onClick={() => toggle("news", item.id)}
            className={cn(
              "p-1.5 rounded-lg transition-all",
              liked ? "text-raspberry hover:text-raspberry/80" : "text-muted-foreground hover:text-raspberry"
            )}
            title={liked ? "Unlike" : "Like"}
          >
            <Heart className={cn("w-4 h-4", liked && "fill-current")} />
          </button>
        </div>
      </div>

      <h3 className="text-base font-display font-bold text-foreground mb-2 leading-snug group-hover:text-primary transition-colors">
        {decodeHtml(item.title)}
      </h3>

      {item.summary && (
        <p className="text-sm text-muted-foreground leading-relaxed mb-3 line-clamp-3">
          {decodeHtml(item.summary)}
        </p>
      )}

      {item.mentionedVendors && item.mentionedVendors.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {item.mentionedVendors.map(v => (
            <span key={v} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">
              <Building2 className="w-2.5 h-2.5" />
              {v}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto pt-3 border-t border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Newspaper className="w-3.5 h-3.5" />
          <span>{item.sourceName}</span>
        </div>
        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors bg-secondary px-3 py-1.5 rounded-lg border border-transparent hover:border-primary/20"
          >
            Source <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}

export default function Liked() {
  const [tab, setTab] = useState<Tab>("updates");

  const { data, isLoading } = useQuery<LikedItems>({
    queryKey: LIKED_ITEMS_QK,
    queryFn: async ({ signal }) => {
      const res = await fetch("/api/v1/likes/items", { signal, headers: await authHeaders() });
      if (!res.ok) throw new Error("Failed to load liked items");
      return res.json();
    },
    staleTime: 10000,
  });

  const updates = data?.updates ?? [];
  const news = data?.news ?? [];
  const regulations = data?.regulations ?? [];
  const total = updates.length + news.length + regulations.length;

  return (
    <Layout>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Heart className="w-6 h-6 text-raspberry fill-raspberry" />
          <h1 className="text-3xl font-display font-bold text-foreground">Saved</h1>
          {total > 0 && (
            <span className="text-sm font-semibold px-2.5 py-1 rounded-full bg-raspberry/10 border border-raspberry/20 text-raspberry">
              {total}
            </span>
          )}
        </div>
        <p className="text-muted-foreground">Stories and updates you've liked, saved for later.</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-8 p-1 bg-card/50 border border-border rounded-2xl w-full sm:w-fit max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(["updates", "news", "regulations"] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex items-center justify-center gap-1.5 sm:gap-2 flex-1 sm:flex-none shrink-0 whitespace-nowrap px-2 sm:px-5 py-2.5 rounded-xl text-sm font-medium transition-all",
              tab === t
                ? "bg-background text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="hidden sm:inline-flex">
              {t === "updates" ? <Activity className="w-4 h-4" /> : t === "news" ? <Newspaper className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
            </span>
            <span className="sm:hidden">{t === "updates" ? "Updates" : t === "news" ? "News" : "Regulation"}</span>
            <span className="hidden sm:inline">{t === "updates" ? "Intelligence Updates" : t === "news" ? "News & Gossip" : "Regulation & Policy"}</span>
            {!isLoading && (
              <span className={cn(
                "text-xs px-1.5 py-0.5 rounded-full font-semibold",
                tab === t ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
              )}>
                {t === "updates" ? updates.length : t === "news" ? news.length : regulations.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : total === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 px-4 text-muted-foreground bg-card/20 border border-dashed border-border rounded-3xl">
          <Heart className="w-14 h-14 mb-5 opacity-10" />
          <p className="text-xl font-semibold text-foreground mb-2">Nothing saved yet</p>
          <p className="text-sm text-center max-w-sm mb-6">
            Hit the heart icon on any update or news story to save it here for later.
          </p>
          <div className="flex gap-3 flex-wrap justify-center">
            <Link href="/feed" className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
              Browse Intelligence Feed
            </Link>
            <Link href="/news" className="px-4 py-2 rounded-xl bg-secondary border border-border text-sm font-medium hover:bg-secondary/80 transition-colors text-foreground">
              Browse News
            </Link>
            <Link href="/regulation" className="px-4 py-2 rounded-xl bg-secondary border border-border text-sm font-medium hover:bg-secondary/80 transition-colors text-foreground">
              Browse Regulation & Policy
            </Link>
          </div>
        </div>
      ) : tab === "updates" ? (
        updates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-card/20 border border-dashed border-border rounded-3xl">
            <Activity className="w-10 h-10 mb-4 opacity-20" />
            <p className="text-base font-medium text-foreground mb-1">No saved updates</p>
            <p className="text-sm">Like updates from the <Link href="/feed" className="text-primary hover:underline">Intelligence Feed</Link> to see them here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {updates.map(u => (
              <UpdateCard key={u.id} update={u as unknown as Update} />
            ))}
          </div>
        )
      ) : tab === "news" ? (
        news.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-card/20 border border-dashed border-border rounded-3xl">
            <Newspaper className="w-10 h-10 mb-4 opacity-20" />
            <p className="text-base font-medium text-foreground mb-1">No saved news</p>
            <p className="text-sm">Like news stories from the <Link href="/news" className="text-primary hover:underline">News & Gossip</Link> page to see them here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {news.map(item => (
              <LikedNewsCard key={item.id} item={item} />
            ))}
          </div>
        )
      ) : (
        regulations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-card/20 border border-dashed border-border rounded-3xl">
            <Scale className="w-10 h-10 mb-4 opacity-20" />
            <p className="text-base font-medium text-foreground mb-1">No saved regulation items</p>
            <p className="text-sm">Save items from <Link href="/regulation" className="text-primary hover:underline">Regulation & Policy</Link> to see them here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {regulations.map(item => (
              <RegulationCard key={item.id} item={item} />
            ))}
          </div>
        )
      )}
    </Layout>
  );
}
