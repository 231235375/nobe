"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/language-provider";
import { useRouter } from "next/navigation";
import { showErrorDialog } from "@/components/GlobalErrorDialog";
import { Button } from "@workspace/ui/components/button";
import { IconVideo, IconUpload, IconLoader2, IconWand, IconDownload, IconClock, IconChevronRight, IconPlus } from "@tabler/icons-react";

type Task = { id: string; status: string; videoUrl: string | null; error?: string | null };

type DropdownOption<T extends string | number> = { value: T; label: string };
function VideoSelect<T extends string | number>({ value, options, onChange }: { value: T; options: DropdownOption<T>[]; onChange: (value: T) => void }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  return <div className="relative mt-2">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm transition hover:border-sky-300 dark:border-white/10 dark:bg-[#102235]">
      <span>{selected?.label}</span><IconChevronRight className={`size-4 rotate-90 text-slate-400 transition ${open ? "-rotate-90" : ""}`} />
    </button>
    {open && <>
      <button type="button" aria-label="Close options" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
      <div role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">
        {options.map((option) => <button key={String(option.value)} type="button" role="option" aria-selected={option.value === value} onClick={() => { onChange(option.value); setOpen(false); }} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${option.value === value ? "bg-sky-50 font-semibold text-sky-700 dark:bg-sky-400/10 dark:text-sky-300" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"}`}>
          <span>{option.label}</span>{option.value === value && <span className="text-sky-600 dark:text-sky-300">✓</span>}
        </button>)}
      </div>
    </>}
  </div>;
}

export default function ImageToVideoTool({ points, enabled, pointsPerSecond, onPointsRefresh }: { points: number; enabled: boolean; pointsPerSecond: number; onPointsRefresh: () => Promise<void> }) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) => ({ zh, en, ja, ko, fr, de })[language];
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [resolution, setResolution] = useState<"480p" | "768p" | "1080p">("768p");
  const [duration, setDuration] = useState(5);
  const [aspectRatio, setAspectRatio] = useState<"portrait" | "landscape">("portrait");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [task, setTask] = useState<Task | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [showInsufficientPoints, setShowInsufficientPoints] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const MAX_REFERENCE_IMAGES = 9;
  const cancelPolling = useRef(false);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  function addFiles(selected: FileList | null) {
    if (!selected?.length) return;
    const incoming = Array.from(selected);
    const valid = incoming.filter((item) => ["image/jpeg", "image/png", "image/webp"].includes(item.type) && item.size > 0 && item.size <= 20 * 1024 * 1024);
    if (valid.length !== incoming.length) showErrorDialog("仅支持 20MB 以内的 JPG、PNG 或 WebP 图片。");
    setFiles((current) => {
      const remaining = MAX_REFERENCE_IMAGES - current.length;
      if (valid.length > remaining) showErrorDialog("MiniMax H3 最多支持 9 张参考图片。");
      return [...current, ...valid.slice(0, Math.max(0, remaining))];
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  useEffect(() => {
    if (resolution === "1080p" && duration > 10) setDuration(10);
  }, [resolution, duration]);

  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const estimatedPoints = useMemo(() => duration * pointsPerSecond, [duration, pointsPerSecond]);

  async function pollTask(taskId: string) {
    const deadline = Date.now() + 2 * 60 * 60 * 1000;
    while (!cancelPolling.current && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 8000));
      if (cancelPolling.current) return;
      try {
        const response = await fetch(`/api/video?taskId=${encodeURIComponent(taskId)}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "查询视频任务失败。");
        const nextTask = result.task as Task;
        setTask(nextTask);
        if (nextTask.status === "succeeded" && nextTask.videoUrl) {
          setVideoUrl(nextTask.videoUrl);
          setBusy(false);
          await refreshPoints();
          return;
        }
        if (nextTask.status === "failed") {
          setBusy(false);
          await refreshPoints();
          showErrorDialog(nextTask.error || "视频生成失败，本次积分已退还。");
          return;
        }
      } catch (error) {
        console.error("Video task polling failed:", error);
      }
    }
    if (!cancelPolling.current) {
      setBusy(false);
      showErrorDialog("视频生成等待时间较长，任务仍可能在后台运行。请稍后重新进入本页面查询，避免重复提交。");
    }
  }

  async function refreshPoints() { await onPointsRefresh(); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) { showErrorDialog("请至少上传一张参考图片。"); return; }
    if (!prompt.trim()) { showErrorDialog("请填写视频描述词。"); return; }
    if (points < estimatedPoints) { setShowInsufficientPoints(true); return; }
    cancelPolling.current = false;
    setBusy(true);
    setTask(null);
    setVideoUrl("");
    try {
      const form = new FormData();
      files.forEach((file) => form.append("images", file));
      form.append("prompt", prompt.trim());
      form.append("resolution", resolution);
      form.append("duration", String(duration));
      form.append("aspectRatio", aspectRatio);
      const response = await fetch("/api/video", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "视频任务提交失败。");
      const newTask = result.task as Task;
      setTask(newTask);
      await refreshPoints();
      if (newTask.status === "succeeded" && newTask.videoUrl) {
        setVideoUrl(newTask.videoUrl);
        setBusy(false);
      } else if (newTask.status === "failed") {
        setBusy(false);
        showErrorDialog(newTask.error || "视频生成失败，积分已退还。");
      } else {
        void pollTask(newTask.id);
      }
    } catch (error) {
      setBusy(false);
      await refreshPoints();
      showErrorDialog(error instanceof Error ? error.message : "视频生成失败，请稍后重试。");
    }
  }

  useEffect(() => () => { cancelPolling.current = true; }, []);

  return (
    <>


      <div className="w-full min-w-0 bg-[#f4f7fb] text-slate-900 dark:bg-[#071321] dark:text-slate-100">


        <div className="min-w-0 w-full overflow-x-hidden">
          <div className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-9 xl:px-10">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-white/10">
              <div>
                <p className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-sky-600 dark:text-sky-300"><IconVideo size={14}/>{tr("AI 视频创作","AI VIDEO CREATION","AI動画制作","AI 동영상 제작","CRÉATION VIDÉO IA","KI-VIDEOKREATION")}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{tr("上传一张图片，描述你希望发生的画面变化，生成一段动态视频。","Upload an image, describe the motion you want, and create a video.","画像をアップロードし、動きの内容を説明して動画を生成します。","이미지를 업로드하고 원하는 움직임을 설명해 동영상을 생성하세요.","Importez une image, décrivez le mouvement souhaité et créez une vidéo.","Laden Sie ein Bild hoch, beschreiben Sie die gewünschte Bewegung und erstellen Sie ein Video.")}</p>
              </div>
              
            </div>

            {!enabled ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#102235]">{tr("图生视频功能暂未开放，请稍后再试。","Image-to-video is not currently available. Please try again later.","画像から動画への機能は現在利用できません。後でもう一度お試しください。","이미지 동영상 기능은 현재 사용할 수 없습니다. 나중에 다시 시도하세요.","La fonction image en vidéo n’est pas disponible actuellement. Réessayez plus tard.","Die Bild-zu-Video-Funktion ist derzeit nicht verfügbar. Bitte versuchen Sie es später erneut.")}</div>
            ) : (
              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
                <section className="space-y-4">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d2032] sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{tr("参考图片","Reference images","参照画像","참조 이미지","Images de référence","Referenzbilder")}</h2><p className="mt-1 text-xs text-slate-400">{tr("最多上传 9 张，单张不超过 20MB","Up to 9 images, 20MB each","最大9枚、1枚20MBまで","최대 9장, 장당 20MB","Jusqu’à 9 images, 20 Mo chacune","Bis zu 9 Bilder, jeweils maximal 20 MB")}</p></div><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold tabular-nums text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">{files.length} / 9</span></div>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event) => addFiles(event.target.files)}/>
                    {files.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {previews.map((src, index) => <div key={String(index) + "-" + files[index]?.name} className="group relative min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-black/20">
                          <div className="flex aspect-square w-full items-center justify-center overflow-hidden p-1.5"><img src={src} alt={"Reference " + (index + 1)} className="max-h-full max-w-full object-contain"/></div>
                          <div className="border-t border-slate-200 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-[#102235]"><p className="truncate text-[11px] text-slate-500">{files[index]?.name}</p><p className="text-[10px] text-slate-400">{(files[index]?.size || 0) < 1024 * 1024 ? Math.max(1, Math.round((files[index]?.size || 0) / 1024)) + " KB" : ((files[index]?.size || 0) / (1024 * 1024)).toFixed(1) + " MB"}</p></div>
                          <button type="button" aria-label="Remove image" onClick={() => removeFile(index)} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-slate-900/75 text-sm font-semibold text-white opacity-100 shadow-sm transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100">×</button>
                        </div>)}
                        {files.length < MAX_REFERENCE_IMAGES && <button type="button" onClick={() => fileInputRef.current?.click()} className="flex aspect-square min-w-0 flex-col items-center justify-center rounded-xl border border-dashed border-sky-300 bg-sky-50/50 text-sky-700 transition hover:border-sky-500 hover:bg-sky-50 dark:border-sky-400/20 dark:bg-sky-400/[.03] dark:text-sky-300"><IconPlus size={24}/><span className="mt-2 text-xs font-medium">{tr("继续添加","Add more","追加する","더 추가","Ajouter","Weitere hinzufügen")}</span></button>}
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 px-5 py-8 text-center transition hover:border-sky-500 hover:bg-sky-50 dark:border-sky-400/20 dark:bg-sky-400/[.03] dark:hover:bg-sky-400/[.07]">
                        <span className="grid size-14 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><IconUpload size={26}/></span>
                        <strong className="mt-4 text-sm">{tr("点击上传参考图片","Click to upload reference images","クリックして参照画像をアップロード","클릭하여 참조 이미지 업로드","Cliquez pour importer des images de référence","Klicken Sie, um Referenzbilder hochzuladen")}</strong>
                        <span className="mt-2 text-xs text-slate-400">{tr("支持一次选择多张图片","Select multiple images at once","複数の画像を一度に選択できます","여러 이미지를 한 번에 선택할 수 있습니다","Sélectionnez plusieurs images à la fois","Mehrere Bilder gleichzeitig auswählen")}</span>
                      </button>
                    )}
                  </div>
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d2032] sm:p-6">
                    <label htmlFor="video-prompt" className="flex items-center gap-2 text-sm font-semibold"><IconWand size={17} className="text-primary"/>{tr("视频描述词","Video prompt","動画プロンプト","동영상 프롬프트","Prompt vidéo","Video-Prompt")}</label>
                    <textarea id="video-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} maxLength={4000} placeholder={tr("详细描述主体动作、镜头运动、环境变化、光线和风格。例如：镜头缓慢推进，人物自然转头微笑，背景树叶随微风轻轻摆动，电影级光影，画面稳定流畅。","Describe the subject's movement, camera motion, environment, lighting, and style in detail.","被写体の動き、カメラワーク、環境、照明、スタイルを詳しく説明してください。","피사체 움직임, 카메라 움직임, 환경, 조명 및 스타일을 자세히 설명하세요.","Décrivez en détail le mouvement du sujet, la caméra, l’environnement, l’éclairage et le style.","Beschreiben Sie Bewegung, Kameraführung, Umgebung, Licht und Stil möglichst genau.")} className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/10 dark:border-white/10 dark:bg-[#102235]" />
                    <p className="mt-2 text-right text-[11px] text-slate-400">{prompt.length}/4000</p>
                  </div>
                </section>

                <aside className="space-y-4 xl:sticky xl:top-24">
                  <form onSubmit={submit} className="space-y-5 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div><h2 className="font-semibold">{tr("生成设置","Generation settings","生成設定","생성 설정","Paramètres de génération","Generierungseinstellungen")}</h2><p className="mt-1 text-xs text-slate-400">{tr("可根据需要调整视频规格。","Adjust the video specifications as needed.","必要に応じて動画仕様を調整します。","필요에 따라 동영상 사양을 조정하세요.","Ajustez les spécifications vidéo selon vos besoins.","Passen Sie die Videospezifikationen nach Bedarf an.")}</p></div>
                    <div className="block text-sm font-medium">{tr("视频比例","Aspect ratio","アスペクト比","화면 비율","Format","Seitenverhältnis")}<VideoSelect value={aspectRatio} onChange={setAspectRatio} options={[{value:"portrait",label:tr("竖屏 9:16","Portrait 9:16","縦 9:16","세로 9:16","Portrait 9:16","Hochformat 9:16")},{value:"landscape",label:tr("横屏 16:9","Landscape 16:9","横 16:9","가로 16:9","Paysage 16:9","Querformat 16:9")}]}/></div>
                    <div className="block text-sm font-medium">{tr("输出分辨率","Resolution","解像度","해상도","Résolution","Auflösung")}<VideoSelect value={resolution} onChange={setResolution} options={[{value:"480p",label:"480p"},{value:"768p",label:"768p"},{value:"1080p",label:"1080p"}]}/></div>
                    <div className="block text-sm font-medium">{tr("视频时长","Duration","動画の長さ","동영상 길이","Durée","Dauer")}<VideoSelect value={duration} onChange={setDuration} options={Array.from({length: resolution === "1080p" ? 10 : 15}, (_, i) => i + 1).map((seconds) => ({value:seconds,label:`${seconds} ${tr("秒","seconds","秒","초","secondes","Sekunden")}`}))}/></div>
                    <div className="rounded-xl bg-sky-50 p-4 dark:bg-sky-400/5"><div className="flex items-center justify-between text-sm"><span className="text-sky-700 dark:text-sky-300">{tr("预计消耗积分","Estimated points","予想消費ポイント","예상 포인트","Points estimés","Geschätzte Punkte")}</span><strong className="text-xl tabular-nums text-sky-800 dark:text-sky-200">{estimatedPoints}</strong></div><p className="mt-1 text-[11px] text-sky-700/70 dark:text-sky-300/70">{pointsPerSecond} {tr("积分 / 秒","points / second","ポイント / 秒","포인트 / 초","points / seconde","Punkte / Sekunde")}</p></div>
                    <Button type="submit" disabled={busy || !files.length || !prompt.trim()} className="h-12 w-full bg-sky-600 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">{busy ? <><IconLoader2 size={18} className="mr-2 animate-spin"/>{tr("正在生成视频…","Generating video…","動画を生成中…","동영상 생성 중…","Génération vidéo…","Video wird erstellt…")}</> : <><IconVideo size={18} className="mr-2"/>{tr("生成视频","Generate video","動画を生成","동영상 생성","Générer la vidéo","Video generieren")}</>}</Button>
                    <p className="text-center text-[11px] leading-5 text-slate-400">{tr("视频生成通常需要数分钟，请勿重复提交。","Video generation usually takes several minutes. Please do not submit duplicate requests.","動画生成には数分かかります。重複して送信しないでください。","동영상 생성에는 몇 분이 걸립니다. 중복 제출하지 마세요.","La génération vidéo prend généralement plusieurs minutes. Évitez les demandes en double.","Die Videogenerierung dauert normalerweise einige Minuten. Bitte senden Sie keine doppelten Anfragen.")}</p>
                  </form>

                  {(busy || task || videoUrl) && <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{tr("生成进度","Generation progress","生成状況","생성 진행","Progression","Fortschritt")}</h3>{busy && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">{tr("处理中","Processing","処理中","처리 중","En cours","In Bearbeitung")}</span>}</div>
                    {busy && <div className="mt-4"><div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full w-1/3 animate-pulse rounded-full bg-sky-500"/></div><p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><IconClock size={14}/>{Math.floor(elapsed / 60).toString().padStart(2, "0")}:{(elapsed % 60).toString().padStart(2, "0")} · {tr("正在等待视频结果","Waiting for the video result","動画の結果を待っています","동영상 결과 대기 중","En attente du résultat vidéo","Warten auf das Videoergebnis")}</p></div>}
                    {videoUrl && <div className="mt-4 space-y-3"><video controls playsInline preload="metadata" src={videoUrl} className="w-full rounded-xl bg-black"/><a href={videoUrl + "?download=1"} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-sky-600 dark:hover:bg-sky-500"><IconDownload size={17}/>{tr("下载视频","Download video","動画をダウンロード","동영상 다운로드","Télécharger la vidéo","Video herunterladen")}</a></div>}
                  </div>}
                </aside>
              </div>
            )}
          </div>
        </div>
      </div>
      {showInsufficientPoints && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="video-insufficient-points-title">
          <div className="w-full max-w-sm rounded-2xl border bg-background p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <IconVideo size={26} />
            </div>
            <h2 id="video-insufficient-points-title" className="text-lg font-semibold">{tr("积分不足","Insufficient points","ポイント不足","포인트 부족","Points insuffisants","Nicht genügend Punkte")}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{tr("当前积分不足以生成本次视频，请充值积分后再试。","You do not have enough points to generate this video. Please top up and try again.","この動画の生成に必要なポイントが不足しています。チャージして再試行してください。","이 동영상을 생성하는 데 필요한 포인트가 부족합니다. 충전 후 다시 시도하세요.","Vous ne disposez pas d’assez de points pour générer cette vidéo. Rechargez votre solde puis réessayez.","Sie haben nicht genügend Punkte, um dieses Video zu erstellen. Bitte laden Sie Ihr Guthaben auf und versuchen Sie es erneut.")}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => setShowInsufficientPoints(false)}>{tr("知道了","Got it","了解","확인","Compris","Verstanden")}</Button>
              <Button className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => router.push("/recharge")}>{tr("去充值","Top up","チャージする","충전하기","Recharger","Aufladen")}</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
