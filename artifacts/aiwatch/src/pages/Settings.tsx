import { Layout } from "@/components/Layout";
import { Sun, Moon, Monitor, AlignJustify, LayoutList, Zap, Snowflake } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useFeedPrefs } from "@/contexts/FeedPrefsContext";
import { cn } from "@/lib/utils";
import { isFestiveSeason } from "@/lib/festiveSeason";

export default function Settings() {
  const { theme, setTheme, festive, setFestive } = useTheme();
  const { density, setDensity, highImpactOnly, setHighImpactOnly } = useFeedPrefs();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Settings</h1>
        <p className="text-muted-foreground">Choose how Aukizan looks and what the feed shows. These settings are saved in this browser.</p>
      </div>

      <div className="max-w-2xl space-y-6">

        {/* Theme */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-lg">
          <h2 className="text-lg font-display font-bold text-foreground mb-1">Theme</h2>
          <p className="text-sm text-muted-foreground mb-6">Choose how Aukizan looks on your device.</p>
          <div className="grid grid-cols-3 gap-3">
            {([
              { value: "dark",   label: "Dark",   icon: Moon },
              { value: "light",  label: "Light",  icon: Sun },
              { value: "system", label: "System", icon: Monitor },
            ] as const).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={cn(
                  "flex flex-col items-center gap-2.5 p-4 rounded-xl border text-sm font-medium transition-all",
                  theme === value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-border/80"
                )}
              >
                <Icon className="w-5 h-5" />
                {label}
                {theme === value && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
              </button>
            ))}
          </div>
        </div>

        {/* Festive decorations: the setting is only shown while it has an effect */}
        {isFestiveSeason() && <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-lg">
          <h2 className="text-lg font-display font-bold text-foreground mb-1">Festive season</h2>
          <p className="text-sm text-muted-foreground mb-6">Seasonal decoration, shown from 1 December to 6 January.</p>
          <button
            type="button"
            role="switch"
            aria-checked={festive}
            onClick={() => setFestive(!festive)}
            className={cn(
              "flex w-full items-center gap-4 p-4 rounded-xl border text-left transition-all",
              festive ? "border-primary/40 bg-primary/5" : "border-border bg-background hover:border-border/80"
            )}
          >
            <span className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
              festive ? "bg-primary/20" : "bg-secondary"
            )}>
              <Snowflake className={cn("w-5 h-5", festive ? "text-primary" : "text-muted-foreground")} />
            </span>
            <span className="flex-1 min-w-0">
              <span className={cn("block text-sm font-medium", festive ? "text-primary" : "text-foreground")}>Festive decorations</span>
              <span className="block text-xs text-muted-foreground mt-0.5">Falling snow and a Santa hat on the logo. The snow stays off when your device is set to reduce motion</span>
            </span>
            <span className={cn(
              "relative w-11 h-6 rounded-full transition-colors shrink-0",
              festive ? "bg-primary" : "bg-secondary border border-border"
            )}>
              <span className={cn(
                "absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all",
                festive ? "left-[22px]" : "left-0.5"
              )} />
            </span>
          </button>
        </div>}

        {/* Feed Density */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-lg">
          <h2 className="text-lg font-display font-bold text-foreground mb-1">Feed Density</h2>
          <p className="text-sm text-muted-foreground mb-6">Control how much information is shown per update card.</p>
          <div className="grid grid-cols-2 gap-3">
            {([
              { value: "comfortable", label: "Comfortable", icon: AlignJustify, desc: "Full summaries and details" },
              { value: "compact",     label: "Compact",     icon: LayoutList,   desc: "Condensed for quick scanning" },
            ] as const).map(({ value, label, icon: Icon, desc }) => (
              <button
                key={value}
                onClick={() => setDensity(value)}
                className={cn(
                  "flex flex-col items-start gap-1.5 p-4 rounded-xl border text-sm transition-all text-left",
                  density === value
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-border/80"
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon className={cn("w-4 h-4", density === value ? "text-primary" : "text-muted-foreground")} />
                  <span className={cn("font-medium", density === value ? "text-primary" : "text-foreground")}>{label}</span>
                </div>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Feed Behaviour */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-lg">
          <h2 className="text-lg font-display font-bold text-foreground mb-1">Feed Behaviour</h2>
          <p className="text-sm text-muted-foreground mb-6">Persistent filters that apply every time you open the feed.</p>

          <div
            onClick={() => setHighImpactOnly(!highImpactOnly)}
            className={cn(
              "flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all select-none",
              highImpactOnly
                ? "border-primary/40 bg-primary/5"
                : "border-border bg-background hover:border-border/80"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
              highImpactOnly ? "bg-primary/20" : "bg-secondary"
            )}>
              <Zap className={cn("w-5 h-5", highImpactOnly ? "text-primary" : "text-muted-foreground")} />
            </div>
            <div className="flex-1 min-w-0">
              <div className={cn("text-sm font-medium", highImpactOnly ? "text-primary" : "text-foreground")}>High-Impact Only</div>
              <div className="text-xs text-muted-foreground mt-0.5">Only show updates Claude rated as high-impact (model releases, major pricing changes)</div>
            </div>
            <div className={cn(
              "relative w-11 h-6 rounded-full transition-colors shrink-0",
              highImpactOnly ? "bg-primary" : "bg-secondary border border-border"
            )}>
              <div className={cn(
                "absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all",
                highImpactOnly ? "left-[22px]" : "left-0.5"
              )} />
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
