"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Locale = "zh-CN" | "en" | "ja";

const messages = {
  "zh-CN": {
    navFeatures: "产品功能", navHow: "使用流程", navLogin: "登录", navSignup: "免费开始",
    badge: "为创作者打造的 AI 图片工具",
    titleA: "让每一张图片，", titleB: "呈现该有的质感。",
    subtitle: "干净利落地移除背景，让主体自然呈现。简单几步，获得可直接用于设计、电商与创作的透明图片。",
    uploadTitle: "把图片放在这里，开始创作",
    uploadHint: "拖放图片至此，或点击选择文件",
    browse: "选择图片", formats: "支持 PNG、JPG、WebP，最大 20MB",
    remove: "移除背景", processing: "正在处理…", processingDone: "背景已移除",
    download: "下载透明 PNG", removeFile: "移除图片",
    feature1: "自然边缘", feature1d: "细致保留主体轮廓",
    feature2: "轻松上手", feature2d: "无需复杂软件与操作",
    feature3: "创作就绪", feature3d: "透明 PNG，随时使用",
    sectionEyebrow: "A CLEANER WORKFLOW", sectionTitle: "专注主体，简化每一步。",
    sectionText: "从上传到导出，让图片处理回归简单。把时间留给真正重要的创作。",
    step1: "上传图片", step1d: "选择一张产品、人像或日常图片。",
    step2: "智能处理", step2d: "让 AI 帮你识别主体并移除背景。",
    step3: "下载使用", step3d: "导出透明 PNG，放进你的创作流程。",
    footer: "简洁、清晰、专业的图片工作流。", privacy: "隐私优先",
    invalid: "请上传 PNG、JPG 或 WebP 图片。", tooLarge: "图片不能超过 20MB。",
    failed: "处理失败，请稍后重试。", uploading: "正在准备图片…",
    workspaceTitle: "图片工作台", credits: "积分", tools: "工作区", backgroundRemoval: "AI 背景移除", history: "处理记录", hello: "你好", accountSettings: "账户与积分", editorTitle: "开始创作", editorSubtitle: "上传图片，快速移除背景并导出透明 PNG。", hi: "欢迎，", canvas: "画布", supportedFormats: "PNG / JPG / WebP · 最大 20MB", completed: "背景已成功移除", originalImage: "原始图片预览", dropImage: "将图片拖放到这里", dropHint: "也可以点击下方按钮选择本地图片", chooseFile: "选择图片", formatLimit: "支持 PNG、JPG、WebP，单张最大 20MB", replaceImage: "更换图片", editTools: "编辑工具", removeDescription: "使用 AI 自动识别主体并移除背景，导出透明 PNG 图片。", costPerImage: "单次处理消耗", availableCredits: "当前可用积分", noCredits: "积分不足，暂时无法处理图片。", downloadPng: "下载透明 PNG", startRemoval: "开始移除背景", creditNotice: "仅在处理成功后扣除 1 积分。", workflow: "处理流程", workflowOne: "上传需要处理的图片", workflowTwo: "AI 自动识别并移除背景", workflowThree: "下载高清透明 PNG", historySubtitle: "查看最近在工作台处理的图片。", recentJobs: "最近处理", emptyHistory: "还没有处理记录，上传一张图片开始创作吧。", backToEditor: "返回图片编辑", logout: "退出登录",
    workspace: "进入工作台", loading: "正在加载…", privateWorkspace: "仅限账户访问", workspaceUpload: "上传图片", workspaceUploadHint: "在工作台中开始编辑", aiProcessing: "AI 智能处理", transparentResult: "透明背景导出", workspacePreview: "你的创作空间", aiImageStudio: "AI IMAGE STUDIO",
    authTag: "YOUR CREATIVE SPACE", loginTitle: "欢迎回来", loginDesc: "登录账户，继续你的图片创作。", registerTitle: "创建你的 Nobe 账户", registerDesc: "注册即赠送 10 积分，开启你的图片工作流。",
    name: "账号名称", email: "邮箱地址", password: "密码", namePlaceholder: "设置你的账号名称", emailPlaceholder: "name@example.com", passwordPlaceholder: "至少 8 位密码",
    loginAction: "登录账户", loggingIn: "正在登录…", registerAction: "创建账户并领取 10 积分", registering: "正在创建账户…",
    noAccount: "还没有账户？", hasAccount: "已经有账户？", goRegister: "免费注册", goLogin: "立即登录",
    loginError: "邮箱或密码不正确。", registerError: "注册失败，请检查填写内容。", authGenericError: "操作失败，请稍后重试。",
    authFoot: "安全登录 · 你的账户数据仅用于 Nobe 服务。", registerFoot: "继续注册即表示你同意合理使用 Nobe 服务。",
    inviteDetected: "已检测到邀请码：", invitePending: "邀请奖励将在邀请功能上线后启用。", language: "语言", backHome: "返回首页",
  },
  en: {
    navFeatures: "Features", navHow: "How it works", navLogin: "Log in", navSignup: "Get started",
    badge: "AI image tools made for creators",
    titleA: "Let every image", titleB: "stand out beautifully.",
    subtitle: "Remove backgrounds cleanly and keep the focus on what matters. Create transparent images for design, commerce, and creative work in just a few steps.",
    uploadTitle: "Drop an image to get started",
    uploadHint: "Drag and drop an image here, or browse files",
    browse: "Choose image", formats: "PNG, JPG, WebP · Up to 20MB",
    remove: "Remove background", processing: "Processing…", processingDone: "Background removed",
    download: "Download transparent PNG", removeFile: "Remove image",
    feature1: "Natural edges", feature1d: "Carefully preserve subject contours",
    feature2: "Easy to use", feature2d: "No complex software or workflow",
    feature3: "Ready to create", feature3d: "Transparent PNG, ready anywhere",
    sectionEyebrow: "A CLEANER WORKFLOW", sectionTitle: "Focus on the subject. Simplify every step.",
    sectionText: "From upload to export, image editing should feel effortless. Spend your time on the work that matters.",
    step1: "Upload", step1d: "Choose a product, portrait, or everyday image.",
    step2: "Process", step2d: "Let AI identify the subject and remove the background.",
    step3: "Download", step3d: "Export a transparent PNG and use it in your workflow.",
    footer: "A clean, clear, professional image workflow.", privacy: "Privacy first",
    invalid: "Please upload a PNG, JPG, or WebP image.", tooLarge: "Images must be 20MB or smaller.",
    failed: "Something went wrong. Please try again.", uploading: "Preparing image…",
    workspaceTitle: "Image workspace", credits: "credits", tools: "Workspace", backgroundRemoval: "Background removal", history: "History", hello: "Hello", accountSettings: "Account & credits", editorTitle: "Create something", editorSubtitle: "Upload an image, remove its background, and export a transparent PNG.", hi: "Welcome,", canvas: "Canvas", supportedFormats: "PNG / JPG / WebP · Up to 20MB", completed: "Background removed successfully", originalImage: "Original preview", dropImage: "Drop an image here", dropHint: "Or choose an image from your device", chooseFile: "Choose image", formatLimit: "PNG, JPG, WebP · Up to 20MB per image", replaceImage: "Replace image", editTools: "EDITING TOOLS", removeDescription: "Use AI to detect the subject, remove the background, and export a transparent PNG.", costPerImage: "Cost per image", availableCredits: "Available credits", noCredits: "Not enough credits to process this image.", downloadPng: "Download transparent PNG", startRemoval: "Remove background", creditNotice: "1 credit is charged only after successful processing.", workflow: "Workflow", workflowOne: "Upload an image", workflowTwo: "AI detects and removes the background", workflowThree: "Download a transparent PNG", historySubtitle: "Your recent image processing activity.", recentJobs: "Recent jobs", emptyHistory: "No processing history yet. Upload an image to get started.", backToEditor: "Back to editor", logout: "Log out",
    workspace: "Open workspace", loading: "Loading…", privateWorkspace: "Private workspace", workspaceUpload: "Upload image", workspaceUploadHint: "Start editing in your workspace", aiProcessing: "AI processing", transparentResult: "Transparent export", workspacePreview: "Your creative workspace", aiImageStudio: "AI IMAGE STUDIO",
    authTag: "YOUR CREATIVE SPACE", loginTitle: "Welcome back", loginDesc: "Log in to continue creating with your images.", registerTitle: "Create your Nobe account", registerDesc: "Get 10 bonus credits when you join and start creating.",
    name: "Account name", email: "Email address", password: "Password", namePlaceholder: "Choose an account name", emailPlaceholder: "name@example.com", passwordPlaceholder: "At least 8 characters",
    loginAction: "Log in", loggingIn: "Logging in…", registerAction: "Create account & get 10 credits", registering: "Creating account…",
    noAccount: "New to Nobe?", hasAccount: "Already have an account?", goRegister: "Create an account", goLogin: "Log in",
    loginError: "The email or password is incorrect.", registerError: "Could not create your account. Please check your details.", authGenericError: "Something went wrong. Please try again.",
    authFoot: "Secure sign-in · Your account details are used only for Nobe services.", registerFoot: "By creating an account, you agree to use Nobe responsibly.",
    inviteDetected: "Invite code detected: ", invitePending: "Referral rewards will be available when the referral program launches.", language: "Language", backHome: "Back to home",
  },
  ja: {
    navFeatures: "機能", navHow: "使い方", navLogin: "ログイン", navSignup: "無料で始める",
    badge: "クリエイターのための AI 画像ツール",
    titleA: "すべての画像を、", titleB: "もっと美しく。",
    subtitle: "背景をきれいに取り除き、主役を自然に引き立てます。デザインや EC、クリエイティブ制作に使える透過画像を簡単に作成できます。",
    uploadTitle: "画像をドロップして始めましょう",
    uploadHint: "ここに画像をドラッグ＆ドロップ、またはファイルを選択",
    browse: "画像を選択", formats: "PNG、JPG、WebP 対応・最大 20MB",
    remove: "背景を削除", processing: "処理中…", processingDone: "背景を削除しました",
    download: "透過 PNG をダウンロード", removeFile: "画像を削除",
    feature1: "自然な輪郭", feature1d: "被写体の輪郭を丁寧に保持",
    feature2: "簡単操作", feature2d: "複雑なソフトは不要",
    feature3: "すぐに使える", feature3d: "透過 PNG ですぐに活用",
    sectionEyebrow: "A CLEANER WORKFLOW", sectionTitle: "主役に集中。すべての手順をシンプルに。",
    sectionText: "アップロードから書き出しまで、画像編集をもっと簡単に。大切な創作に時間を使いましょう。",
    step1: "画像をアップロード", step1d: "商品、人物、日常の画像を選択します。",
    step2: "AI で処理", step2d: "AI が被写体を認識して背景を削除します。",
    step3: "ダウンロード", step3d: "透過 PNG を書き出してすぐに利用できます。",
    footer: "シンプルで、明快で、プロフェッショナルな画像ワークフロー。", privacy: "プライバシー重視",
    invalid: "PNG、JPG、WebP 画像をアップロードしてください。", tooLarge: "画像は 20MB 以下にしてください。",
    failed: "処理に失敗しました。もう一度お試しください。", uploading: "画像を準備しています…",
    workspaceTitle: "画像ワークスペース", credits: "クレジット", tools: "ワークスペース", backgroundRemoval: "背景を削除", history: "履歴", hello: "こんにちは", accountSettings: "アカウント・クレジット", editorTitle: "制作を始めましょう", editorSubtitle: "画像をアップロードして背景を削除し、透過 PNG を書き出します。", hi: "ようこそ、", canvas: "キャンバス", supportedFormats: "PNG / JPG / WebP · 最大 20MB", completed: "背景を削除しました", originalImage: "元画像プレビュー", dropImage: "ここに画像をドロップ", dropHint: "または下のボタンから画像を選択", chooseFile: "画像を選択", formatLimit: "PNG、JPG、WebP 対応・1 枚最大 20MB", replaceImage: "画像を変更", editTools: "編集ツール", removeDescription: "AI が被写体を認識して背景を削除し、透過 PNG として書き出します。", costPerImage: "1 回の処理コスト", availableCredits: "利用可能なクレジット", noCredits: "クレジットが不足しています。", downloadPng: "透過 PNG をダウンロード", startRemoval: "背景を削除", creditNotice: "処理が成功した場合のみ 1 クレジットを消費します。", workflow: "処理の流れ", workflowOne: "画像をアップロード", workflowTwo: "AI が背景を自動削除", workflowThree: "透過 PNG をダウンロード", historySubtitle: "最近処理した画像を確認できます。", recentJobs: "最近の処理", emptyHistory: "処理履歴はありません。画像をアップロードして始めましょう。", backToEditor: "エディターに戻る", logout: "ログアウト",
    workspace: "ワークスペースへ", loading: "読み込み中…", privateWorkspace: "アカウント限定", workspaceUpload: "画像をアップロード", workspaceUploadHint: "ワークスペースで編集を開始", aiProcessing: "AI 処理中", transparentResult: "透過画像を書き出し", workspacePreview: "あなたのクリエイティブスペース", aiImageStudio: "AI IMAGE STUDIO",
    authTag: "YOUR CREATIVE SPACE", loginTitle: "おかえりなさい", loginDesc: "ログインして、画像制作を続けましょう。", registerTitle: "Nobe アカウントを作成", registerDesc: "登録すると 10 クレジットをプレゼント。すぐに制作を始められます。",
    name: "アカウント名", email: "メールアドレス", password: "パスワード", namePlaceholder: "アカウント名を入力", emailPlaceholder: "name@example.com", passwordPlaceholder: "8 文字以上",
    loginAction: "ログイン", loggingIn: "ログイン中…", registerAction: "登録して 10 クレジットを受け取る", registering: "アカウント作成中…",
    noAccount: "初めてご利用ですか？", hasAccount: "すでにアカウントをお持ちですか？", goRegister: "新規登録", goLogin: "ログインする",
    loginError: "メールアドレスまたはパスワードが正しくありません。", registerError: "登録できませんでした。入力内容をご確認ください。", authGenericError: "エラーが発生しました。もう一度お試しください。",
    authFoot: "安全なログイン · アカウント情報は Nobe サービスのみに使用されます。", registerFoot: "登録することで、Nobe の適切な利用に同意したものとみなされます。",
    inviteDetected: "招待コードを確認しました：", invitePending: "招待特典は紹介プログラムの開始後に有効になります。", language: "言語", backHome: "ホームに戻る",
  },
} as const;

type Messages = { [K in keyof typeof messages["zh-CN"]]: string };
const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void; t: Messages } | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("zh-CN");
  useEffect(() => {
    const saved = localStorage.getItem("nobe-locale") as Locale | null;
    const browser = navigator.language.toLowerCase();
    const initial = saved && saved in messages ? saved : browser.startsWith("ja") ? "ja" : browser.startsWith("en") ? "en" : "zh-CN";
    setLocale(initial);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem("nobe-locale", locale);
  }, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t: messages[locale] }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used within LocaleProvider");
  return context;
}
