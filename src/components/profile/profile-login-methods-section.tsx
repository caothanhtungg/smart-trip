"use client";

import * as React from "react";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/toast";

type LoginState = { hasPassword: boolean; isGoogleLinked: boolean };

class ApiRequestError extends Error {
  constructor(message: string, public readonly retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiRequestError";
  }
}

function formatRemainingTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

async function request(path: string, body?: object) {
  const response = await fetch(path, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    const retryAfter = Number(response.headers.get("Retry-After"));
    throw new ApiRequestError(
      json?.error?.message || "Thao tác không thành công.",
      Number.isFinite(retryAfter) && retryAfter > 0 ? Math.ceil(retryAfter) : undefined
    );
  }

  return json;
}

export function ProfileLoginMethodsSection() {
  const { toast } = useToast();
  const [state, setState] = React.useState<LoginState | null>(null);
  const [otp, setOtp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [verified, setVerified] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [sendOtpCooldownSeconds, setSendOtpCooldownSeconds] = React.useState(0);

  React.useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((json) => setState(json.data))
      .catch(() => undefined);
  }, []);

  React.useEffect(() => {
    if (sendOtpCooldownSeconds <= 0) return;
    const interval = window.setInterval(() => {
      setSendOtpCooldownSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1_000);
    return () => window.clearInterval(interval);
  }, [sendOtpCooldownSeconds]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      if (error instanceof ApiRequestError && error.retryAfterSeconds) {
        setSendOtpCooldownSeconds(error.retryAfterSeconds);
      }
      toast(error instanceof Error ? error.message : "Thao tác không thành công.", "error");
    } finally {
      setBusy(false);
    }
  };

  const linkGoogle = () => run(async () => {
    const result = await request("/api/auth/link-social", { provider: "google", callbackURL: "/profile", disableRedirect: true });
    if (!result.url) throw new Error("Không thể khởi tạo liên kết Google.");
    window.location.assign(result.url);
  });
  const sendOtp = () => run(async () => {
    await request("/api/me/login-methods/send-otp");
    toast("Đã gửi mã OTP đến email tài khoản.", "success");
  });
  const verifyOtp = () => run(async () => { await request("/api/me/login-methods/verify-otp", { otp }); setVerified(true); toast("OTP đã được xác thực.", "success"); });
  const setNewPassword = () => run(async () => {
    const wasPasswordAlreadySet = state?.hasPassword ?? false;
    await request("/api/me/login-methods/set-password", { password });
    setState((current) => current ? { ...current, hasPassword: true } : current);
    setPassword("");
    setOtp("");
    setVerified(false);
    toast(wasPasswordAlreadySet ? "Đã đổi mật khẩu đăng nhập." : "Đã thiết lập mật khẩu đăng nhập.", "success");
  });

  return <section id="bao-mat-dang-nhap" className="rounded-[20px] border border-divider-border bg-surface-card p-5 sm:p-6 shadow-xs">
    <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-6 w-6 text-cerulean" /><div><h2 className="text-lg font-bold text-yale-blue">Bảo mật & phương thức đăng nhập</h2><p className="mt-1 text-sm text-text-muted">Thêm phương thức đăng nhập mà không thay đổi tài khoản hiện tại.</p></div></div>
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-divider-border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><Mail className="h-5 w-5 text-text-muted" /><div><p className="font-semibold text-yale-blue">Google</p><p className="text-sm text-text-muted">{state?.isGoogleLinked ? "Đã liên kết" : "Chưa liên kết"}</p></div></div>{!state?.isGoogleLinked && <button disabled={busy} onClick={linkGoogle} className="rounded-lg bg-cerulean hover:bg-baltic-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors">Liên kết Google</button>}</div>
      <div className="rounded-xl border border-divider-border p-4"><div className="flex gap-3"><KeyRound className="h-5 w-5 text-text-muted" /><div><p className="font-semibold text-yale-blue">Email và mật khẩu</p><p className="text-sm text-text-muted">{state?.hasPassword ? "Mật khẩu đã được thiết lập. Xác thực OTP qua email để đổi mật khẩu." : "Xác thực email bằng OTP trước khi thiết lập mật khẩu."}</p></div></div>
      <div className="mt-4 space-y-3"><button disabled={busy || sendOtpCooldownSeconds > 0} onClick={sendOtp} className="text-sm font-semibold text-cerulean disabled:opacity-50 cursor-pointer">{sendOtpCooldownSeconds > 0 ? `Gửi lại sau ${formatRemainingTime(sendOtpCooldownSeconds)}` : "Gửi mã OTP"}</button><div className="flex gap-2"><input value={otp} onChange={(e) => setOtp(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Mã OTP gồm 6 chữ số" aria-label="Mã OTP gồm 6 chữ số" className="h-10 flex-1 rounded-lg border border-divider-border dark:border-[#2E3C54] bg-surface-card dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean/20" /><button disabled={busy || otp.length !== 6} onClick={verifyOtp} className="rounded-lg border border-cerulean px-3 text-sm font-semibold text-cerulean hover:bg-cerulean/10 disabled:opacity-50 cursor-pointer transition-colors">Xác thực</button></div>{verified && <div className="flex gap-2"><input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Mật khẩu mới (8–128 ký tự)" aria-label="Mật khẩu mới" className="h-10 flex-1 rounded-lg border border-divider-border dark:border-[#2E3C54] bg-surface-card dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean/20" /><button disabled={busy || password.length < 8} onClick={setNewPassword} className="rounded-lg bg-cerulean hover:bg-baltic-blue px-3 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors">{state?.hasPassword ? "Đổi mật khẩu" : "Thiết lập mật khẩu"}</button></div>}</div></div>
    </div>
  </section>;
}