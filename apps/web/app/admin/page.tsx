"use client";

import { showErrorDialog } from "@/components/GlobalErrorDialog";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import SiteLogo from "@/components/SiteLogo";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";

type Overview = {
  stats: { users: number; processedImages: number; invitations: number; outstandingPoints: number; totalPointsConsumed: number };
  modelUsage: { apiModel: string; name: string; calls: number; pointsConsumed: number }[];
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
  recentImages: { id: string; originalName: string; userId: string; createdAt: string }[];
  recentInvitations: { id: string; status: string; createdAt: string; rewardedAt: string | null; inviter: { email: string }; invitedUser: { email: string } }[];
};
type Settings = { siteName: string; description: string; keywords: string; footerText: string; termsOfServiceUrl: string; privacyPolicyUrl: string; termsOfServiceContent: string; privacyPolicyContent: string; logoUrl?: string | null };
type ManagedUser = { id: string; uid: number; name: string; email: string; role: string; banned: boolean; createdAt: string; points: number };
type NavigationItem = { id: string; label: string; url: string; parentId: string | null; sortOrder: number; showOnHome: boolean; showInApp: boolean; showOnMobile: boolean; active: boolean };
type FriendLink = { id: string; name: string; url: string; sortOrder: number; active: boolean };
type Announcement = { id: string; title: string; content: string; style: "banner" | "modal"; buttonText: string; active: boolean; startsAt: string | null; endsAt: string | null };
type Coupon = { id: string; batchId: string; codeHint: string; points: number; expiresAt: string | null; disabledAt: string | null; redeemedAt: string | null; redeemedByEmail: string | null; createdAt: string };
type PaymentPackage = { id: string; name: string; priceCents: number; points: number; bonusPoints: number; description: string; sortOrder: number; active: boolean };
type Section = "overview" | "users" | "images" | "invitations" | "points" | "packages" | "website" | "navigation" | "friendLinks" | "announcements" | "api" | "payments" | "oss";
const defaults: Settings = { siteName: "Nobe", description: "", keywords: "", footerText: "Powered by Nobe", termsOfServiceUrl: "", privacyPolicyUrl: "", termsOfServiceContent: "", privacyPolicyContent: "" };

export default function AdminPage() {
  const { t, language } = useLanguage();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) => ({ zh, en, ja, ko, fr, de })[language];
  const [section, setSection] = useState<Section>("overview");
  const [openNavGroups, setOpenNavGroups] = useState<string[]>(["overview"]);
  const [data, setData] = useState<Overview | null>(null);
  const [settings, setSettings] = useState<Settings>(defaults);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoMessage, setLogoMessage] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userUid, setUserUid] = useState("");
  const [amount, setAmount] = useState("10");
  const [briaPointsCost, setBriaPointsCost] = useState("1");
  const [nanoPointsCost, setNanoPointsCost] = useState("1");
  const [nano1KPointsCost, setNano1KPointsCost] = useState("1");
  const [nano2KPointsCost, setNano2KPointsCost] = useState("1");
  const [nano4KPointsCost, setNano4KPointsCost] = useState("1");
  const [nano8KPointsCost, setNano8KPointsCost] = useState("1");
  const [inviterRewardPoints, setInviterRewardPoints] = useState("10");
  const [inviteeRewardPoints, setInviteeRewardPoints] = useState("5");
  const [dailyCheckinPoints, setDailyCheckinPoints] = useState("5");
  const [checkin7DayThreshold, setCheckin7DayThreshold] = useState("7");
  const [checkin7DayBonusPoints, setCheckin7DayBonusPoints] = useState("20");
  const [checkin30DayThreshold, setCheckin30DayThreshold] = useState("30");
  const [checkin30DayBonusPoints, setCheckin30DayBonusPoints] = useState("100");
  const [pointsSettingsBusy, setPointsSettingsBusy] = useState(false);
  const [briaPointsBusy, setBriaPointsBusy] = useState(false);
  const [nanoPointsBusy, setNanoPointsBusy] = useState(false);
  const [briaPointsMessage, setBriaPointsMessage] = useState("");
  const [nanoPointsMessage, setNanoPointsMessage] = useState("");
  const [pointsSettingsMessage, setPointsSettingsMessage] = useState("");
  const [inviteSettingsBusy, setInviteSettingsBusy] = useState(false);
  const [inviteSettingsMessage, setInviteSettingsMessage] = useState("");
  const [checkinSettingsBusy, setCheckinSettingsBusy] = useState(false);
  const [checkinSettingsMessage, setCheckinSettingsMessage] = useState("");
  const [couponPoints, setCouponPoints] = useState("100");
  const [couponQuantity, setCouponQuantity] = useState("10");
  const [couponValidDays, setCouponValidDays] = useState("30");
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponCodes, setCouponCodes] = useState<string[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [userMessage, setUserMessage] = useState("");
  const [userBusy, setUserBusy] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", email: "", password: "" });
  const [editUser, setEditUser] = useState<ManagedUser | null>(null);
  const [passwordTarget, setPasswordTarget] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [navigationItems, setNavigationItems] = useState<NavigationItem[]>([]);
  const [navigationForm, setNavigationForm] = useState({ id: "", label: "", url: "", parentId: "", sortOrder: "0", showOnHome: true, showInApp: false, showOnMobile: true, active: true });
  const [navigationMessage, setNavigationMessage] = useState("");
  const [navigationBusy, setNavigationBusy] = useState(false);
  const [briaKey, setBriaKey] = useState("");
  const [briaConfigured, setBriaConfigured] = useState(false);
  const [grsaiKey, setGrsaiKey] = useState("");
  const [grsaiConfigured, setGrsaiConfigured] = useState(false);
  const [grsaiSource, setGrsaiSource] = useState<"admin" | "environment" | "none">("none");
  const [grsaiBusy, setGrsaiBusy] = useState(false);
  const [grsaiMessage, setGrsaiMessage] = useState("");
  const [ecommerceGptEnabled, setEcommerceGptEnabled] = useState(false);
  const [ecommerceGptPointsCost, setEcommerceGptPointsCost] = useState("5");
  const [ecommerceNanoEnabled, setEcommerceNanoEnabled] = useState(false);
  const [ecommerceNanoPointsCost, setEcommerceNanoPointsCost] = useState("5");
  const [ecommerceBusy, setEcommerceBusy] = useState(false);
  const [ecommerceMessage, setEcommerceMessage] = useState("");
  const [hybridCleanupEnabled, setHybridCleanupEnabled] = useState(false);
  const [hybridCleanupPointsCost, setHybridCleanupPointsCost] = useState("1");
  const [hybridCleanupBusy, setHybridCleanupBusy] = useState(false);
  const [hybridCleanupMessage, setHybridCleanupMessage] = useState("");
  const [hybridCleanupGrsaiConfigured, setHybridCleanupGrsaiConfigured] = useState(false);
  const [videoApiKey, setVideoApiKey] = useState("");
  const [videoApiConfigured, setVideoApiConfigured] = useState(false);
  const [videoApiSource, setVideoApiSource] = useState<"admin" | "environment" | "none">("none");
  const [videoApiEnabled, setVideoApiEnabled] = useState(false);
  const [videoPointsPerSecond, setVideoPointsPerSecond] = useState("1");
  const [videoApiBusy, setVideoApiBusy] = useState(false);
  const [videoApiMessage, setVideoApiMessage] = useState("");
  const [bananaApiKey, setBananaApiKey] = useState("");
  const [bananaApiConfigured, setBananaApiConfigured] = useState(false);
  const [nanoProvider, setNanoProvider] = useState<"grsai" | "bananaapi">("grsai");
  const [bananaApiBusy, setBananaApiBusy] = useState(false);
  const [bananaApiMessage, setBananaApiMessage] = useState("");
  const [briaDisplayName, setBriaDisplayName] = useState("Bria RMBG 3.0");
  const [briaDescription, setBriaDescription] = useState("快速一键智能抠图，精准识别主体并保留边缘细节。");
  const [nanoDisplayName, setNanoDisplayName] = useState("Nano Banana 3");
  const [nanoDescription, setNanoDescription] = useState("AI 精细抠图，支持自定义描述词与透明背景。");
  const [briaApiEnabled, setBriaApiEnabled] = useState(true);
  const [nanoApiEnabled, setNanoApiEnabled] = useState(true);
  const [workspaceHomeTitle, setWorkspaceHomeTitle] = useState("让每一张图片，都更出色。");
  const [workspaceUploadHint, setWorkspaceUploadHint] = useState("点击下方区域或拖放图片，开始处理。");
  const [workspaceIntroText, setWorkspaceIntroText] = useState("专注于精准抠图、保留细节与高品质图像处理的创作空间。");
  const [apiDisplayBusy, setApiDisplayBusy] = useState(false);
  const [apiDisplayMessage, setApiDisplayMessage] = useState("");
  const [briaSource, setBriaSource] = useState<"admin" | "environment" | "none">("none");
  const [briaBusy, setBriaBusy] = useState(false);
  const [briaMessage, setBriaMessage] = useState("");
  const [friendLinks, setFriendLinks] = useState<FriendLink[]>([]);
  const [friendLinkForm, setFriendLinkForm] = useState({ id: "", name: "", url: "", sortOrder: "0", active: true });
  const [friendLinkBusy, setFriendLinkBusy] = useState(false);
  const [friendLinkMessage, setFriendLinkMessage] = useState("");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementForm, setAnnouncementForm] = useState({ id: "", title: "", content: "", style: "banner" as "banner" | "modal", buttonText: "知道了", active: true, startsAt: "", endsAt: "" });
  const [announcementBusy, setAnnouncementBusy] = useState(false);
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [paymentPackages, setPaymentPackages] = useState<PaymentPackage[]>([]);
  const [packageBusy, setPackageBusy] = useState(false);
  const [packageLoading, setPackageLoading] = useState(false);
  const [packageMessage, setPackageMessage] = useState("");
  const [packageForm, setPackageForm] = useState({ id: "", name: "", price: "9.90", points: "30", bonusPoints: "0", description: "", sortOrder: "0", active: true });
  const [alipayOfficialEnabled, setAlipayOfficialEnabled] = useState(false);
  const [alipayOfficialAppId, setAlipayOfficialAppId] = useState("");
  const [alipayOfficialPrivateKey, setAlipayOfficialPrivateKey] = useState("");
  const [alipayOfficialPrivateKeyConfigured, setAlipayOfficialPrivateKeyConfigured] = useState(false);
  const [alipayOfficialPublicKey, setAlipayOfficialPublicKey] = useState("");
  const [alipayOfficialPublicKeyConfigured, setAlipayOfficialPublicKeyConfigured] = useState(false);
  const [alipayOfficialGateway, setAlipayOfficialGateway] = useState("https://openapi.alipay.com/gateway.do");
  const [alipayOfficialNotifyUrl, setAlipayOfficialNotifyUrl] = useState("");
  const [alipayOfficialReturnUrl, setAlipayOfficialReturnUrl] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [ossEnabled, setOssEnabled] = useState(false);
  const [ossRegion, setOssRegion] = useState("");
  const [ossEndpoint, setOssEndpoint] = useState("");
  const [ossBucket, setOssBucket] = useState("");
  const [ossAccessKeyId, setOssAccessKeyId] = useState("");
  const [ossAccessKeySecret, setOssAccessKeySecret] = useState("");
  const [ossSecretConfigured, setOssSecretConfigured] = useState(false);
  const [ossCustomDomain, setOssCustomDomain] = useState("");
  const [ossPathPrefix, setOssPathPrefix] = useState("nobe");
  const [ossBusy, setOssBusy] = useState(false);
  const [ossMessage, setOssMessage] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
    ]).then(async ([overviewResponse, settingsResponse]) => {
      if (overviewResponse.status === 401 || overviewResponse.status === 403) { setForbidden(true); return; }
      if (!overviewResponse.ok) throw new Error("Unable to load dashboard");
      setData(await overviewResponse.json());
      if (settingsResponse.ok) { const loaded = await settingsResponse.json(); const plainSettings = Object.fromEntries(Object.entries(loaded).filter(([key]) => key !== "translations")); setSettings({ ...defaults, ...plainSettings }); }
    }).catch((error) => console.error("Admin dashboard error:", error)).finally(() => setLoading(false));
  }, []);


  useEffect(() => {
    if (section === "api") void loadBriaSettings();
  }, [section]);

  async function loadUsers(page = 1) {
    setUsersLoading(true); setUserMessage("");
    try {
      const params = new URLSearchParams({ page: String(page), search: userSearch });
      const response = await fetch(`/api/admin/users?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "用户列表加载失败");
      setUsers(result.users); setUserTotal(result.total); setUserPage(result.page);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "用户列表加载失败"); }
    finally { setUsersLoading(false); }
  }

  async function createManagedUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setUserBusy(true); setUserMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(createForm) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "创建用户失败");
      setCreateForm({ name: "", email: "", password: "" }); setUserMessage("用户创建成功"); await loadUsers(1);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "创建用户失败"); }
    finally { setUserBusy(false); }
  }

  async function updateManagedUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editUser) return;
    setUserBusy(true); setUserMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "profile", userId: editUser.id, uid: editUser.uid, name: editUser.name, email: editUser.email }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存用户失败");
      setEditUser(null); setUserMessage("用户资料已更新"); await loadUsers(userPage);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存用户失败"); }
    finally { setUserBusy(false); }
  }

  async function updateUserPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!passwordTarget) return;
    setUserBusy(true); setUserMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "password", userId: passwordTarget, password: resetPassword }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "重置密码失败");
      setPasswordTarget(""); setResetPassword(""); setUserMessage("用户密码已重置");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "重置密码失败"); }
    finally { setUserBusy(false); }
  }

  async function toggleUserStatus(user: ManagedUser) {
    const action = user.banned ? "启用" : "禁用";
    if (!window.confirm(`确定要${action}用户 ${user.email} 吗？`)) return;
    setUserBusy(true); setUserMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "status", userId: user.id, banned: !user.banned }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `${action}用户失败`);
      setUserMessage(`已${action}用户`); await loadUsers(userPage);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : `${action}用户失败`); }
    finally { setUserBusy(false); }
  }

  async function deleteManagedUser(user: ManagedUser) {
    if (!window.confirm(`此操作不可恢复。确定永久删除用户 ${user.email} 及其关联记录吗？`)) return;
    setUserBusy(true); setUserMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "删除用户失败");
      setUserMessage("用户已删除"); await loadUsers(userPage);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "删除用户失败"); }
    finally { setUserBusy(false); }
  }

  async function loadFriendLinks() {
    setFriendLinkBusy(true); setFriendLinkMessage("");
    try {
      const response = await fetch("/api/admin/friend-links", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "友情链接加载失败");
      setFriendLinks(result.items || []);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "友情链接加载失败"); }
    finally { setFriendLinkBusy(false); }
  }

  async function saveFriendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFriendLinkBusy(true); setFriendLinkMessage("");
    try {
      const payload = { ...friendLinkForm, sortOrder: Number(friendLinkForm.sortOrder) };
      const response = await fetch("/api/admin/friend-links", { method: friendLinkForm.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存友情链接失败");
      setFriendLinkForm({ id: "", name: "", url: "", sortOrder: "0", active: true });
      setFriendLinkMessage("友情链接已保存"); await loadFriendLinks();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存友情链接失败"); }
    finally { setFriendLinkBusy(false); }
  }

  async function deleteFriendLink(item: FriendLink) {
    if (!window.confirm(`确定删除友情链接“${item.name}”吗？`)) return;
    setFriendLinkBusy(true); setFriendLinkMessage("");
    try {
      const response = await fetch("/api/admin/friend-links", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "删除友情链接失败");
      setFriendLinkMessage("友情链接已删除"); await loadFriendLinks();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "删除友情链接失败"); }
    finally { setFriendLinkBusy(false); }
  }

  async function loadAnnouncements() {
    setAnnouncementBusy(true); setAnnouncementMessage("");
    try {
      const response = await fetch("/api/admin/announcements", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "公告加载失败");
      setAnnouncements(result.items || []);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "公告加载失败"); }
    finally { setAnnouncementBusy(false); }
  }

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAnnouncementBusy(true); setAnnouncementMessage("");
    try {
      const payload = { ...announcementForm, startsAt: announcementForm.startsAt ? new Date(announcementForm.startsAt).toISOString() : null, endsAt: announcementForm.endsAt ? new Date(announcementForm.endsAt).toISOString() : null };
      const response = await fetch("/api/admin/announcements", { method: announcementForm.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存公告失败");
      setAnnouncementForm({ id: "", title: "", content: "", style: "banner", buttonText: "知道了", active: true, startsAt: "", endsAt: "" });
      setAnnouncementMessage("公告已保存"); await loadAnnouncements();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存公告失败"); }
    finally { setAnnouncementBusy(false); }
  }

  async function deleteAnnouncement(item: Announcement) {
    if (!window.confirm(`确定删除公告“${item.title}”吗？`)) return;
    setAnnouncementBusy(true); setAnnouncementMessage("");
    try {
      const response = await fetch("/api/admin/announcements", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "删除公告失败");
      setAnnouncementMessage("公告已删除"); await loadAnnouncements();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "删除公告失败"); }
    finally { setAnnouncementBusy(false); }
  }

  async function loadBriaSettings() {
    setBriaMessage("");
    try {
      const response = await fetch("/api/admin/bria", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "API 配置读取失败");
      setBriaConfigured(!!result.configured);
      setBriaSource(result.source || "none");
      await loadNanoProviderSettings();
      const grsaiResponse = await fetch("/api/admin/grsai", { cache: "no-store" });
      const grsaiResult = await grsaiResponse.json();
      if (!grsaiResponse.ok) throw new Error(grsaiResult.error || "GrsAI 配置读取失败");
      setGrsaiConfigured(!!grsaiResult.configured);
      setGrsaiSource(grsaiResult.source || "none");
      const ecommerceResponse = await fetch("/api/admin/ecommerce", { cache: "no-store" });
      const ecommerceResult = await ecommerceResponse.json();
      if (!ecommerceResponse.ok) throw new Error(ecommerceResult.error || "电商创作配置读取失败");
      setEcommerceGptEnabled(ecommerceResult.gptEnabled === true);
      setEcommerceGptPointsCost(String(ecommerceResult.gptPointsCost ?? 5));
      setEcommerceNanoEnabled(ecommerceResult.nanoEnabled === true);
      setEcommerceNanoPointsCost(String(ecommerceResult.nanoPointsCost ?? 5));
      const cleanupResponse = await fetch("/api/admin/hybrid-cleanup", { cache: "no-store" });
      const cleanupResult = await cleanupResponse.json();
      if (!cleanupResponse.ok) throw new Error(cleanupResult.error || "智能精修配置读取失败");
      setHybridCleanupEnabled(cleanupResult.enabled === true);
      setHybridCleanupPointsCost(String(cleanupResult.pointsCost ?? 1));
      setHybridCleanupGrsaiConfigured(cleanupResult.grsaiConfigured === true);
      const videoResponse = await fetch("/api/admin/video", { cache: "no-store" });
      const videoResult = await videoResponse.json();
      if (!videoResponse.ok) throw new Error(videoResult.error || "图生视频配置读取失败");
      setVideoApiConfigured(!!videoResult.configured);
      setVideoApiSource(videoResult.source || "none");
      setVideoApiEnabled(videoResult.enabled === true);
      setVideoPointsPerSecond(String(videoResult.pointsPerSecond ?? 1));
      const pointsResponse = await fetch("/api/admin/points", { cache: "no-store" });
      const points = await pointsResponse.json();
      if (!pointsResponse.ok) throw new Error(points.error || "API 显示设置读取失败");
      setBriaDisplayName(points.briaDisplayName || "Bria RMBG 3.0");
      setBriaDescription(points.briaDescription || "快速一键智能抠图，精准识别主体并保留边缘细节。");
      setNanoDisplayName(points.nanoDisplayName || "Nano Banana 3");
      setNanoDescription(points.nanoDescription || "AI 精细抠图，支持自定义描述词与透明背景。");
      setBriaApiEnabled(points.briaApiEnabled !== false);
      setNanoApiEnabled(points.nanoApiEnabled !== false);
      setWorkspaceHomeTitle(points.workspaceHomeTitle || "让每一张图片，都更出色。");
      setWorkspaceUploadHint(points.workspaceUploadHint || "点击下方区域或拖放图片，开始处理。");
      setWorkspaceIntroText(points.workspaceIntroText || "专注于精准抠图、保留细节与高品质图像处理的创作空间。");
      setBriaPointsCost(String(points.briaPointsCost ?? points.pointsPerImage ?? 1));
      setNanoPointsCost(String(points.nanoPointsCost ?? 1));
      setInviterRewardPoints(String(points.inviterRewardPoints ?? 10));
      setInviteeRewardPoints(String(points.inviteeRewardPoints ?? 5));
      setDailyCheckinPoints(String(points.dailyCheckinPoints ?? 5));
      setCheckin7DayThreshold(String(points.checkin7DayThreshold ?? 7));
      setCheckin7DayBonusPoints(String(points.checkin7DayBonusPoints ?? 20));
      setCheckin30DayThreshold(String(points.checkin30DayThreshold ?? 30));
      setCheckin30DayBonusPoints(String(points.checkin30DayBonusPoints ?? 100));
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "API 配置读取失败"); }
  }


  async function saveApiDisplaySettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setApiDisplayBusy(true); setApiDisplayMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ briaDisplayName, briaDescription, nanoDisplayName, nanoDescription, workspaceHomeTitle, workspaceUploadHint, workspaceIntroText, briaApiEnabled, nanoApiEnabled }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "API 显示设置保存失败");
      setApiDisplayMessage("API 显示及启用状态已保存，工作台将立即更新。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存失败，请重试。"); }
    finally { setApiDisplayBusy(false); }
  }

  async function loadNanoProviderSettings() {
    try {
      const response = await fetch("/api/admin/bananaapi", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Nano Banana 3 服务商配置读取失败");
      setNanoProvider(result.provider === "bananaapi" ? "bananaapi" : "grsai");
      setBananaApiConfigured(!!result.configured);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "配置读取失败"); }
  }

  async function saveNanoProvider(provider: "grsai" | "bananaapi") {
    if (provider === "bananaapi" && hybridCleanupEnabled) { setBananaApiMessage("请先关闭 Nano Banana 3 + GPT Image 智能精修，再切换到 BananaAPI。"); return; }
    setBananaApiBusy(true); setBananaApiMessage("");
    try {
      const response = await fetch("/api/admin/bananaapi", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "服务商切换失败");
      setNanoProvider(provider);
      setBananaApiMessage(provider === "grsai" ? "已切换为 GrsAI，原有接口保持不变。" : "已切换为 BananaAPI。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "切换失败"); }
    finally { setBananaApiBusy(false); }
  }

  async function saveBananaApiKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bananaApiKey.trim()) { setBananaApiMessage("请先输入 BananaAPI Key。"); return; }
    setBananaApiBusy(true); setBananaApiMessage("");
    try {
      const response = await fetch("/api/admin/bananaapi", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: bananaApiKey }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存 BananaAPI Key 失败");
      setBananaApiKey(""); setBananaApiConfigured(true);
      setBananaApiMessage("BananaAPI Key 已加密保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存失败"); }
    finally { setBananaApiBusy(false); }
  }

  async function saveVideoSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVideoApiBusy(true); setVideoApiMessage("");
    try {
      const response = await fetch("/api/admin/video", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: videoApiKey, enabled: videoApiEnabled, pointsPerSecond: Number(videoPointsPerSecond) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "图生视频设置保存失败");
      setVideoApiKey("");
      setVideoApiConfigured(!!result.configured);
      setVideoApiSource(result.source || "none");
      setVideoApiEnabled(result.enabled === true);
      setVideoPointsPerSecond(String(result.pointsPerSecond ?? 1));
      setVideoApiMessage("图生视频配置已安全保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "图生视频设置保存失败"); }
    finally { setVideoApiBusy(false); }
  }

  async function clearVideoApiKey() {
    if (!window.confirm("确定清除后台保存的图生视频 API Key 吗？")) return;
    setVideoApiBusy(true); setVideoApiMessage("");
    try {
      const response = await fetch("/api/admin/video", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear", enabled: false, pointsPerSecond: Number(videoPointsPerSecond) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "清除 API Key 失败");
      setVideoApiConfigured(!!result.configured);
      setVideoApiSource(result.source || "none");
      setVideoApiEnabled(false);
      setVideoApiMessage("后台密钥已清除，图生视频功能已关闭。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "清除 API Key 失败"); }
    finally { setVideoApiBusy(false); }
  }

  async function saveGrsaiKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!grsaiKey.trim()) { setGrsaiMessage("请先输入 GrsAI API Key。"); return; }
    setGrsaiBusy(true); setGrsaiMessage("");
    try {
      const response = await fetch("/api/admin/grsai", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: grsaiKey }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存 GrsAI API Key 失败");
      setGrsaiKey(""); setGrsaiConfigured(true); setGrsaiSource("admin"); setHybridCleanupGrsaiConfigured(true);
      setGrsaiMessage("GrsAI API Key 已加密保存，Nano Banana 3 服务已配置。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存失败，请重试。"); }
    finally { setGrsaiBusy(false); }
  }

  async function clearGrsaiKey() {
    if (!window.confirm("确定清除后台保存的 GrsAI API Key 吗？")) return;
    setGrsaiBusy(true); setGrsaiMessage("");
    try {
      const response = await fetch("/api/admin/grsai", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "clear" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "清除 GrsAI API Key 失败");
      setGrsaiConfigured(!!result.configured); setGrsaiSource(result.source || "none"); setHybridCleanupGrsaiConfigured(!!result.configured);
      setGrsaiMessage(result.configured ? "后台密钥已清除，当前将回退使用服务器环境变量。" : "GrsAI API Key 已清除，Nano Banana 3 暂未配置密钥。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "清除失败，请重试。"); }
    finally { setGrsaiBusy(false); }
  }

  async function saveEcommerceSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEcommerceBusy(true); setEcommerceMessage("");
    try {
      const response = await fetch("/api/admin/ecommerce", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gptEnabled: ecommerceGptEnabled,
          gptPointsCost: Number(ecommerceGptPointsCost),
          nanoEnabled: ecommerceNanoEnabled,
          nanoPointsCost: Number(ecommerceNanoPointsCost),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "电商创作配置保存失败");
      setEcommerceGptEnabled(result.gptEnabled === true);
      setEcommerceGptPointsCost(String(result.gptPointsCost ?? 5));
      setEcommerceNanoEnabled(result.nanoEnabled === true);
      setEcommerceNanoPointsCost(String(result.nanoPointsCost ?? 5));
      setEcommerceMessage("电商创作模型配置已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "电商创作配置保存失败"); }
    finally { setEcommerceBusy(false); }
  }

  async function saveHybridCleanupSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHybridCleanupBusy(true); setHybridCleanupMessage("");
    try {
      const response = await fetch("/api/admin/hybrid-cleanup", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: hybridCleanupEnabled, pointsCost: Number(hybridCleanupPointsCost) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "智能精修设置保存失败");
      setHybridCleanupEnabled(result.enabled === true);
      setHybridCleanupPointsCost(String(result.pointsCost ?? 1));
      setHybridCleanupMessage("Nano Banana 3 + GPT Image 智能精修设置已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "智能精修设置保存失败"); }
    finally { setHybridCleanupBusy(false); }
  }

  async function saveBriaKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!briaKey.trim()) { setBriaMessage("请先输入 API Key。"); return; }
    setBriaBusy(true); setBriaMessage("");
    try {
      const response = await fetch("/api/admin/bria", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: briaKey }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存 API Key 失败");
      setBriaKey(""); setBriaConfigured(true); setBriaSource("admin");
      setBriaMessage("Bria RMBG 3.0 API Key 已安全保存，抠图服务将使用新配置。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存失败，请重试。"); }
    finally { setBriaBusy(false); }
  }

  async function clearBriaKey() {
    if (!window.confirm("确定清除后台保存的 Bria API Key 吗？")) return;
    setBriaBusy(true); setBriaMessage("");
    try {
      const response = await fetch("/api/admin/bria", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "clear" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "清除 API Key 失败");
      setBriaConfigured(!!result.configured); setBriaSource(result.source || "none");
      setBriaMessage(result.configured ? "后台密钥已清除，当前将回退使用服务器环境变量。" : "后台 API Key 已清除，抠图服务暂未配置密钥。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "清除失败，请重试。"); }
    finally { setBriaBusy(false); }
  }

  async function loadNavigation() {
    setNavigationBusy(true); setNavigationMessage("");
    try {
      const response = await fetch("/api/admin/navigation", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "导航加载失败");
      setNavigationItems(result.items || []);
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "导航加载失败"); }
    finally { setNavigationBusy(false); }
  }

  async function saveNavigation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNavigationBusy(true); setNavigationMessage("");
    try {
      const payload = { ...navigationForm, sortOrder: Number(navigationForm.sortOrder), parentId: navigationForm.parentId || null };
      const response = await fetch("/api/admin/navigation", { method: navigationForm.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存导航失败");
      setNavigationForm({ id: "", label: "", url: "", parentId: "", sortOrder: "0", showOnHome: true, showInApp: false, showOnMobile: true, active: true });
      setNavigationMessage("导航已保存"); await loadNavigation();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存导航失败"); }
    finally { setNavigationBusy(false); }
  }

  async function deleteNavigation(item: NavigationItem) {
    if (!window.confirm(`确定删除导航“${item.label}”吗？如果它有二级导航，二级导航也会一起删除。`)) return;
    setNavigationBusy(true); setNavigationMessage("");
    try {
      const response = await fetch("/api/admin/navigation", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "删除导航失败");
      setNavigationMessage("导航已删除"); await loadNavigation();
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "删除导航失败"); }
    finally { setNavigationBusy(false); }
  }

  async function loadCoupons() {
    try {
      const response = await fetch("/api/admin/coupons", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "卡券列表加载失败");
      setCoupons(result.coupons || []);
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "卡券列表加载失败");
    }
  }

  async function generateCoupons(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCouponBusy(true); setCouponMessage(""); setCouponCodes([]);
    try {
      const response = await fetch("/api/admin/coupons", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points: Number(couponPoints), quantity: Number(couponQuantity), validDays: Number(couponValidDays) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "生成卡券失败");
      setCouponCodes(result.codes || []);
      setCouponMessage(`成功生成 ${result.quantity} 张卡券，每张可兑换 ${result.points} 积分。`);
      await loadCoupons();
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "生成卡券失败");
    } finally { setCouponBusy(false); }
  }

  async function toggleCoupon(coupon: Coupon) {
    const disabled = !coupon.disabledAt;
    if (!window.confirm(disabled ? "确定停用这张未兑换卡券吗？" : "确定重新启用这张卡券吗？")) return;
    setCouponBusy(true); setCouponMessage("");
    try {
      const response = await fetch("/api/admin/coupons", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: coupon.id, disabled }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "更新卡券状态失败");
      await loadCoupons();
      setCouponMessage(disabled ? "卡券已停用。" : "卡券已重新启用。");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "更新卡券状态失败");
    } finally { setCouponBusy(false); }
  }

  async function loadPointsSettings() {
    setPointsSettingsBusy(true); setPointsSettingsMessage("");
    try {
      const response = await fetch("/api/admin/points", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "积分规则加载失败");
      setBriaPointsCost(String(result.briaPointsCost ?? result.pointsPerImage ?? 1));
      setNanoPointsCost(String(result.nanoPointsCost ?? 1));
      setNano1KPointsCost(String(result.nano1KPointsCost ?? result.nanoPointsCost ?? 1));
      setNano2KPointsCost(String(result.nano2KPointsCost ?? result.nanoPointsCost ?? 1));
      setNano4KPointsCost(String(result.nano4KPointsCost ?? result.nanoPointsCost ?? 1));
      setNano8KPointsCost(String(result.nano8KPointsCost ?? result.nanoPointsCost ?? 1));
      setInviterRewardPoints(String(result.inviterRewardPoints ?? 10));
      setInviteeRewardPoints(String(result.inviteeRewardPoints ?? 5));
      setDailyCheckinPoints(String(result.dailyCheckinPoints ?? 5));
      setCheckin7DayThreshold(String(result.checkin7DayThreshold ?? 7));
      setCheckin7DayBonusPoints(String(result.checkin7DayBonusPoints ?? 20));
      setCheckin30DayThreshold(String(result.checkin30DayThreshold ?? 30));
      setCheckin30DayBonusPoints(String(result.checkin30DayBonusPoints ?? 100));
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "积分规则加载失败"); }
    finally { setPointsSettingsBusy(false); }
  }

  async function saveBriaPointsSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBriaPointsBusy(true); setBriaPointsMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ briaPointsCost: Number(briaPointsCost) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Bria 积分保存失败");
      setBriaPointsMessage("Bria 积分已单独保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "Bria 积分保存失败"); }
    finally { setBriaPointsBusy(false); }
  }

  async function saveNanoPointsSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNanoPointsBusy(true); setNanoPointsMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nano1KPointsCost: Number(nano1KPointsCost), nano2KPointsCost: Number(nano2KPointsCost), nano4KPointsCost: Number(nano4KPointsCost), nano8KPointsCost: Number(nano8KPointsCost) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Nano Banana 3 积分保存失败");
      setNanoPointsMessage("Nano Banana 3 各输出尺寸积分已单独保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "Nano Banana 3 积分保存失败"); }
    finally { setNanoPointsBusy(false); }
  }

  async function saveInviteSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setInviteSettingsBusy(true); setInviteSettingsMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inviterRewardPoints: Number(inviterRewardPoints), inviteeRewardPoints: Number(inviteeRewardPoints) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "好友邀请积分保存失败");
      setInviteSettingsMessage("好友邀请奖励积分已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "好友邀请积分保存失败"); }
    finally { setInviteSettingsBusy(false); }
  }

  async function saveCheckinSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCheckinSettingsBusy(true); setCheckinSettingsMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dailyCheckinPoints: Number(dailyCheckinPoints), checkin7DayThreshold: Number(checkin7DayThreshold), checkin7DayBonusPoints: Number(checkin7DayBonusPoints), checkin30DayThreshold: Number(checkin30DayThreshold), checkin30DayBonusPoints: Number(checkin30DayBonusPoints) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "每日签到积分保存失败");
      setCheckinSettingsMessage("每日签到奖励积分已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "每日签到积分保存失败"); }
    finally { setCheckinSettingsBusy(false); }
  }

  const date = (value: string) => new Date(value).toLocaleString();
  async function submitAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/admin/points", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: Number(userUid), amount: Number(amount), reason }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Adjustment rejected");
      setMessage(t("adjustmentSuccess")); setReason("");
    } catch (error) { setMessage(error instanceof Error ? error.message : t("adjustmentError")); }
    finally { setSaving(false); }
  }
  async function uploadSiteLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLogoUploading(true); setLogoMessage("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/admin/logo", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Logo 上传失败");
      setSettings((current) => ({ ...current, logoUrl: result.logoUrl }));
      setLogoMessage("网站 Logo 上传成功，首页和工作台将使用新 Logo。");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "Logo 上传失败，请重试。");
    } finally { setLogoUploading(false); }
  }

  async function resetSiteLogo() {
    setLogoUploading(true); setLogoMessage("");
    try {
      const response = await fetch("/api/admin/logo", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "恢复默认 Logo 失败");
      setSettings((current) => ({ ...current, logoUrl: null }));
      setLogoMessage("已恢复默认 Nobe 品牌 Logo。");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "恢复默认 Logo 失败");
    } finally { setLogoUploading(false); }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(Object.entries(settings).filter(([key]) => key !== "translations"))) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save settings");
      const plainResult = Object.fromEntries(Object.entries(result).filter(([key]) => key !== "translations")); setSettings({ ...defaults, ...plainResult }); setMessage("网站设置已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存失败，请重试。"); }
    finally { setSaving(false); }
  }

  async function loadOssSettings() {
    setOssBusy(true); setOssMessage("");
    try {
      const response = await fetch("/api/admin/oss", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "OSS 配置加载失败");
      setOssEnabled(result.enabled === true); setOssRegion(result.region || ""); setOssEndpoint(result.endpoint || "");
      setOssBucket(result.bucket || ""); setOssAccessKeyId(result.accessKeyId || ""); setOssSecretConfigured(result.secretConfigured === true);
      setOssCustomDomain(result.customDomain || ""); setOssPathPrefix(result.pathPrefix || "nobe"); setOssAccessKeySecret("");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "OSS 配置加载失败"); }
    finally { setOssBusy(false); }
  }

  async function saveOssSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setOssBusy(true); setOssMessage("");
    try {
      const response = await fetch("/api/admin/oss", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: ossEnabled, region: ossRegion, endpoint: ossEndpoint, bucket: ossBucket, accessKeyId: ossAccessKeyId, accessKeySecret: ossAccessKeySecret, customDomain: ossCustomDomain, pathPrefix: ossPathPrefix }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "OSS 配置保存失败");
      setOssAccessKeySecret(""); setOssSecretConfigured(result.secretConfigured === true); setOssMessage("阿里云 OSS 配置已保存。新上传的图片将按当前存储设置保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "OSS 配置保存失败"); }
    finally { setOssBusy(false); }
  }

  async function testOssSettings() {
    if (!ossEndpoint.trim() || !ossBucket.trim() || !ossAccessKeyId.trim() || !ossAccessKeySecret.trim()) { setOssMessage("请填写 Endpoint、Bucket、AccessKey ID 和 AccessKey Secret 后再测试。"); return; }
    setOssBusy(true); setOssMessage("");
    try {
      const response = await fetch("/api/admin/oss", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: ossEndpoint, bucket: ossBucket, accessKeyId: ossAccessKeyId, accessKeySecret: ossAccessKeySecret }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "OSS 连接测试失败");
      setOssMessage(result.message || "OSS 连接成功。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "OSS 连接测试失败"); }
    finally { setOssBusy(false); }
  }

  async function loadPaymentSettings() {
    setPaymentBusy(true); setPaymentMessage("");
    try {
      const response = await fetch("/api/admin/payment-settings", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "充值设置加载失败");
      setPaymentPackages(Array.isArray(result.packages) ? result.packages : []);
      setAlipayOfficialEnabled(result.alipayOfficialEnabled === true);
      setAlipayOfficialAppId(result.alipayOfficialAppId || "");
      setAlipayOfficialPrivateKeyConfigured(result.alipayOfficialPrivateKeyConfigured === true);
      setAlipayOfficialPublicKeyConfigured(result.alipayOfficialPublicKeyConfigured === true);
      setAlipayOfficialPrivateKey(""); setAlipayOfficialPublicKey("");
      setAlipayOfficialGateway(result.alipayOfficialGateway || "https://openapi.alipay.com/gateway.do");
      setAlipayOfficialNotifyUrl(result.alipayOfficialNotifyUrl || "");
      setAlipayOfficialReturnUrl(result.alipayOfficialReturnUrl || "");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "充值设置加载失败"); }
    finally { setPaymentBusy(false); }
  }

  async function loadPointPackages() {
    setPackageLoading(true); setPackageMessage("");
    try {
      const response = await fetch("/api/admin/point-packages", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "积分套餐加载失败");
      setPaymentPackages(Array.isArray(result.packages) ? result.packages : []);
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "积分套餐加载失败");
    } finally { setPackageLoading(false); }
  }

  async function persistPointPackages(packages: PaymentPackage[]) {
    setPackageBusy(true); setPackageMessage("");
    try {
      const response = await fetch("/api/admin/point-packages", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packages }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "积分套餐保存失败");
      setPaymentPackages(Array.isArray(result.packages) ? result.packages : packages);
      setPackageMessage("积分套餐已保存，前台会按上架状态同步显示。");
      return true;
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "积分套餐保存失败");
      return false;
    } finally { setPackageBusy(false); }
  }

  async function addPaymentPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item: PaymentPackage = {
      id: packageForm.id || crypto.randomUUID(), name: packageForm.name.trim(),
      priceCents: Math.round(Number(packageForm.price) * 100), points: Number(packageForm.points),
      bonusPoints: Number(packageForm.bonusPoints), description: packageForm.description.trim(),
      sortOrder: Number(packageForm.sortOrder), active: packageForm.active,
    };
    if (!item.name || !Number.isSafeInteger(item.priceCents) || item.priceCents < 1 || !Number.isSafeInteger(item.points) || item.points < 1 ||
      !Number.isSafeInteger(item.bonusPoints) || item.bonusPoints < 0 || !Number.isSafeInteger(item.sortOrder)) {
      setPackageMessage("请填写有效的套餐名称、价格和积分数量。"); return;
    }
    const next = [...paymentPackages.filter(value => value.id !== item.id), item].sort((a,b)=>a.sortOrder-b.sortOrder);
    if (await persistPointPackages(next)) {
      setPackageForm({ id: "", name: "", price: "9.90", points: "30", bonusPoints: "0", description: "", sortOrder: "0", active: true });
    }
  }

  async function deletePaymentPackage(id: string) {
    if (!window.confirm("确定删除这个积分套餐吗？")) return;
    await persistPointPackages(paymentPackages.filter(item => item.id !== id));
    if (packageForm.id === id) setPackageForm({ id: "", name: "", price: "9.90", points: "30", bonusPoints: "0", description: "", sortOrder: "0", active: true });
  }

  async function savePaymentSettings() {
    setPaymentBusy(true); setPaymentMessage("");
    try {
      const response = await fetch("/api/admin/payment-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        packages: paymentPackages, alipayOfficialEnabled, alipayOfficialAppId, alipayOfficialPrivateKey, alipayOfficialPublicKey, alipayOfficialGateway, alipayOfficialNotifyUrl, alipayOfficialReturnUrl,
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "保存充值设置失败");
      setPaymentPackages(result.packages || paymentPackages);
      setAlipayOfficialPrivateKey(""); setAlipayOfficialPublicKey("");
      setPaymentMessage("支付接口设置已保存。");
    } catch (error) { showErrorDialog(error instanceof Error ? error.message : "保存充值设置失败"); }
    finally { setPaymentBusy(false); }
  }

  const navGroups: { id: string; label: string; items: { id: Section; label: string }[] }[] = [
    { id: "overview", label: tr("数据总览", "Overview", "データ概要", "데이터 개요", "Vue d’ensemble", "Übersicht"), items: [
      { id: "overview", label: t("overview") }, { id: "images", label: t("imageRecords") }, { id: "invitations", label: t("inviteRecords") },
    ] },
    { id: "website", label: tr("网站与页面", "Website & pages", "サイトとページ", "웹사이트 및 페이지", "Site et pages", "Website & Seiten"), items: [
      { id: "website", label: t("websiteSettings") }, { id: "navigation", label: t("workspaceNavigation") }, { id: "friendLinks", label: t("friendLinks") },
    ] },
    { id: "users", label: tr("用户管理", "User management", "ユーザー管理", "사용자 관리", "Gestion des utilisateurs", "Benutzerverwaltung"), items: [
      { id: "users", label: t("usersManagement") },
    ] },
    { id: "points", label: tr("积分与交易", "Points & rewards", "ポイントと特典", "포인트 및 리워드", "Points et récompenses", "Punkte & Prämien"), items: [
      { id: "points", label: t("pointsManagement") }, { id: "packages", label: t("packagesManagement") },
    ] },
    { id: "api", label: tr("AI 模型与 API", "AI models & APIs", "AIモデルとAPI", "AI 모델 및 API", "Modèles IA et API", "KI-Modelle & APIs"), items: [
      { id: "api", label: t("apiConfig") },
    ] },
    { id: "payments", label: tr("支付管理", "Payments", "決済管理", "결제 관리", "Paiements", "Zahlungen"), items: [
      { id: "payments", label: t("paymentsConfig") },
    ] },
    { id: "oss", label: tr("存储与文件", "Storage & files", "ストレージとファイル", "저장소 및 파일", "Stockage et fichiers", "Speicher & Dateien"), items: [
      { id: "oss", label: t("ossConfig") },
    ] },
    { id: "announcements", label: tr("运营与系统设置", "Operations & system", "運用とシステム設定", "운영 및 시스템 설정", "Opérations et système", "Betrieb & Systemeinstellungen"), items: [
      { id: "announcements", label: t("announcements") },
    ] },
  ];
  const nav = navGroups.flatMap(group => group.items);
  const panel = "rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-[0_16px_48px_-36px_rgba(15,64,110,.28)] sm:p-6 dark:border-white/10 dark:bg-[#102235]";
  const field = "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-white/10 dark:bg-[#0b1b2b] dark:focus:bg-[#102235]";

  if (loading) return <main className="grid min-h-screen place-items-center text-muted-foreground">{t("loading")}</main>;
  if (forbidden || !data) return <main className="grid min-h-screen place-items-center p-6"><div className={panel}>{t("adminForbidden")} <Link href="/workspace" className="ml-3 inline-flex items-center justify-center rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#292929] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>{t("backWorkspace")}</Link></div></main>;

  return <main className="min-h-screen bg-[#f3f8fe] text-foreground dark:bg-[#071321]">
    <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-sky-100/80 bg-white/95 px-5 shadow-[0_10px_35px_-28px_rgba(25,118,210,.4)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#081827]/95 md:px-8">
      <Link href="/workspace" aria-label={tr("返回工作台","Back to workspace","ワークスペースに戻る","작업 공간으로 돌아가기","Retour à l’espace de travail","Zurück zum Arbeitsbereich")} className="inline-flex min-w-0 items-center transition-opacity hover:opacity-80"><SiteLogo /></Link>
      <AnimatedThemeToggler aria-label={tr("切换黑白主题","Toggle theme","テーマを切り替え","테마 전환","Changer de thème","Design umschalten")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background text-foreground shadow-sm transition-colors hover:bg-muted" />
    </header>
    <div className="mx-auto flex max-w-[1720px] flex-col md:min-h-[calc(100vh-4.5rem)] md:flex-row">
      <aside className="w-full shrink-0 border-b border-sky-100 bg-white p-4 text-slate-700 shadow-[10px_0_36px_-32px_rgba(25,118,210,.4)] md:sticky md:top-[72px] md:h-[calc(100vh-4.5rem)] md:w-[276px] md:overflow-y-auto md:border-b-0 md:border-r md:border-sky-100/80 md:p-5 dark:border-white/10 dark:bg-[#0b1b2b] dark:text-slate-200">
        <div className="mb-5 rounded-2xl bg-gradient-to-br from-sky-50 to-violet-50 px-4 py-4 dark:from-sky-400/10 dark:to-violet-400/10"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-600 dark:text-sky-300">NOBE STUDIO</p><p className="mt-1 text-sm font-semibold text-slate-800 dark:text-white">{t("adminConsole")}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("systemManagement")}</p></div>
        <nav className="space-y-2">{navGroups.map(group => <div key={group.id} className="overflow-hidden rounded-2xl border border-slate-100/90 bg-white/70 dark:border-white/10 dark:bg-white/[0.02]">
          <button type="button" aria-expanded={openNavGroups.includes(group.id)} onClick={() => setOpenNavGroups(current => current.includes(group.id) ? current.filter(id => id !== group.id) : [...current, group.id])} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-sky-50/80 dark:text-slate-100 dark:hover:bg-white/5">
            <span>{group.label}</span><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`size-4 shrink-0 text-slate-400 transition-transform ${openNavGroups.includes(group.id) ? "rotate-180" : ""}`}><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          {openNavGroups.includes(group.id) && <div className="space-y-1 px-2 pb-2">{group.items.map(item => <button key={item.id} type="button" onClick={() => { setSection(item.id); setMessage(""); if (item.id === "users") loadUsers(1); if (item.id === "points") { loadPointsSettings(); loadCoupons(); } if (item.id === "navigation") loadNavigation(); if (item.id === "friendLinks") loadFriendLinks(); if (item.id === "announcements") loadAnnouncements(); if (item.id === "api") loadBriaSettings(); if (item.id === "packages") loadPointPackages(); if (item.id === "payments") loadPaymentSettings(); if (item.id === "oss") loadOssSettings(); }} className={`w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition-all duration-200 ${section === item.id ? "bg-gradient-to-r from-[#e7f4ff] to-[#f0edff] font-semibold text-[#176db9] shadow-sm ring-1 ring-sky-100 dark:from-sky-400/15 dark:to-violet-400/10 dark:text-sky-200 dark:ring-white/10" : "text-slate-500 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"}`}>{item.label}</button>)}</div>}
        </div>)}</nav>
        <Link href="/workspace" className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/10 dark:bg-white/5 dark:text-sky-200 dark:hover:bg-white/10"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>{tr("返回工作台","Back to workspace","ワークスペースに戻る","작업 공간으로 돌아가기","Retour à l’espace de travail","Zurück zum Arbeitsbereich")}</Link>
      </aside>
      <section className="min-w-0 flex-1 bg-[radial-gradient(ellipse_at_85%_0%,rgba(56,166,245,.14),transparent_38%)] p-4 sm:p-6 md:p-8 lg:p-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 rounded-[26px] border border-white/90 bg-white p-5 shadow-[0_20px_65px_-44px_rgba(25,118,210,.42)] ring-1 ring-sky-100/70 sm:p-7 dark:border-white/10 dark:bg-[#102235] dark:ring-white/10"><p className="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-600 dark:text-sky-300">NOBE / ADMIN CONSOLE</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{nav.find(x => x.id === section)?.label}</h1></div>
        {section === "overview" && <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[[t("totalUsers"),data.stats.users],[t("totalImagesLabel"),data.stats.processedImages],[t("invitationsLabel"),data.stats.invitations],[t("pointsTotalLabel"),data.stats.outstandingPoints],[t("pointsConsumedLabel"),data.stats.totalPointsConsumed]].map(([label,value]) => <div className={panel} key={String(label)}><p className="text-sm text-muted-foreground">{label}</p><p className="mt-3 text-3xl font-semibold">{Number(value).toLocaleString()}</p></div>)}</div><div className={panel}><div className="mb-4"><h2 className="font-semibold">{t("apiUsage")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("统计成功处理次数及扣除退款后的实际积分消耗。","Successful processing calls and actual point usage after refunds.","成功した処理回数と返金差し引き後の実際のポイント消費を集計します。","성공 처리 횟수와 환불을 제외한 실제 포인트 사용량을 집계합니다.","Nombre de traitements réussis et consommation réelle après remboursements.","Erfolgreiche Verarbeitungsvorgänge und tatsächlicher Punkteverbrauch nach Erstattungen.")}</p></div>{data.modelUsage.length===0?<p className="text-sm text-muted-foreground">{t("noApiRecords")}</p>:<div className="grid gap-3 md:grid-cols-2">{data.modelUsage.map(model=><div key={model.apiModel} className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50/80 to-white p-5 dark:border-white/10 dark:from-sky-400/10 dark:to-[#102235]"><p className="font-semibold">{model.name}</p><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">{t("successCalls")}</p><p className="mt-1 text-2xl font-semibold">{model.calls.toLocaleString()}</p></div><div><p className="text-xs text-muted-foreground">{t("actualPoints")}</p><p className="mt-1 text-2xl font-semibold">{model.pointsConsumed.toLocaleString()}</p></div></div></div>)}</div>}</div></div>}
        {section === "users" && <div className="space-y-5">
          <div className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{t("userList")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr(`共 ${userTotal} 个账户，可按 UID、昵称或邮箱搜索.`,`${userTotal} accounts. Search by UID, nickname, or email.`,`全${userTotal}アカウント。UID、ニックネーム、メールで検索できます。`,`${userTotal}개 계정입니다. UID, 닉네임 또는 이메일로 검색하세요.`,`${userTotal} comptes. Recherchez par UID, pseudonyme ou e-mail.`,`${userTotal} Konten. Suche nach UID, Name oder E-Mail.`)}</p></div><form className="flex gap-2" onSubmit={e=>{e.preventDefault();loadUsers(1);}}><input value={userSearch} onChange={e=>setUserSearch(e.target.value)} placeholder={`${t("search")} UID / ${t("nickname")} / ${t("emailLabel")}`} className="w-56 max-w-full rounded-lg border bg-background px-3 py-2 text-sm"/><button className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-500/15">{t("search")}</button></form></div>
            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 dark:border-white/10"><table className="w-full min-w-[900px] text-left text-sm [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3"><thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/5"><tr><th className="pb-3">{t("uid")}</th><th className="pb-3">{t("nickname")}</th><th className="pb-3">{t("emailLabel")}</th><th className="pb-3">{t("pointsLabel")}</th><th className="pb-3">{t("status")}</th><th className="pb-3">{t("registeredAt")}</th><th className="pb-3">{t("actions")}</th></tr></thead><tbody>{users.map(user=><tr className="border-t border-slate-100 transition-colors hover:bg-sky-50/60 dark:border-white/10 dark:hover:bg-white/[0.03]" key={user.id}><td className="py-3 font-mono">{user.uid}</td><td className="py-3">{user.name}</td><td className="py-3">{user.email}</td><td className="py-3">{user.points}</td><td className="py-3"><span className={user.banned?"text-red-600":"text-green-600"}>{user.banned?t("disabled"):t("normal")}</span></td><td className="py-3">{date(user.createdAt)}</td><td className="py-3"><div className="flex flex-wrap gap-2"><button className="underline" onClick={()=>{setEditUser({...user});setPasswordTarget("");}}>{t("edit")}</button><button className="underline" onClick={()=>{setPasswordTarget(user.id);setEditUser(null);}}>{t("resetPassword")}</button><button className="underline" disabled={userBusy} onClick={()=>toggleUserStatus(user)}>{user.banned?t("enable"):t("disable")}</button><button className="text-red-600 underline" disabled={userBusy} onClick={()=>deleteManagedUser(user)}>{t("delete")}</button><button className="underline" onClick={()=>{setUserUid(String(user.uid));setOpenNavGroups(current => current.includes("points") ? current : [...current, "points"]);setSection("points");loadPointsSettings();loadCoupons();}}>{tr("积分", "Points", "ポイント", "포인트", "Points", "Punkte")}</button></div></td></tr>)}</tbody></table>{usersLoading&&<p className="py-5 text-sm text-muted-foreground">{t("userLoading")}</p>}{!usersLoading&&users.length===0&&<p className="py-5 text-sm text-muted-foreground">{t("noUsers")}</p>}</div>
            <div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted-foreground">{tr(`第 ${userPage} 页 / 共 ${Math.max(1,Math.ceil(userTotal/20))} 页`,`Page ${userPage} of ${Math.max(1,Math.ceil(userTotal/20))}`,`全${Math.max(1,Math.ceil(userTotal/20))}ページ中 ${userPage}ページ目`,`총 ${Math.max(1,Math.ceil(userTotal/20))}페이지 중 ${userPage}페이지`,`Page ${userPage} sur ${Math.max(1,Math.ceil(userTotal/20))}`,`Seite ${userPage} von ${Math.max(1,Math.ceil(userTotal/20))}`)}</span><div className="flex gap-2"><button disabled={userPage<=1||usersLoading} onClick={()=>loadUsers(userPage-1)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium transition hover:border-sky-300 hover:bg-sky-50 disabled:opacity-40 dark:border-white/10 dark:bg-white/5">{t("previousPage")}</button><button disabled={userPage>=Math.ceil(userTotal/20)||usersLoading} onClick={()=>loadUsers(userPage+1)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium transition hover:border-sky-300 hover:bg-sky-50 disabled:opacity-40 dark:border-white/10 dark:bg-white/5">{t("nextPage")}</button></div></div>
          </div>
          <div className={panel}><h2 className="font-semibold">{t("addUser")}</h2><form onSubmit={createManagedUser} className="mt-4 grid gap-3 md:grid-cols-3"><input required placeholder={tr("昵称","Nickname","ニックネーム","닉네임","Pseudonyme","Anzeigename")} value={createForm.name} onChange={e=>setCreateForm({...createForm,name:e.target.value})} className={field}/><input required type="email" placeholder={tr("邮箱地址","Email address","メールアドレス","이메일 주소","Adresse e-mail","E-Mail-Adresse")} value={createForm.email} onChange={e=>setCreateForm({...createForm,email:e.target.value})} className={field}/><input required type="password" minLength={8} placeholder={tr("初始密码（至少 8 位）","Initial password (at least 8 characters)","初期パスワード（8文字以上）","초기 비밀번호(8자 이상)","Mot de passe initial (8 caractères minimum)","Anfangspasswort (mindestens 8 Zeichen)")} value={createForm.password} onChange={e=>setCreateForm({...createForm,password:e.target.value})} className={field}/><button disabled={userBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 md:col-span-3">{userBusy?tr("处理中…","Processing…","処理中…","처리 중…","Traitement…","Wird verarbeitet…"):t("createUser")}</button></form></div>
          {editUser&&<div className={panel}><div className="flex items-center justify-between"><h2 className="font-semibold">{t("editUser")}</h2><button className="text-sm underline" onClick={()=>setEditUser(null)}>{t("cancel")}</button></div><form onSubmit={updateManagedUser} className="mt-4 grid gap-3 md:grid-cols-3"><label className="text-sm">{tr("数字 UID","Numeric UID","数値UID","숫자 UID","UID numérique","Numerische UID")}<input type="number" min="1" required value={editUser.uid} onChange={e=>setEditUser({...editUser,uid:Number(e.target.value)})} className={field}/></label><label className="text-sm">{t("nickname")}<input required maxLength={40} value={editUser.name} onChange={e=>setEditUser({...editUser,name:e.target.value})} className={field}/></label><label className="text-sm">{t("emailLabel")}<input required type="email" value={editUser.email} onChange={e=>setEditUser({...editUser,email:e.target.value})} className={field}/></label><button disabled={userBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 md:col-span-3">{t("saveUser")}</button></form></div>}
          {passwordTarget&&<div className={panel}><div className="flex items-center justify-between"><h2 className="font-semibold">{tr("重置用户密码","Reset user password","ユーザーパスワードをリセット","사용자 비밀번호 재설정","Réinitialiser le mot de passe utilisateur","Benutzerpasswort zurücksetzen")}</h2><button className="text-sm underline" onClick={()=>setPasswordTarget("")}>取消</button></div><form onSubmit={updateUserPassword} className="mt-4 flex flex-wrap gap-3"><input required type="password" minLength={8} placeholder={t("setNewPassword")} value={resetPassword} onChange={e=>setResetPassword(e.target.value)} className="min-w-64 flex-1 rounded-lg border bg-background px-3 py-2.5 text-sm"/><button disabled={userBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white">{t("confirmReset")}</button></form></div>}
          {userMessage&&<p role="status" className="text-sm">{userMessage}</p>}
        </div>}
        {section === "images" && <div className={panel}><h2 className="mb-4 font-semibold">{t("recentImagesTitle")}</h2><div className="space-y-3">{data.recentImages.map(item=><div key={item.id} className="flex flex-wrap justify-between gap-2 border-b pb-3 text-sm"><div><p className="font-medium">{item.originalName}</p><p className="text-xs text-muted-foreground">{tr("用户 ID：","User ID:","ユーザーID：","사용자 ID:","ID utilisateur :","Benutzer-ID:")}{item.userId}</p></div><span className="text-muted-foreground">{date(item.createdAt)}</span></div>)}</div></div>}
        {section === "invitations" && <div className={panel}><h2 className="mb-4 font-semibold">{t("recentInvitationsTitle")}</h2><div className="space-y-3">{data.recentInvitations.map(item=><div key={item.id} className="grid gap-1 border-b pb-3 text-sm sm:grid-cols-3"><p>{tr("邀请人：","Inviter:","招待者：","초대한 사람:","Parrain :","Einladender:")}{item.inviter.email}</p><p>{tr("受邀人：","Invitee:","招待された人：","초대받은 사람:","Invité :","Eingeladener:")}{item.invitedUser.email}</p><p>{tr("状态：","Status:","ステータス：","상태:","Statut :","Status:")}{item.status}</p></div>)}{data.recentInvitations.length===0&&<p className="text-sm text-muted-foreground">{t("noInvitations")}</p>}</div></div>}
        {section === "points" && <div className="space-y-5">
          <div className={panel}>
            <h2 className="font-semibold">{tr("API 独立积分规则", "API-specific point costs", "API別ポイント設定", "API별 포인트 규칙", "Coût en points par API", "Punktekosten je API")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("分别设置每个图像处理 API 每成功处理一张图片所消耗的积分。设置为 0 表示免费；修改后对新任务生效。", "Set the points charged for each successfully processed image by API. Set to 0 for free; changes apply to new tasks.", "画像処理APIごとに、画像1枚の処理成功時に消費するポイントを設定します。0にすると無料です。変更は新しいタスクに適用されます。", "각 이미지 처리 API에서 이미지 1장 처리 성공 시 차감할 포인트를 설정합니다. 0은 무료이며 새 작업부터 적용됩니다.", "Définissez les points facturés par image traitée avec chaque API. 0 signifie gratuit ; les changements s’appliquent aux nouvelles tâches.", "Legen Sie die Punkte pro erfolgreich verarbeitetem Bild und API fest. 0 bedeutet kostenlos; Änderungen gelten für neue Aufgaben.")}</p>
            <div className="mt-4 grid max-w-4xl gap-4 lg:grid-cols-2">
              <form onSubmit={saveBriaPointsSettings} className="flex flex-col items-stretch gap-3 rounded-xl border p-4">
                <h3 className="text-sm font-semibold">Bria RMBG 3.0</h3>
                <label className="text-sm">{tr("每张图片消耗积分", "Points per image", "画像1枚あたりのポイント", "이미지당 포인트", "Points par image", "Punkte pro Bild")}<input required type="number" min="0" max="10000" step="1" value={briaPointsCost} onChange={e=>setBriaPointsCost(e.target.value)} className={field}/></label>
                <button disabled={briaPointsBusy} className="self-start rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{briaPointsBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存 Bria 积分","Save Bria points","Briaポイントを保存","Bria 포인트 저장","Enregistrer les points Bria","Bria-Punkte speichern")}</button>
                {briaPointsMessage&&<p role="status" className="text-sm">{briaPointsMessage}</p>}
              </form>
              <form onSubmit={saveNanoPointsSettings} className="flex flex-col items-stretch gap-3 rounded-xl border p-4">
                <h3 className="text-sm font-semibold">{tr("Nano Banana 3 · 输出尺寸积分", "Nano Banana 3 · Output size points", "Nano Banana 3 · 出力サイズ別ポイント", "Nano Banana 3 · 출력 크기별 포인트", "Nano Banana 3 · Points selon la taille", "Nano Banana 3 · Punkte nach Ausgabegröße")}</h3>
                <p className="text-xs text-muted-foreground">{tr("1K、2K、4K、8K 分别设置积分，按用户选择的尺寸扣除。", "Set points separately for 1K, 2K, 4K and 8K. The selected output size determines the charge.", "1K、2K、4K、8Kごとに設定し、選択したサイズに応じて差し引きます。", "1K, 2K, 4K, 8K별로 설정하며 선택한 출력 크기에 따라 차감됩니다.", "Définissez les points pour 1K, 2K, 4K et 8K. Le montant dépend de la taille choisie.", "Legen Sie Punkte für 1K, 2K, 4K und 8K fest. Abgerechnet wird nach der gewählten Größe.")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm">{tr("1K · 标准", "1K · Standard", "1K · 標準", "1K · 표준", "1K · Standard", "1K · Standard")}<input required type="number" min="0" max="10000" step="1" value={nano1KPointsCost} onChange={e=>setNano1KPointsCost(e.target.value)} className={field}/></label>
                  <label className="text-sm">{tr("2K · 高清", "2K · High resolution", "2K · 高画質", "2K · 고화질", "2K · Haute résolution", "2K · Hohe Auflösung")}<input required type="number" min="0" max="10000" step="1" value={nano2KPointsCost} onChange={e=>setNano2KPointsCost(e.target.value)} className={field}/></label>
                  <label className="text-sm">{tr("4K · 超高清", "4K · Ultra high resolution", "4K · 超高画質", "4K · 초고화질", "4K · Très haute résolution", "4K · Ultra-HD")}<input required type="number" min="0" max="10000" step="1" value={nano4KPointsCost} onChange={e=>setNano4KPointsCost(e.target.value)} className={field}/></label>
                  <label className="text-sm">{tr("8K · 极致超高清", "8K · Extreme ultra high resolution", "8K · 最高画質", "8K · 최고 초고화질", "8K · Ultra-haute résolution", "8K · Maximale Ultra-HD")}<input required type="number" min="0" max="10000" step="1" value={nano8KPointsCost} onChange={e=>setNano8KPointsCost(e.target.value)} className={field}/></label>
                </div>
                <button disabled={nanoPointsBusy} className="self-start rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{nanoPointsBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存 Nano Banana 3 积分","Save Nano Banana 3 points","Nano Banana 3のポイントを保存","Nano Banana 3 포인트 저장","Enregistrer les points Nano Banana 3","Nano-Banana-3-Punkte speichern")}</button>
                {nanoPointsMessage&&<p role="status" className="text-sm">{nanoPointsMessage}</p>}
              </form>
            </div>

          </div>
          <div className={panel}>
            <h2 className="font-semibold">{tr("好友邀请奖励积分", "Referral reward points", "友達紹介ポイント", "친구 초대 보상 포인트", "Points de récompense de parrainage", "Empfehlungspunkte")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("好友首次成功抠图后，分别向邀请人和受邀人发放奖励。设置为 0 可关闭对应奖励。", "After a friend's first successful background removal, rewards are granted to both inviter and invitee. Set to 0 to disable a reward.", "友達が初めて背景除去に成功すると、招待者と招待された人に報酬を付与します。0で無効になります。", "친구가 처음으로 배경 제거에 성공하면 초대한 사람과 초대받은 사람 모두에게 보상이 지급됩니다. 0으로 설정하면 해당 보상이 비활성화됩니다.", "Après la première suppression réussie d’un ami, une récompense est accordée au parrain et au filleul. 0 désactive la récompense correspondante.", "Nach der ersten erfolgreichen Hintergrundentfernung erhalten Einladender und Eingeladener eine Belohnung. 0 deaktiviert die jeweilige Belohnung.")}</p>
            <form onSubmit={saveInviteSettings} className="mt-4 flex max-w-3xl flex-wrap items-end gap-3">
              <label className="min-w-48 flex-1 text-sm">{tr("邀请人奖励积分", "Inviter reward points", "招待者へのポイント", "초대한 사람 보상 포인트", "Points du parrain", "Punkte für Einladende")}<input required type="number" min="0" max="10000" step="1" value={inviterRewardPoints} onChange={e=>setInviterRewardPoints(e.target.value)} className={field}/></label>
              <label className="min-w-48 flex-1 text-sm">{tr("受邀人奖励积分", "Invitee reward points", "招待された人へのポイント", "초대받은 사람 보상 포인트", "Points du filleul", "Punkte für Eingeladene")}<input required type="number" min="0" max="10000" step="1" value={inviteeRewardPoints} onChange={e=>setInviteeRewardPoints(e.target.value)} className={field}/></label>
              <button disabled={inviteSettingsBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50">{inviteSettingsBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存好友邀请积分","Save referral rewards","紹介報酬を保存","친구 초대 보상 저장","Enregistrer les récompenses de parrainage","Empfehlungsprämien speichern")}</button>
            </form>
            {inviteSettingsMessage&&<p role="status" className="mt-3 text-sm">{inviteSettingsMessage}</p>}
          </div>
          <div className={panel}>
            <h2 className="font-semibold">{tr("每日签到奖励", "Daily check-in rewards", "毎日のチェックイン報酬", "매일 출석 보상", "Récompenses de présence quotidienne", "Tägliche Check-in-Belohnungen")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{tr("签到日期按北京时间计算，每个账号每天只能领取一次。连续签到达到指定天数后，额外发放对应奖励。", "Check-in days use China Standard Time. Each account can claim once per day. Extra rewards are granted after configured consecutive-day milestones.", "チェックイン日は中国標準時で計算され、各アカウント1日1回受け取れます。連続日数の条件達成で追加報酬が付与されます。", "출석 날짜는 중국 표준시 기준이며 계정당 하루 한 번 받을 수 있습니다. 연속 출석 조건을 달성하면 추가 보상이 지급됩니다.", "Les jours de présence sont calculés selon l’heure de Chine. Chaque compte peut réclamer une fois par jour ; des bonus sont accordés aux paliers configurés.", "Check-ins werden nach chinesischer Standardzeit berechnet. Jedes Konto kann täglich einmal abholen; für aufeinanderfolgende Tage gibt es Zusatzbelohnungen.")}</p>
            <form onSubmit={saveCheckinSettings} className="mt-4 flex max-w-3xl flex-wrap items-end gap-3">
              <label className="min-w-48 flex-1 text-sm">{tr("每日签到积分", "Daily check-in points", "毎日のチェックインポイント", "매일 출석 포인트", "Points quotidiens", "Tägliche Check-in-Punkte")}<input required type="number" min="0" max="10000" step="1" value={dailyCheckinPoints} onChange={e=>setDailyCheckinPoints(e.target.value)} className={field}/></label>
              <label className="min-w-48 flex-1 text-sm">{tr("连续签到奖励天数（第一档）", "Consecutive check-in days (tier 1)", "連続チェックイン日数（第1段階）", "연속 출석 일수(1단계)", "Jours consécutifs (niveau 1)", "Aufeinanderfolgende Check-in-Tage (Stufe 1)")}<input required type="number" min="2" max="3650" step="1" value={checkin7DayThreshold} onChange={e=>setCheckin7DayThreshold(e.target.value)} className={field}/></label>
              <label className="min-w-48 flex-1 text-sm">{tr("第一档额外奖励积分", "Tier 1 bonus points", "第1段階の追加ポイント", "1단계 추가 보너스 포인트", "Bonus de niveau 1", "Bonus-Punkte Stufe 1")}<input required type="number" min="0" max="10000" step="1" value={checkin7DayBonusPoints} onChange={e=>setCheckin7DayBonusPoints(e.target.value)} className={field}/></label>
              <label className="min-w-48 flex-1 text-sm">{tr("连续签到奖励天数（第二档）", "Consecutive check-in days (tier 2)", "連続チェックイン日数（第2段階）", "연속 출석 일수(2단계)", "Jours consécutifs (niveau 2)", "Aufeinanderfolgende Check-in-Tage (Stufe 2)")}<input required type="number" min="3" max="3650" step="1" value={checkin30DayThreshold} onChange={e=>setCheckin30DayThreshold(e.target.value)} className={field}/></label>
              <label className="min-w-48 flex-1 text-sm">{tr("第二档额外奖励积分", "Tier 2 bonus points", "第2段階の追加ポイント", "2단계 추가 보너스 포인트", "Bonus de niveau 2", "Bonus-Punkte Stufe 2")}<input required type="number" min="0" max="10000" step="1" value={checkin30DayBonusPoints} onChange={e=>setCheckin30DayBonusPoints(e.target.value)} className={field}/></label>
              <button disabled={checkinSettingsBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{checkinSettingsBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存每日签到积分","Save daily check-in rewards","毎日のチェックイン報酬を保存","일일 출석 보상 저장","Enregistrer les récompenses quotidiennes","Tägliche Check-in-Belohnungen speichern")}</button>
            </form>
            {checkinSettingsMessage&&<p role="status" className="mt-3 text-sm">{checkinSettingsMessage}</p>}
          </div>
          <div className={panel}>
            <h2 className="font-semibold">{tr("生成积分兑换卡券", "Generate point redemption coupons", "ポイント交換クーポンを作成", "포인트 교환 쿠폰 생성", "Générer des coupons de points", "Punkte-Gutscheine erstellen")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("批量生成一次性兑换码。兑换码只在生成成功后显示一次，请及时复制并妥善保存。", "Generate one-time redemption codes in batches. Codes are shown only once after creation; copy and store them safely.", "使い切りコードを一括生成します。コードは生成後一度だけ表示されるため、すぐにコピーして安全に保管してください。", "일회용 교환 코드를 일괄 생성합니다. 코드는 생성 직후 한 번만 표시되므로 복사해 안전하게 보관하세요.", "Générez des codes à usage unique en lot. Ils ne seront affichés qu’une seule fois : copiez-les et conservez-les soigneusement.", "Erstellen Sie einmalige Einlösecodes in Stapeln. Die Codes werden nur einmal angezeigt – kopieren und sicher aufbewahren.")}</p>
            <form onSubmit={generateCoupons} className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm">{tr("每张卡券积分", "Points per coupon", "クーポン1枚あたりのポイント", "쿠폰당 포인트", "Points par coupon", "Punkte pro Gutschein")}<input required type="number" min="1" max="10000" step="1" value={couponPoints} onChange={e=>setCouponPoints(e.target.value)} className={field}/></label>
              <label className="text-sm">{tr("生成数量", "Quantity", "発行数", "생성 수량", "Quantité", "Anzahl")}<input required type="number" min="1" max="500" step="1" value={couponQuantity} onChange={e=>setCouponQuantity(e.target.value)} className={field}/></label>
              <label className="text-sm">{tr("有效期（天）", "Validity (days)", "有効期間（日）", "유효 기간(일)", "Validité (jours)", "Gültigkeit (Tage)")}<input required type="number" min="0" max="3650" step="1" value={couponValidDays} onChange={e=>setCouponValidDays(e.target.value)} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{tr("填写 0 表示永不过期。", "Enter 0 for no expiration.", "0を入力すると無期限になります。", "0을 입력하면 만료되지 않습니다.", "Saisissez 0 pour une durée illimitée.", "0 bedeutet unbegrenzte Gültigkeit.")}</span></label>
              <button disabled={couponBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-3">{couponBusy?tr("处理中…","Processing…","処理中…","처리 중…","Traitement…","Wird verarbeitet…"):tr("生成兑换卡券","Generate coupons","クーポンを生成","쿠폰 생성","Générer des coupons","Gutscheine erstellen")}</button>
            </form>
            {couponMessage&&<p role="status" className="mt-3 text-sm">{couponMessage}</p>}
            {couponCodes.length>0&&<div className="mt-4 rounded-xl border bg-muted/40 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{tr("本次生成的兑换码", "Codes generated this time", "今回生成したコード", "이번에 생성된 코드", "Codes générés cette fois", "Diesmal generierte Codes")}</h3><button type="button" onClick={()=>{void navigator.clipboard.writeText(couponCodes.join("\n"));setCouponMessage("兑换码已复制。");}} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium transition hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/5">{tr("复制全部", "Copy all", "すべてコピー", "모두 복사", "Tout copier", "Alle kopieren")}</button></div><textarea readOnly value={couponCodes.join("\n")} rows={Math.min(10,couponCodes.length)} className="mt-3 w-full rounded-lg border bg-background p-3 font-mono text-xs leading-6"/></div>}
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{tr("兑换卡券记录", "Coupon records", "クーポン履歴", "쿠폰 기록", "Historique des coupons", "Gutscheinverlauf")}</h2><button type="button" onClick={loadCoupons} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium transition hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/5">{tr("刷新", "Refresh", "更新", "새로고침", "Actualiser", "Aktualisieren")}</button></div>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100 dark:border-white/10"><table className="w-full min-w-[760px] text-left text-sm [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3"><thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/5"><tr><th className="pb-3">{tr("兑换码尾号", "Code suffix", "コード末尾", "코드 뒷자리", "Suffixe du code", "Code-Endung")}</th><th className="pb-3">{tr("积分", "Points", "ポイント", "포인트", "Points", "Punkte")}</th><th className="pb-3">{tr("有效期", "Expires", "有効期限", "만료일", "Expire le", "Läuft ab")}</th><th className="pb-3">{tr("状态", "Status", "ステータス", "상태", "Statut", "Status")}</th><th className="pb-3">{tr("兑换用户", "Redeemed by", "交換ユーザー", "사용자", "Utilisé par", "Eingelöst von")}</th><th className="pb-3">{tr("操作", "Action", "操作", "작업", "Action", "Aktion")}</th></tr></thead><tbody>{coupons.map(item=><tr key={item.id} className="border-t border-slate-100 dark:border-white/10"><td className="py-3 font-mono">•••• {item.codeHint}</td><td className="py-3">{item.points}</td><td className="py-3">{item.expiresAt?date(item.expiresAt):"永不过期"}</td><td className="py-3">{item.redeemedAt?"已兑换":item.disabledAt?"已停用":item.expiresAt&&new Date(item.expiresAt)<=new Date()?"已过期":"未兑换"}</td><td className="py-3">{item.redeemedByEmail||"—"}</td><td className="py-3">{!item.redeemedAt&&<button disabled={couponBusy} onClick={()=>toggleCoupon(item)} className="underline">{item.disabledAt?"重新启用":"停用"}</button>}</td></tr>)}</tbody></table>{coupons.length===0&&<p className="py-5 text-sm text-muted-foreground">{tr("暂无卡券记录。", "No coupon records yet.", "クーポン履歴はありません。", "쿠폰 기록이 없습니다.", "Aucun coupon pour le moment.", "Noch keine Gutscheineinträge.")}</p>}</div>
          </div>
          <div className={panel}><h2 className="mb-4 font-semibold">{tr("人工调整用户积分", "Manually adjust user points", "ユーザーポイントを手動調整", "사용자 포인트 수동 조정", "Ajuster manuellement les points", "Punkte manuell anpassen")}</h2><form onSubmit={submitAdjustment} className="grid max-w-2xl gap-4 sm:grid-cols-2"><label className="text-sm">{tr("用户 UID", "User UID", "ユーザーUID", "사용자 UID", "UID utilisateur", "Benutzer-UID")}<input required type="number" min="1" step="1" value={userUid} onChange={e=>setUserUid(e.target.value)} placeholder="输入用户 UID" className={field}/></label><label className="text-sm">{tr("积分变动（可为负数）", "Point adjustment (may be negative)", "ポイント調整（マイナス可）", "포인트 변경(음수 가능)", "Ajustement des points (négatif possible)", "Punkteänderung (auch negativ)")}<input required type="number" min="-10000" max="10000" step="1" value={amount} onChange={e=>setAmount(e.target.value)} className={field}/></label><label className="text-sm sm:col-span-2">{tr("调整原因（选填）", "Reason (optional)", "理由（任意）", "사유(선택 사항)", "Motif (facultatif)", "Grund (optional)")}<input maxLength={200} value={reason} onChange={e=>setReason(e.target.value)} placeholder="可不填写" className={field}/></label><button disabled={saving} className="rounded-lg bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50 sm:col-span-2">{saving?"保存中…":"提交积分调整"}</button></form>{message&&<p role="status" className="mt-4 text-sm">{message}</p>}</div></div>}
        {section === "navigation" && <div className="space-y-5">
          <div className={panel}>
            <div className="mb-4"><h2 className="font-semibold">{tr("导航显示规则", "Navigation visibility rules", "ナビゲーション表示ルール", "내비게이션 표시 규칙", "Règles d’affichage de navigation", "Navigationsanzeigeregeln")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("可分别控制导航在公开首页和登录后的工作台显示。一级导航支持添加二级下拉菜单。", "Control navigation visibility on the public homepage and signed-in workspace separately. Top-level items support dropdown submenus.", "公開ホームとログイン後のワークスペースで表示を個別に設定できます。トップレベル項目にはサブメニューを追加できます。", "공개 홈페이지와 로그인한 작업 공간에서 표시를 각각 제어할 수 있습니다. 최상위 항목에 하위 메뉴를 추가할 수 있습니다.", "Contrôlez séparément l’affichage sur l’accueil public et l’espace connecté. Les éléments principaux peuvent avoir des sous-menus.", "Legen Sie die Anzeige auf der öffentlichen Startseite und im angemeldeten Arbeitsbereich getrennt fest. Haupteinträge können Untermenüs haben.")}</p></div>
            <form onSubmit={saveNavigation} className="grid gap-4 md:grid-cols-2">
              
              <label className="text-sm">{tr("导航名称", "Navigation label", "ナビゲーション名", "내비게이션 이름", "Nom de navigation", "Navigationsname")}<input required maxLength={60} value={navigationForm.label} onChange={e=>setNavigationForm({...navigationForm,label:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("链接地址", "Link URL", "リンクURL", "링크 주소", "Adresse du lien", "Link-Adresse")}<input required maxLength={500} placeholder="/about 或 https://example.com" value={navigationForm.url} onChange={e=>setNavigationForm({...navigationForm,url:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("上级导航（留空为一级导航）", "Parent navigation (leave empty for top level)", "親ナビゲーション（空欄は最上位）", "상위 내비게이션(비우면 최상위)", "Navigation parente (vide = premier niveau)", "Übergeordnete Navigation (leer = oberste Ebene)")}<select value={navigationForm.parentId} onChange={e=>setNavigationForm({...navigationForm,parentId:e.target.value})} className={field}><option value="">{tr("一级导航", "Top-level navigation", "最上位ナビゲーション", "최상위 내비게이션", "Navigation principale", "Oberste Navigation")}</option>{navigationItems.filter(item=>!item.parentId&&item.id!==navigationForm.id).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
              <label className="text-sm">{tr("排序（数字越小越靠前）", "Sort order (lower numbers appear first)", "並び順（数字が小さいほど先）", "정렬 순서(숫자가 작을수록 먼저)", "Ordre (les plus petits en premier)", "Sortierung (kleinere Zahlen zuerst)")}<input type="number" value={navigationForm.sortOrder} onChange={e=>setNavigationForm({...navigationForm,sortOrder:e.target.value})} className={field}/></label>
              <div className="flex flex-wrap gap-5 text-sm md:col-span-2">
                <label className="flex items-center gap-2"><input type="checkbox" checked={navigationForm.showOnHome} onChange={e=>setNavigationForm({...navigationForm,showOnHome:e.target.checked})}/>{tr("在公开首页显示", "Show on public homepage", "公開ホームに表示", "공개 홈페이지에 표시", "Afficher sur l’accueil public", "Auf öffentlicher Startseite anzeigen")}</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={navigationForm.showInApp} onChange={e=>setNavigationForm({...navigationForm,showInApp:e.target.checked})}/>{tr("在登录工作台显示", "Show in signed-in workspace", "ログイン後のワークスペースに表示", "로그인한 작업 공간에 표시", "Afficher dans l’espace connecté", "Im angemeldeten Arbeitsbereich anzeigen")}</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={navigationForm.showOnMobile} onChange={e=>setNavigationForm({...navigationForm,showOnMobile:e.target.checked})}/>{tr("在手机版菜单显示", "Show in mobile menu", "モバイルメニューに表示", "모바일 메뉴에 표시", "Afficher dans le menu mobile", "Im mobilen Menü anzeigen")}</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={navigationForm.active} onChange={e=>setNavigationForm({...navigationForm,active:e.target.checked})}/>{tr("启用导航", "Enable navigation", "ナビゲーションを有効化", "내비게이션 사용", "Activer la navigation", "Navigation aktivieren")}</label>
              </div>
              <div className="flex gap-2 md:col-span-2"><button disabled={navigationBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{navigationForm.id?"保存修改":"添加导航"}</button>{navigationForm.id&&<button type="button" onClick={()=>setNavigationForm({id:"",label:"",url:"",parentId:"",sortOrder:"0",showOnHome:true,showInApp:false,showOnMobile:true,active:true})} className="rounded-lg border px-5 py-2.5 text-sm">{tr("取消编辑", "Cancel editing", "編集をキャンセル", "편집 취소", "Annuler la modification", "Bearbeitung abbrechen")}</button>}</div>
            </form>
            {navigationMessage&&<p role="status" className="mt-3 text-sm">{navigationMessage}</p>}
          </div>
          <div className={panel}><h2 className="mb-4 font-semibold">{tr("当前导航列表", "Current navigation list", "現在のナビゲーション一覧", "현재 내비게이션 목록", "Liste des navigations", "Aktuelle Navigationsliste")}</h2>{navigationBusy&&<p className="text-sm text-muted-foreground">{tr("正在处理…", "Processing…", "処理中…", "처리 중…", "Traitement…", "Wird verarbeitet…")}</p>}{navigationItems.filter(item=>!item.parentId).map(root=><div key={root.id} className="border-b py-3 last:border-0"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{root.label} <span className="ml-2 text-xs text-muted-foreground">{root.url}</span></p><p className="mt-1 text-xs text-muted-foreground">{root.showOnHome?"首页":"—"} · {root.showInApp?"工作台":"—"} · {root.showOnMobile?"手机版":"手机隐藏"} · {root.active?"已启用":"已隐藏"} · 排序 {root.sortOrder}</p></div><div className="flex gap-3 text-sm"><button className="underline" onClick={()=>{setNavigationForm({...root,parentId:root.parentId||"",sortOrder:String(root.sortOrder)});}}>编辑</button><button className="text-red-600 underline" onClick={()=>deleteNavigation(root)}>删除</button></div></div>{navigationItems.filter(child=>child.parentId===root.id).map(child=><div key={child.id} className="ml-6 mt-3 flex flex-wrap items-center justify-between gap-2 border-l-2 pl-3"><div><p className="text-sm">↳ {child.label} <span className="text-xs text-muted-foreground">{child.url}</span></p><p className="text-xs text-muted-foreground">{child.showOnHome?"首页":"—"} · {child.showInApp?"工作台":"—"} · {child.showOnMobile?"手机版":"手机隐藏"} · {child.active?"已启用":"已隐藏"}</p></div><div className="flex gap-3 text-sm"><button className="underline" onClick={()=>{setNavigationForm({...child,parentId:child.parentId||"",sortOrder:String(child.sortOrder)});}}>编辑</button><button className="text-red-600 underline" onClick={()=>deleteNavigation(child)}>删除</button></div></div>)}</div>)}{navigationItems.length===0&&!navigationBusy&&<p className="text-sm text-muted-foreground">{tr("暂时没有导航项目，请在上方添加。", "No navigation items yet. Add one above.", "ナビゲーション項目はありません。上から追加してください。", "내비게이션 항목이 없습니다. 위에서 추가하세요.", "Aucun élément de navigation. Ajoutez-en un ci-dessus.", "Noch keine Navigationseinträge. Fügen Sie oben einen hinzu.")}</p>}</div>
        </div>}
        {section === "friendLinks" && <div className="space-y-5">
          <div className={panel}>
            <div className="mb-4"><h2 className="font-semibold">{tr("添加友情链接", "Add friend link", "フレンドリンクを追加", "친구 링크 추가", "Ajouter un lien partenaire", "Partnerlink hinzufügen")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("仅启用的链接会显示在电脑端公开首页底部；没有启用的友情链接时，底部区域自动隐藏。手机端和工作台不会显示。", "Only active links appear in the desktop public homepage footer. The section is hidden if none are active; it does not appear on mobile or in the workspace.", "有効なリンクのみPC版公開ホームのフッターに表示されます。有効なリンクがない場合は非表示になり、モバイルやワークスペースには表示されません。", "활성 링크만 데스크톱 공개 홈페이지 하단에 표시됩니다. 활성 링크가 없으면 영역이 숨겨지며 모바일과 작업 공간에는 표시되지 않습니다.", "Seuls les liens actifs apparaissent dans le pied de page de l’accueil public sur ordinateur. La section est masquée s’il n’y en a aucun ; rien sur mobile ni dans l’espace de travail.", "Nur aktive Links erscheinen im Footer der öffentlichen Desktop-Startseite. Ohne aktive Links wird der Bereich ausgeblendet; mobil und im Arbeitsbereich werden sie nicht angezeigt.")}</p></div>
            <form onSubmit={saveFriendLink} className="grid gap-4 md:grid-cols-2">
              
              <label className="text-sm">{tr("网站名称", "Website name", "サイト名", "웹사이트 이름", "Nom du site", "Website-Name")}<input required maxLength={80} value={friendLinkForm.name} onChange={e=>setFriendLinkForm({...friendLinkForm,name:e.target.value})} placeholder="例如：合作伙伴" className={field}/></label>
              <label className="text-sm">{tr("网站链接", "Website URL", "サイトURL", "웹사이트 링크", "Lien du site", "Website-Link")}<input required type="url" maxLength={500} value={friendLinkForm.url} onChange={e=>setFriendLinkForm({...friendLinkForm,url:e.target.value})} placeholder="https://example.com" className={field}/></label>
              <label className="text-sm">{tr("排序（数字越小越靠前）", "Sort order (lower numbers appear first)", "並び順（数字が小さいほど先）", "정렬 순서(숫자가 작을수록 먼저)", "Ordre (les plus petits en premier)", "Sortierung (kleinere Zahlen zuerst)")}<input type="number" value={friendLinkForm.sortOrder} onChange={e=>setFriendLinkForm({...friendLinkForm,sortOrder:e.target.value})} className={field}/></label>
              <label className="mt-8 flex items-center gap-2 text-sm"><input type="checkbox" checked={friendLinkForm.active} onChange={e=>setFriendLinkForm({...friendLinkForm,active:e.target.checked})}/>{tr("启用并在首页显示", "Enable and show on homepage", "有効にしてホームに表示", "활성화하고 홈페이지에 표시", "Activer et afficher sur l’accueil", "Aktivieren und auf Startseite anzeigen")}</label>
              <div className="flex gap-2 md:col-span-2"><button disabled={friendLinkBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{friendLinkForm.id?"保存修改":"添加友情链接"}</button>{friendLinkForm.id&&<button type="button" onClick={()=>setFriendLinkForm({id:"",name:"",url:"",sortOrder:"0",active:true})} className="rounded-lg border px-5 py-2.5 text-sm">{tr("取消编辑", "Cancel editing", "編集をキャンセル", "편집 취소", "Annuler la modification", "Bearbeitung abbrechen")}</button>}</div>
            </form>
            {friendLinkMessage&&<p role="status" className="mt-3 text-sm">{friendLinkMessage}</p>}
          </div>
          <div className={panel}><h2 className="mb-4 font-semibold">{tr("友情链接列表", "Friend links", "フレンドリンク一覧", "친구 링크 목록", "Liens partenaires", "Partnerlinks")}</h2>{friendLinkBusy&&<p className="mb-3 text-sm text-muted-foreground">{tr("正在处理…", "Processing…", "処理中…", "처리 중…", "Traitement…", "Wird verarbeitet…")}</p>}{friendLinks.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0"><div className="min-w-0"><p className="font-medium">{item.name}</p><p className="break-all text-xs text-muted-foreground">{item.url}</p><p className="mt-1 text-xs text-muted-foreground">排序 {item.sortOrder} · {item.active?"已启用":"已隐藏"}</p></div><div className="flex gap-3 text-sm"><button className="underline" onClick={()=>{setFriendLinkForm({...item,sortOrder:String(item.sortOrder)});}}>编辑</button><button disabled={friendLinkBusy} className="text-red-600 underline" onClick={()=>deleteFriendLink(item)}>删除</button></div></div>)}{friendLinks.length===0&&!friendLinkBusy&&<p className="text-sm text-muted-foreground">{tr("暂无友情链接，请在上方添加。", "No friend links yet. Add one above.", "フレンドリンクはまだありません。上から追加してください。", "친구 링크가 없습니다. 위에서 추가하세요.", "Aucun lien partenaire. Ajoutez-en un ci-dessus.", "Noch keine Partnerlinks. Fügen Sie oben einen hinzu.")}</p>}</div>
        </div>}
        {section === "announcements" && <div className="space-y-5">
          <div className={panel}>
            <div className="mb-5"><h2 className="font-semibold">{tr("发布站内公告", "Publish announcement", "サイト内告知を公開", "공지 게시", "Publier une annonce", "Ankündigung veröffentlichen")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("公告会显示在公开首页和工作台。用户关闭后，同一条公告不会再次打扰；修改公告后会重新展示。", "Announcements appear on the public homepage and workspace. Once dismissed, the same announcement stays hidden; editing it makes it appear again.", "お知らせは公開ホームとワークスペースに表示されます。一度閉じると同じ内容は再表示されませんが、編集すると再表示されます。", "공지사항은 공개 홈페이지와 작업 공간에 표시됩니다. 사용자가 닫으면 같은 공지는 다시 표시되지 않으며 수정하면 다시 표시됩니다.", "Les annonces apparaissent sur l’accueil public et l’espace de travail. Une annonce fermée ne réapparaît pas, sauf si elle est modifiée.", "Ankündigungen erscheinen auf der öffentlichen Startseite und im Arbeitsbereich. Geschlossene Ankündigungen erscheinen nicht erneut, bis sie bearbeitet werden.")}</p></div>
            <form onSubmit={saveAnnouncement} className="grid gap-4 md:grid-cols-2">
              
              <label className="text-sm md:col-span-2">{tr("公告标题", "Announcement title", "お知らせのタイトル", "공지 제목", "Titre de l’annonce", "Ankündigungstitel")}<input required maxLength={120} value={announcementForm.title} onChange={e=>setAnnouncementForm({...announcementForm,title:e.target.value})} placeholder="例如：系统维护通知" className={field}/></label>
              <label className="text-sm md:col-span-2">{tr("公告内容", "Announcement content", "お知らせの内容", "공지 내용", "Contenu de l’annonce", "Ankündigungstext")}<textarea required maxLength={5000} rows={5} value={announcementForm.content} onChange={e=>setAnnouncementForm({...announcementForm,content:e.target.value})} placeholder="输入公告正文，支持换行。" className={field}/></label>
              <label className="text-sm">{tr("展示风格", "Display style", "表示スタイル", "표시 스타일", "Style d’affichage", "Anzeigestil")}<select value={announcementForm.style} onChange={e=>setAnnouncementForm({...announcementForm,style:e.target.value as "banner"|"modal"})} className={field}><option value="banner">{tr("顶部横幅", "Top banner", "トップバナー", "상단 배너", "Bannière supérieure", "Oberes Banner")}</option><option value="modal">{tr("弹窗公告", "Modal announcement", "ポップアップ告知", "팝업 공지", "Annonce contextuelle", "Popup-Ankündigung")}</option></select></label>
              <label className="text-sm">{tr("按钮文字", "Button text", "ボタンのテキスト", "버튼 텍스트", "Texte du bouton", "Schaltflächentext")}<input required maxLength={30} value={announcementForm.buttonText} onChange={e=>setAnnouncementForm({...announcementForm,buttonText:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("开始展示时间（可留空）", "Start display time (optional)", "表示開始時刻（任意）", "표시 시작 시간(선택 사항)", "Début d’affichage (facultatif)", "Anzeigebeginn (optional)")}<input type="datetime-local" value={announcementForm.startsAt} onChange={e=>setAnnouncementForm({...announcementForm,startsAt:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("结束展示时间（可留空）", "End display time (optional)", "表示終了時刻（任意）", "표시 종료 시간(선택 사항)", "Fin d’affichage (facultatif)", "Anzeigeende (optional)")}<input type="datetime-local" value={announcementForm.endsAt} onChange={e=>setAnnouncementForm({...announcementForm,endsAt:e.target.value})} className={field}/></label>
              <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={announcementForm.active} onChange={e=>setAnnouncementForm({...announcementForm,active:e.target.checked})}/>{tr("立即启用公告","Publish announcement now","お知らせを今すぐ有効化","공지 즉시 활성화","Activer l’annonce immédiatement","Ankündigung sofort aktivieren")}</label>
              <div className="flex flex-wrap gap-2 md:col-span-2"><button disabled={announcementBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{announcementForm.id?"保存修改":"发布公告"}</button>{announcementForm.id&&<button type="button" onClick={()=>setAnnouncementForm({id:"",title:"",content:"",style:"banner",buttonText:"知道了",active:true,startsAt:"",endsAt:""})} className="rounded-lg border px-5 py-2.5 text-sm">{tr("取消编辑", "Cancel editing", "編集をキャンセル", "편집 취소", "Annuler la modification", "Bearbeitung abbrechen")}</button>}</div>
            </form>
            {announcementMessage&&<p role="status" className="mt-3 text-sm">{announcementMessage}</p>}
          </div>
          <div className={panel}><h2 className="mb-4 font-semibold">{tr("公告列表", "Announcement list", "お知らせ一覧", "공지 목록", "Liste des annonces", "Ankündigungsliste")}</h2>{announcementBusy&&<p className="mb-3 text-sm text-muted-foreground">{tr("正在处理…", "Processing…", "処理中…", "처리 중…", "Traitement…", "Wird verarbeitet…")}</p>}{announcements.map(item=><div key={item.id} className="flex flex-wrap items-start justify-between gap-3 border-b py-4 last:border-0"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-medium">{item.title}</p><span className="rounded-full bg-muted px-2 py-1 text-xs">{item.style==="banner"?"顶部横幅":"弹窗公告"}</span><span className={item.active?"text-xs text-green-600":"text-xs text-muted-foreground"}>{item.active?"已启用":"已停用"}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.content}</p><p className="mt-2 text-xs text-muted-foreground">开始：{item.startsAt?date(item.startsAt):"立即"} · 结束：{item.endsAt?date(item.endsAt):"长期"}</p></div><div className="flex gap-3 text-sm"><button className="underline" onClick={()=>{setAnnouncementForm({...item,startsAt:item.startsAt?new Date(item.startsAt).toISOString().slice(0,16):"",endsAt:item.endsAt?new Date(item.endsAt).toISOString().slice(0,16):""});}}>编辑</button><button disabled={announcementBusy} className="text-red-600 underline" onClick={()=>deleteAnnouncement(item)}>删除</button></div></div>)}{announcements.length===0&&!announcementBusy&&<p className="text-sm text-muted-foreground">{tr("暂无公告。", "No announcements yet.", "お知らせはありません。", "공지가 없습니다.", "Aucune annonce pour le moment.", "Noch keine Ankündigungen.")}</p>}</div>
        </div>}
        {section === "packages" && <div className="space-y-5">
          <div className={panel}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-semibold">{tr("积分套餐管理", "Point package management", "ポイントパッケージ管理", "포인트 패키지 관리", "Gestion des forfaits de points", "Punktepaketverwaltung")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("在此独立管理前台充值套餐。添加、编辑、删除和上下架都会立即保存到数据库，不需要再去支付设置页面保存。", "Manage frontend recharge packages here. Adding, editing, deleting, or changing availability is saved immediately; there is no need to save again on the payment settings page.", "ここでフロントエンドのチャージパッケージを個別管理できます。追加、編集、削除、公開状態の変更は即時保存され、決済設定ページで再保存する必要はありません。", "여기에서 프런트엔드 충전 패키지를 별도로 관리합니다. 추가, 편집, 삭제 및 게시 상태 변경은 즉시 저장되며 결제 설정 페이지에서 다시 저장할 필요가 없습니다.", "Gérez ici les forfaits de recharge affichés sur le site. L’ajout, la modification, la suppression et le changement de disponibilité sont enregistrés immédiatement.", "Verwalten Sie hier die Aufladepakete für das Frontend. Hinzufügen, Bearbeiten, Löschen und Sichtbarkeit werden sofort gespeichert.")}</p></div>
              <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{tr("共 {paymentPackages.length} 个套餐", "{paymentPackages.length} packages in total", "合計 {paymentPackages.length} 件のパッケージ", "총 {paymentPackages.length}개 패키지", "{paymentPackages.length} forfaits au total", "Insgesamt {paymentPackages.length} Pakete")}</span>
            </div>
            <form onSubmit={addPaymentPackage} className="grid gap-3 md:grid-cols-2">
              
              <label className="text-sm md:col-span-2">{tr("套餐名称", "Package name", "パッケージ名", "패키지 이름", "Nom du forfait", "Paketname")}<input required maxLength={60} value={packageForm.name} onChange={e=>setPackageForm({...packageForm,name:e.target.value})} placeholder="例如：标准套餐" className={field}/></label>
              <label className="text-sm">{tr("售价（人民币）", "Price (CNY)", "価格（人民元）", "가격(CNY)", "Prix (CNY)", "Preis (CNY)")}<input required type="number" min="0.01" max="1000000" step="0.01" value={packageForm.price} onChange={e=>setPackageForm({...packageForm,price:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("基础积分", "Base points", "基本ポイント", "기본 포인트", "Points de base", "Basispunkte")}<input required type="number" min="1" max="100000000" step="1" value={packageForm.points} onChange={e=>setPackageForm({...packageForm,points:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("赠送积分", "Bonus points", "ボーナスポイント", "보너스 포인트", "Points bonus", "Bonus-Punkte")}<input required type="number" min="0" max="100000000" step="1" value={packageForm.bonusPoints} onChange={e=>setPackageForm({...packageForm,bonusPoints:e.target.value})} className={field}/></label>
              <label className="text-sm">{tr("排序（数字越小越靠前）", "Sort order (lower numbers appear first)", "並び順（数字が小さいほど先）", "정렬 순서(숫자가 작을수록 먼저)", "Ordre (les plus petits en premier)", "Sortierung (kleinere Zahlen zuerst)")}<input type="number" value={packageForm.sortOrder} onChange={e=>setPackageForm({...packageForm,sortOrder:e.target.value})} className={field}/></label>
              <label className="text-sm md:col-span-2">{tr("套餐说明（选填）", "Package description (optional)", "パッケージ説明（任意）", "패키지 설명(선택 사항)", "Description du forfait (facultatif)", "Paketbeschreibung (optional)")}<input maxLength={200} value={packageForm.description} onChange={e=>setPackageForm({...packageForm,description:e.target.value})} className={field}/></label>
              <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={packageForm.active} onChange={e=>setPackageForm({...packageForm,active:e.target.checked})}/>{tr("上架并在前台显示", "Publish and show on frontend", "公開してフロントに表示", "게시하고 프런트에 표시", "Publier et afficher sur le site", "Veröffentlichen und im Frontend anzeigen")}</label>
              <div className="flex gap-2 md:col-span-2"><button disabled={packageBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{packageBusy?"保存中…":packageForm.id?"保存套餐修改":"添加并保存套餐"}</button>{packageForm.id&&<button type="button" onClick={()=>setPackageForm({id:"",name:"",price:"9.90",points:"30",bonusPoints:"0",description:"",sortOrder:"0",active:true})} className="rounded-lg border px-4 py-2.5 text-sm">{tr("取消编辑", "Cancel editing", "編集をキャンセル", "편집 취소", "Annuler la modification", "Bearbeitung abbrechen")}</button>}</div>
            </form>
            {packageMessage&&<p role="status" className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">{packageMessage}</p>}
            <div className="mt-5 divide-y rounded-xl border">
              {packageLoading?<p className="p-5 text-sm text-muted-foreground">{tr("正在加载积分套餐…", "Loading point packages…", "ポイントパッケージを読み込み中…", "포인트 패키지 불러오는 중…", "Chargement des forfaits de points…", "Punktepakete werden geladen…")}</p>:paymentPackages.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{item.name} <span className="ml-2 text-primary">¥{(item.priceCents/100).toFixed(2)}</span></p><p className="mt-1 text-xs text-muted-foreground">{item.points.toLocaleString()} 积分 + 赠送 {item.bonusPoints.toLocaleString()} · 排序 {item.sortOrder} · {item.active?"已上架":"已下架"}</p>{item.description&&<p className="mt-1 text-xs text-muted-foreground">{item.description}</p>}</div><div className="flex gap-3 text-sm"><button className="underline" onClick={()=>{setPackageForm({id:item.id,name:item.name,price:(item.priceCents/100).toFixed(2),points:String(item.points),bonusPoints:String(item.bonusPoints),description:item.description,sortOrder:String(item.sortOrder),active:item.active});}}>编辑</button><button disabled={packageBusy} className="text-red-600 underline disabled:opacity-50" onClick={()=>deletePaymentPackage(item.id)}>删除</button></div></div>)}
              {!packageLoading&&paymentPackages.length===0&&<p className="p-4 text-sm text-muted-foreground">{tr("暂无积分套餐，请在上方添加。", "No point packages yet. Add one above.", "ポイントパッケージはありません。上から追加してください。", "포인트 패키지가 없습니다. 위에서 추가하세요.", "Aucun forfait de points. Ajoutez-en un ci-dessus.", "Noch keine Punktepakete. Fügen Sie oben eines hinzu.")}</p>}
            </div>
          </div>
        </div>}
        {section === "oss" && <div className="space-y-5">
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-semibold">{tr("阿里云对象存储 OSS", "Alibaba Cloud Object Storage (OSS)", "Alibaba Cloud オブジェクトストレージ OSS", "Alibaba Cloud 객체 스토리지 OSS", "Stockage d’objets Alibaba Cloud OSS", "Alibaba-Cloud-Objektspeicher OSS")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("配置私有 Bucket。AccessKey Secret 会使用服务器密钥加密保存，不会回显给浏览器。", "Configure a private Bucket. The AccessKey Secret is encrypted with the server key and is never returned to the browser.", "プライベートBucketを設定します。AccessKey Secretはサーバーキーで暗号化され、ブラウザーには返されません。", "비공개 Bucket을 구성합니다. AccessKey Secret은 서버 키로 암호화되어 브라우저에 반환되지 않습니다.", "Configurez un Bucket privé. L’AccessKey Secret est chiffré avec la clé du serveur et n’est jamais renvoyé au navigateur.", "Konfigurieren Sie einen privaten Bucket. Das AccessKey Secret wird mit dem Serverschlüssel verschlüsselt und nie an den Browser zurückgegeben.")}</p></div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${ossEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"}`}>{ossEnabled ? tr("OSS 已启用","OSS enabled","OSS有効","OSS 사용 중","OSS activé","OSS aktiviert") : tr("当前使用本地存储","Using local storage","現在ローカルストレージを使用中","현재 로컬 저장소 사용 중","Stockage local utilisé","Lokaler Speicher wird verwendet")}</span>
            </div>
            <form onSubmit={saveOssSettings} className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={ossEnabled} onChange={e=>setOssEnabled(e.target.checked)} className="size-4"/>{tr("启用阿里云 OSS（启用后新处理图片写入 OSS）", "Enable Alibaba Cloud OSS (new images will be stored in OSS)", "Alibaba Cloud OSSを有効化（新しい画像をOSSに保存）", "Alibaba Cloud OSS 사용(새 이미지를 OSS에 저장)", "Activer Alibaba Cloud OSS (les nouvelles images seront stockées dans OSS)", "Alibaba Cloud OSS aktivieren (neue Bilder werden in OSS gespeichert)")}</label>
              <label className="text-sm">{tr("地域（Region）", "Region", "リージョン", "지역", "Région", "Region")}<input required value={ossRegion} onChange={e=>setOssRegion(e.target.value)} placeholder="例如：oss-cn-hangzhou" className={field}/></label>
              <label className="text-sm">{tr("Bucket 名称", "Bucket name", "バケット名", "Bucket 이름", "Nom du Bucket", "Bucket-Name")}<input required value={ossBucket} onChange={e=>setOssBucket(e.target.value)} placeholder="你的 Bucket 名称" className={field}/></label>
              <label className="text-sm md:col-span-2">Endpoint<input required value={ossEndpoint} onChange={e=>setOssEndpoint(e.target.value)} placeholder="oss-cn-hangzhou.aliyuncs.com" className={field}/><span className="mt-1 block text-xs text-muted-foreground">{tr("填写 Endpoint 主机名，不需要添加 https://。", "Enter the Endpoint hostname without https://.", "Endpointのホスト名を入力してください。https://は不要です。", "https:// 없이 Endpoint 호스트 이름을 입력하세요.", "Saisissez le nom d’hôte Endpoint sans https://.", "Geben Sie den Endpoint-Hostnamen ohne https:// ein.")}</span></label>
              <label className="text-sm">AccessKey ID<input required value={ossAccessKeyId} onChange={e=>setOssAccessKeyId(e.target.value)} autoComplete="off" className={field}/></label>
              <label className="text-sm">AccessKey Secret<input type="password" value={ossAccessKeySecret} onChange={e=>setOssAccessKeySecret(e.target.value)} autoComplete="new-password" placeholder={ossSecretConfigured?tr("已加密保存；留空表示不修改","Encrypted and saved; leave blank to keep unchanged","暗号化して保存済み。変更しない場合は空欄","암호화되어 저장됨. 변경하지 않으려면 비워 두세요","Chiffré et enregistré ; laissez vide pour ne pas modifier","Verschlüsselt gespeichert; leer lassen, um nichts zu ändern"):tr("请输入 AccessKey Secret","Enter AccessKey Secret","AccessKey Secretを入力","AccessKey Secret 입력","Saisissez l’AccessKey Secret","AccessKey Secret eingeben")} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{ossSecretConfigured?tr("Secret 已加密保存，不会回显。","Secret is encrypted and will not be shown again.","Secretは暗号化され、再表示されません。","Secret은 암호화되어 다시 표시되지 않습니다.","Le secret est chiffré et ne sera pas réaffiché.","Das Secret ist verschlüsselt und wird nicht erneut angezeigt."):tr("尚未配置 Secret。","Secret is not configured.","Secretが設定されていません。","Secret이 설정되지 않았습니다.","Le secret n’est pas configuré.","Secret ist nicht konfiguriert.")}</span></label>
              <label className="text-sm">{tr("自定义访问域名（可选）", "Custom access domain (optional)", "カスタムアクセスドメイン（任意）", "사용자 지정 액세스 도메인(선택 사항)", "Domaine d’accès personnalisé (facultatif)", "Benutzerdefinierte Zugriffsdomain (optional)")}<input value={ossCustomDomain} onChange={e=>setOssCustomDomain(e.target.value)} placeholder="例如：img.example.com" className={field}/><span className="mt-1 block text-xs text-muted-foreground">{tr("预留 CDN/自定义域名配置；图片仍由 Nobe 权限接口读取。", "Reserved for CDN/custom domain settings; images are still served through Nobe's authorization endpoint.", "CDN/カスタムドメイン設定用です。画像は引き続きNobeの認証API経由で読み込まれます。", "CDN/사용자 지정 도메인 설정용입니다. 이미지는 계속 Nobe 권한 API를 통해 제공됩니다.", "Réservé aux paramètres CDN/domaine personnalisé ; les images restent servies via l’API d’autorisation Nobe.", "Für CDN-/benutzerdefinierte Domains vorgesehen; Bilder werden weiterhin über die Nobe-Berechtigungsschnittstelle geladen.")}</span></label>
              <label className="text-sm">{tr("对象目录前缀", "Object path prefix", "オブジェクトパスのプレフィックス", "객체 경로 접두사", "Préfixe du chemin d’objet", "Objektpfad-Präfix")}<input value={ossPathPrefix} onChange={e=>setOssPathPrefix(e.target.value)} placeholder="nobe" className={field}/></label>
              <div className="flex flex-wrap gap-2 md:col-span-2">
                <button disabled={ossBusy} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{ossBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存 OSS 配置","Save OSS settings","OSS設定を保存","OSS 설정 저장","Enregistrer les paramètres OSS","OSS-Einstellungen speichern")}</button>
                <button type="button" disabled={ossBusy} onClick={testOssSettings} className="rounded-lg border px-5 py-2.5 text-sm font-medium disabled:opacity-50">{tr("测试 OSS 连接", "Test OSS connection", "OSS接続をテスト", "OSS 연결 테스트", "Tester la connexion OSS", "OSS-Verbindung testen")}</button>
              </div>
            </form>
            {ossMessage&&<p role="status" className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">{ossMessage}</p>}
          </div>
          <div className={panel}>
            <h3 className="font-semibold">{tr("存储说明", "Storage notes", "ストレージについて", "저장소 안내", "Informations sur le stockage", "Speicherhinweise")}</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>{tr("Bria 与 Nano Banana 的原图、处理结果及拆分图层会统一使用当前启用的存储方式。", "Originals, processed results and split layers from Bria and Nano Banana use the currently enabled storage provider.", "BriaとNano Bananaの元画像、処理結果、分割レイヤーは、現在有効なストレージを使用します。", "Bria 및 Nano Banana의 원본, 처리 결과, 분할 레이어는 현재 활성화된 저장소를 사용합니다.", "Les originaux, résultats traités et calques séparés de Bria et Nano Banana utilisent le stockage actuellement activé.", "Originale, Verarbeitungsergebnisse und Ebenen von Bria und Nano Banana verwenden den aktuell aktivierten Speicher.")}</li>
              <li>{tr("关闭 OSS 后，新图片恢复保存到服务器本地目录。", "When OSS is disabled, new images are saved to the server's local directory again.", "OSSを無効にすると、新しい画像はサーバーのローカルディレクトリに保存されます。", "OSS를 비활성화하면 새 이미지는 서버 로컬 디렉터리에 다시 저장됩니다.", "Lorsque OSS est désactivé, les nouvelles images sont de nouveau enregistrées dans le répertoire local du serveur.", "Wenn OSS deaktiviert ist, werden neue Bilder wieder lokal auf dem Server gespeichert.")}</li>
              <li>{tr("切换前已保存在本地的历史图片不会自动迁移或删除，仍可正常访问。", "Existing images stored locally are not migrated or deleted when switching; they remain accessible.", "切り替え前にローカル保存された画像は自動移行・削除されず、引き続きアクセスできます。", "전환 전에 로컬에 저장된 이미지는 자동으로 이동되거나 삭제되지 않으며 계속 접근할 수 있습니다.", "Les images déjà stockées localement ne sont ni migrées ni supprimées lors du changement et restent accessibles.", "Bereits lokal gespeicherte Bilder werden beim Wechsel weder migriert noch gelöscht und bleiben zugänglich.")}</li>
              <li>{tr("建议使用专门创建的 RAM 子账号 AccessKey，仅授予指定 Bucket 的读写权限，避免使用主账号密钥。", "Use an AccessKey from a dedicated RAM sub-account with read/write access only to the selected Bucket. Avoid using the main account key.", "専用RAMサブアカウントのAccessKeyを使用し、指定Bucketの読み書き権限のみを付与してください。メインアカウントのキーは避けてください。", "전용 RAM 하위 계정의 AccessKey를 사용하고 지정한 Bucket에만 읽기/쓰기 권한을 부여하세요. 기본 계정 키는 사용하지 마세요.", "Utilisez une AccessKey d’un sous-compte RAM dédié, limitée à la lecture/écriture du Bucket choisi. Évitez la clé du compte principal.", "Verwenden Sie einen AccessKey eines dedizierten RAM-Unterkontos mit Lese-/Schreibzugriff nur auf den ausgewählten Bucket. Vermeiden Sie den Hauptkontoschlüssel.")}</li>
            </ul>
          </div>
        </div>}
        {section === "payments" && <div className="space-y-5">
          <div className={panel}>
            <h2 className="font-semibold">{tr("支付宝官方接口预留", "Alipay official integration placeholder", "Alipay公式連携の準備", "Alipay 공식 연동 준비", "Préparation de l’intégration officielle Alipay", "Vorbereitung der offiziellen Alipay-Integration")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("先保存应用基础参数，暂不发起真实支付。应用私钥和支付宝公钥将在正式接入时使用加密配置方式单独添加。", "Save the basic app parameters first; no real payments are initiated. The app private key and Alipay public key will be added separately using encrypted settings during integration.", "まずアプリの基本パラメータを保存します。現時点では実際の決済は行いません。アプリ秘密鍵とAlipay公開鍵は正式接続時に暗号化設定として別途追加します。", "먼저 앱 기본 매개변수를 저장하며 실제 결제는 시작하지 않습니다. 앱 개인 키와 Alipay 공개 키는 정식 연동 시 암호화 설정으로 별도 추가됩니다.", "Enregistrez d’abord les paramètres de base ; aucun paiement réel n’est lancé. Les clés privée et publique Alipay seront ajoutées séparément via une configuration chiffrée lors de l’intégration.", "Speichern Sie zunächst die grundlegenden App-Parameter; es werden keine echten Zahlungen ausgelöst. Der private App-Schlüssel und der öffentliche Alipay-Schlüssel werden bei der Integration separat verschlüsselt hinzugefügt.")}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm md:col-span-2">{tr("支付宝 AppID", "Alipay AppID", "Alipay AppID", "Alipay AppID", "AppID Alipay", "Alipay-AppID")}<input value={alipayOfficialAppId} onChange={e=>setAlipayOfficialAppId(e.target.value)} placeholder="暂未申请可留空" className={field}/></label>
              <label className="text-sm md:col-span-2">{tr("支付宝应用私钥", "Alipay application private key", "Alipayアプリ秘密鍵", "Alipay 앱 개인 키", "Clé privée de l’application Alipay", "Alipay-Anwendungsschlüssel")}<textarea rows={4} value={alipayOfficialPrivateKey} onChange={e=>setAlipayOfficialPrivateKey(e.target.value)} placeholder={alipayOfficialPrivateKeyConfigured?"已保存加密私钥；留空表示不修改":"暂未配置，可留空"} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{alipayOfficialPrivateKeyConfigured?"已加密保存，不会回显。":"尚未配置私钥。"}</span></label>
              <label className="text-sm md:col-span-2">{tr("支付宝公钥", "Alipay public key", "Alipay公開鍵", "Alipay 공개 키", "Clé publique Alipay", "Alipay-Public-Key")}<textarea rows={4} value={alipayOfficialPublicKey} onChange={e=>setAlipayOfficialPublicKey(e.target.value)} placeholder={alipayOfficialPublicKeyConfigured?"已保存公钥；输入新值可替换":"暂未配置，可留空"} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{alipayOfficialPublicKeyConfigured?"公钥已配置。":"尚未配置公钥。"}</span></label>
              <label className="text-sm md:col-span-2">{tr("网关地址", "Gateway URL", "ゲートウェイURL", "게이트웨이 주소", "Adresse de la passerelle", "Gateway-Adresse")}<input value={alipayOfficialGateway} onChange={e=>setAlipayOfficialGateway(e.target.value)} className={field}/></label>
              <label className="text-sm">{tr("异步通知地址", "Asynchronous notification URL", "非同期通知URL", "비동기 알림 URL", "URL de notification asynchrone", "Asynchrone Benachrichtigungs-URL")}<input value={alipayOfficialNotifyUrl} onChange={e=>setAlipayOfficialNotifyUrl(e.target.value)} placeholder="后续接入时生成" className={field}/></label>
              <label className="text-sm">{tr("同步返回地址", "Synchronous return URL", "同期リターンURL", "동기 반환 URL", "URL de retour synchrone", "Synchrone Rückgabe-URL")}<input value={alipayOfficialReturnUrl} onChange={e=>setAlipayOfficialReturnUrl(e.target.value)} placeholder="后续接入时生成" className={field}/></label>
              <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={alipayOfficialEnabled} onChange={e=>setAlipayOfficialEnabled(e.target.checked)}/>{tr("标记为计划启用（当前不会开放支付入口）", "Mark as planned for activation (payment entry remains unavailable)", "有効化予定としてマーク（現在、決済入口は公開されません）", "활성화 예정으로 표시(현재 결제 진입점은 열리지 않음)", "Marquer comme prévu pour activation (l’accès au paiement reste indisponible)", "Als zur Aktivierung vorgesehen markieren (Zahlungseinstieg bleibt geschlossen)")}</label>
            </div>
            <p className="mt-3 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">{tr("注意：当前没有接入签名生成、支付下单、异步验签或退款接口。即使勾选此项，也不会产生真实收款。", "Note: signature generation, payment orders, asynchronous signature verification and refunds are not integrated. Enabling this option will not collect real payments.", "注意：署名生成、決済注文、非同期署名検証、返金APIは未接続です。この項目を有効にしても実際の決済は発生しません。", "주의: 서명 생성, 결제 주문, 비동기 서명 검증 또는 환불 API가 연동되지 않았습니다. 이 옵션을 켜도 실제 결제는 발생하지 않습니다.", "Remarque : la génération de signature, les commandes de paiement, la vérification asynchrone et les remboursements ne sont pas intégrés. Cette option ne déclenche aucun paiement réel.", "Hinweis: Signaturerstellung, Zahlungsaufträge, asynchrone Signaturprüfung und Rückerstattungen sind nicht integriert. Diese Option löst keine echten Zahlungen aus.")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={paymentBusy} onClick={savePaymentSettings} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{paymentBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存充值与支付设置","Save recharge and payment settings","チャージと決済設定を保存","충전 및 결제 설정 저장","Enregistrer les paramètres de recharge et de paiement","Auflade- und Zahlungseinstellungen speichern")}</button>{paymentMessage&&<p role="status" className="text-sm">{paymentMessage}</p>}</div>
          </div>
        </div>}
        {section === "api" && <div className="space-y-5">

          <div className={panel}>
            <h2 className="font-semibold">{tr("工作台 API 卡片显示设置", "Workspace API card display settings", "ワークスペースAPIカード表示設定", "작업 공간 API 카드 표시 설정", "Paramètres d’affichage des cartes API", "Anzeigeeinstellungen für API-Karten im Arbeitsbereich")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("分别设置每个 API 在工作台卡片中展示的名称和功能描述。保存后对工作台用户生效，无需重新部署。","Set the display name and description for each API card. Changes apply to the workspace immediately without redeployment.","各APIカードの表示名と説明を設定します。保存後、再デプロイせずにワークスペースへ反映されます。","각 API 카드의 표시 이름과 설명을 설정합니다. 저장 후 재배포 없이 작업 공간에 즉시 적용됩니다.","Définissez le nom et la description de chaque carte API. Les changements s’appliquent immédiatement sans redéploiement.","Legen Sie Anzeigename und Beschreibung jeder API-Karte fest. Änderungen gelten sofort ohne erneute Bereitstellung.")}</p>
            <form onSubmit={saveApiDisplaySettings} className="mt-5 grid gap-4 md:grid-cols-2">
              
              <div className="space-y-3 rounded-xl border p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">Bria RMBG 3.0</h3>
                  <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={briaApiEnabled} onChange={e=>setBriaApiEnabled(e.target.checked)} className="size-4"/>{tr("前台启用", "Enabled on frontend", "フロントで有効化", "프런트엔드에서 사용", "Activer sur le site", "Im Frontend aktivieren")}</label>
                </div>
                <label className="block text-sm">{tr("显示名称", "Display name", "表示名", "표시 이름", "Nom affiché", "Anzeigename")}<input required maxLength={80} value={briaDisplayName} onChange={e=>setBriaDisplayName(e.target.value)} className={field}/></label>
                <label className="block text-sm">{tr("功能描述", "Description", "説明", "기능 설명", "Description de la fonction", "Funktionsbeschreibung")}<textarea required maxLength={240} rows={3} value={briaDescription} onChange={e=>setBriaDescription(e.target.value)} className={field}/></label>
              </div>
              <div className="space-y-3 rounded-xl border p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">Nano Banana 3</h3>
                  <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={nanoApiEnabled} onChange={e=>setNanoApiEnabled(e.target.checked)} className="size-4"/>{tr("前台启用", "Enabled on frontend", "フロントで有効化", "프런트엔드에서 사용", "Activer sur le site", "Im Frontend aktivieren")}</label>
                </div>
                <label className="block text-sm">{tr("显示名称", "Display name", "表示名", "표시 이름", "Nom affiché", "Anzeigename")}<input required maxLength={80} value={nanoDisplayName} onChange={e=>setNanoDisplayName(e.target.value)} className={field}/></label>
                <label className="block text-sm">{tr("功能描述", "Description", "説明", "기능 설명", "Description de la fonction", "Funktionsbeschreibung")}<textarea required maxLength={240} rows={3} value={nanoDescription} onChange={e=>setNanoDescription(e.target.value)} className={field}/></label>
              </div>
              <button disabled={apiDisplayBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 md:col-span-2">{apiDisplayBusy?tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…"):tr("保存 API 显示设置","Save API display settings","API表示設定を保存","API 표시 설정 저장","Enregistrer l’affichage des API","API-Anzeigeeinstellungen speichern")}</button>
            </form>
            <div className="mt-6 border-t pt-5">
              <h3 className="font-medium">{tr("工作台文字设置", "Workspace text settings", "ワークスペースのテキスト設定", "작업 공간 텍스트 설정", "Textes de l’espace de travail", "Texteinstellungen des Arbeitsbereichs")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tr("编辑工作台首页主标题、副标题，以及抠图上传区域的提示文字。","Edit the workspace landing title and introduction. The content area stays blank and can be customized here at any time.","ワークスペースのトップページのタイトルと紹介文を編集します。コンテンツ領域は空白のままで、いつでもここで調整できます。","작업 공간 첫 화면의 제목과 소개 문구를 편집합니다. 콘텐츠 영역은 비워 두며 언제든 여기서 조정할 수 있습니다.","Modifiez le titre et l’introduction de l’accueil de l’espace de travail. La zone de contenu reste vide et peut être personnalisée ici à tout moment.","Bearbeiten Sie Titel und Einführung der Arbeitsbereich-Startseite. Der Inhaltsbereich bleibt leer und kann jederzeit hier angepasst werden.")}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <label className="block text-sm">{tr("工作台首页主标题", "Workspace homepage headline", "ワークスペースのメイン見出し", "작업 공간 메인 제목", "Titre principal de l’espace de travail", "Hauptüberschrift des Arbeitsbereichs")}<textarea required maxLength={240} rows={2} value={workspaceHomeTitle} onChange={e=>setWorkspaceHomeTitle(e.target.value)} className={field}/></label>
                <label className="block text-sm">{tr("工作台首页副标题", "Workspace homepage subtitle", "ワークスペースのサブ見出し", "작업 공간 부제목", "Sous-titre de l’espace de travail", "Unterüberschrift des Arbeitsbereichs")}<textarea required maxLength={240} rows={2} value={workspaceIntroText} onChange={e=>setWorkspaceIntroText(e.target.value)} className={field}/></label>
                <label className="block text-sm md:col-span-2">{tr("抠图上传区域提示", "Cutout upload area hint", "切り抜きアップロード領域のヒント", "배경 제거 업로드 영역 안내", "Indication de la zone d’importation", "Hinweis zum Freistellungs-Uploadbereich")}<textarea required maxLength={240} rows={2} value={workspaceUploadHint} onChange={e=>setWorkspaceUploadHint(e.target.value)} className={field}/></label>
              </div>
            </div>
            {apiDisplayMessage&&<p role="status" className="mt-3 text-sm">{apiDisplayMessage}</p>}
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-semibold">Bria RMBG 3.0 API 配置</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tr("在这里添加或更换 Bria API Key。保存后立即用于网站的 AI 抠图服务，无需修改代码或重新部署。", "Add or replace the Bria API key here. Once saved, it is used immediately by the site's AI background-removal service without code changes or redeployment.", "ここでBria API Keyを追加または変更します。保存後すぐにサイトのAI背景除去サービスで使用され、コード変更や再デプロイは不要です。", "여기에서 Bria API Key를 추가하거나 변경합니다. 저장 후 사이트의 AI 배경 제거 서비스에 즉시 적용되며 코드 수정이나 재배포가 필요하지 않습니다.", "Ajoutez ou remplacez ici la clé API Bria. Après l’enregistrement, elle est immédiatement utilisée sans modification du code ni redéploiement.", "Fügen Sie hier den Bria-API-Schlüssel hinzu oder ersetzen Sie ihn. Nach dem Speichern wird er sofort verwendet, ohne Codeänderungen oder erneute Bereitstellung.")}</p></div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${briaConfigured ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{briaConfigured ? tr("已配置","Configured","設定済み","구성됨","Configuré","Konfiguriert") : tr("尚未配置","Not configured","未設定","구성되지 않음","Non configuré","Nicht konfiguriert")}</span>
            </div>
            <div className="mt-5 rounded-xl border bg-muted/30 p-4 text-sm">
              <p className="font-medium">{tr("当前密钥来源","Current key source","現在のキーの保存先","현재 키 출처","Source actuelle de la clé","Aktuelle Schlüsselquelle")}</p>
              <p className="mt-1 text-muted-foreground">{briaSource === "admin" ? tr("后台安全存储（已加密）","Secure admin storage (encrypted)","管理画面の安全なストレージ（暗号化済み）","관리자 보안 저장소(암호화됨)","Stockage sécurisé (chiffré)","Sichere Admin-Speicherung (verschlüsselt)") : briaSource === "environment" ? tr("服务器环境变量 BRIA_API_KEY","Server environment variable BRIA_API_KEY","サーバー環境変数 BRIA_API_KEY","서버 환경 변수 BRIA_API_KEY","Variable d’environnement BRIA_API_KEY","Server-Umgebungsvariable BRIA_API_KEY") : tr("未检测到可用的 API Key","No API key detected","利用可能なAPIキーが見つかりません","사용 가능한 API 키가 없습니다","Aucune clé API détectée","Kein API-Schlüssel gefunden")}</p>
              <p className="mt-2 text-xs text-muted-foreground">{tr("出于安全考虑，系统不会显示已保存的完整密钥。新密钥使用服务器加密密钥加密后存储。", "For security, saved keys are never shown in full. New keys are encrypted with the server encryption key before storage.", "セキュリティ上、保存済みキー全体は表示されません。新しいキーはサーバーの暗号化キーで暗号化して保存されます。", "보안을 위해 저장된 전체 키는 표시되지 않습니다. 새 키는 서버 암호화 키로 암호화되어 저장됩니다.", "Pour des raisons de sécurité, les clés enregistrées ne sont jamais affichées intégralement. Les nouvelles clés sont chiffrées avant stockage.", "Aus Sicherheitsgründen werden gespeicherte Schlüssel nie vollständig angezeigt. Neue Schlüssel werden vor dem Speichern serverseitig verschlüsselt.")}</p>
            </div>
            <form onSubmit={saveBriaKey} className="mt-5 grid max-w-2xl gap-3">
              <label className="text-sm font-medium">Bria API Key
                <input type="password" autoComplete="new-password" value={briaKey} onChange={e=>setBriaKey(e.target.value)} placeholder={briaConfigured ? tr("已配置。如需更换，请输入新的 API Key","Configured. Enter a new API key to replace it.","設定済み。変更する場合は新しいAPIキーを入力してください。","구성됨. 변경하려면 새 API 키를 입력하세요.","Configurée. Saisissez une nouvelle clé pour la remplacer.","Konfiguriert. Geben Sie zum Ersetzen einen neuen API-Schlüssel ein.") : tr("请粘贴 Bria API Key","Paste Bria API key","Bria APIキーを貼り付け","Bria API 키 붙여넣기","Collez la clé API Bria","Bria-API-Schlüssel einfügen")} maxLength={500} className={field}/>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={briaBusy || !briaKey.trim()} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{briaBusy ? tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…") : tr("保存 / 更新 API Key","Save / update API key","APIキーを保存 / 更新","API 키 저장 / 업데이트","Enregistrer / mettre à jour la clé API","API-Schlüssel speichern / aktualisieren")}</button>
                {briaConfigured && <button type="button" disabled={briaBusy} onClick={clearBriaKey} className="rounded-lg border px-5 py-2.5 text-sm hover:bg-muted disabled:opacity-50">{tr("清除后台密钥","Clear stored key","保存済みキーを削除","저장된 키 삭제","Effacer la clé enregistrée","Gespeicherten Schlüssel löschen")}</button>}
              </div>
            </form>
            {briaMessage && <p role="status" className="mt-4 text-sm">{briaMessage}</p>}
          </div>
          <div className={panel}>
            <h2 className="font-semibold">{tr("Nano Banana 3 服务商切换","Nano Banana 3 provider","Nano Banana 3 プロバイダー","Nano Banana 3 공급자","Fournisseur Nano Banana 3","Nano-Banana-3-Anbieter")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("保留 GrsAI 原接口，新增 BananaAPI。切换只影响新提交的任务，历史任务仍按原服务商查询。", "The original GrsAI integration is retained and BananaAPI is added. Switching affects new tasks only; existing tasks continue to be queried through their original provider.", "GrsAIの既存連携を維持し、BananaAPIを追加します。切り替えは新しいタスクにのみ適用され、既存タスクは元のプロバイダーで照会されます。", "기존 GrsAI 연동을 유지하면서 BananaAPI를 추가합니다. 전환은 새 작업에만 적용되며 기존 작업은 원래 제공업체를 통해 조회됩니다.", "L’intégration GrsAI est conservée et BananaAPI est ajouté. Le changement ne concerne que les nouvelles tâches ; les anciennes restent liées à leur fournisseur d’origine.", "Die bestehende GrsAI-Integration bleibt erhalten und BananaAPI kommt hinzu. Der Wechsel betrifft nur neue Aufgaben; bestehende Aufgaben werden weiterhin beim ursprünglichen Anbieter abgefragt.")}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button type="button" disabled={bananaApiBusy} onClick={() => saveNanoProvider("grsai")} className={`rounded-xl border p-4 text-left transition ${nanoProvider === "grsai" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/40"}`}>
                <span className="block font-semibold">GrsAI</span><span className="mt-1 block text-xs text-muted-foreground">{tr("现有接口，保持原配置与任务查询方式","Existing integration; keeps current settings and task polling.","既存の連携。現在の設定とタスク照会方式を維持します。","기존 연동으로 현재 설정과 작업 조회 방식을 유지합니다.","Intégration existante ; conserve la configuration et le suivi des tâches.","Bestehende Integration; behält aktuelle Einstellungen und Aufgabenabfrage bei.")}</span><span className="mt-2 inline-block text-xs font-medium">{nanoProvider === "grsai" ? tr("当前启用","Active","有効","사용 중","Actif","Aktiv") : tr("点击切换","Click to switch","クリックして切り替え","클릭하여 전환","Cliquer pour changer","Zum Wechseln klicken")}</span>
              </button>
              <button type="button" disabled={bananaApiBusy || !bananaApiConfigured} onClick={() => saveNanoProvider("bananaapi")} className={`rounded-xl border p-4 text-left transition ${nanoProvider === "bananaapi" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/40"} ${!bananaApiConfigured ? "opacity-60" : ""}`}>
                <span className="block font-semibold">BananaAPI</span><span className="mt-1 block text-xs text-muted-foreground">{tr("支持原生蒙版、图层拆分和透明 PNG","Supports native masks, layer separation, and transparent PNG.","ネイティブマスク、レイヤー分離、透過PNGに対応します。","기본 마스크, 레이어 분리 및 투명 PNG를 지원합니다.","Prend en charge les masques natifs, la séparation des calques et les PNG transparents.","Unterstützt native Masken, Ebenentrennung und transparente PNGs.")}</span><span className="mt-2 inline-block text-xs font-medium">{nanoProvider === "bananaapi" ? tr("当前启用","Active","有効","사용 중","Actif","Aktiv") : bananaApiConfigured ? tr("点击切换","Click to switch","クリックして切り替え","클릭하여 전환","Cliquer pour changer","Zum Wechseln klicken") : tr("请先配置 API Key","Configure an API key first","先にAPIキーを設定してください","먼저 API 키를 구성하세요","Configurez d’abord une clé API","Konfigurieren Sie zuerst einen API-Schlüssel")}</span>
              </button>
            </div>
            <form onSubmit={saveBananaApiKey} className="mt-5 grid max-w-2xl gap-3 border-t pt-5">
              <label className="text-sm font-medium">BananaAPI Key
                <input type="password" autoComplete="new-password" value={bananaApiKey} onChange={e=>setBananaApiKey(e.target.value)} placeholder={bananaApiConfigured ? tr("已配置。如需更换，请输入新的 Key","Configured. Enter a new key to replace it.","設定済み。変更する場合は新しいキーを入力してください。","구성됨. 변경하려면 새 키를 입력하세요.","Configuré. Saisissez une nouvelle clé pour la remplacer.","Konfiguriert. Geben Sie zum Ersetzen einen neuen Schlüssel ein.") : tr("请粘贴 BananaAPI Bearer Key","Paste BananaAPI bearer key","BananaAPI Bearer Keyを貼り付け","BananaAPI Bearer Key 붙여넣기","Collez la clé Bearer BananaAPI","BananaAPI-Bearer-Key einfügen")} maxLength={500} className={field}/>
              </label>
              <div className="flex items-center gap-3"><button type="submit" disabled={bananaApiBusy || !bananaApiKey.trim()} className="rounded-xl bg-gradient-to-r from-[#38A6F5] to-[#1976D2] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-500/15 transition hover:-translate-y-0.5 disabled:opacity-50">{bananaApiBusy ? tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…") : tr("保存 / 更新 BananaAPI Key","Save / update BananaAPI key","BananaAPIキーを保存 / 更新","BananaAPI 키 저장 / 업데이트","Enregistrer / mettre à jour la clé BananaAPI","BananaAPI-Schlüssel speichern / aktualisieren")}</button><span className={`text-xs ${bananaApiConfigured ? "text-emerald-600" : "text-amber-600"}`}>{bananaApiConfigured ? tr("已配置","Configured","設定済み","구성됨","Configuré","Konfiguriert") : tr("尚未配置","Not configured","未設定","구성되지 않음","Non configuré","Nicht konfiguriert")}</span></div>
            </form>
            {bananaApiMessage && <p role="status" className="mt-3 text-sm">{bananaApiMessage}</p>}
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-semibold">GrsAI · Nano Banana 3 API 配置</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tr("使用 GrsAI 的 nano-banana-3 模型。API Key 将加密保存，不会在页面回显。", "Uses GrsAI's nano-banana-3 model. The API key is encrypted at rest and never displayed again.", "GrsAIのnano-banana-3モデルを使用します。API Keyは暗号化して保存され、画面には再表示されません。", "GrsAI의 nano-banana-3 모델을 사용합니다. API Key는 암호화되어 저장되며 화면에 다시 표시되지 않습니다.", "Utilise le modèle nano-banana-3 de GrsAI. La clé API est chiffrée au stockage et ne sera jamais réaffichée.", "Verwendet das nano-banana-3-Modell von GrsAI. Der API-Schlüssel wird verschlüsselt gespeichert und nicht erneut angezeigt.")}</p></div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${grsaiConfigured ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{grsaiConfigured ? tr("已配置","Configured","設定済み","구성됨","Configuré","Konfiguriert") : tr("尚未配置","Not configured","未設定","구성되지 않음","Non configuré","Nicht konfiguriert")}</span>
            </div>
            <div className="mt-5 rounded-xl border bg-muted/30 p-4 text-sm">
              <p className="font-medium">{tr("当前密钥来源","Current key source","現在のキーの保存先","현재 키 출처","Source actuelle de la clé","Aktuelle Schlüsselquelle")}</p>
              <p className="mt-1 text-muted-foreground">{grsaiSource === "admin" ? tr("后台安全存储（已加密）","Secure admin storage (encrypted)","管理画面の安全なストレージ（暗号化済み）","관리자 보안 저장소(암호화됨)","Stockage sécurisé (chiffré)","Sichere Admin-Speicherung (verschlüsselt)") : grsaiSource === "environment" ? tr("服务器环境变量 GRSAI_API_KEY","Server environment variable GRSAI_API_KEY","サーバー環境変数 GRSAI_API_KEY","서버 환경 변수 GRSAI_API_KEY","Variable d’environnement GRSAI_API_KEY","Server-Umgebungsvariable GRSAI_API_KEY") : tr("未检测到可用的 API Key","No API key detected","利用可能なAPIキーが見つかりません","사용 가능한 API 키가 없습니다","Aucune clé API détectée","Kein API-Schlüssel gefunden")}</p>
              <p className="mt-2 text-xs text-muted-foreground">{tr("支持全球节点 https://grsaiapi.com；当前服务端通过 Bearer Token 鉴权。", "Global endpoint supported: https://grsaiapi.com. The server currently authenticates with a Bearer token.", "グローバルエンドポイント https://grsaiapi.com に対応。サーバーはBearer Tokenで認証します。", "글로벌 엔드포인트 https://grsaiapi.com을 지원하며 서버는 Bearer Token으로 인증합니다.", "Point d’accès mondial pris en charge : https://grsaiapi.com. Le serveur utilise actuellement un jeton Bearer.", "Globaler Endpunkt unterstützt: https://grsaiapi.com. Der Server authentifiziert sich derzeit per Bearer-Token.")}</p>
            </div>
            <form onSubmit={saveGrsaiKey} className="mt-5 grid max-w-2xl gap-3">
              <label className="text-sm font-medium">GrsAI API Key
                <input type="password" autoComplete="new-password" value={grsaiKey} onChange={e=>setGrsaiKey(e.target.value)} placeholder={grsaiConfigured ? tr("已配置。如需更换，请输入新的 API Key","Configured. Enter a new API key to replace it.","設定済み。変更する場合は新しいAPIキーを入力してください。","구성됨. 변경하려면 새 API 키를 입력하세요.","Configurée. Saisissez une nouvelle clé pour la remplacer.","Konfiguriert. Geben Sie zum Ersetzen einen neuen API-Schlüssel ein.") : tr("请粘贴 GrsAI API Key","Paste GrsAI API key","GrsAI APIキーを貼り付け","GrsAI API 키 붙여넣기","Collez la clé API GrsAI","GrsAI-API-Schlüssel einfügen")} maxLength={500} className={field}/>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={grsaiBusy || !grsaiKey.trim()} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{grsaiBusy ? tr("保存中…","Saving…","保存中…","저장 중…","Enregistrement…","Speichern…") : tr("保存 / 更新 API Key","Save / update API key","APIキーを保存 / 更新","API 키 저장 / 업데이트","Enregistrer / mettre à jour la clé API","API-Schlüssel speichern / aktualisieren")}</button>
                {grsaiConfigured && <button type="button" disabled={grsaiBusy} onClick={clearGrsaiKey} className="rounded-lg border px-5 py-2.5 text-sm hover:bg-muted disabled:opacity-50">{tr("清除后台密钥","Clear stored key","保存済みキーを削除","저장된 키 삭제","Effacer la clé enregistrée","Gespeicherten Schlüssel löschen")}</button>}
              </div>
            </form>
            {grsaiMessage && <p role="status" className="mt-4 text-sm">{grsaiMessage}</p>}
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">AI 电商创作模型配置</h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">复用上方已加密保存的 GrsAI API Key。分别控制 GPT Image 2.6 与 Nano Banana 3 是否开放，并独立设置每次生成的 Nobe 积分消耗。生成数量大于 1 时按实际提交次数累计扣分，失败任务自动退款。</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${grsaiConfigured ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{grsaiConfigured ? "GrsAI 已配置" : "请先配置 GrsAI Key"}</span>
            </div>
            <form onSubmit={saveEcommerceSettings} className="mt-5 grid max-w-2xl gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border p-4">
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={ecommerceNanoEnabled} onChange={e=>setEcommerceNanoEnabled(e.target.checked)} className="size-4"/>启用 Nano Banana 3</label>
                  <label className="mt-3 block text-sm">每次生成消耗积分
                    <input type="number" min="0" max="10000" step="1" required value={ecommerceNanoPointsCost} onChange={e=>setEcommerceNanoPointsCost(e.target.value)} className={field}/>
                  </label>
                </div>
                <div className="rounded-xl border p-4">
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={ecommerceGptEnabled} onChange={e=>setEcommerceGptEnabled(e.target.checked)} className="size-4"/>启用 GPT Image 2.6</label>
                  <label className="mt-3 block text-sm">每次生成消耗积分
                    <input type="number" min="0" max="10000" step="1" required value={ecommerceGptPointsCost} onChange={e=>setEcommerceGptPointsCost(e.target.value)} className={field}/>
                  </label>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">每个输出数量会独立提交一次 GrsAI 生成任务；单个任务失败会自动退还该任务积分。积分是 Nobe 自定义积分，不等于 GrsAI 账户额度。启用前请确保上方 GrsAI API Key 有效。</p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={ecommerceBusy || ((ecommerceGptEnabled || ecommerceNanoEnabled) && !grsaiConfigured)} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{ecommerceBusy ? "保存中…" : "保存电商创作设置"}</button>
                {ecommerceMessage && <p role="status" className="text-sm">{ecommerceMessage}</p>}
              </div>
            </form>
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">Nano Banana 3 + GPT Image 2.6 智能精修</h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">先由 GrsAI Nano Banana 3 完成透明背景抠图，再调用 GrsAI gpt-image-2.6-sunburst 自动清理主体周围的孤立像素、背景碎片和杂边。复用上方 GrsAI API Key，无需额外配置密钥；需要将 Nano Banana 3 服务商切换为 GrsAI。仅应用于普通抠图，不影响图层拆分。</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${hybridCleanupGrsaiConfigured ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{hybridCleanupGrsaiConfigured ? "GrsAI 已配置" : "请先配置 GrsAI Key"}</span>
            </div>
            <form onSubmit={saveHybridCleanupSettings} className="mt-5 grid max-w-2xl gap-4">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hybridCleanupEnabled} onChange={e=>setHybridCleanupEnabled(e.target.checked)} className="size-4"/>自动启用二次智能精修</label>
              <label className="block text-sm">每张图片额外消耗积分
                <input type="number" min="0" max="10000" step="1" required value={hybridCleanupPointsCost} onChange={e=>setHybridCleanupPointsCost(e.target.value)} className={field}/>
              </label>
              <p className="text-xs text-muted-foreground">精修失败时自动保留 Nano Banana 3 的原始抠图结果，并退还本次精修积分；不会影响基础抠图结果。积分为 Nobe 自定义积分，不等于 GrsAI 账户的计费额度。</p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={hybridCleanupBusy || (hybridCleanupEnabled && (!hybridCleanupGrsaiConfigured || nanoProvider !== "grsai"))} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{hybridCleanupBusy ? "保存中…" : "保存智能精修设置"}</button>
                {hybridCleanupMessage && <p role="status" className="text-sm">{hybridCleanupMessage}</p>}
              </div>
            </form>
          </div>
          <div className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">图生视频 API 配置</h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">配置视频生成 API Key、前台功能开关和每秒积分消耗。密钥会在服务器端加密保存，不会返回给浏览器。</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${videoApiConfigured ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{videoApiConfigured ? "已配置" : "尚未配置"}</span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{videoApiSource === "admin" ? "当前密钥来源：后台加密存储" : videoApiSource === "environment" ? "当前密钥来源：服务器环境变量 MINIMAX_H3_API_KEY" : "尚未检测到可用的 API Key"}</p>
            <form onSubmit={saveVideoSettings} className="mt-5 grid max-w-2xl gap-4">
              <label className="block text-sm font-medium">API Key
                <input type="password" autoComplete="new-password" value={videoApiKey} onChange={e=>setVideoApiKey(e.target.value)} placeholder={videoApiConfigured ? "已配置。如需更换，请输入新的 API Key" : "请输入图生视频 API Key"} maxLength={500} className={field}/>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={videoApiEnabled} onChange={e=>setVideoApiEnabled(e.target.checked)} className="size-4"/>前台启用图生视频</label>
                <label className="block text-sm">每秒消耗积分
                  <input type="number" min="0" max="10000" step="1" required value={videoPointsPerSecond} onChange={e=>setVideoPointsPerSecond(e.target.value)} className={field}/>
                </label>
              </div>
              <p className="text-xs text-muted-foreground">预计消耗积分 = 视频时长（秒） × 每秒积分。1080p 最长 10 秒，其他分辨率最长 15 秒。</p>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={videoApiBusy} className="rounded-lg bg-[#111] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{videoApiBusy ? "保存中…" : "保存图生视频设置"}</button>
                {videoApiConfigured && <button type="button" disabled={videoApiBusy} onClick={clearVideoApiKey} className="rounded-lg border px-5 py-2.5 text-sm hover:bg-muted disabled:opacity-50">清除后台密钥</button>}
              </div>
            </form>
            {videoApiMessage && <p role="status" className="mt-4 text-sm">{videoApiMessage}</p>}
          </div>
          <div className={panel}>
            <h3 className="font-semibold">{tr("配置说明","Configuration guide","設定ガイド","구성 안내","Guide de configuration","Konfigurationshinweise")}</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
              <li>{tr("分别在 Bria Console 和 GrsAI 控制台创建或复制对应的 API Key。", "Create or copy the corresponding API keys in the Bria Console and GrsAI dashboard.", "Bria ConsoleとGrsAIコンソールで、それぞれのAPI Keyを作成またはコピーしてください。", "Bria Console과 GrsAI 대시보드에서 해당 API Key를 생성하거나 복사하세요.", "Créez ou copiez les clés API correspondantes dans les consoles Bria et GrsAI.", "Erstellen oder kopieren Sie die entsprechenden API-Schlüssel in der Bria Console und im GrsAI-Dashboard.")}</li>
              <li>{tr("将密钥粘贴到对应服务的输入框，点击「保存 / 更新 API Key」。", "Paste each key into the corresponding service field and click “Save / update API key”.", "各サービスの入力欄にキーを貼り付け、「API Keyを保存 / 更新」をクリックします。", "각 서비스 입력란에 키를 붙여넣고 “API Key 저장 / 업데이트”를 클릭하세요.", "Collez chaque clé dans le champ correspondant et cliquez sur « Enregistrer / mettre à jour la clé API ».", "Fügen Sie jeden Schlüssel in das entsprechende Feld ein und klicken Sie auf „API-Key speichern / aktualisieren“.")}</li>
              <li>{tr("保存成功后，工作台会按用户选择的引擎调用对应服务，两个 API 配置互不影响。", "After saving, the workspace calls the selected provider. The two API configurations are independent.", "保存後、ワークスペースはユーザーが選択したエンジンを呼び出します。2つのAPI設定は互いに独立しています。", "저장 후 작업 공간은 사용자가 선택한 엔진을 호출합니다. 두 API 설정은 서로 독립적입니다.", "Après l’enregistrement, l’espace de travail appelle le service choisi. Les deux configurations API sont indépendantes.", "Nach dem Speichern ruft der Arbeitsbereich den ausgewählten Anbieter auf. Beide API-Konfigurationen sind unabhängig.")}</li>
              <li>{tr("密钥会使用服务器密钥加密保存；清除后台密钥后，系统会尝试回退使用对应的服务器环境变量。", "Keys are encrypted with the server key. After clearing the saved key, the system attempts to use the corresponding server environment variable.", "キーはサーバーキーで暗号化保存されます。保存済みキーを削除すると、対応するサーバー環境変数へのフォールバックを試みます。", "키는 서버 키로 암호화되어 저장됩니다. 저장된 키를 지우면 시스템은 해당 서버 환경 변수 사용을 시도합니다.", "Les clés sont chiffrées avec la clé du serveur. Après suppression de la clé enregistrée, le système tente d’utiliser la variable d’environnement correspondante.", "Schlüssel werden mit dem Serverschlüssel verschlüsselt. Nach dem Löschen des gespeicherten Schlüssels versucht das System, die entsprechende Server-Umgebungsvariable zu verwenden.")}</li>
            </ol>
          </div>
        </div>}
        {section === "website" && <div className="space-y-5">
          <div className={panel}>
            <h2 className="font-semibold">{tr("网站 Logo", "Website logo", "サイトロゴ", "웹사이트 로고", "Logo du site", "Website-Logo")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("建议尺寸：1200 × 400 像素（横向 3:1，包含图形和品牌文字的完整 Logo）；支持 PNG、JPG、WEBP，文件最大 5MB。推荐使用透明背景 PNG。上传图片会完整替换网站原有图标和旁边的“Nobe”文字。","Recommended size: 1200 × 400 px (3:1 landscape, full logo with symbol and wordmark). PNG, JPG, and WEBP up to 5 MB are supported. Transparent PNG is recommended. The uploaded image replaces the existing site logo and wordmark.","推奨サイズ：1200 × 400 px（横長3:1、シンボルとブランド名を含むロゴ全体）。PNG、JPG、WEBP、最大5MBに対応。透明PNGを推奨します。アップロードした画像は既存のロゴ全体を置き換えます。","권장 크기: 1200 × 400px(가로 3:1, 심볼과 워드마크를 포함한 전체 로고). PNG, JPG, WEBP 형식, 최대 5MB를 지원합니다. 투명 PNG를 권장합니다. 업로드한 이미지가 기존 사이트 로고 전체를 대체합니다.","Taille recommandée : 1200 × 400 px (paysage 3:1, logo complet avec symbole et nom). PNG, JPG et WEBP jusqu’à 5 Mo sont acceptés. PNG transparent recommandé. L’image importée remplace le logo actuel du site.","Empfohlene Größe: 1200 × 400 px (Querformat 3:1, vollständiges Logo mit Symbol und Schriftzug). PNG, JPG und WEBP bis 5 MB werden unterstützt. Transparentes PNG empfohlen. Das hochgeladene Bild ersetzt das vorhandene Website-Logo.")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <div className="grid size-20 place-items-center rounded-xl border bg-muted/40 p-2">{settings.logoUrl ? <img src={settings.logoUrl} alt={tr("当前网站 Logo","Current website logo","現在のウェブサイトロゴ","현재 웹사이트 로고","Logo actuel du site","Aktuelles Website-Logo")} className="max-h-full max-w-full object-contain" /> : <img src="/nobe-logo-light.svg" alt={tr("默认 nobe. Logo","Default nobe. logo","デフォルトのnobe.ロゴ","기본 nobe. 로고","Logo nobe. par défaut","Standard-nobe.-Logo")} className="max-h-full max-w-full object-contain" />}</div>
              <label className="inline-flex cursor-pointer items-center rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#292929]">
                {logoUploading ? tr("上传中…","Uploading…","アップロード中…","업로드 중…","Téléversement…","Wird hochgeladen…") : tr("上传 / 更换 Logo","Upload / replace logo","ロゴをアップロード / 変更","로고 업로드 / 변경","Importer / remplacer le logo","Logo hochladen / ersetzen")}
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={logoUploading} onChange={uploadSiteLogo} className="sr-only" />
              </label>
              {settings.logoUrl && <button type="button" onClick={resetSiteLogo} disabled={logoUploading} className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50">{tr("恢复默认 Nobe Logo", "Restore default Nobe logo", "デフォルトのNobeロゴに戻す", "기본 Nobe 로고 복원", "Restaurer le logo Nobe par défaut", "Standard-Nobe-Logo wiederherstellen")}</button>}
              <span className="text-xs text-muted-foreground">{tr("上传后自动应用于首页和工作台顶部；可随时恢复默认品牌 Logo。", "After upload, the logo is applied to the homepage and workspace header. You can restore the default brand logo at any time.", "アップロード後、ホームとワークスペースのヘッダーに適用されます。いつでもデフォルトロゴに戻せます。", "업로드 후 홈페이지와 작업 공간 헤더에 적용됩니다. 언제든 기본 브랜드 로고로 복원할 수 있습니다.", "Après l’envoi, le logo est appliqué à l’accueil et à l’en-tête de l’espace de travail. Vous pouvez restaurer le logo par défaut à tout moment.", "Nach dem Hochladen wird das Logo auf der Startseite und im Arbeitsbereich-Kopfbereich verwendet. Das Standardlogo kann jederzeit wiederhergestellt werden.")}</span>
            </div>
            {logoMessage && <p role="status" className="mt-3 text-sm">{logoMessage}</p>}
          </div>
          <div className={panel}><div className="mb-5"><h2 className="font-semibold">{tr("网站基础信息与 SEO", "Website information and SEO", "サイト基本情報とSEO", "웹사이트 기본 정보 및 SEO", "Informations du site et SEO", "Website-Grundinformationen und SEO")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("修改后将用于网站标题、搜索摘要、关键词和页脚展示。", "These settings are used for the website title, search snippet, keywords and footer.", "変更内容はサイトタイトル、検索スニペット、キーワード、フッターに使用されます。", "변경 사항은 웹사이트 제목, 검색 요약, 키워드 및 푸터에 사용됩니다.", "Ces paramètres sont utilisés pour le titre du site, l’extrait de recherche, les mots-clés et le pied de page.", "Diese Einstellungen werden für Website-Titel, Suchvorschau, Keywords und Footer verwendet.")}</p></div><form onSubmit={saveSettings} className="grid max-w-3xl gap-5">
              <label className="text-sm font-medium">{tr("网站名称", "Website name", "サイト名", "웹사이트 이름", "Nom du site", "Website-Name")}<input required maxLength={80} value={settings.siteName} onChange={e=>setSettings({...settings,siteName:e.target.value})} className={field}/></label><label className="text-sm font-medium">{tr("网站描述词（Meta Description）", "Website description (Meta Description)", "サイト説明（Meta Description）", "웹사이트 설명(Meta Description)", "Description du site (Meta Description)", "Website-Beschreibung (Meta Description)")}<textarea required maxLength={320} rows={3} value={settings.description} onChange={e=>setSettings({...settings,description:e.target.value})} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{settings.description.length}/320</span></label><label className="text-sm font-medium">{tr("SEO 关键词（逗号分隔）", "SEO keywords (comma-separated)", "SEOキーワード（カンマ区切り）", "SEO 키워드(쉼표로 구분)", "Mots-clés SEO (séparés par des virgules)", "SEO-Keywords (durch Kommas getrennt)")}<textarea rows={3} maxLength={1000} value={settings.keywords} onChange={e=>setSettings({...settings,keywords:e.target.value})} className={field}/></label><div className="border-t pt-5"><h3 className="font-semibold">{tr("页脚内容", "Footer content", "フッター内容", "푸터 내용", "Contenu du pied de page", "Footer-Inhalt")}</h3><label className="mt-3 block text-sm font-medium">{tr("页脚文字", "Footer text", "フッターテキスト", "푸터 텍스트", "Texte du pied de page", "Footer-Text")}<textarea required maxLength={500} rows={3} value={settings.footerText} onChange={e=>setSettings({...settings,footerText:e.target.value})} className={field}/></label></div><div className="border-t pt-5"><h3 className="font-semibold">{tr("注册协议与隐私政策", "Terms of service and privacy policy", "利用規約とプライバシーポリシー", "이용 약관 및 개인정보 처리방침", "Conditions d’utilisation et politique de confidentialité", "Nutzungsbedingungen und Datenschutzrichtlinie")}</h3><p className="mt-1 text-sm text-muted-foreground">{tr("配置注册页面勾选项对应的政策页面地址，支持完整网址（https://…）或站内路径（/…）。留空时仅显示文字，不生成跳转链接。", "Set the policy page URLs used by the registration checkboxes. Full URLs (https://…) and internal paths (/…) are supported. Leave blank to show text without a link.", "登録画面のチェック項目に対応するポリシーURLを設定します。完全なURL（https://…）またはサイト内パス（/…）に対応します。空欄の場合はリンクなしでテキストのみ表示します。", "가입 페이지 체크 항목에 연결할 정책 페이지 URL을 설정합니다. 전체 URL(https://…) 또는 사이트 내부 경로(/…)를 지원합니다. 비워 두면 링크 없이 텍스트만 표시됩니다.", "Configurez les URL des politiques liées aux cases à cocher de l’inscription. Les URL complètes et chemins internes sont acceptés. Laissez vide pour afficher le texte sans lien.", "Legen Sie die Richtlinien-URLs für die Kontrollkästchen bei der Registrierung fest. Vollständige URLs und interne Pfade werden unterstützt. Leer lassen, um nur Text ohne Link anzuzeigen.")}</p><label className="mt-4 block text-sm font-medium">{tr("服务与条款页面地址", "Terms page URL", "利用規約ページURL", "약관 페이지 URL", "URL de la page des conditions", "URL der Nutzungsbedingungen")}<input type="text" maxLength={2048} value={settings.termsOfServiceUrl} onChange={e=>setSettings({...settings,termsOfServiceUrl:e.target.value})} placeholder="例如：https://www.nobe.cc/terms 或 /terms" className={field}/></label><label className="mt-4 block text-sm font-medium">{tr("隐私政策页面地址（可选）", "Privacy policy page URL (optional)", "プライバシーポリシーURL（任意）", "개인정보 처리방침 URL(선택)", "URL de la politique de confidentialité (facultatif)", "URL der Datenschutzrichtlinie (optional)")}<input type="text" maxLength={2048} value={settings.privacyPolicyUrl} onChange={e=>setSettings({...settings,privacyPolicyUrl:e.target.value})} placeholder="例如：https://www.nobe.cc/privacy 或 /privacy" className={field}/></label>
              <label className="mt-4 block text-sm font-medium">{tr("服务与条款正文", "Terms of service content", "利用規約本文", "서비스 약관 내용", "Contenu des conditions d’utilisation", "Inhalt der Nutzungsbedingungen")}<textarea rows={12} maxLength={50000} value={settings.termsOfServiceContent} onChange={e=>setSettings({...settings,termsOfServiceContent:e.target.value})} placeholder={tr("直接在此填写服务与条款正文，支持换行。保存后将在 /terms 页面展示。","Enter the full terms here. Line breaks are preserved and the content appears at /terms after saving.","利用規約の本文を入力してください。改行は保持され、保存後 /terms に表示されます。","서비스 약관 전문을 입력하세요. 줄바꿈이 유지되며 저장 후 /terms에 표시됩니다.","Saisissez ici le texte intégral des conditions. Les retours à la ligne seront conservés sur /terms.","Geben Sie hier die vollständigen Nutzungsbedingungen ein. Zeilenumbrüche bleiben erhalten; Anzeige unter /terms.")} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{settings.termsOfServiceContent.length}/50000</span></label>
              <label className="mt-4 block text-sm font-medium">{tr("隐私政策正文", "Privacy policy content", "プライバシーポリシー本文", "개인정보 처리방침 내용", "Contenu de la politique de confidentialité", "Inhalt der Datenschutzrichtlinie")}<textarea rows={12} maxLength={50000} value={settings.privacyPolicyContent} onChange={e=>setSettings({...settings,privacyPolicyContent:e.target.value})} placeholder={tr("直接在此填写隐私政策正文，支持换行。保存后将在 /privacy 页面展示。","Enter the full privacy policy here. Line breaks are preserved and the content appears at /privacy after saving.","プライバシーポリシーの本文を入力してください。改行は保持され、保存後 /privacy に表示されます。","개인정보 처리방침 전문을 입력하세요. 줄바꿈이 유지되며 저장 후 /privacy에 표시됩니다.","Saisissez ici le texte intégral de la politique de confidentialité. Les retours à la ligne seront conservés sur /privacy.","Geben Sie hier die vollständige Datenschutzerklärung ein. Zeilenumbrüche bleiben erhalten; Anzeige unter /privacy.")} className={field}/><span className="mt-1 block text-xs text-muted-foreground">{settings.privacyPolicyContent.length}/50000</span></label></div><button disabled={saving} className="w-fit rounded-lg bg-[#111111] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#292929] disabled:opacity-50">{saving?"保存中…":"保存网站设置"}</button>{message&&<p role="status" className="text-sm text-green-600">{message}</p>}</form></div>
        </div>}
      </section>
    </div>
  </main>;
}
