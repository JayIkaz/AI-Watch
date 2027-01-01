import { Link, useParams } from "wouter";
import { useGetUpdate, useListUpdates, getGetUpdateQueryKey, getListUpdatesQueryKey, ApiError } from "@workspace/api-client-react";
import { ArrowLeft, ExternalLink, Heart, ShieldAlert } from "lucide-react";
import { Layout } from "@/components/Layout";
import { SkeletonUpdateCard } from "@/components/SkeletonCard";
import { getCredibilityBadge } from "@/components/UpdateCard";
import { useLikes } from "@/contexts/LikesContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { NOT_FOUND, updateIdFrom, updateMeta, updatePath } from "@/lib/pageMeta";
import { cn, decodeHtml, getPublishedDate } from "@/lib/utils";

const BACK = "inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors";

export default function UpdateDetail() {
  const { slug } = useParams<{ slug: string }>();
  const id = updateIdFrom(slug);
  const { data: update, error, isLoading, refetch } = useGetUpdate(id ?? 0, {
    query: { queryKey: getGetUpdateQueryKey(id ?? 0), enabled: !!id },
  });
  const moreParams = { vendor: update?.vendor.slug, limit: 6 };
  const { data: more } = useListUpdates(moreParams, {
    query: { queryKey: getListUpdatesQueryKey(moreParams), enabled: !!update },
  });
  const { isLiked, toggle } = useLikes();
  const missing = !id || (error instanceof ApiError && error.status === 404);
  usePageMeta(update ? updateMeta(update) : missing ? NOT_FOUND : undefined);

  if (!update) {
    return (
      <Layout>
        <Link href="/feed" className={BACK}><ArrowLeft className="w-4 h-4" /> Back to the feed</Link>
        {isLoading ? <SkeletonUpdateCard /> : missing ? (
          <p className="py-8 text-center text-muted-foreground">This update could not be found. It may have been removed.</p>
        ) : (
          <div role="alert" className="py-8 text-center text-muted-foreground">
            <p>This update could not be loaded. Check your connection and try again.</p>
            <button onClick={() => void refetch()} className="mt-4 min-h-11 px-4 rounded-lg border border-border text-sm font-medium text-foreground hover:border-primary/40">Try again</button>
          </div>
        )}
      </Layout>
    );
  }

  const credibility = getCredibilityBadge(update);
  const liked = isLiked("update", update.id);
  const published = getPublishedDate(update);
  const others = (more?.updates ?? []).filter((u) => u.id !== update.id).slice(0, 5);

  return (
    <Layout>
      <div className="max-w-3xl">
        <Link href="/feed" className={BACK}><ArrowLeft className="w-4 h-4" /> Back to the feed</Link>

        <article>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-3 text-sm text-muted-foreground">
            <Link href={`/vendors/${update.vendor.slug}`} className="font-semibold text-foreground hover:text-primary transition-colors">{update.vendor.name}</Link>
            <span aria-hidden="true">·</span>
            <span>{update.category.name}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={published.toISOString()}>{published.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
            <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", credibility.color)}>{credibility.label}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground leading-tight mb-4 break-words">{decodeHtml(update.title)}</h1>
          {update.summary && <p className="text-foreground/90 leading-relaxed mb-6 break-words">{decodeHtml(update.summary)}</p>}

          {update.whyItMatters && (
            <section className="mb-6 p-4 rounded-xl bg-primary/5 border border-primary/15">
              <h2 className="flex items-center gap-1.5 mb-1 text-sm font-bold text-primary">
                <ShieldAlert className="w-4 h-4 shrink-0" /> Why it matters
              </h2>
              <p className="text-foreground/80 leading-relaxed">{decodeHtml(update.whyItMatters)}</p>
            </section>
          )}

          <div className="flex flex-wrap gap-3">
            {update.sourceUrl && (
              <a href={update.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity">
                Read the source <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button onClick={() => toggle("update", update.id)} aria-pressed={liked} className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-border text-sm font-medium text-foreground hover:border-primary/40 transition-colors">
              <Heart className={cn("w-4 h-4", liked && "fill-current text-raspberry")} /> {liked ? "Saved" : "Save"}
            </button>
          </div>
        </article>

        {others.length > 0 && (
          <section className="mt-10 pt-6 border-t border-border">
            <h2 className="text-lg font-display font-bold text-foreground mb-2">More from {update.vendor.name}</h2>
            <ul>
              {others.map((u) => (
                <li key={u.id}>
                  <Link href={updatePath(u)} className="block py-2.5 text-sm text-muted-foreground hover:text-primary transition-colors break-words">{decodeHtml(u.title)}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Layout>
  );
}
