"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Language = "zh" | "en";

const messages = {
  zh: {
    features: "功能特点", howItWorks: "使用方法", goToApp: "进入工作台", signUp: "注册", signIn: "登录",
    heroTitle: "背景，一键消失。", heroDesc: "简单快捷地分离图片主体。上传图片，几秒钟即可下载。", noCard: "无需信用卡",
    getStarted: "免费开始使用", pixelTitle: "精准到像素", pixelDesc: "先进 AI 技术，精准处理头发、毛发等复杂边缘。",
    autoTitle: "全自动处理", autoDesc: "无需手动描边，只需上传图片，AI 自动完成抠图。",
    cloudTitle: "云端同步", cloudDesc: "随时在个人工作台查看处理结果和历史记录。",
    howTitle: "使用流程", step1: "步骤 1", upload: "上传图片", uploadDesc: "选择一张主体清晰的图片。",
    step2: "步骤 2", process: "智能处理", processDesc: "AI 自动识别主体并移除背景。",
    step3: "步骤 3", download: "下载图片", downloadDesc: "立即保存透明背景 PNG 图片。",
    ready: "准备好移除图片背景了吗？", readyDesc: "无需信用卡，免费体验图片背景移除。",
    getStartedFree: "免费开始 — 立即体验",
    signInTitle: "登录你的账户", createAccount: "创建新账户", welcomeBack: "欢迎回来，请选择登录方式。",
    joinToday: "加入我们，选择一种方式开始使用。", chooseProvider: "选择登录方式", chooseProviderStart: "选择注册方式",
    loading: "加载中…", signInGoogle: "使用 Google 登录", signUpGoogle: "使用 Google 注册",
    signInGithub: "使用 GitHub 登录", signUpGithub: "使用 GitHub 注册",
    signingInGoogle: "正在使用 Google 登录…", signingUpGoogle: "正在使用 Google 注册…",
    signingInGithub: "正在使用 GitHub 登录…", signingUpGithub: "正在使用 GitHub 注册…",
    authSuccess: "成功！正在跳转…", authError: "操作失败，请重试", noAccount: "还没有账户？", alreadyAccount: "已经有账户？",
    addImages: "点击下方区域或拖放图片，开始处理。", uploading: "正在上传", queued: "等待处理…",
    removing: "正在移除背景…", done: "处理完成！下载你的图片。", newImages: "处理新图片",
    errorTitle: "出现了一些问题，请重试。", tryAgain: "重试", processedImages: "已处理图片",
    deleteAll: "全部删除", noHistory: "暂无处理记录。", historyHint: "上传图片移除背景后，处理记录会显示在这里。",
    uploadProgress: "正在上传", footer: "由 Nobe 提供", addImage: "添加图片", dragDrop: "拖放图片，或点击浏览", maxFiles: "最多 10 张", each: "每张最大 50MB", removeAll: "移除全部", continue: "继续", original: "原图", deleteHistory: "从历史记录删除", account: "账户", settings: "设置", signOut: "退出登录", email: "邮箱地址", password: "密码", name: "昵称", submitSignIn: "登录", submitSignUp: "创建账户", processing: "正在处理…", passwordHint: "密码至少 8 位", points: "积分余额", inviteFriends: "邀请好友", copyLink: "复制邀请链接", copied: "已复制", friendsInvited: "已邀请好友", inviteReward: "好友首次成功抠图后，你获得 10 积分，好友获得 5 积分。", adminTitle: "管理后台", adminForbidden: "没有管理员权限", totalUsers: "用户总数", totalImages: "处理图片数", totalInvitations: "邀请数", totalPoints: "积分余额总量", recentUsers: "最新用户", recentImages: "最新处理记录", createdAt: "创建时间", user: "用户", image: "图片", adjustPoints: "调整用户积分", targetUserId: "用户 ID", amount: "积分数量（正数增加，负数扣减）", reason: "调整原因", submitAdjustment: "提交调整", adjustmentSuccess: "积分调整成功", recentInvitations: "最新邀请记录", inviter: "邀请人", invitee: "受邀人", invitationStatus: "状态", adminAdjustPoints: "调整用户积分", userId: "用户 ID", amount: "积分变动（可为负数）", reason: "调整原因", applyAdjustment: "提交调整", adjustmentSuccess: "积分调整成功", adjustmentError: "积分调整失败", useUser: "选择此用户"
  },
  en: {
    features: "Features", howItWorks: "How It Works", goToApp: "Go to App", signUp: "Sign Up", signIn: "Sign In",
    heroTitle: "Backgrounds, Gone.", heroDesc: "The simplest way to isolate your subject. Upload, process, and download in seconds.", noCard: "No credit card required",
    getStarted: "Get Started Free", pixelTitle: "Pixel Perfect Accuracy", pixelDesc: "Advanced AI handles complex edges like hair and fur with precision.",
    autoTitle: "100% Automatic", autoDesc: "No manual tracing. Upload an image and let AI do the work.",
    cloudTitle: "Cloud Sync", cloudDesc: "Access processed images and your history anytime from your workspace.",
    howTitle: "How It Works", step1: "Step 1", upload: "Upload", uploadDesc: "Choose an image with a clear foreground subject.",
    step2: "Step 2", process: "Process", processDesc: "AI detects the subject and automatically removes the background.",
    step3: "Step 3", download: "Download", downloadDesc: "Save your transparent PNG instantly.",
    ready: "Ready to Remove Backgrounds?", readyDesc: "No credit card required. Try background removal for free.",
    getStartedFree: "Get Started — It's Free",
    signInTitle: "Sign In to Your Account", createAccount: "Create a New Account", welcomeBack: "Welcome back. Choose a sign-in method.",
    joinToday: "Join us today. Choose a way to get started.", chooseProvider: "Choose a sign-in method", chooseProviderStart: "Choose a sign-up method",
    loading: "Loading…", signInGoogle: "Sign In with Google", signUpGoogle: "Sign Up with Google",
    signInGithub: "Sign In with GitHub", signUpGithub: "Sign Up with GitHub",
    signingInGoogle: "Signing in with Google…", signingUpGoogle: "Signing up with Google…",
    signingInGithub: "Signing in with GitHub…", signingUpGithub: "Signing up with GitHub…",
    authSuccess: "Success! Redirecting…", authError: "Something went wrong. Please try again.", noAccount: "Don't have an account?", alreadyAccount: "Already have an account?",
    addImages: "Click the area below or drag and drop images to get started.", uploading: "Uploading",
    queued: "Queued for processing…", removing: "Removing background…", done: "Done! Download your images.",
    newImages: "Process New Images", errorTitle: "Oops! Something went wrong. Please try again.",
    tryAgain: "Try Again", processedImages: "Processed Images", deleteAll: "Delete All",
    noHistory: "No previously processed images yet.", historyHint: "Upload images above to remove backgrounds and view your history here.",
    uploadProgress: "Uploading", footer: "Powered by Nobe", addImage: "Add Image(s)", dragDrop: "Drag & Drop / Click to browse images", maxFiles: "Max 10 files", each: "Up to 50MB each", removeAll: "Remove All", continue: "Continue", original: "Original", deleteHistory: "Delete from history", account: "Account", settings: "Settings", signOut: "Sign out", email: "Email address", password: "Password", name: "Name", submitSignIn: "Sign In", submitSignUp: "Create Account", processing: "Please wait…", passwordHint: "Use at least 8 characters", points: "Points balance", inviteFriends: "Invite friends", copyLink: "Copy invite link", copied: "Copied", friendsInvited: "Friends invited", inviteReward: "When a friend completes their first successful removal, you get 10 points and they get 5.", adminTitle: "Admin Dashboard", adminForbidden: "Administrator access required", totalUsers: "Total users", totalImages: "Processed images", totalInvitations: "Invitations", totalPoints: "Outstanding points", recentUsers: "Recent users", recentImages: "Recent processed images", createdAt: "Created", user: "User", image: "Image", adjustPoints: "Adjust user points", targetUserId: "User ID", amount: "Points (positive to add, negative to deduct)", reason: "Reason", submitAdjustment: "Apply adjustment", adjustmentSuccess: "Points updated", recentInvitations: "Recent invitations", inviter: "Inviter", invitee: "Invited user", invitationStatus: "Status", adminAdjustPoints: "Adjust user points", userId: "User ID", amount: "Point adjustment (negative allowed)", reason: "Reason", applyAdjustment: "Apply adjustment", adjustmentSuccess: "Points updated successfully", adjustmentError: "Unable to update points", useUser: "Select user"
  }
} as const;

type MessageKey = keyof typeof messages.en;
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; toggleLanguage: () => void; t: (key: MessageKey) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("zh");
  useEffect(() => {
    const saved = localStorage.getItem("nobe-language");
    if (saved === "zh" || saved === "en") setLanguage(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("nobe-language", language);
  }, [language]);
  const value = useMemo(() => ({
    language, setLanguage, toggleLanguage: () => setLanguage((current) => current === "zh" ? "en" : "zh"),
    t: (key: MessageKey) => messages[language][key]
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
