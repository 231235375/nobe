"use client";

const PRESET_MODEL_SHEET = "data:image/webp;base64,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";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { IconChevronRight } from "@tabler/icons-react";

type DropdownOption<T extends string | number> = { value: T; label: string };
function EcommerceSelect<T extends string | number>({ value, options, onChange }: { value: T; options: DropdownOption<T>[]; onChange: (value: T) => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !containerRef.current?.contains(target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOnOutside, true);
    document.addEventListener("touchstart", closeOnOutside, true);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside, true);
      document.removeEventListener("touchstart", closeOnOutside, true);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  return <div ref={containerRef} className="relative mt-2">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} data-ecommerce-select-trigger onClick={() => setOpen((current) => !current)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm transition hover:border-sky-300 dark:border-white/10 dark:bg-[#102235]">
      <span>{selected?.label}</span><IconChevronRight className={`size-4 rotate-90 text-slate-400 transition ${open ? "-rotate-90" : ""}`} />
    </button>
    {open && <>
      <div role="listbox" data-ecommerce-select-content className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">
        {options.map((option) => <button key={String(option.value)} type="button" role="option" aria-selected={option.value === value} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onChange(option.value); setOpen(false); }} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${option.value === value ? "bg-sky-50 font-semibold text-sky-700 dark:bg-sky-400/10 dark:text-sky-300" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"}`}>
          <span>{option.label}</span>{option.value === value && <span className="text-sky-600 dark:text-sky-300">✓</span>}
        </button>)}
      </div>
    </>}
  </div>;
}

type ToolKey = "tryon" | "suite" | "aplus" | "replica";
const toolLabels: Record<ToolKey, { zh: string; en: string; description: string }> = {
  tryon: { zh: "服饰穿戴", en: "Virtual try-on", description: "上传服装参考图，选择模特与拍摄场景，生成电商模特上身图。" },
  suite: { zh: "电商套图", en: "E-commerce set", description: "围绕同一商品制作主图、场景图、细节图与卖点展示图。" },
  aplus: { zh: "详情图", en: "Product detail images", description: "根据商品资料和卖点，生成风格统一的商品详情页视觉素材。" },
  replica: { zh: "爆款图复刻", en: "Reference image recreation", description: "参考优秀商品图的构图与视觉风格，为自己的商品生成新素材。" },
};

const scenes = [
  { id: "studio", zh: "简约棚拍", en: "Studio", detail: "干净背景 · 柔和光线" },
  { id: "street", zh: "都市街头", en: "Urban street", detail: "自然街景 · 生活方式" },
  { id: "cafe", zh: "街角咖啡", en: "Cafe", detail: "温暖氛围 · 日常穿搭" },
  { id: "home", zh: "温馨居家", en: "At home", detail: "自然窗光 · 居家场景" },
  { id: "outdoor", zh: "户外自然", en: "Outdoors", detail: "自然环境 · 轻松姿态" },
  { id: "minimal", zh: "高级极简", en: "Minimal", detail: "克制构图 · 品牌质感" },
];

export default function EcommerceStudio() {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const [activeTool, setActiveTool] = useState<ToolKey>("tryon");
  const [garments, setGarments] = useState<File[]>([]);
  const [replicaProducts, setReplicaProducts] = useState<File[]>([]);
  const [replicaReferences, setReplicaReferences] = useState<File[]>([]);
  const [replicaType, setReplicaType] = useState("main");
  const [replicaFidelity, setReplicaFidelity] = useState("style");
  const [replicaRatio, setReplicaRatio] = useState("reference");
  const [replicaResolution, setReplicaResolution] = useState("1K");
  const [aplusResolution, setAplusResolution] = useState("1K");
  const [aplusRatio, setAplusRatio] = useState("1:1");
  const [suiteResolution, setSuiteResolution] = useState("1K");
  const [suiteRatio, setSuiteRatio] = useState("1:1");
  const [suiteType, setSuiteType] = useState("complete");
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [tryonResolution, setTryonResolution] = useState("1K");
  const [tryonRatio, setTryonRatio] = useState("1:1");
  const [modelChoice, setModelChoice] = useState("preset");
  const [selectedPresetId, setSelectedPresetId] = useState("female-east-asian-standard");
  const presetModels = [
    { id: "female-east-asian-standard", gender: "female", skin: "east", body: "standard", height: "average", name: "东亚女性 · 标准身材", en: "East Asian woman · Regular", image: PRESET_MODEL_SHEET, crop: 1, heightLabel: "中等身高" },
    { id: "female-white-slim", gender: "female", skin: "light", body: "slim", height: "tall", name: "浅肤色女性 · 偏瘦", en: "Light skin woman · Slim", image: PRESET_MODEL_SHEET, crop: 3, heightLabel: "高挑" },
    { id: "female-east-asian-petite", gender: "female", skin: "east", body: "slim", height: "average", name: "东亚女性 · 清爽短发", en: "East Asian woman · Short hair", image: PRESET_MODEL_SHEET, crop: 5, heightLabel: "中等身高" },
    { id: "male-east-asian-standard", gender: "male", skin: "east", body: "standard", height: "average", name: "东亚男性 · 标准身材", en: "East Asian man · Regular", image: PRESET_MODEL_SHEET, crop: 0, heightLabel: "中等身高" },
    { id: "male-white-athletic", gender: "male", skin: "light", body: "athletic", height: "tall", name: "浅肤色男性 · 健壮", en: "Light skin man · Athletic", image: PRESET_MODEL_SHEET, crop: 2, heightLabel: "高挑" },
    { id: "male-east-asian-casual", gender: "male", skin: "east", body: "standard", height: "average", name: "东亚男性 · 休闲风格", en: "East Asian man · Casual", image: PRESET_MODEL_SHEET, crop: 4, heightLabel: "中等身高" },
  ];
  const selectedPreset = presetModels.find((item) => item.id === selectedPresetId) || presetModels[0]!;
  const [selectedScenes, setSelectedScenes] = useState<string[]>(["studio", "street"]);
  const [productName, setProductName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [outputCount, setOutputCount] = useState("2");
  const [selectedModel, setSelectedModel] = useState<"nano-banana-3" | "gpt-image-2.6">("nano-banana-3");
  const [serviceConfig, setServiceConfig] = useState({ gptEnabled: false, nanoEnabled: false, gptPointsCost: 5, nanoPointsCost: 5, loaded: false });
  const [generating, setGenerating] = useState(false);
  const [generationMessage, setGenerationMessage] = useState("");
  const [outputs, setOutputs] = useState<{ id: string; sourceUrl: string; resultUrl: string; originalName: string }[]>([]);
  const [generationErrors, setGenerationErrors] = useState<string[]>([]);
  useEffect(() => {
    fetch("/api/ecommerce/config", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "读取生图服务配置失败");
        setServiceConfig({ gptEnabled: data.gptEnabled === true, nanoEnabled: data.nanoEnabled === true, gptPointsCost: Number(data.gptPointsCost ?? 5), nanoPointsCost: Number(data.nanoPointsCost ?? 5), loaded: true });
        if (!data.nanoEnabled && data.gptEnabled) setSelectedModel("gpt-image-2.6");
      })
      .catch(() => setServiceConfig((current) => ({ ...current, loaded: true })));
  }, []);
  const selectedModelEnabled = selectedModel === "nano-banana-3" ? serviceConfig.nanoEnabled : serviceConfig.gptEnabled;
  const selectedModelCost = selectedModel === "nano-banana-3" ? serviceConfig.nanoPointsCost : serviceConfig.gptPointsCost;

  const generateImages = async () => {
    if (generating) return;
    if (!selectedModelEnabled) { setGenerationMessage(isEnglish ? "This model is not enabled yet." : "所选模型暂未开放，请联系管理员。"); return; }
    if (activeTool === "replica") {
      if (!replicaProducts.length || !replicaReferences.length) { setGenerationMessage(isEnglish ? "Upload at least one product image and one reference image." : "请分别上传至少一张商品原图和爆款参考图。"); return; }
    } else if (!garments.length) { setGenerationMessage(isEnglish ? "Please upload at least one product or garment image." : "请先上传至少一张商品或服装图片。"); return; }
    if (activeTool === "tryon" && modelChoice === "custom" && !modelFile) { setGenerationMessage(isEnglish ? "Please upload your custom model photo." : "请先上传自定义模特照片。"); return; }
    const files = activeTool === "replica" ? [...replicaProducts, ...replicaReferences] : [...garments].slice(0, 6);
    setGenerating(true); setGenerationMessage(isEnglish ? "Submitting generation tasks…" : "正在提交生成任务…"); setGenerationErrors([]); setOutputs([]);
    try {
      const form = new FormData();
      if (activeTool === "replica") {
        replicaProducts.forEach((file) => form.append("productImages", file));
        replicaReferences.forEach((file) => form.append("referenceImages", file));
        form.append("replicaType", replicaType);
        form.append("replicaFidelity", replicaFidelity);
        form.append("replicaRatio", replicaRatio);
        form.append("replicaResolution", replicaResolution);
      } else files.forEach((file) => form.append("images", file));
      if (activeTool === "tryon") {
        form.append("tryonResolution", tryonResolution);
        form.append("tryonRatio", tryonRatio);
        form.append("modelChoice", modelChoice);
        if (modelChoice === "custom" && modelFile) form.append("modelPhoto", modelFile);
        if (modelChoice === "preset") {
          form.append("presetModelName", selectedPreset.name);
          form.append("presetModelProfile", `${selectedPreset.gender},${selectedPreset.skin},${selectedPreset.body},${selectedPreset.height}`);
          const response = await fetch(selectedPreset.image);
          if (!response.ok) throw new Error("预设模特照片加载失败，请更换模特或稍后重试。");
          const sourceBlob = await response.blob();
          const bitmap = await createImageBitmap(sourceBlob);
          const tileWidth = bitmap.width / 3;
          const tileHeight = bitmap.height / 2;
          const column = selectedPreset.crop % 3;
          const row = Math.floor(selectedPreset.crop / 3);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(tileWidth);
          canvas.height = Math.round(tileHeight);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("无法读取预设模特图片，请稍后重试。");
          context.drawImage(bitmap, column * tileWidth, row * tileHeight, tileWidth, tileHeight, 0, 0, canvas.width, canvas.height);
          bitmap.close();
          const croppedBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((value) => value ? resolve(value) : reject(new Error("预设模特图片裁剪失败，请稍后重试。")), "image/jpeg", 0.92);
          });
          form.append("modelPhoto", new File([croppedBlob], `${selectedPreset.id}.jpg`, { type: "image/jpeg" }));
        }
      }
      if (activeTool === "aplus") {
        form.append("aplusResolution", aplusResolution);
        form.append("aplusRatio", aplusRatio);
      }
      if (activeTool === "suite") {
        form.append("suiteResolution", suiteResolution);
        form.append("suiteRatio", suiteRatio);
        form.append("suiteType", suiteType);
      }
      form.append("model", selectedModel);
      form.append("tool", activeTool);
      form.append("outputCount", outputCount);
      form.append("prompt", prompt);
      form.append("productName", productName);
      form.append("modelChoice", modelChoice);
      form.append("scenes", selectedScenes.join(","));
      const response = await fetch("/api/ecommerce/generate", { method: "POST", body: form });
      const submitted = await response.json();
      if (!response.ok) throw new Error(submitted.error || "生成任务提交失败");
      const taskIds = (submitted.tasks || []).map((task: { taskId: string }) => task.taskId).filter(Boolean);
      if (!taskIds.length) throw new Error("服务未返回有效任务编号。");
      setGenerationErrors(Array.isArray(submitted.errors) ? submitted.errors : []);
      setGenerationMessage(isEnglish ? "Generating images. Please keep this page open…" : "任务已提交，正在生成图片，请稍候…");
      const collected: { id: string; sourceUrl: string; resultUrl: string; originalName: string }[] = [];
      let pending = true;
      for (let attempt = 0; attempt < 150 && pending; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const statusResponse = await fetch(`/api/ecommerce/generate?taskIds=${encodeURIComponent(taskIds.join(","))}`, { cache: "no-store" });
        const statusData = await statusResponse.json();
        if (!statusResponse.ok) throw new Error(statusData.error || "查询生成状态失败");
        pending = false;
        for (const task of statusData.tasks || []) {
          if (task.status === "processing") pending = true;
          if (task.status === "saved" && Array.isArray(task.images)) {
            for (const image of task.images) if (!collected.some((item) => item.id === image.id)) collected.push(image);
          }
          if (task.status === "failed" && task.error) setGenerationErrors((current) => [...current, task.error]);
        }
        setOutputs([...collected]);
        if (pending) setGenerationMessage(isEnglish ? "Generating images…" : "图片生成中，请稍候…");
      }
      setOutputs(collected);
      setGenerationMessage(collected.length ? (isEnglish ? "Generation completed." : "图片生成完成。") : (isEnglish ? "No images were returned. Please try again." : "本次未生成可用图片，请检查任务记录后重试。"));
      if (pending) setGenerationErrors((current) => [...current, isEnglish ? "Some tasks are still processing. Refresh and check again later." : "部分任务仍在处理中，请稍后刷新页面查看。"]);
    } catch (error) {
      setGenerationMessage(error instanceof Error ? error.message : "生成失败，请稍后重试。");
    } finally {
      setGenerating(false);
    }
  };
  const previews = useMemo(() => garments.map((file) => ({ file, url: URL.createObjectURL(file) })), [garments]);

  const addGarments = (files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files).filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, 6 - garments.length));
    setGarments((current) => [...current, ...next].slice(0, 6));
  };
  const addReplicaFiles = (files: FileList | null, kind: "product" | "reference") => {
    if (!files) return;
    if (kind === "product") setReplicaProducts((current) => [...current, ...Array.from(files).filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, 3-current.length))].slice(0,3));
    else setReplicaReferences((current) => [...current, ...Array.from(files).filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, 5-current.length))].slice(0,5));
  };
  const toggleScene = (id: string) => setSelectedScenes((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  return (
    <section className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-9 xl:px-10">
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{isEnglish ? "AI commerce studio" : "AI 电商创作"}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{isEnglish ? "Create fashion and product visuals for your store in one workspace." : "为电商商品快速制作模特穿戴图、商品套图与详情页视觉素材。"}</p>
        </div>
        <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${selectedModelEnabled ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300" : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300"}`}>● {selectedModelEnabled ? (isEnglish ? "Service available" : "生成服务可用") : (serviceConfig.loaded ? (isEnglish ? "Service unavailable" : "生成服务暂未开放") : (isEnglish ? "Checking service…" : "正在检查服务…"))}</span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:grid-cols-4">
        {(Object.keys(toolLabels) as ToolKey[]).map((key) => (
          <button key={key} type="button" onClick={() => setActiveTool(key)} className={`rounded-xl px-3 py-3 text-left transition ${activeTool === key ? "bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"}`}>
            <span className="block text-sm font-semibold">{isEnglish ? toolLabels[key].en : toolLabels[key].zh}</span>
            <span className={`mt-1 block text-[11px] ${activeTool === key ? "text-white/70 dark:text-slate-600" : "text-slate-400"}`}>{key === "tryon" ? (isEnglish ? "Fashion model" : "服装上身展示") : key === "suite" ? (isEnglish ? "Product gallery" : "商品视觉组合") : key === "aplus" ? (isEnglish ? "Product details" : "详情图创作") : (isEnglish ? "Style reference" : "参考图创作")}</span>
          </button>
        ))}
      </div>

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-5">
        <div className="mb-3"><h2 className="text-sm font-semibold">{isEnglish ? "Choose generation model" : "选择生图模型"}</h2></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => setSelectedModel("nano-banana-3")} className={`rounded-xl border p-4 text-left transition ${selectedModel === "nano-banana-3" ? "border-sky-500 bg-sky-50 ring-1 ring-sky-500/20 dark:bg-sky-400/10" : "border-slate-200 hover:border-slate-300 dark:border-white/10"}`}>
            <span className="flex items-center justify-between gap-2"><span className="font-semibold">Nano Banana 3</span><span className={`text-[11px] ${serviceConfig.nanoEnabled ? "text-emerald-600" : "text-amber-600"}`}>{serviceConfig.nanoEnabled ? (isEnglish ? "Available" : "可用") : (isEnglish ? "Disabled" : "未开放")}</span></span>
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "Strong reference-image understanding and creative fidelity." : "擅长理解参考图，适合商品风格创作与细节还原。"}</span>
            <span className="mt-3 block text-xs font-medium">{isEnglish ? "Cost" : "每张消耗"}：{serviceConfig.nanoPointsCost} {isEnglish ? "points" : "积分"}</span>
          </button>
          <button type="button" onClick={() => setSelectedModel("gpt-image-2.6")} className={`rounded-xl border p-4 text-left transition ${selectedModel === "gpt-image-2.6" ? "border-sky-500 bg-sky-50 ring-1 ring-sky-500/20 dark:bg-sky-400/10" : "border-slate-200 hover:border-slate-300 dark:border-white/10"}`}>
            <span className="flex items-center justify-between gap-2"><span className="font-semibold">GPT Image 2.6</span><span className={`text-[11px] ${serviceConfig.gptEnabled ? "text-emerald-600" : "text-amber-600"}`}>{serviceConfig.gptEnabled ? (isEnglish ? "Available" : "可用") : (isEnglish ? "Disabled" : "未开放")}</span></span>
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "High-quality image generation and editing." : "适合高品质商品图生成与参考图编辑。"}</span>
            <span className="mt-3 block text-xs font-medium">{isEnglish ? "Cost" : "每张消耗"}：{serviceConfig.gptPointsCost} {isEnglish ? "points" : "积分"}</span>
          </button>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div><h2 className="text-base font-semibold">{isEnglish ? toolLabels[activeTool].en : toolLabels[activeTool].zh}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "Prepare source images and creative requirements." : toolLabels[activeTool].description}</p></div>
              
            </div>
            {activeTool === "replica" ? <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="mb-3"><h3 className="text-sm font-semibold">{isEnglish ? "Your product images" : "商品原图"} <span className="text-xs font-normal text-slate-400">{replicaProducts.length}/3</span></h3><p className="mt-1 text-xs text-slate-500">{isEnglish ? "The product to appear in the final image. Up to 3." : "上传最终画面中需要展示的商品，最多 3 张。"}</p></div>
                <div className="grid grid-cols-3 gap-2">{replicaProducts.map((file,index)=><div key={file.name+index} className="relative aspect-square overflow-hidden rounded-lg"><img src={URL.createObjectURL(file)} alt={file.name} className="h-full w-full object-cover"/><button type="button" onClick={()=>setReplicaProducts((items)=>items.filter((_,i)=>i!==index))} className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white">×</button></div>)}{replicaProducts.length<3&&<label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-white/15 dark:bg-white/[.03]"><span className="text-2xl text-slate-400">＋</span><span className="text-xs text-slate-500">{isEnglish?"Add":"添加图片"}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event)=>{addReplicaFiles(event.target.files,"product");event.currentTarget.value="";}}/></label>}</div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="mb-3"><h3 className="text-sm font-semibold">{isEnglish ? "Winning reference images" : "爆款参考图"} <span className="text-xs font-normal text-slate-400">{replicaReferences.length}/5</span></h3><p className="mt-1 text-xs text-slate-500">{isEnglish ? "For layout, lighting, colors and style. Up to 5." : "用于借鉴构图、光影、配色和视觉风格，最多 5 张。"}</p></div>
                <div className="grid grid-cols-3 gap-2">{replicaReferences.map((file,index)=><div key={file.name+index} className="relative aspect-square overflow-hidden rounded-lg"><img src={URL.createObjectURL(file)} alt={file.name} className="h-full w-full object-cover"/><button type="button" onClick={()=>setReplicaReferences((items)=>items.filter((_,i)=>i!==index))} className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white">×</button></div>)}{replicaReferences.length<5&&<label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-white/15 dark:bg-white/[.03]"><span className="text-2xl text-slate-400">＋</span><span className="text-xs text-slate-500">{isEnglish?"Add":"添加图片"}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event)=>{addReplicaFiles(event.target.files,"reference");event.currentTarget.value="";}}/></label>}</div>
              </div>
            </div> : <>
              <label className="mb-2 block text-sm font-medium">{activeTool === "tryon" ? (isEnglish ? "Garment reference images" : "服装参考图片") : (isEnglish ? "Product images" : "商品图片")} <span className="text-xs font-normal text-slate-400">{activeTool === "tryon" ? (isEnglish ? "Up to 6 images" : "最多 6 张") : (isEnglish ? "Upload product photos" : "上传商品素材")}</span></label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{previews.map(({ file, url }, index) => <div key={file.name + index} className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"><img src={url} alt={file.name} className="h-full w-full object-cover"/><button type="button" onClick={() => setGarments((current) => current.filter((_, i) => i !== index))} className="absolute right-2 top-2 rounded-full bg-black/65 px-2 py-1 text-xs text-white">×</button></div>)}{garments.length < 6 && <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center dark:border-white/15 dark:bg-white/[.03]"><span className="mb-2 grid size-10 place-items-center rounded-full bg-white text-xl text-slate-500 shadow-sm dark:bg-white/10 dark:text-slate-300">＋</span><span className="text-xs font-medium text-slate-600 dark:text-slate-300">{isEnglish ? "Add images" : "添加图片"}</span><span className="mt-1 text-[10px] text-slate-400">{garments.length}/6</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(event) => { addGarments(event.target.files); event.currentTarget.value = ""; }}/></label>}</div>
              <p className="mt-3 text-xs leading-5 text-slate-400">{isEnglish ? "For best garment fidelity, use clear front, back and detail photos of the same item." : "建议上传同一件商品的正面、背面及细节图，尽量使用清晰、背景简洁的商品照片。"}</p>
            </>}            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">{isEnglish ? "Product name (optional)" : "商品名称（选填）"}<input value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={100} placeholder={isEnglish ? "e.g. Women's knit cardigan" : "例如：女士针织开衫"} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-sky-400 dark:border-white/10 dark:bg-[#0b1b2b]"/></label>
              <label className="block text-sm font-medium">{isEnglish ? "Output quantity" : "生成数量"}<EcommerceSelect value={outputCount} onChange={setOutputCount} options={[{value:"1",label:"1"},{value:"2",label:"2"},{value:"4",label:"4"},{value:"6",label:"6"}]}/></label>
            </div>
          </div>

          {activeTool === "tryon" ? <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-6">
              <h2 className="text-base font-semibold">{isEnglish ? "Output settings" : "生成图片设置"}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">{isEnglish ? "Image resolution" : "生成分辨率"}<EcommerceSelect value={tryonResolution} onChange={setTryonResolution} options={[{value:"1K",label:"1K"},{value:"2K",label:"2K"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Image aspect ratio" : "图片尺寸比例"}<EcommerceSelect value={tryonRatio} onChange={setTryonRatio} options={[{value:"1:1",label:"1:1"},{value:"4:3",label:"4:3"},{value:"3:4",label:"3:4"},{value:"16:9",label:"16:9"},{value:"9:16",label:"9:16"},{value:"3:2",label:"3:2"},{value:"2:3",label:"2:3"},{value:"21:9",label:"21:9"}]}/></label>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-6">
              <h2 className="text-base font-semibold">{isEnglish ? "Choose a model" : "选择参考模特"}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "Use a preset model profile or upload your own model photo." : "选择预设模特形象，或上传自己的模特照片。"}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setModelChoice("preset")} className={`rounded-full px-4 py-2 text-xs font-semibold ${modelChoice === "preset" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300"}`}>{isEnglish ? "Real-person presets" : "真人预设模特"}</button>
                <button type="button" onClick={() => setModelChoice("custom")} className={`rounded-full px-4 py-2 text-xs font-semibold ${modelChoice === "custom" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300"}`}>{isEnglish ? "Upload my model" : "上传真人模特"}</button>
              </div>
              {modelChoice === "preset" ? <>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {presetModels.map((item) => <div key={item.id} className="group relative overflow-visible group-hover:z-50">
                    <button type="button" onClick={() => setSelectedPresetId(item.id)} className={`relative z-0 w-full rounded-xl border text-left transition ${selectedPresetId === item.id ? "border-sky-500 ring-2 ring-sky-500/20" : "border-slate-200 hover:border-slate-300 dark:border-white/10"}`}>
                      <div className="relative aspect-[4/5] overflow-hidden rounded-t-xl bg-slate-100 dark:bg-white/5"><div role="img" aria-label={isEnglish ? item.en : item.name} className="h-full w-full bg-cover" style={{ backgroundImage: `url(${item.image})`, backgroundSize: "300% 200%", backgroundPosition: `${(item.crop % 3) * 50}% ${Math.floor(item.crop / 3) * 100}%` }}/>{selectedPresetId === item.id && <span className="absolute right-2 top-2 rounded-full bg-black/65 px-2 py-1 text-[10px] text-white">已选择</span>}</div>
                      <span className="block p-3"><span className="block text-xs font-semibold">{isEnglish ? item.en : item.name}</span><span className="mt-1 block text-[10px] text-slate-400">{item.heightLabel} · {item.body === "slim" ? "偏瘦" : item.body === "plus" ? "微胖" : item.body === "curvy" ? "丰满" : item.body === "athletic" ? "健壮" : "标准"}</span></span>
                    </button>
                    <div className="pointer-events-none absolute left-full top-0 z-50 ml-3 hidden w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl group-hover:block group-focus-within:block dark:border-white/10 dark:bg-[#102235]"><div className="aspect-[4/5] rounded-xl bg-cover" style={{ backgroundImage: `url(${item.image})`, backgroundSize: "300% 200%", backgroundPosition: `${(item.crop % 3) * 50}% ${Math.floor(item.crop / 3) * 100}%` }}/></div>
                  </div>)}
                </div>
              </> : <div className="mt-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-white/15 dark:bg-white/[.03]">
                  <span className="mb-2 grid size-11 place-items-center rounded-full bg-white text-xl text-slate-500 shadow-sm dark:bg-white/10">＋</span>
                  <span className="text-sm font-semibold">{modelFile?.name || (isEnglish ? "Upload a real model photo" : "上传真人模特照片")}</span>
                  <span className="mt-1 text-xs text-slate-400">{isEnglish ? "Prefer a full-body photo wearing a plain white T-shirt." : "建议上传正面全身照，人物穿着纯白色、无图案 T 恤，背景简洁、光线均匀。"}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setModelFile(event.target.files?.[0] || null)}/>
                </label>
              </div>}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-6">
              <div><h2 className="text-base font-semibold">{isEnglish ? "Choose scenes" : "选择拍摄场景"}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "Select multiple scenes for a consistent product campaign." : "支持多选场景，为同一件商品生成不同环境的展示图。"}</p></div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{scenes.map((scene) => <button key={scene.id} type="button" onClick={() => toggleScene(scene.id)} className={`rounded-xl border p-3 text-left transition ${selectedScenes.includes(scene.id) ? "border-sky-500 bg-sky-50 dark:bg-sky-400/10" : "border-slate-200 hover:border-slate-300 dark:border-white/10"}`}><span className="flex items-center justify-between text-sm font-medium">{isEnglish ? scene.en : scene.zh}<span className={`grid size-4 place-items-center rounded border text-[10px] ${selectedScenes.includes(scene.id) ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 dark:border-white/20"}`}>{selectedScenes.includes(scene.id) ? "✓" : ""}</span></span><span className="mt-1 block text-[11px] text-slate-400">{scene.detail}</span></button>)}</div>
            </div>
          </> : <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235] sm:p-6">
              {activeTool === "replica" && <div className="mb-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">{isEnglish ? "Recreation category" : "复刻类型"}<EcommerceSelect value={replicaType} onChange={setReplicaType} options={[{value:"main",label:isEnglish?"Product hero image":"电商商品主图"},{value:"detail",label:isEnglish?"Product detail page":"商品详情页"},{value:"fashion",label:isEnglish?"Fashion e-commerce image":"服饰电商图"},{value:"poster",label:isEnglish?"Marketing poster":"营销海报"},{value:"social",label:isEnglish?"Social media creative":"社媒图文"},{value:"creative",label:isEnglish?"Creative poster":"创意海报"},{value:"other",label:isEnglish?"Other":"其他"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Recreation fidelity" : "复刻程度"}<EcommerceSelect value={replicaFidelity} onChange={setReplicaFidelity} options={[{value:"style",label:isEnglish?"Reference style":"参考风格"},{value:"high",label:isEnglish?"High fidelity":"高度复刻"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Output aspect ratio" : "输出比例"}<EcommerceSelect value={replicaRatio} onChange={setReplicaRatio} options={[{value:"reference",label:isEnglish?"Follow reference image":"跟随参考图"},{value:"1:1",label:"1:1"},{value:"3:4",label:"3:4"},{value:"4:5",label:"4:5"},{value:"16:9",label:"16:9"},{value:"9:16",label:"9:16"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Image resolution" : "图片清晰度"}<EcommerceSelect value={replicaResolution} onChange={setReplicaResolution} options={[{value:"1K",label:"1K"},{value:"2K",label:"2K"}]}/></label>
              </div>}
              {activeTool === "suite" && <div className="mb-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">{isEnglish ? "Set type" : "套图类型"}<EcommerceSelect value={suiteType} onChange={setSuiteType} options={[{value:"complete",label:isEnglish?"Complete product set":"完整商品套图"},{value:"hero",label:isEnglish?"Hero image set":"商品主图套图"},{value:"scene",label:isEnglish?"Lifestyle scene set":"场景展示套图"},{value:"detail",label:isEnglish?"Detail and feature set":"细节卖点套图"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Image resolution" : "图片清晰度"}<EcommerceSelect value={suiteResolution} onChange={setSuiteResolution} options={[{value:"1K",label:"1K"},{value:"2K",label:"2K"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Image aspect ratio" : "图片比例"}<EcommerceSelect value={suiteRatio} onChange={setSuiteRatio} options={[{value:"1:1",label:"1:1"},{value:"4:3",label:"4:3"},{value:"3:4",label:"3:4"},{value:"16:9",label:"16:9"}]}/></label>
              </div>}
              {activeTool === "suite" && <div className="mb-5">
                <h3 className="text-sm font-semibold">{isEnglish ? "Visual direction" : "套图场景风格"}</h3>
                <p className="mt-1 text-xs text-slate-500">{isEnglish ? "Select a visual direction for a consistent product set." : "选择整套图片的视觉方向，生成结果会围绕同一商品保持风格统一。"}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{scenes.map((scene) => <button key={scene.id} type="button" onClick={() => toggleScene(scene.id)} className={`rounded-xl border p-3 text-left transition ${selectedScenes.includes(scene.id) ? "border-sky-500 bg-sky-50 dark:bg-sky-400/10" : "border-slate-200 hover:border-slate-300 dark:border-white/10"}`}><span className="flex items-center justify-between text-sm font-medium">{isEnglish ? scene.en : scene.zh}<span className={`grid size-4 place-items-center rounded border text-[10px] ${selectedScenes.includes(scene.id) ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 dark:border-white/20"}`}>{selectedScenes.includes(scene.id) ? "✓" : ""}</span></span><span className="mt-1 block text-[11px] text-slate-400">{scene.detail}</span></button>)}</div>
              </div>}
              {activeTool === "aplus" && <div className="mb-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">{isEnglish ? "Image resolution" : "图片清晰度"}<EcommerceSelect value={aplusResolution} onChange={setAplusResolution} options={[{value:"1K",label:"1K"},{value:"2K",label:"2K"}]}/></label>
                <label className="block text-sm font-medium">{isEnglish ? "Image aspect ratio" : "图片尺寸比例"}<EcommerceSelect value={aplusRatio} onChange={setAplusRatio} options={[{value:"1:1",label:"1:1"},{value:"4:3",label:"4:3"},{value:"3:4",label:"3:4"},{value:"16:9",label:"16:9"}]}/></label>
              </div>}
              <h2 className="text-base font-semibold">{isEnglish ? "Creative direction" : "创作要求"}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isEnglish ? "Describe the target platform, visual style and product highlights." : "描述目标平台、视觉风格、商品卖点或希望参考的画面特点。"}</p><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} maxLength={1500} placeholder={isEnglish ? "Describe your desired image style..." : "例如：突出面料纹理，保持商品颜色准确，画面简洁高级……"} className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-sky-400 dark:border-white/10 dark:bg-[#0b1b2b]"/>
            </div>
          </>}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102235]">
            <h2 className="text-sm font-semibold">{isEnglish ? "Generation summary" : "生成任务概览"}</h2>
            <div className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><span className="text-slate-500">{isEnglish ? "Tool" : "创作类型"}</span><span className="font-medium">{isEnglish ? toolLabels[activeTool].en : toolLabels[activeTool].zh}</span></div><div className="flex justify-between gap-3"><span className="text-slate-500">{isEnglish ? "Source images" : "参考图片"}</span><span className="font-medium tabular-nums">{activeTool === "replica" ? replicaProducts.length + replicaReferences.length : garments.length}</span></div><div className="flex justify-between gap-3"><span className="text-slate-500">{isEnglish ? "Output quantity" : "生成数量"}</span><span className="font-medium tabular-nums">{outputCount}</span></div>{activeTool === "tryon" && <div className="flex justify-between gap-3"><span className="text-slate-500">{isEnglish ? "Selected scenes" : "已选场景"}</span><span className="font-medium tabular-nums">{selectedScenes.length}</span></div>}</div>
            <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500 dark:bg-white/[.04] dark:text-slate-400">{isEnglish ? `Selected model: ${selectedModel}. Cost: ${selectedModelCost} points per output. Total cost is based on the selected quantity.` : `当前模型：${selectedModel === "nano-banana-3" ? "Nano Banana 3" : "GPT Image 2.6"}。每张消耗 ${selectedModelCost} 积分，按生成数量累计扣除。`}</div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 dark:border-sky-400/20 dark:bg-sky-400/10">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{isEnglish ? "Estimated points" : "预计消耗积分"}</span>
              <span className="text-base font-bold tabular-nums text-sky-700 dark:text-sky-300">{selectedModelCost * Number(outputCount)} <span className="text-xs font-medium">{isEnglish ? "points" : "积分"}</span></span>
            </div>
            <button type="button" onClick={generateImages} disabled={!selectedModelEnabled || generating || !serviceConfig.loaded} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:disabled:bg-white/10 dark:disabled:text-slate-500">{generating ? (isEnglish ? "Generating…" : "正在生成…") : (isEnglish ? "Generate images" : "确认并开始生成")}</button>
            {generationMessage && <p role="status" className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">{generationMessage}</p>}
            {generationErrors.length > 0 && <div className="mt-2 space-y-1 text-xs text-amber-600">{generationErrors.map((message, index) => <p key={index}>{message}</p>)}</div>}
            {outputs.length > 0 && <div className="mt-5 grid grid-cols-2 gap-3">{outputs.map((image) => <div key={image.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"><a href={image.resultUrl} target="_blank" rel="noreferrer"><img src={image.resultUrl} alt={image.originalName} className="aspect-square w-full object-cover"/></a><a href={image.resultUrl} download className="block px-3 py-2 text-center text-xs font-medium text-sky-600 hover:bg-sky-50 dark:hover:bg-white/5">{isEnglish ? "Download" : "下载图片"}</a></div>)}</div>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102235]"><h3 className="text-sm font-semibold">{isEnglish ? "Image quality tips" : "图片准备建议"}</h3><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-500 dark:text-slate-400"><li>• {isEnglish ? "Use sharp, well-lit product photos." : "尽量使用清晰、光线均匀的商品照片。"}</li><li>• {isEnglish ? "Show the full garment without cropping." : "尽量完整展示服装，不要裁掉袖口、下摆等部位。"}</li><li>• {isEnglish ? "Include details such as fabric, buttons and patterns." : "补充面料、纽扣、印花等细节参考图。"}</li></ul></div>
        </aside>
      </div>
    </section>
  );
}
