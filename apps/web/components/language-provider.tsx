"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Language = "zh" | "en" | "ja" | "ko" | "fr" | "de";

const messages = {
  zh: {
    features: "功能特点", howItWorks: "使用方法", goToApp: "进入工作台", signUp: "注册", signIn: "登录",
    heroTitle: "背景，一键消失。", heroDesc: "简单快捷地分离图片主体。上传图片，几秒钟即可下载。", noCard: "无需信用卡",
    getStarted: "免费开始使用", pixelTitle: "精准到像素", pixelDesc: "先进 AI 技术，精准处理头发、毛发等复杂边缘。",
    autoTitle: "全自动处理", autoDesc: "无需手动描边，只需上传图片，AI 自动完成抠图。",
    cloudTitle: "云端同步", cloudDesc: "随时在个人工作台查看处理结果和历史记录。",
    step1: "步骤 1", upload: "上传图片", uploadDesc: "选择一张主体清晰的图片。",
    step2: "步骤 2", process: "智能处理", processDesc: "AI 自动识别主体并移除背景。",
    step3: "步骤 3", download: "下载图片", downloadDesc: "立即保存透明背景 PNG 图片。",
    ready: "准备好移除图片背景了吗？", readyDesc: "无需信用卡，免费体验图片背景移除。",
    getStartedFree: "免费开始 — 立即体验",
    signInTitle: "登录你的账户", createAccount: "创建新账户", welcomeBack: "欢迎回来，请登录。",
    joinToday: "加入我们，创建账户开始使用。", loading: "加载中…", authSuccess: "成功！正在跳转…",
    authError: "操作失败，请重试", noAccount: "还没有账户？", alreadyAccount: "已经有账户？",
    addImages: "点击下方区域或拖放图片，开始处理。", uploading: "正在上传", queued: "等待处理…",
    removing: "正在移除背景…", done: "处理完成！下载你的图片。", newImages: "处理新图片",
    errorTitle: "出现了一些问题，请重试。", tryAgain: "重试", processedImages: "已处理图片",
    deleteAll: "全部删除", noHistory: "暂无处理记录。", historyHint: "上传图片移除背景后，处理记录会显示在这里。",
    footer: "由 Nobe 提供", addImage: "添加图片", dragDrop: "拖放图片，或点击浏览", maxFiles: "最多 10 张",
    each: "每张最大 50MB", removeAll: "移除全部", continue: "继续", original: "原图",
    deleteHistory: "从历史记录删除", account: "账户", settings: "设置", signOut: "退出登录",
    email: "邮箱地址", password: "密码", name: "昵称", submitSignIn: "登录", submitSignUp: "创建账户",
    processing: "正在处理…", passwordHint: "密码至少 8 位", points: "积分余额",
    inviteFriends: "邀请好友", copyLink: "复制邀请链接", copied: "已复制", friendsInvited: "已邀请好友",
    inviteReward: "好友首次成功抠图后，你获得 10 积分，好友获得 5 积分。",
    adminTitle: "管理后台", adminForbidden: "没有管理员权限", totalUsers: "用户总数",
    totalImages: "处理图片数", totalInvitations: "邀请数", totalPoints: "积分余额总量",
    recentUsers: "最新用户", recentImages: "最新处理记录", createdAt: "创建时间", user: "用户", image: "图片",
    adminAdjustPoints: "调整用户积分", userId: "用户 ID", adjustPoints: "调整用户积分", targetUserId: "目标用户 ID", submitAdjustment: "提交调整", amount: "积分变动（可为负数）",
    reason: "调整原因", applyAdjustment: "提交调整", adjustmentSuccess: "积分调整成功",
    adjustmentError: "积分调整失败", useUser: "选择此用户", recentInvitations: "最新邀请记录",
    inviter: "邀请人", invitee: "受邀人", invitationStatus: "状态", pointHistory: "积分记录", signupBonus: "注册赠送", processingCost: "抠图扣除", processingRefund: "失败退款", referralReward: "邀请奖励", referralBonus: "受邀奖励", adminAdjustment: "管理员调整", editImage: "编辑图片", close: "关闭", opacity: "透明度", background: "背景颜色", transparentBackground: "透明背景", rotation: "旋转", scale: "缩放", crop: "裁剪", edgeAdjust: "边缘扩张 / 收缩", edgeAdjustHint: "正值扩张主体边缘，负值收缩边缘。", edgeFeather: "边缘羽化", compareOriginal: "对比原图", showResult: "查看抠图结果", whiteBackground: "白色", blackBackground: "黑色", grayBackground: "灰色", exportPng: "导出 PNG", reset: "重置", editorLoadError: "图片加载失败，请重试。", editorRenderError: "图片编辑预览失败，请尝试减少边缘调整或羽化数值。", editorExportError: "无法导出图片，请重试。",
    rechargeTitle:"积分充值", rechargeDesc:"选择适合你的积分套餐，解锁更多 AI 图像处理次数。", backWorkspace:"返回工作台", packageLoading:"正在加载套餐…", noPackages:"暂时没有可购买的套餐", packagesPreparing:"充值套餐正在准备中，请稍后再来。", paymentPending:"支付通道准备中", paymentNotice:"当前仅展示充值套餐，支付通道接入并完成验证后才会开放实际付款和积分到账功能。", pointsAvailable:"可获得积分", settingsDesc:"管理工作台的显示偏好。", languageLabel:"语言", languageDesc:"选择界面显示语言。", appearance:"外观主题", appearanceDesc:"切换浅色或深色模式。", legalAgree:"我已阅读并同意", legalTerms:"服务与条款", legalAnd:"和", privacyPolicy:"隐私政策", legalRequired:"请先阅读并同意服务与条款及隐私政策。" ,
    accountDesc:"管理你的个人资料、头像和账户安全。", profileTitle:"个人资料", avatarHint:"支持 PNG、JPG、WEBP，最大 3MB。", uidLabel:"用户 UID", uidHint:"你的数字用户编号，注册后固定不变。", nickname:"昵称", emailLabel:"邮箱地址", emailEditHint:"邮箱暂不支持在此修改。", createdLabel:"注册时间", saveProfile:"保存资料", saving:"保存中…", couponTitle:"积分卡券兑换", couponDesc:"输入兑换码即可将卡券积分充值到当前账户。每张卡券只能使用一次。", couponPlaceholder:"请输入 NOBE 兑换码", recharge:"充值", appearanceLabel:"外观主题", checkinTitle:"每日签到奖励", checkinDesc:"每天签到，连续签到还能领取额外积分", todayChecked:"今日已签到", todayPending:"今日待签到" ,
    workspaceLabel:"工作空间", workspaceTitle:"工作台", aiTools:"AI 工具", smartCutout:"智能抠图", history:"处理历史", welcomeHeadline:"让每一张图片，都更出色。", startCreating:"开始创作", availablePoints:"可用积分", topUpPoints:"充值积分", pastWorks:"历史作品", savedHistory:"已保存的处理记录", adminConsole:"管理控制台", systemManagement:"系统与业务管理", search:"搜索", userList:"用户列表", totalImagesLabel:"处理图片", invitationsLabel:"邀请总数", pointsTotalLabel:"积分余额总量", pointsConsumedLabel:"总消耗积分", apiUsage:"API 模型使用统计", successCalls:"成功调用次数", actualPoints:"实际消耗积分", noApiRecords:"暂无 API 调用记录。", userStatus:"状态", enabled:"正常", disabled:"已禁用", edit:"编辑", resetPassword:"重置密码", enable:"启用", disable:"禁用", delete:"删除", userLoading:"正在加载用户…", noUsers:"没有找到用户。", previousPage:"上一页", nextPage:"下一页" ,
    announcementLabel:"公告", signingOut:"退出中…" ,
    overview:"数据概览", usersManagement:"用户管理", imageRecords:"图片记录", inviteRecords:"邀请记录", pointsManagement:"积分管理", packagesManagement:"积分套餐", websiteSettings:"网站设置", workspaceNavigation:"首页与工作台导航", friendLinks:"友情链接", announcements:"站内公告", apiConfig:"API 配置", ossConfig:"阿里云 OSS", paymentsConfig:"充值与支付", uid:"UID", pointsLabel:"积分", status:"状态", registeredAt:"注册时间", actions:"操作", accountCount:"共 {count} 个账户，可按 UID、昵称或邮箱搜索。", normal:"正常", addUser:"添加用户", editUser:"编辑用户资料", cancel:"取消", createUser:"创建用户", saveUser:"保存用户资料", setNewPassword:"设置新密码（至少 8 位）", confirmReset:"确认重置密码", recentImagesTitle:"最近处理记录", recentInvitationsTitle:"最近邀请记录", inviterLabel:"邀请人", inviteeLabel:"受邀人", noInvitations:"暂无邀请记录" ,
    maskUploadHint:"先上传一张图片，即可绘制局部编辑蒙版。", maskTitle:"蒙版局部编辑", maskDescription:"白色笔刷标记需要 AI 修改的区域，黑色区域保持原图。", brush:"画笔", eraser:"橡皮擦", clear:"清空", brushSize:"笔刷大小", confirmClearMask:"确认清空蒙版？", clearMaskWarning:"清空后将移除当前所有画笔标记，且无法恢复。确定继续吗？", confirm:"确认清空", splitLayers:"已拆分图层（{count}）", download:"下载", layerFiles:"分层文件", replaceImage:"更换图片", invitePageDesc:"邀请好友加入 Nobe，与好友一起体验高品质 AI 抠图。"
  },
  en: {
    features: "Features", howItWorks: "How It Works", goToApp: "Go to App", signUp: "Sign Up", signIn: "Sign In",
    heroTitle: "Backgrounds, Gone.", heroDesc: "The simplest way to isolate your subject. Upload, process, and download in seconds.", noCard: "No credit card required",
    getStarted: "Get Started Free", pixelTitle: "Pixel Perfect Accuracy", pixelDesc: "Advanced AI handles complex edges like hair and fur with precision.",
    autoTitle: "100% Automatic", autoDesc: "No manual tracing. Upload an image and let AI do the work.",
    cloudTitle: "Cloud Sync", cloudDesc: "Access processed images and your history anytime from your workspace.",
    step1: "Step 1", upload: "Upload", uploadDesc: "Choose an image with a clear foreground subject.",
    step2: "Step 2", process: "Process", processDesc: "AI detects the subject and automatically removes the background.",
    step3: "Step 3", download: "Download", downloadDesc: "Save your transparent PNG instantly.",
    ready: "Ready to Remove Backgrounds?", readyDesc: "No credit card required. Try background removal for free.",
    getStartedFree: "Get Started — It's Free",
    signInTitle: "Sign In to Your Account", createAccount: "Create a New Account",
    welcomeBack: "Welcome back. Sign in to continue.", joinToday: "Create an account to get started.",
    loading: "Loading…", authSuccess: "Success! Redirecting…", authError: "Something went wrong. Please try again.",
    noAccount: "Don't have an account?", alreadyAccount: "Already have an account?",
    addImages: "Click the area below or drag and drop images to get started.", uploading: "Uploading",
    queued: "Queued for processing…", removing: "Removing background…", done: "Done! Download your images.",
    newImages: "Process New Images", errorTitle: "Oops! Something went wrong. Please try again.",
    tryAgain: "Try Again", processedImages: "Processed Images", deleteAll: "Delete All",
    noHistory: "No previously processed images yet.", historyHint: "Upload images above to remove backgrounds and view your history here.",
    footer: "Powered by Nobe", addImage: "Add Image(s)", dragDrop: "Drag & Drop / Click to browse images",
    maxFiles: "Max 10 files", each: "Up to 50MB each", removeAll: "Remove All", continue: "Continue",
    original: "Original", deleteHistory: "Delete from history", account: "Account", settings: "Settings",
    signOut: "Sign out", email: "Email address", password: "Password", name: "Name",
    submitSignIn: "Sign In", submitSignUp: "Create Account", processing: "Please wait…",
    passwordHint: "Use at least 8 characters", points: "Points balance", inviteFriends: "Invite friends",
    copyLink: "Copy invite link", copied: "Copied", friendsInvited: "Friends invited",
    inviteReward: "When a friend completes their first successful removal, you get 10 points and they get 5.",
    adminTitle: "Admin Dashboard", adminForbidden: "Administrator access required",
    totalUsers: "Total users", totalImages: "Processed images", totalInvitations: "Invitations",
    totalPoints: "Outstanding points", recentUsers: "Recent users", recentImages: "Recent processed images",
    createdAt: "Created", user: "User", image: "Image", adminAdjustPoints: "Adjust user points",
    userId: "User ID", adjustPoints: "Adjust user points", targetUserId: "Target user ID", submitAdjustment: "Apply adjustment", amount: "Point adjustment (negative allowed)", reason: "Reason",
    applyAdjustment: "Apply adjustment", adjustmentSuccess: "Points updated successfully",
    adjustmentError: "Unable to update points", useUser: "Select user", recentInvitations: "Recent invitations",
    inviter: "Inviter", invitee: "Invited user", invitationStatus: "Status", pointHistory: "Points history", signupBonus: "Sign-up bonus", processingCost: "Background removal", processingRefund: "Processing refund", referralReward: "Referral reward", referralBonus: "Invitee bonus", adminAdjustment: "Admin adjustment", editImage: "Edit image", close: "Close", opacity: "Opacity", background: "Background color", transparentBackground: "Transparent background", rotation: "Rotate", scale: "Scale", crop: "Crop", edgeAdjust: "Edge expand / shrink", edgeAdjustHint: "Positive values expand the subject edge; negative values shrink it.", edgeFeather: "Edge feather", compareOriginal: "Compare original", showResult: "Show result", whiteBackground: "White", blackBackground: "Black", grayBackground: "Gray", exportPng: "Export PNG", reset: "Reset", editorLoadError: "Could not load this image. Please try again.", editorRenderError: "Preview failed. Try reducing edge adjustment or feathering.", editorExportError: "Could not export the image. Please try again.",
    rechargeTitle:"Top Up Points", rechargeDesc:"Choose a points package to unlock more AI image processing.", backWorkspace:"Back to Workspace", packageLoading:"Loading packages…", noPackages:"No packages available", packagesPreparing:"Recharge packages are being prepared. Please check back later.", paymentPending:"Payment coming soon", paymentNotice:"Packages are currently displayed for reference only. Payments and point credits will be enabled after payment integration is completed and verified.", pointsAvailable:"Points included", settingsDesc:"Manage your workspace preferences.", languageLabel:"Language", languageDesc:"Choose the language used across the interface.", appearance:"Appearance", appearanceDesc:"Switch between light and dark mode.", legalAgree:"I have read and agree to the", legalTerms:"Terms of Service", legalAnd:"and", privacyPolicy:"Privacy Policy", legalRequired:"Please read and accept the Terms of Service and Privacy Policy first." ,
    accountDesc:"Manage your profile, avatar, and account security.", profileTitle:"Profile", avatarHint:"PNG, JPG, or WEBP; up to 3 MB.", uidLabel:"User UID", uidHint:"Your permanent numeric user ID.", nickname:"Display name", emailLabel:"Email address", emailEditHint:"Email address cannot be changed here yet.", createdLabel:"Created", saveProfile:"Save profile", saving:"Saving…", couponTitle:"Redeem points coupon", couponDesc:"Enter a redemption code to add coupon points to your account. Each coupon can only be used once.", couponPlaceholder:"Enter NOBE redemption code", recharge:"Top up", appearanceLabel:"Appearance", checkinTitle:"Daily check-in rewards", checkinDesc:"Check in daily to earn points, with extra rewards for consecutive days.", todayChecked:"Checked in today", todayPending:"Not checked in today" ,
    workspaceLabel:"Workspace", workspaceTitle:"Workspace", aiTools:"AI Tools", smartCutout:"AI Background Removal", history:"Processing History", welcomeHeadline:"Make every image look its best.", startCreating:"Start creating", availablePoints:"Available points", topUpPoints:"Top up points", pastWorks:"Previous work", savedHistory:"Saved processing history", adminConsole:"Admin Console", systemManagement:"System and business management", search:"Search", userList:"Users", totalImagesLabel:"Processed images", invitationsLabel:"Total invitations", pointsTotalLabel:"Outstanding points", pointsConsumedLabel:"Total points consumed", apiUsage:"API model usage", successCalls:"Successful calls", actualPoints:"Points consumed", noApiRecords:"No API call records yet.", userStatus:"Status", enabled:"Active", disabled:"Disabled", edit:"Edit", resetPassword:"Reset password", enable:"Enable", disable:"Disable", delete:"Delete", userLoading:"Loading users…", noUsers:"No users found.", previousPage:"Previous", nextPage:"Next" ,
    announcementLabel:"Announcement", signingOut:"Signing out…" ,
    overview:"Overview", usersManagement:"Users", imageRecords:"Image History", inviteRecords:"Invitations", pointsManagement:"Points", packagesManagement:"Point Packages", websiteSettings:"Website Settings", workspaceNavigation:"Home and Workspace Navigation", friendLinks:"Friend Links", announcements:"Announcements", apiConfig:"API Configuration", ossConfig:"Aliyun OSS", paymentsConfig:"Recharge and Payments", uid:"UID", pointsLabel:"Points", status:"Status", registeredAt:"Registered", actions:"Actions", accountCount:"{count} accounts. Search by UID, name, or email.", normal:"Active", addUser:"Add user", editUser:"Edit user profile", cancel:"Cancel", createUser:"Create user", saveUser:"Save user profile", setNewPassword:"Set new password (at least 8 characters)", confirmReset:"Confirm password reset", recentImagesTitle:"Recent processing history", recentInvitationsTitle:"Recent invitations", inviterLabel:"Inviter", inviteeLabel:"Invitee", noInvitations:"No invitation records yet" ,
    maskUploadHint:"Upload an image first to draw a mask for local edits.", maskTitle:"Local mask editing", maskDescription:"Paint white over areas you want AI to change; black areas remain unchanged.", brush:"Brush", eraser:"Eraser", clear:"Clear", brushSize:"Brush size", confirmClearMask:"Clear the mask?", clearMaskWarning:"This removes all current brush marks and cannot be undone. Continue?", confirm:"Clear mask", splitLayers:"Split layers ({count})", download:"Download", layerFiles:"Layer files", replaceImage:"Replace image", invitePageDesc:"Invite friends to Nobe and enjoy high-quality AI background removal together."
  }
} as const;

const localeOverrides: Record<Exclude<Language, "zh" | "en">, Partial<Record<keyof typeof messages.en, string>>> = {
  ja: {
    features:"機能", howItWorks:"使い方", goToApp:"ワークスペースへ", signUp:"新規登録", signIn:"ログイン",
    heroTitle:"背景をワンクリックで削除。", heroDesc:"画像の被写体を簡単に切り抜き。アップロードして数秒でダウンロード。", noCard:"クレジットカード不要",
    getStarted:"無料で始める", pixelTitle:"ピクセル単位の精度", pixelDesc:"髪の毛など複雑な輪郭もAIで精密に処理。", autoTitle:"全自動処理",
    autoDesc:"手動で輪郭をなぞる必要はありません。画像をアップロードするだけ。", cloudTitle:"クラウド同期",
    cloudDesc:"ワークスペースで処理結果と履歴をいつでも確認。", step1:"ステップ 1", upload:"画像をアップロード",
    uploadDesc:"被写体がはっきりした画像を選択。", step2:"ステップ 2", process:"AI処理", processDesc:"AIが被写体を検出して背景を削除。",
    step3:"ステップ 3", download:"画像をダウンロード", downloadDesc:"透過PNG画像をすぐに保存。", ready:"画像の背景を削除しましょうか？",
    readyDesc:"クレジットカード不要。無料で背景削除をお試しください。", getStartedFree:"無料で始める",
    signInTitle:"アカウントにログイン", createAccount:"アカウントを作成", welcomeBack:"お帰りなさい。ログインしてください。",
    joinToday:"アカウントを作成して始めましょう。", loading:"読み込み中…", authSuccess:"成功しました。移動しています…",
    authError:"エラーが発生しました。もう一度お試しください。", noAccount:"アカウントをお持ちでないですか？",
    alreadyAccount:"すでにアカウントをお持ちですか？", addImages:"下のエリアをクリックするか、画像をドラッグ＆ドロップしてください。",
    uploading:"アップロード中", queued:"処理待ち…", removing:"背景を削除中…", done:"完了！画像をダウンロードしてください。",
    newImages:"新しい画像を処理", tryAgain:"再試行", processedImages:"処理済み画像", deleteAll:"すべて削除",
    noHistory:"処理履歴はありません。", footer:"Nobe 提供", addImage:"画像を追加", dragDrop:"画像をドラッグ＆ドロップ、またはクリックして選択",
    maxFiles:"最大10ファイル", each:"1ファイル最大50MB", removeAll:"すべて削除", continue:"続行", original:"オリジナル",
    deleteHistory:"履歴から削除", account:"アカウント", settings:"設定", signOut:"ログアウト", email:"メールアドレス",
    password:"パスワード", name:"名前", submitSignIn:"ログイン", submitSignUp:"アカウントを作成", processing:"処理中…",
    passwordHint:"パスワードは8文字以上", points:"ポイント残高", inviteFriends:"友達を招待", copyLink:"招待リンクをコピー",
    copied:"コピーしました", friendsInvited:"招待した友達", adminTitle:"管理画面", editImage:"画像を編集", close:"閉じる",
    opacity:"不透明度", background:"背景色", transparentBackground:"透明な背景", rotation:"回転", scale:"拡大・縮小",
    crop:"トリミング", edgeAdjust:"エッジの拡張 / 縮小", edgeFeather:"エッジをぼかす", exportPng:"PNGを書き出す", reset:"リセット",
    rechargeTitle:"ポイントをチャージ", rechargeDesc:"ポイントパッケージを選択して、AI画像処理をさらに利用できます。", backWorkspace:"ワークスペースに戻る", packageLoading:"パッケージを読み込み中…", noPackages:"購入可能なパッケージはありません", packagesPreparing:"チャージパッケージを準備中です。しばらくしてから再度お試しください。", paymentPending:"決済準備中", paymentNotice:"現在はパッケージの表示のみです。決済連携と検証が完了すると、支払いとポイント付与が有効になります。", pointsAvailable:"獲得ポイント", settingsDesc:"ワークスペースの表示設定を管理します。", languageLabel:"言語", languageDesc:"インターフェースの表示言語を選択します。", appearance:"外観テーマ", appearanceDesc:"ライトモードとダークモードを切り替えます。", legalAgree:"以下を読み、同意します：", legalTerms:"利用規約", legalAnd:"および", privacyPolicy:"プライバシーポリシー", legalRequired:"利用規約とプライバシーポリシーを確認し、同意してください。",
    accountDesc:"プロフィール、アバター、アカウントのセキュリティを管理します。", profileTitle:"プロフィール", avatarHint:"PNG、JPG、WEBP対応、最大3MB。", uidLabel:"ユーザーUID", uidHint:"登録後に変更されない固有のユーザー番号です。", nickname:"ニックネーム", emailLabel:"メールアドレス", emailEditHint:"メールアドレスは現在ここでは変更できません。", createdLabel:"登録日時", saveProfile:"プロフィールを保存", saving:"保存中…", couponTitle:"ポイントクーポンを交換", couponDesc:"交換コードを入力すると、クーポンのポイントがアカウントに追加されます。各クーポンは1回のみ使用できます。", couponPlaceholder:"NOBE交換コードを入力", recharge:"チャージ", appearanceLabel:"外観テーマ", checkinTitle:"毎日のチェックイン報酬", checkinDesc:"毎日チェックインするとポイントを獲得でき、連続チェックインで追加報酬があります。", todayChecked:"本日チェックイン済み", todayPending:"本日未チェックイン",
    workspaceLabel:"ワークスペース", workspaceTitle:"ワークスペース", aiTools:"AIツール", smartCutout:"AI背景削除", history:"処理履歴", welcomeHeadline:"すべての画像を、もっと美しく。", startCreating:"制作を開始", availablePoints:"利用可能ポイント", topUpPoints:"ポイントをチャージ", pastWorks:"過去の作品", savedHistory:"保存された処理履歴", adminConsole:"管理コンソール", systemManagement:"システムとビジネスの管理", search:"検索", userList:"ユーザー一覧", totalImagesLabel:"処理画像数", invitationsLabel:"招待総数", pointsTotalLabel:"ポイント残高合計", pointsConsumedLabel:"消費ポイント合計", apiUsage:"APIモデル使用統計", successCalls:"成功した呼び出し数", actualPoints:"実際の消費ポイント", noApiRecords:"API呼び出し履歴はありません。", userStatus:"ステータス", enabled:"有効", disabled:"無効", edit:"編集", resetPassword:"パスワードをリセット", enable:"有効化", disable:"無効化", delete:"削除", userLoading:"ユーザーを読み込み中…", noUsers:"ユーザーが見つかりません。", previousPage:"前へ", nextPage:"次へ",
    announcementLabel:"お知らせ", signingOut:"ログアウト中…",
    overview:"データ概要", usersManagement:"ユーザー管理", imageRecords:"画像履歴", inviteRecords:"招待履歴", pointsManagement:"ポイント管理", packagesManagement:"ポイントパッケージ", websiteSettings:"サイト設定", workspaceNavigation:"ホーム・ワークスペースナビゲーション", friendLinks:"リンク集", announcements:"サイト内お知らせ", apiConfig:"API設定", ossConfig:"Aliyun OSS", paymentsConfig:"チャージ・決済", uid:"UID", pointsLabel:"ポイント", status:"ステータス", registeredAt:"登録日時", actions:"操作", accountCount:"全 {count} アカウント。UID、名前、メールで検索できます。", normal:"正常", addUser:"ユーザーを追加", editUser:"ユーザー情報を編集", cancel:"キャンセル", createUser:"ユーザーを作成", saveUser:"ユーザー情報を保存", setNewPassword:"新しいパスワードを設定（8文字以上）", confirmReset:"パスワードをリセット", recentImagesTitle:"最近の処理履歴", recentInvitationsTitle:"最近の招待履歴", inviterLabel:"招待者", inviteeLabel:"招待されたユーザー", noInvitations:"招待履歴はありません",
    maskUploadHint:"先に画像をアップロードすると、部分編集用のマスクを描画できます。", maskTitle:"マスクによる部分編集", maskDescription:"AIで変更する領域を白いブラシで塗り、黒い領域は元画像のまま保持します。", brush:"ブラシ", eraser:"消しゴム", clear:"クリア", brushSize:"ブラシサイズ", confirmClearMask:"マスクをクリアしますか？", clearMaskWarning:"すべてのブラシマークが削除され、元に戻せません。続行しますか？", confirm:"クリアする", splitLayers:"分割レイヤー（{count}）", download:"ダウンロード", layerFiles:"レイヤーファイル", replaceImage:"画像を変更", invitePageDesc:"友達をNobeに招待して、高品質なAI背景削除を一緒に体験しましょう。"
  },
  ko: {
    features:"기능", howItWorks:"사용 방법", goToApp:"작업 공간으로", signUp:"회원가입", signIn:"로그인",
    heroTitle:"배경을 한 번에 제거하세요.", heroDesc:"이미지의 피사체를 간편하게 분리하세요. 업로드 후 몇 초 만에 다운로드할 수 있습니다.", noCard:"신용카드 불필요",
    getStarted:"무료로 시작하기", pixelTitle:"픽셀 단위의 정밀도", pixelDesc:"머리카락과 털처럼 복잡한 가장자리도 AI로 정밀하게 처리합니다.",
    autoTitle:"자동 처리", autoDesc:"직접 윤곽을 그릴 필요 없이 이미지를 업로드하면 AI가 처리합니다.", cloudTitle:"클라우드 동기화",
    cloudDesc:"작업 공간에서 결과와 기록을 언제든 확인하세요.", step1:"1단계", upload:"이미지 업로드", uploadDesc:"피사체가 선명한 이미지를 선택하세요.",
    step2:"2단계", process:"AI 처리", processDesc:"AI가 피사체를 감지하고 배경을 제거합니다.", step3:"3단계", download:"이미지 다운로드",
    downloadDesc:"투명 PNG 이미지를 바로 저장하세요.", ready:"이미지 배경을 제거할 준비가 되셨나요?", readyDesc:"신용카드 없이 무료로 배경 제거를 체험하세요.",
    getStartedFree:"무료로 시작하기", signInTitle:"계정에 로그인", createAccount:"새 계정 만들기", welcomeBack:"다시 오신 것을 환영합니다. 로그인하세요.",
    joinToday:"계정을 만들고 시작하세요.", loading:"불러오는 중…", authSuccess:"성공했습니다. 이동 중…", authError:"오류가 발생했습니다. 다시 시도하세요.",
    noAccount:"계정이 없으신가요?", alreadyAccount:"이미 계정이 있으신가요?", addImages:"아래 영역을 클릭하거나 이미지를 끌어다 놓으세요.",
    uploading:"업로드 중", queued:"처리 대기 중…", removing:"배경 제거 중…", done:"완료! 이미지를 다운로드하세요.",
    newImages:"새 이미지 처리", tryAgain:"다시 시도", processedImages:"처리된 이미지", deleteAll:"모두 삭제", noHistory:"처리 기록이 없습니다.",
    footer:"Nobe 제공", addImage:"이미지 추가", dragDrop:"이미지를 끌어다 놓거나 클릭하여 선택", maxFiles:"최대 10개 파일",
    each:"파일당 최대 50MB", removeAll:"모두 제거", continue:"계속", original:"원본", deleteHistory:"기록에서 삭제",
    account:"계정", settings:"설정", signOut:"로그아웃", email:"이메일 주소", password:"비밀번호", name:"이름",
    submitSignIn:"로그인", submitSignUp:"계정 만들기", processing:"처리 중…", passwordHint:"비밀번호는 8자 이상",
    points:"포인트 잔액", inviteFriends:"친구 초대", copyLink:"초대 링크 복사", copied:"복사됨", friendsInvited:"초대한 친구",
    adminTitle:"관리자 대시보드", editImage:"이미지 편집", close:"닫기", opacity:"불투명도", background:"배경색",
    transparentBackground:"투명 배경", rotation:"회전", scale:"크기 조정", crop:"자르기", edgeAdjust:"가장자리 확장 / 축소",
    edgeFeather:"가장자리 페더링", exportPng:"PNG 내보내기", reset:"초기화",
    rechargeTitle:"포인트 충전", rechargeDesc:"포인트 패키지를 선택하고 더 많은 AI 이미지 처리를 이용하세요.", backWorkspace:"작업 공간으로 돌아가기", packageLoading:"패키지 불러오는 중…", noPackages:"구매 가능한 패키지가 없습니다", packagesPreparing:"충전 패키지를 준비 중입니다. 잠시 후 다시 확인해 주세요.", paymentPending:"결제 준비 중", paymentNotice:"현재는 충전 패키지만 표시됩니다. 결제 연동 및 검증이 완료되면 실제 결제와 포인트 지급이 활성화됩니다.", pointsAvailable:"획득 포인트", settingsDesc:"작업 공간 표시 환경을 관리합니다.", languageLabel:"언어", languageDesc:"인터페이스에 표시할 언어를 선택하세요.", appearance:"화면 테마", appearanceDesc:"라이트 모드와 다크 모드를 전환합니다.", legalAgree:"다음 내용을 읽고 동의합니다:", legalTerms:"서비스 약관", legalAnd:"및", privacyPolicy:"개인정보 처리방침", legalRequired:"서비스 약관과 개인정보 처리방침을 읽고 동의해 주세요." ,
    accountDesc:"프로필, 아바타 및 계정 보안을 관리하세요.", profileTitle:"프로필", avatarHint:"PNG, JPG, WEBP 지원, 최대 3MB.", uidLabel:"사용자 UID", uidHint:"가입 후 변경되지 않는 고유 숫자 사용자 번호입니다.", nickname:"닉네임", emailLabel:"이메일 주소", emailEditHint:"이메일 주소는 아직 여기에서 변경할 수 없습니다.", createdLabel:"가입일", saveProfile:"프로필 저장", saving:"저장 중…", couponTitle:"포인트 쿠폰 사용", couponDesc:"교환 코드를 입력하면 쿠폰 포인트가 계정에 충전됩니다. 쿠폰은 한 번만 사용할 수 있습니다.", couponPlaceholder:"NOBE 교환 코드 입력", recharge:"충전", appearanceLabel:"화면 테마", checkinTitle:"일일 출석 보상", checkinDesc:"매일 출석하고 연속 출석 추가 포인트도 받으세요.", todayChecked:"오늘 출석 완료", todayPending:"오늘 출석 대기" ,
    workspaceLabel:"작업 공간", workspaceTitle:"작업 공간", aiTools:"AI 도구", smartCutout:"AI 배경 제거", history:"처리 기록", welcomeHeadline:"모든 이미지를 더욱 멋지게.", startCreating:"작업 시작", availablePoints:"사용 가능 포인트", topUpPoints:"포인트 충전", pastWorks:"이전 작업", savedHistory:"저장된 처리 기록", adminConsole:"관리 콘솔", systemManagement:"시스템 및 비즈니스 관리", search:"검색", userList:"사용자 목록", totalImagesLabel:"처리된 이미지", invitationsLabel:"총 초대 수", pointsTotalLabel:"총 포인트 잔액", pointsConsumedLabel:"총 사용 포인트", apiUsage:"API 모델 사용 통계", successCalls:"성공한 호출 수", actualPoints:"실제 사용 포인트", noApiRecords:"API 호출 기록이 없습니다.", userStatus:"상태", enabled:"정상", disabled:"사용 중지", edit:"편집", resetPassword:"비밀번호 재설정", enable:"활성화", disable:"비활성화", delete:"삭제", userLoading:"사용자 불러오는 중…", noUsers:"사용자를 찾을 수 없습니다.", previousPage:"이전", nextPage:"다음" ,
    announcementLabel:"공지", signingOut:"로그아웃 중…" ,
    overview:"데이터 개요", usersManagement:"사용자 관리", imageRecords:"이미지 기록", inviteRecords:"초대 기록", pointsManagement:"포인트 관리", packagesManagement:"포인트 패키지", websiteSettings:"사이트 설정", workspaceNavigation:"홈 및 작업 공간 탐색", friendLinks:"친구 링크", announcements:"사이트 공지", apiConfig:"API 설정", ossConfig:"Aliyun OSS", paymentsConfig:"충전 및 결제", uid:"UID", pointsLabel:"포인트", status:"상태", registeredAt:"가입일", actions:"작업", accountCount:"총 {count}개 계정. UID, 이름 또는 이메일로 검색할 수 있습니다.", normal:"정상", addUser:"사용자 추가", editUser:"사용자 정보 편집", cancel:"취소", createUser:"사용자 생성", saveUser:"사용자 정보 저장", setNewPassword:"새 비밀번호 설정 (8자 이상)", confirmReset:"비밀번호 재설정 확인", recentImagesTitle:"최근 처리 기록", recentInvitationsTitle:"최근 초대 기록", inviterLabel:"초대한 사람", inviteeLabel:"초대받은 사람", noInvitations:"초대 기록이 없습니다" ,
    maskUploadHint:"먼저 이미지를 업로드하면 부분 편집 마스크를 그릴 수 있습니다.", maskTitle:"마스크 부분 편집", maskDescription:"AI가 수정할 영역은 흰색 브러시로 표시하고 검은색 영역은 원본을 유지합니다.", brush:"브러시", eraser:"지우개", clear:"지우기", brushSize:"브러시 크기", confirmClearMask:"마스크를 지울까요?", clearMaskWarning:"모든 브러시 표시가 삭제되며 복구할 수 없습니다. 계속할까요?", confirm:"마스크 지우기", splitLayers:"분리된 레이어 ({count})", download:"다운로드", layerFiles:"레이어 파일", replaceImage:"이미지 변경", invitePageDesc:"친구를 Nobe에 초대하고 고품질 AI 배경 제거를 함께 경험하세요."
  },
  fr: {
    features:"Fonctionnalités", howItWorks:"Comment ça marche", goToApp:"Ouvrir l’espace de travail", signUp:"S’inscrire", signIn:"Se connecter",
    heroTitle:"Le fond disparaît en un clic.", heroDesc:"Détoupez facilement le sujet de vos images. Importez, traitez et téléchargez en quelques secondes.", noCard:"Aucune carte bancaire requise",
    getStarted:"Commencer gratuitement", pixelTitle:"Une précision au pixel près", pixelDesc:"L’IA traite avec précision les contours complexes, comme les cheveux et les poils.",
    autoTitle:"Traitement automatique", autoDesc:"Aucun détourage manuel : importez simplement une image et laissez l’IA travailler.",
    cloudTitle:"Synchronisation cloud", cloudDesc:"Retrouvez vos résultats et votre historique à tout moment dans votre espace.",
    step1:"Étape 1", upload:"Importer une image", uploadDesc:"Choisissez une image avec un sujet bien visible.", step2:"Étape 2",
    process:"Traitement intelligent", processDesc:"L’IA détecte le sujet et supprime automatiquement l’arrière-plan.",
    step3:"Étape 3", download:"Télécharger l’image", downloadDesc:"Enregistrez immédiatement votre PNG transparent.",
    ready:"Prêt à supprimer l’arrière-plan ?", readyDesc:"Aucune carte bancaire requise. Essayez gratuitement.",
    getStartedFree:"Commencer gratuitement", signInTitle:"Connectez-vous à votre compte", createAccount:"Créer un compte",
    welcomeBack:"Ravi de vous revoir. Connectez-vous pour continuer.", joinToday:"Créez un compte pour commencer.",
    loading:"Chargement…", authSuccess:"Réussi ! Redirection…", authError:"Une erreur est survenue. Veuillez réessayer.",
    noAccount:"Vous n’avez pas de compte ?", alreadyAccount:"Vous avez déjà un compte ?", addImages:"Cliquez ci-dessous ou glissez-déposez vos images.",
    uploading:"Téléchargement", queued:"En attente de traitement…", removing:"Suppression de l’arrière-plan…", done:"Terminé ! Téléchargez vos images.",
    newImages:"Traiter de nouvelles images", tryAgain:"Réessayer", processedImages:"Images traitées", deleteAll:"Tout supprimer",
    noHistory:"Aucun historique pour le moment.", footer:"Propulsé par Nobe", addImage:"Ajouter une image",
    dragDrop:"Glissez-déposez une image ou cliquez pour parcourir", maxFiles:"10 fichiers maximum", each:"50 Mo maximum par fichier",
    removeAll:"Tout retirer", continue:"Continuer", original:"Original", deleteHistory:"Supprimer de l’historique",
    account:"Compte", settings:"Paramètres", signOut:"Se déconnecter", email:"Adresse e-mail", password:"Mot de passe",
    name:"Nom", submitSignIn:"Se connecter", submitSignUp:"Créer un compte", processing:"Traitement…", passwordHint:"8 caractères minimum",
    points:"Solde de points", inviteFriends:"Inviter des amis", copyLink:"Copier le lien d’invitation", copied:"Copié",
    friendsInvited:"Amis invités", adminTitle:"Administration", editImage:"Modifier l’image", close:"Fermer", opacity:"Opacité",
    background:"Couleur d’arrière-plan", transparentBackground:"Arrière-plan transparent", rotation:"Rotation", scale:"Échelle",
    crop:"Recadrer", edgeAdjust:"Étendre / réduire les contours", edgeFeather:"Adoucir les contours", exportPng:"Exporter en PNG", reset:"Réinitialiser",
    rechargeTitle:"Recharger des points", rechargeDesc:"Choisissez un forfait de points pour profiter de davantage de traitements d’images par IA.", backWorkspace:"Retour à l’espace de travail", packageLoading:"Chargement des forfaits…", noPackages:"Aucun forfait disponible", packagesPreparing:"Les forfaits de recharge sont en préparation. Veuillez revenir plus tard.", paymentPending:"Paiement bientôt disponible", paymentNotice:"Les forfaits sont affichés à titre informatif. Le paiement et le crédit des points seront activés après l’intégration et la vérification du paiement.", pointsAvailable:"Points inclus", settingsDesc:"Gérez les préférences d’affichage de votre espace de travail.", languageLabel:"Langue", languageDesc:"Choisissez la langue de l’interface.", appearance:"Apparence", appearanceDesc:"Passez du thème clair au thème sombre.", legalAgree:"J’ai lu et j’accepte les", legalTerms:"Conditions d’utilisation", legalAnd:"et la", privacyPolicy:"Politique de confidentialité", legalRequired:"Veuillez lire et accepter les conditions d’utilisation et la politique de confidentialité." ,
    accountDesc:"Gérez votre profil, votre avatar et la sécurité de votre compte.", profileTitle:"Profil", avatarHint:"PNG, JPG ou WEBP ; 3 Mo maximum.", uidLabel:"UID utilisateur", uidHint:"Votre identifiant numérique permanent.", nickname:"Nom d’affichage", emailLabel:"Adresse e-mail", emailEditHint:"L’adresse e-mail ne peut pas encore être modifiée ici.", createdLabel:"Date d’inscription", saveProfile:"Enregistrer le profil", saving:"Enregistrement…", couponTitle:"Utiliser un coupon de points", couponDesc:"Saisissez un code pour créditer les points du coupon sur votre compte. Chaque coupon ne peut être utilisé qu’une fois.", couponPlaceholder:"Saisir le code NOBE", recharge:"Recharger", appearanceLabel:"Apparence", checkinTitle:"Récompenses de présence quotidiennes", checkinDesc:"Pointez chaque jour pour gagner des points et obtenir des bonus consécutifs.", todayChecked:"Déjà validé aujourd’hui", todayPending:"À valider aujourd’hui" ,
    workspaceLabel:"Espace de travail", workspaceTitle:"Espace de travail", aiTools:"Outils IA", smartCutout:"Suppression d’arrière-plan IA", history:"Historique des traitements", welcomeHeadline:"Sublimez chaque image.", startCreating:"Commencer la création", availablePoints:"Points disponibles", topUpPoints:"Recharger des points", pastWorks:"Travaux précédents", savedHistory:"Historique des traitements enregistré", adminConsole:"Console d’administration", systemManagement:"Gestion du système et de l’activité", search:"Rechercher", userList:"Liste des utilisateurs", totalImagesLabel:"Images traitées", invitationsLabel:"Invitations totales", pointsTotalLabel:"Solde total de points", pointsConsumedLabel:"Total des points consommés", apiUsage:"Statistiques d’utilisation des modèles API", successCalls:"Appels réussis", actualPoints:"Points réellement consommés", noApiRecords:"Aucun appel API pour le moment.", userStatus:"Statut", enabled:"Actif", disabled:"Désactivé", edit:"Modifier", resetPassword:"Réinitialiser le mot de passe", enable:"Activer", disable:"Désactiver", delete:"Supprimer", userLoading:"Chargement des utilisateurs…", noUsers:"Aucun utilisateur trouvé.", previousPage:"Précédent", nextPage:"Suivant" ,
    announcementLabel:"Annonce", signingOut:"Déconnexion…" ,
    overview:"Vue d’ensemble", usersManagement:"Utilisateurs", imageRecords:"Historique des images", inviteRecords:"Invitations", pointsManagement:"Gestion des points", packagesManagement:"Forfaits de points", websiteSettings:"Paramètres du site", workspaceNavigation:"Navigation de l’accueil et de l’espace", friendLinks:"Liens partenaires", announcements:"Annonces", apiConfig:"Configuration API", ossConfig:"Aliyun OSS", paymentsConfig:"Recharge et paiements", uid:"UID", pointsLabel:"Points", status:"Statut", registeredAt:"Inscription", actions:"Actions", accountCount:"{count} comptes. Recherchez par UID, nom ou e-mail.", normal:"Actif", addUser:"Ajouter un utilisateur", editUser:"Modifier le profil", cancel:"Annuler", createUser:"Créer l’utilisateur", saveUser:"Enregistrer le profil", setNewPassword:"Définir un nouveau mot de passe (8 caractères minimum)", confirmReset:"Confirmer la réinitialisation", recentImagesTitle:"Traitements récents", recentInvitationsTitle:"Invitations récentes", inviterLabel:"Parrain", inviteeLabel:"Invité", noInvitations:"Aucune invitation pour le moment" ,
    maskUploadHint:"Importez d’abord une image pour dessiner un masque de retouche locale.", maskTitle:"Retouche locale par masque", maskDescription:"Peignez en blanc les zones à modifier par l’IA ; les zones noires restent inchangées.", brush:"Pinceau", eraser:"Gomme", clear:"Effacer", brushSize:"Taille du pinceau", confirmClearMask:"Effacer le masque ?", clearMaskWarning:"Tous les coups de pinceau seront supprimés et ne pourront pas être restaurés. Continuer ?", confirm:"Effacer le masque", splitLayers:"Calques séparés ({count})", download:"Télécharger", layerFiles:"Fichiers de calques", replaceImage:"Remplacer l’image", invitePageDesc:"Invitez vos amis sur Nobe et profitez ensemble d’un détourage IA de haute qualité."
  },
  de: {
    features:"Funktionen", howItWorks:"So funktioniert’s", goToApp:"Zum Arbeitsbereich", signUp:"Registrieren", signIn:"Anmelden",
    heroTitle:"Hintergrund mit einem Klick entfernen.", heroDesc:"Motiv einfach freistellen. Bild hochladen, in Sekunden bearbeiten und herunterladen.", noCard:"Keine Kreditkarte erforderlich",
    getStarted:"Kostenlos starten", pixelTitle:"Präzision bis auf Pixelebene", pixelDesc:"KI verarbeitet auch komplexe Kanten wie Haare und Fell präzise.",
    autoTitle:"Automatische Verarbeitung", autoDesc:"Kein manuelles Nachzeichnen. Bild hochladen und die KI erledigt den Rest.",
    cloudTitle:"Cloud-Synchronisierung", cloudDesc:"Ergebnisse und Verlauf jederzeit im Arbeitsbereich ansehen.",
    step1:"Schritt 1", upload:"Bild hochladen", uploadDesc:"Wähle ein Bild mit einem klar erkennbaren Motiv.", step2:"Schritt 2",
    process:"Intelligente Verarbeitung", processDesc:"Die KI erkennt das Motiv und entfernt automatisch den Hintergrund.",
    step3:"Schritt 3", download:"Bild herunterladen", downloadDesc:"Transparentes PNG sofort speichern.",
    ready:"Bereit, den Bildhintergrund zu entfernen?", readyDesc:"Keine Kreditkarte erforderlich. Jetzt kostenlos testen.",
    getStartedFree:"Kostenlos starten", signInTitle:"Bei deinem Konto anmelden", createAccount:"Neues Konto erstellen",
    welcomeBack:"Willkommen zurück. Melde dich an, um fortzufahren.", joinToday:"Erstelle ein Konto und leg los.",
    loading:"Wird geladen…", authSuccess:"Erfolgreich! Weiterleitung…", authError:"Etwas ist schiefgelaufen. Bitte erneut versuchen.",
    noAccount:"Noch kein Konto?", alreadyAccount:"Du hast bereits ein Konto?", addImages:"Klicke auf den Bereich oder ziehe Bilder hierher.",
    uploading:"Wird hochgeladen", queued:"Wartet auf Verarbeitung…", removing:"Hintergrund wird entfernt…", done:"Fertig! Lade deine Bilder herunter.",
    newImages:"Neue Bilder verarbeiten", tryAgain:"Erneut versuchen", processedImages:"Bearbeitete Bilder", deleteAll:"Alle löschen",
    noHistory:"Noch keine bearbeiteten Bilder.", footer:"Unterstützt von Nobe", addImage:"Bild hinzufügen",
    dragDrop:"Bild hierher ziehen oder zum Durchsuchen klicken", maxFiles:"Maximal 10 Dateien", each:"Bis zu 50 MB pro Datei",
    removeAll:"Alle entfernen", continue:"Weiter", original:"Original", deleteHistory:"Aus dem Verlauf löschen",
    account:"Konto", settings:"Einstellungen", signOut:"Abmelden", email:"E-Mail-Adresse", password:"Passwort", name:"Name",
    submitSignIn:"Anmelden", submitSignUp:"Konto erstellen", processing:"Wird verarbeitet…", passwordHint:"Mindestens 8 Zeichen",
    points:"Punktestand", inviteFriends:"Freunde einladen", copyLink:"Einladungslink kopieren", copied:"Kopiert",
    friendsInvited:"Eingeladene Freunde", adminTitle:"Admin-Dashboard", editImage:"Bild bearbeiten", close:"Schließen",
    opacity:"Deckkraft", background:"Hintergrundfarbe", transparentBackground:"Transparenter Hintergrund", rotation:"Drehung",
    scale:"Skalierung", crop:"Zuschneiden", edgeAdjust:"Kanten erweitern / verkleinern", edgeFeather:"Kanten weichzeichnen",
    exportPng:"PNG exportieren", reset:"Zurücksetzen",
    rechargeTitle:"Punkte aufladen", rechargeDesc:"Wähle ein Punktepaket und nutze weitere KI-Bildverarbeitungen.", backWorkspace:"Zurück zum Arbeitsbereich", packageLoading:"Pakete werden geladen…", noPackages:"Keine Pakete verfügbar", packagesPreparing:"Aufladepakete werden vorbereitet. Bitte schau später wieder vorbei.", paymentPending:"Zahlung in Vorbereitung", paymentNotice:"Die Pakete werden derzeit nur angezeigt. Zahlungen und die Gutschrift von Punkten werden nach Integration und Prüfung der Zahlungsanbieter freigeschaltet.", pointsAvailable:"Enthaltene Punkte", settingsDesc:"Verwalte die Anzeigeeinstellungen deines Arbeitsbereichs.", languageLabel:"Sprache", languageDesc:"Wähle die Sprache der Benutzeroberfläche.", appearance:"Darstellung", appearanceDesc:"Zwischen hellem und dunklem Modus wechseln.", legalAgree:"Ich habe Folgendes gelesen und stimme zu:", legalTerms:"Nutzungsbedingungen", legalAnd:"und der", privacyPolicy:"Datenschutzerklärung", legalRequired:"Bitte lies die Nutzungsbedingungen und Datenschutzerklärung und stimme ihnen zu." ,
    accountDesc:"Verwalte dein Profil, deinen Avatar und die Kontosicherheit.", profileTitle:"Profil", avatarHint:"PNG, JPG oder WEBP; maximal 3 MB.", uidLabel:"Benutzer-UID", uidHint:"Deine feste numerische Benutzerkennung.", nickname:"Anzeigename", emailLabel:"E-Mail-Adresse", emailEditHint:"Die E-Mail-Adresse kann hier derzeit nicht geändert werden.", createdLabel:"Registriert am", saveProfile:"Profil speichern", saving:"Speichern…", couponTitle:"Punktegutschein einlösen", couponDesc:"Gib einen Einlösecode ein, um die Gutscheinpunkte deinem Konto gutzuschreiben. Jeder Gutschein kann nur einmal verwendet werden.", couponPlaceholder:"NOBE-Einlösecode eingeben", recharge:"Aufladen", appearanceLabel:"Darstellung", checkinTitle:"Tägliche Check-in-Belohnungen", checkinDesc:"Checke täglich ein und erhalte zusätzliche Punkte für aufeinanderfolgende Tage.", todayChecked:"Heute eingecheckt", todayPending:"Heute noch nicht eingecheckt" ,
    workspaceLabel:"Arbeitsbereich", workspaceTitle:"Arbeitsbereich", aiTools:"KI-Tools", smartCutout:"KI-Hintergrund entfernen", history:"Verarbeitungsverlauf", welcomeHeadline:"Mach jedes Bild noch besser.", startCreating:"Jetzt erstellen", availablePoints:"Verfügbare Punkte", topUpPoints:"Punkte aufladen", pastWorks:"Frühere Arbeiten", savedHistory:"Gespeicherter Verarbeitungsverlauf", adminConsole:"Administrationskonsole", systemManagement:"System- und Geschäftsverwaltung", search:"Suchen", userList:"Benutzerliste", totalImagesLabel:"Verarbeitete Bilder", invitationsLabel:"Einladungen gesamt", pointsTotalLabel:"Punktestand gesamt", pointsConsumedLabel:"Punkte insgesamt verbraucht", apiUsage:"Nutzung der API-Modelle", successCalls:"Erfolgreiche Aufrufe", actualPoints:"Tatsächlich verbrauchte Punkte", noApiRecords:"Noch keine API-Aufrufe vorhanden.", userStatus:"Status", enabled:"Aktiv", disabled:"Deaktiviert", edit:"Bearbeiten", resetPassword:"Passwort zurücksetzen", enable:"Aktivieren", disable:"Deaktivieren", delete:"Löschen", userLoading:"Benutzer werden geladen…", noUsers:"Keine Benutzer gefunden.", previousPage:"Zurück", nextPage:"Weiter" ,
    announcementLabel:"Ankündigung", signingOut:"Abmelden…" ,
    overview:"Übersicht", usersManagement:"Benutzerverwaltung", imageRecords:"Bildverlauf", inviteRecords:"Einladungen", pointsManagement:"Punkteverwaltung", packagesManagement:"Punktepakete", websiteSettings:"Website-Einstellungen", workspaceNavigation:"Navigation für Startseite und Arbeitsbereich", friendLinks:"Partnerlinks", announcements:"Ankündigungen", apiConfig:"API-Konfiguration", ossConfig:"Aliyun OSS", paymentsConfig:"Aufladen und Bezahlen", uid:"UID", pointsLabel:"Punkte", status:"Status", registeredAt:"Registriert", actions:"Aktionen", accountCount:"{count} Konten. Suche nach UID, Name oder E-Mail.", normal:"Aktiv", addUser:"Benutzer hinzufügen", editUser:"Benutzerprofil bearbeiten", cancel:"Abbrechen", createUser:"Benutzer erstellen", saveUser:"Benutzerprofil speichern", setNewPassword:"Neues Passwort festlegen (mindestens 8 Zeichen)", confirmReset:"Passwortzurücksetzung bestätigen", recentImagesTitle:"Letzte Verarbeitungen", recentInvitationsTitle:"Letzte Einladungen", inviterLabel:"Einladender", inviteeLabel:"Eingeladener", noInvitations:"Keine Einladungen vorhanden" ,
    maskUploadHint:"Lade zuerst ein Bild hoch, um eine Maske für lokale Bearbeitungen zu zeichnen.", maskTitle:"Lokale Maskenbearbeitung", maskDescription:"Markiere zu ändernde Bereiche mit weißem Pinsel; schwarze Bereiche bleiben unverändert.", brush:"Pinsel", eraser:"Radierer", clear:"Leeren", brushSize:"Pinselgröße", confirmClearMask:"Maske leeren?", clearMaskWarning:"Alle Pinselmarkierungen werden entfernt und können nicht wiederhergestellt werden. Fortfahren?", confirm:"Maske leeren", splitLayers:"Getrennte Ebenen ({count})", download:"Herunterladen", layerFiles:"Ebenendateien", replaceImage:"Bild ersetzen", invitePageDesc:"Lade Freunde zu Nobe ein und erlebt gemeinsam hochwertige KI-Hintergrundentfernung."
  }
};

type MessageKey = keyof typeof messages.en;
type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (key: MessageKey) => string;
};
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("zh");
  useEffect(() => {
    const saved = localStorage.getItem("nobe-language");
    if (saved === "zh" || saved === "en" || saved === "ja" || saved === "ko" || saved === "fr" || saved === "de") setLanguage(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("nobe-language", language);
  }, [language]);
  const value = useMemo(() => ({
    language,
    setLanguage,
    toggleLanguage: () => setLanguage((current) => current === "zh" ? "en" : "zh"),
    t: (key: MessageKey) => language === "zh" || language === "en" ? messages[language][key] : localeOverrides[language][key] ?? messages.en[key],
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
