import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BarChart3, EyeOff, Smartphone } from "lucide-react";
import { SlideLayout } from "@/components/slides/SlideLayout";
import { Ambient, Kicker, d } from "@/components/slides/primitives";
import { useSlideMode } from "@/components/slides/slide-context";
import { POLLS, computePercentages, emptyCounts, fetchPollCounts, totalVotes, VOTE_URL, type PollCounts } from "@/lib/poll";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import voteBg from "@/assets/slide-vote.jpg";

/* Live audience vote: QR opens /vote on phones, button reveals the results in percent. */
export function VoteSlide() {
  const mode = useSlideMode();
  const live = mode === "live";
  const [q, setQ] = useState(0);
  const poll = POLLS[q] ?? POLLS[0];
  const [shown, setShown] = useState(false);
  const [counts, setCounts] = useState<PollCounts>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!poll) return;
    setCounts(emptyCounts(poll));
    if (!live || !shown) return;
    let active = true;
    const load = () =>
      fetchPollCounts(poll)
        .then((c) => active && (setCounts(c), setFailed(false)))
        .catch(() => active && setFailed(true));
    load();
    const t = window.setInterval(load, 3000);
    return () => {
      active = false;
      window.clearInterval(t);
    };
  }, [live, shown, poll]);

  if (!poll) return null;

  const pct = computePercentages(poll, counts);
  const total = totalVotes(poll, counts);
  const top = Math.max(...poll.options.map((o) => pct[o.key] ?? 0));
  const pill = (i: number) =>
    cn(
      "slide-body-sm inline-flex h-16 w-16 p-0 items-center justify-center rounded-full font-display font-bold transition-all",
      i === q ? "bg-apricot text-ink-deep elev-glow" : "border border-paper/20 bg-paper/10 text-paper hover:bg-paper/20",
    );
  const toggleClass = cn(
    "slide-body-sm inline-flex h-auto shrink-0 items-center gap-3 rounded-full px-8 py-4 font-semibold transition-transform hover:scale-105 [&_svg]:size-7",
    shown ? "border border-paper/20 bg-paper/10 text-paper" : "bg-apricot text-ink-deep elev-glow",
  );
  const toggleContent = (
    <>
      {shown ? <EyeOff size={28} /> : <BarChart3 size={28} />}
      {shown ? "Թաքցնել" : "Ցույց տալ արդյունքները"}
    </>
  );

  return (
    <SlideLayout tone="dark">
      <div className="absolute inset-0 overflow-hidden">
        <img src={voteBg} alt="Լսարանը քվեարկում է հեռախոսներով" className="anim-kenburns-slow h-full w-full object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-stats" />
      <Ambient grid={false} />

      <div className="absolute inset-x-[120px] top-[84px] bottom-[108px] z-10 flex flex-col">
        <div className="flex items-center justify-between gap-8">
          <Kicker tone="dark">{`Ինտերակտիվ քվեարկություն · Հարց ${q + 1} / ${POLLS.length}`}</Kicker>
          <div className="anim-rise flex items-center gap-3" style={d(200)}>
            {POLLS.map((p, i) =>
              live ? (
                <Button
                  variant="ghost"
                  key={p.id}
                  type="button"
                  aria-label={`Հարց ${i + 1}`}
                  aria-pressed={i === q}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (i === q) return;
                    setQ(i);
                    setCounts(emptyCounts(p));
                    setFailed(false);
                  }}
                  className={pill(i)}
                >
                  {i + 1}
                </Button>
              ) : (
                <div key={p.id} className={pill(i)}>
                  {i + 1}
                </div>
              ),
            )}
          </div>
        </div>
        <h2 key={poll.id} className="anim-flip slide-title mt-4 min-h-[154px] shrink-0 font-display font-bold text-paper" style={d(150)}>
          {poll.question}
        </h2>

        <div className={cn("mt-6 grid min-h-0 flex-1 gap-14", shown ? "grid-cols-1" : "grid-cols-[480px_1fr]")}>
          {!shown && (
            <div className="persp">
              <div className="anim-zoom3d p3d" style={d(400)}>
                <div className="anim-float3d rounded-[32px] bg-paper p-8 text-ink elev-float">
                  <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-card">
                    <QRCodeSVG value={VOTE_URL} size={384} level="M" bgColor="transparent" fgColor="currentColor" className="text-ink-deep" />
                  </div>
                  <div className="mt-6 flex items-center gap-4">
                    <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-apricot text-ink-deep">
                      <Smartphone size={28} />
                    </span>
                    <div className="slide-body-sm font-bold">Սկանավորեք և քվեարկեք</div>
                  </div>
                  <div className="slide-chrome mt-4 whitespace-nowrap text-center text-ink/60">{VOTE_URL.replace(/^https?:\/\//, "")}</div>
                </div>
              </div>
            </div>
          )}

          <div className={cn("flex min-h-0 flex-col", shown ? "anim-zoom3d" : "glass anim-swing rounded-[32px] p-10")} style={d(shown ? 0 : 600)}>
            <div className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                {shown && (
                  <div className="rounded-2xl bg-paper p-3">
                    <QRCodeSVG value={VOTE_URL} size={96} level="M" bgColor="transparent" fgColor="currentColor" className="text-ink-deep" />
                  </div>
                )}
                <div>
                  <div className="slide-subtitle font-display font-bold text-paper">Արդյունքներ</div>
                  <div className="slide-caption mt-1 text-mist">
                    {shown ? `Քվեարկել է ${total} մարդ${failed ? " · կապը վերականգնվում է…" : ""}` : "Արդյունքները թաքցված են"}
                  </div>
                </div>
              </div>
              {live ? (
                <Button
                  variant="ghost"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShown((v) => !v);
                  }}
                  className={toggleClass}
                >
                  {toggleContent}
                </Button>
              ) : (
                <div className={toggleClass}>{toggleContent}</div>
              )}
            </div>

            <div className="mt-8 grid min-h-0 flex-1 grid-rows-4 gap-4">
              {poll.options.map((o, i) => {
                const value = pct[o.key] ?? 0;
                const lead = shown && total > 0 && value === top;
                return (
                  <div key={`${poll.id}-${o.key}`} className="anim-rise flex min-h-0 items-center gap-6" style={d((shown ? 150 : 800) + i * 120)}>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center justify-center rounded-2xl",
                        shown ? "h-16 w-16" : "h-14 w-14",
                        lead ? "bg-apricot text-ink-deep" : "bg-paper/10 text-apricot",
                      )}
                    >
                      <o.icon size={shown ? 32 : 28} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-6">
                        <span className={cn("text-paper", shown ? "slide-body font-semibold" : "slide-body-sm")}>{o.label}</span>
                        {shown && <span className="slide-caption shrink-0 text-mist">{counts[o.key] ?? 0} ձայն</span>}
                      </div>
                      <div className={cn("mt-3 overflow-hidden rounded-full bg-paper/10", shown ? "h-5" : "h-3")}>
                        <div
                          className={cn("h-full rounded-full transition-[width] duration-[1200ms] ease-out", lead ? "bg-gradient-apricot" : "bg-teal")}
                          style={{ width: shown ? `${value}%` : "0%" }}
                        />
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-right font-display font-bold",
                        shown ? "slide-title w-[220px]" : "slide-subtitle w-[120px]",
                        lead ? "text-apricot" : "text-paper",
                      )}
                    >
                      {shown ? `${value}%` : "?"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </SlideLayout>
  );
}
