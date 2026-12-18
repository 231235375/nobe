"use client";

import { useLanguage } from "@/components/language-provider";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { IconGift, IconFlame, IconCheck, IconLoader2, IconSparkles } from "@tabler/icons-react";

type Locale = "zh" | "en" | "ja" | "ko" | "fr" | "de";
function tr(language: Locale, zh: string, en: string, ja: string, ko: string, fr: string, de: string) {
  return ({ zh, en, ja, ko, fr, de })[language];
}

type Rules = {
  dailyCheckinPoints: number;
  checkin7DayThreshold: number;
  checkin7DayBonusPoints: number;
  checkin30DayThreshold: number;
  checkin30DayBonusPoints: number;
};
type Status = {
  checkedInToday: boolean;
  streakDays: number;
  todayRewardPoints: number;
  todayBonusPoints: number;
  rules: Rules;
};

const fallbackRules: Rules = {
  dailyCheckinPoints: 5,
  checkin7DayThreshold: 7,
  checkin7DayBonusPoints: 20,
  checkin30DayThreshold: 30,
  checkin30DayBonusPoints: 100,
};

export default function CheckinRewardButton({ variant = "desktop", authenticated = false }: { variant?: "desktop" | "mobile"; authenticated?: boolean }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelCloseTimer() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 700);
  }

  useEffect(() => () => cancelCloseTimer(), []);

  useEffect(() => {
    if (!open || variant !== "desktop") return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        cancelCloseTimer();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, variant]);
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function loadStatus() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/checkin", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "签到信息加载失败");
      setStatus(authenticated ? result : { checkedInToday: false, streakDays: 0, todayRewardPoints: 0, todayBonusPoints: 0, rules: result.rules ?? fallbackRules });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : tr(language,"签到信息加载失败，请重试。","Could not load check-in information. Please try again.","チェックイン情報を読み込めませんでした。もう一度お試しください。","출석 정보를 불러오지 못했습니다. 다시 시도하세요.","Impossible de charger les informations de présence. Réessayez.","Check-in-Informationen konnten nicht geladen werden. Bitte erneut versuchen."));
    } finally {
      setLoading(false);
    }
  }

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) await loadStatus();
  }

  async function claim() {
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/checkin", { method: "POST" });
      const result = await response.json();
      if (!authenticated) return;
      if (!response.ok) throw new Error(result.error || "签到失败，请稍后重试。");
      setStatus(result);
      setMessage(result.alreadyCheckedIn ? tr(language,"今天已经签到过了，明天再来吧。","You have already checked in today. Come back tomorrow.","今日はチェックイン済みです。また明日お越しください。","오늘은 이미 출석했습니다. 내일 다시 방문하세요.","Vous avez déjà validé votre présence aujourd’hui. Revenez demain.","Sie haben heute bereits eingecheckt. Schauen Sie morgen wieder vorbei.") : tr(language,`签到成功，获得 ${result.pointsAwarded} 积分！`,`Check-in successful! You earned ${result.pointsAwarded} points.`,`チェックイン成功！${result.pointsAwarded}ポイントを獲得しました。`,`출석 완료! ${result.pointsAwarded}포인트를 받았습니다.`,`Présence validée ! Vous avez gagné ${result.pointsAwarded} points.`,`Check-in erfolgreich! Sie haben ${result.pointsAwarded} Punkte erhalten.`));
      if (!result.alreadyCheckedIn) window.dispatchEvent(new Event("nobe:points-updated"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : tr(language,"签到失败，请稍后重试。","Check-in failed. Please try again later.","チェックインに失敗しました。後でもう一度お試しください。","출석에 실패했습니다. 나중에 다시 시도하세요.","Échec de la présence. Réessayez plus tard.","Check-in fehlgeschlagen. Bitte versuchen Sie es später erneut."));
    } finally {
      setSubmitting(false);
    }
  }

  const rules = status?.rules ?? fallbackRules;
  const buttonClass = variant === "desktop"
    ? "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-3 text-sm font-semibold text-amber-700 shadow-sm transition hover:border-amber-500/50 hover:bg-amber-500/15 hover:shadow-[0_0_14px_rgba(245,158,11,0.28)] dark:text-amber-300"
    : "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-500/15 dark:text-amber-300";

  return (
    <div ref={containerRef} className={variant === "mobile" ? "relative xl:hidden" : "relative"} onMouseEnter={variant === "desktop" ? cancelCloseTimer : undefined} onMouseLeave={variant === "desktop" && open ? scheduleClose : undefined}>
      <button type="button" onClick={toggleOpen} aria-expanded={open} aria-label={tr(language,"签到奖励","Check-in rewards","チェックイン報酬","출석 보상","Récompenses de présence","Check-in-Belohnungen")} className={buttonClass}>
        <span className="relative inline-flex items-center justify-center">
          <IconGift className={variant === "desktop" ? "size-[18px] animate-pulse" : "size-[18px]"} />
          {variant === "desktop" && <IconSparkles className="absolute -right-1.5 -top-1.5 size-3 animate-ping text-amber-500" />}
        </span>
        {variant === "desktop" && <span>{tr(language,"奖励","Rewards","報酬","보상","Récompenses","Belohnungen")}</span>}
      </button>
      {open && variant === "desktop" && (
        <section onMouseEnter={cancelCloseTimer} onMouseLeave={scheduleClose} className="absolute right-0 top-full z-[120] mt-3 w-[min(88vw,350px)] overflow-hidden rounded-2xl border border-amber-500/20 bg-background shadow-2xl shadow-black/15">
          <CheckinPanel status={status} rules={rules} loading={loading} message={message} submitting={submitting} authenticated={authenticated} onClaim={claim} />
        </section>
      )}
      {open && variant === "mobile" && typeof document !== "undefined" && createPortal(
        <>
          <button type="button" aria-label={tr(language,"关闭签到奖励","Close check-in rewards","チェックイン報酬を閉じる","출석 보상 닫기","Fermer les récompenses","Check-in-Belohnungen schließen")} className="fixed inset-0 z-[9998] cursor-default bg-black/25" onClick={() => setOpen(false)} />
          <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-4" onClick={() => setOpen(false)}>
            <section onClick={(event) => event.stopPropagation()} className="max-h-[calc(100dvh-7rem)] w-[min(88vw,350px)] overflow-y-auto overscroll-contain rounded-2xl border border-amber-500/20 bg-background shadow-2xl shadow-black/30">
              <CheckinPanel status={status} rules={rules} loading={loading} message={message} submitting={submitting} authenticated={authenticated} onClaim={claim} />
            </section>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

function CheckinPanel({ status, rules, loading, message, submitting, authenticated, onClaim }: {
  status: Status | null;
  authenticated: boolean;
  rules: Rules;
  loading: boolean;
  message: string;
  submitting: boolean;
  onClaim: () => void;
}) {
  const { t, language } = useLanguage();
  return (
    <>
      <div className="relative overflow-hidden bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent p-5">
        <div className="pointer-events-none absolute -right-6 -top-8 size-32 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-lg font-bold">{t("checkinTitle")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("checkinDesc")}</p>
          </div>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300"><IconGift className="size-6" /></span>
        </div>
        {authenticated && <div className="relative mt-4 flex items-end justify-between rounded-xl border border-amber-500/15 bg-background/70 p-3">
          <div>
            <p className="text-xs text-muted-foreground">{tr(language,"当前连续签到","Current streak","現在の連続日数","현재 연속 출석","Série actuelle","Aktuelle Serie")}</p>
            <p className="mt-1 flex items-center gap-1.5 text-3xl font-bold tabular-nums"><IconFlame className="size-6 text-orange-500" />{status?.streakDays ?? 0}<span className="text-sm font-medium text-muted-foreground">{tr(language,"天","days","日","일","jours","Tage")}</span></p>
          </div>
          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">{status?.checkedInToday ? t("todayChecked") : t("todayPending")}</span>
        </div>}
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm">
          <span className="text-muted-foreground">{tr(language,"每日签到","Daily check-in","毎日のチェックイン","매일 출석","Présence quotidienne","Täglicher Check-in")}</span>
          <span className="font-semibold text-amber-600 dark:text-amber-300">+{rules.dailyCheckinPoints} {tr(language,"积分","points","ポイント","포인트","points","Punkte")}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm">
          <span className="text-muted-foreground">{tr(language,`连续 ${rules.checkin7DayThreshold} 天额外奖励`,`Extra reward after ${rules.checkin7DayThreshold} consecutive days`,`${rules.checkin7DayThreshold}日連続達成ボーナス`,`${rules.checkin7DayThreshold}일 연속 출석 추가 보상`,`Bonus après ${rules.checkin7DayThreshold} jours consécutifs`,`Bonus nach ${rules.checkin7DayThreshold} aufeinanderfolgenden Tagen`)}</span>
          <span className="font-semibold">+{rules.checkin7DayBonusPoints} {tr(language,"积分","points","ポイント","포인트","points","Punkte")}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm">
          <span className="text-muted-foreground">{tr(language,`连续 ${rules.checkin30DayThreshold} 天额外奖励`,`Extra reward after ${rules.checkin30DayThreshold} consecutive days`,`${rules.checkin30DayThreshold}日連続達成ボーナス`,`${rules.checkin30DayThreshold}일 연속 출석 추가 보상`,`Bonus après ${rules.checkin30DayThreshold} jours consécutifs`,`Bonus nach ${rules.checkin30DayThreshold} aufeinanderfolgenden Tagen`)}</span>
          <span className="font-semibold">+{rules.checkin30DayBonusPoints} {tr(language,"积分","points","ポイント","포인트","points","Punkte")}</span>
        </div>
        {authenticated && status?.checkedInToday && status.todayBonusPoints > 0 && <p className="text-center text-xs text-green-600">{tr(language,`今天已包含连续签到额外奖励 +${status.todayBonusPoints} 积分`,`Today includes a consecutive check-in bonus of +${status.todayBonusPoints} points`,`本日の連続チェックインボーナス +${status.todayBonusPoints}ポイントを含みます`,`오늘 연속 출석 보너스 +${status.todayBonusPoints}포인트가 포함되었습니다`,`Le bonus de présence consécutive de +${status.todayBonusPoints} points est inclus aujourd’hui`,`Der Bonus für aufeinanderfolgende Check-ins von +${status.todayBonusPoints} Punkten ist heute enthalten`)}</p>}
        {loading && <p className="py-1 text-center text-xs text-muted-foreground">{tr(language,"正在读取签到状态…","Loading check-in status…","チェックイン状況を読み込み中…","출석 상태를 불러오는 중…","Chargement du statut…","Check-in-Status wird geladen…")}</p>}
        {message && <p role="status" className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">{message}</p>}
        {authenticated ? (
          <>
            <button type="button" onClick={onClaim} disabled={loading || submitting || status?.checkedInToday} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-sm font-bold text-white shadow-md shadow-amber-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55">
              {submitting ? <IconLoader2 className="size-4 animate-spin" /> : status?.checkedInToday ? <IconCheck className="size-4" /> : <IconSparkles className="size-4" />}
              {submitting ? tr(language,"正在领取…","Claiming…","受け取り中…","수령 중…","Récupération…","Wird abgeholt…") : status?.checkedInToday ? tr(language,"今日已完成签到","Checked in today","本日のチェックイン完了","오늘 출석 완료","Présence validée aujourd’hui","Heute eingecheckt") : tr(language,`立即签到 · +${rules.dailyCheckinPoints} 积分`,`Check in now · +${rules.dailyCheckinPoints} points`,`今すぐチェックイン · +${rules.dailyCheckinPoints}ポイント`,`지금 출석 · +${rules.dailyCheckinPoints}포인트`,`Valider · +${rules.dailyCheckinPoints} points`,`Jetzt einchecken · +${rules.dailyCheckinPoints} Punkte`)}
            </button>
            <p className="text-center text-[11px] text-muted-foreground">{tr(language,"签到日期按北京时间计算，每天仅可领取一次。","Check-in days use China Standard Time. One claim per day.","チェックイン日は中国標準時で計算され、1日1回受け取れます。","출석 날짜는 중국 표준시 기준이며 하루 한 번 받을 수 있습니다.","Les jours de présence suivent l’heure de Chine. Une validation par jour.","Check-in-Tage richten sich nach der chinesischen Standardzeit. Eine Teilnahme pro Tag.")}</p>
          </>
        ) : (
          <Link href="/signin" className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-sm font-bold text-white shadow-md shadow-amber-500/20 transition hover:brightness-105">
            <IconSparkles className="size-4" />{tr(language,"登录签到","Sign in to check in","ログインしてチェックイン","로그인하고 출석하기","Connectez-vous pour valider","Anmelden und einchecken")}
          </Link>
        )}
      </div>
    </>
  );
}
