"use client";

import React, { useState, useEffect } from "react";
import { X, Mail, Lock, User, KeyRound, Eye, EyeOff } from "lucide-react";

type Mode = "login" | "signup" | "forgot";
type SignupStep = "details" | "otp";
type ForgotStep = "email" | "otp" | "password";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: Mode;
  onSuccess?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = "login",
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<Mode>(initialMode);

  // Signup states
  const [signupStep, setSignupStep] = useState<SignupStep>("details");
  const [name, setName] = useState("");
  const [signupOtp, setSignupOtp] = useState("");

  // Shared & Login states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot & Reset OTP states
  const [forgotStep, setForgotStep] = useState<ForgotStep>("email");
  const [resetOtp, setResetOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI states
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetAllFlows = () => {
    setSignupStep("details");
    setSignupOtp("");
    setForgotStep("email");
    setResetOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setPassword("");
    setShowPassword(false);
    setMessage(null);
    setError(null);
  };

  useEffect(() => {
    setMode(initialMode);
    resetAllFlows();
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const clearFeedback = () => {
    setMessage(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      // ১. সাইনআপ ফ্লো (Step 1: Send OTP -> Step 2: Verify OTP & Create Account)
      if (mode === "signup") {
        if (signupStep === "details") {
          const res = await fetch("/api/auth/send-code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              email: cleanEmail,
              password,
              purpose: "signup",
            }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data?.success === false) {
            throw new Error(
              data?.error || data?.message || "ভেরিফিকেশন কোড পাঠানো যায়নি।"
            );
          }

          setSignupStep("otp");
          setMessage(
            data?.message ||
              `${cleanEmail} ঠিকানায় ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।`
          );
        } else {
          const res = await fetch("/api/auth/verify-code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              email: cleanEmail,
              password,
              code: signupOtp.trim(),
              otp: signupOtp.trim(),
              purpose: "signup",
            }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data?.success === false) {
            throw new Error(
              data?.error || data?.message || "কোড ভেরিফিকেশন ব্যর্থ হয়েছে।"
            );
          }

          setName("");
          setPassword("");
          setSignupOtp("");
          setSignupStep("details");
          setMessage(
            data?.message || "ইমেইল ভেরিফাইড এবং অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।"
          );
          onSuccess?.();
          onClose();
        }
      }

      // ২. ফরগট ও রিসেট পাসওয়ার্ড ফ্লো (Email -> verify-otp -> reset-password)
      else if (mode === "forgot") {
        if (forgotStep === "email") {
          const res = await fetch("/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data?.success === false) {
            throw new Error(
              data?.error || data?.message || "রিসেট কোড পাঠানো যায়নি।"
            );
          }

          setResetToken("");
          setForgotStep("otp");
          setMessage(
            data?.message ||
              "আপনার ইমেইলে ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।"
          );
        } else if (forgotStep === "otp") {
          const cleanCode = resetOtp.trim();
          const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "verify-otp",
              email: cleanEmail,
              code: cleanCode,
            }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data?.verified === false) {
            throw new Error(
              data?.error || data?.message || "ভেরিফিকেশন কোডটি সঠিক নয়।"
            );
          }

          if (data?.resetToken) {
            setResetToken(String(data.resetToken));
          }
          setForgotStep("password");
          setMessage(
            data?.message ||
              "ইমেইল যাচাই সম্পন্ন হয়েছে। এখন নতুন পাসওয়ার্ড সেট করুন।"
          );
        } else {
          if (newPassword.length < 6) {
            throw new Error("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
          }
          if (newPassword !== confirmPassword) {
            throw new Error("নতুন পাসওয়ার্ড দুটি মেলেনি।");
          }

          const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "reset-password",
              email: cleanEmail,
              newPassword,
              resetToken,
            }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data?.success === false) {
            throw new Error(
              data?.error || data?.message || "পাসওয়ার্ড আপডেট করা যায়নি।"
            );
          }

          setNewPassword("");
          setConfirmPassword("");
          setResetOtp("");
          setResetToken("");
          setForgotStep("email");
          setMessage(
            data?.message ||
              "নতুন পাসওয়ার্ড সফলভাবে সেট করা হয়েছে। এখন লগইন করতে পারেন।"
          );
          setMode("login");
        }
      }

      // ৩. লগইন ফ্লো
      else {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.success === false) {
          throw new Error(data?.error || data?.message || "লগইন ব্যর্থ হয়েছে।");
        }

        setPassword("");
        setMessage("লগইন সফল হয়েছে।");
        onSuccess?.();
        onClose();
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "কিছু একটা ভুল হয়েছে।");
      } else {
        setError("কিছু একটা ভুল হয়েছে।");
      }
    } finally {
      setLoading(false);
    }
  };

  const getHeadingText = () => {
    if (mode === "login") return "Sign In";
    if (mode === "signup") {
      return signupStep === "details" ? "Create Account" : "Verify Email";
    }
    if (forgotStep === "email") return "Forgot Password";
    if (forgotStep === "otp") return "Verify Code";
    return "Set New Password";
  };

  const getSubtitleText = () => {
    if (mode === "login") return "Enter your email and password to continue";
    if (mode === "signup") {
      return signupStep === "details"
        ? "We will send a 6-digit verification code to your email"
        : `Enter the 6-digit code sent to ${email}`;
    }
    if (forgotStep === "email") {
      return "Enter your registered email to get a reset code";
    }
    if (forgotStep === "otp") {
      return `Enter the 6-digit code sent to ${email}`;
    }
    return "Enter your new password below";
  };

  const getSubmitButtonText = () => {
    if (loading) return "Please wait...";
    if (mode === "login") return "Sign In";
    if (mode === "signup") {
      return signupStep === "details"
        ? "Send Verification Code"
        : "Verify & Create Account";
    }
    if (forgotStep === "email") return "Send Reset Code";
    if (forgotStep === "otp") return "Verify Code";
    return "Save Password";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 sm:p-6 shadow-xl border border-zinc-200 text-zinc-900">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand Header */}
        <div className="mb-5 pr-8">
          <div className="text-xs font-black tracking-wider text-zinc-900 uppercase">
            MAVÉRON
          </div>
          <h2 className="mt-1 text-xl font-bold text-zinc-900">
            {getHeadingText()}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">{getSubtitleText()}</p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* SIGNUP: Step 1 */}
          {mode === "signup" && signupStep === "details" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="name@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-9 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* SIGNUP: Step 2 (OTP) */}
          {mode === "signup" && signupStep === "otp" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                6-Digit Verification Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={signupOtp}
                  onChange={(e) => setSignupOtp(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2.5 text-center text-base font-semibold tracking-[0.25em] outline-none focus:border-zinc-900 focus:bg-white transition"
                  placeholder="123456"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setSignupStep("details");
                }}
                className="mt-2 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                Change details / Resend code
              </button>
            </div>
          )}

          {/* FORGOT: Step 1 (Email only) */}
          {mode === "forgot" && forgotStep === "email" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                  placeholder="yourname@gmail.com"
                />
              </div>
            </div>
          )}

          {/* FORGOT: Step 2 (Verify OTP only) */}
          {mode === "forgot" && forgotStep === "otp" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                6-Digit Reset Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2.5 text-center text-base font-semibold tracking-[0.25em] outline-none focus:border-zinc-900 focus:bg-white transition"
                  placeholder="123456"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setForgotStep("email");
                }}
                className="mt-2 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                Change email / Resend code
              </button>
            </div>
          )}

          {/* FORGOT: Step 3 (New Password after OTP verified) */}
          {mode === "forgot" && forgotStep === "password" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="At least 6 characters"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="Re-enter new password"
                  />
                </div>
              </div>
            </>
          )}

          {/* LOGIN */}
          {mode === "login" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-9 py-2 text-sm outline-none focus:border-zinc-900 focus:bg-white transition"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 transition cursor-pointer"
          >
            {getSubmitButtonText()}
          </button>
        </form>

        {/* Footer Mode Switchers */}
        <div className="mt-4 pt-3.5 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
          {mode !== "login" && (
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setForgotStep("email");
                setSignupStep("details");
                setMode("login");
              }}
              className="font-medium hover:text-zinc-900 cursor-pointer"
            >
              ← Back to Sign In
            </button>
          )}

          {mode !== "signup" && (
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setSignupStep("details");
                setMode("signup");
              }}
              className="font-medium hover:text-zinc-900 cursor-pointer"
            >
              Create Account
            </button>
          )}

          {mode !== "forgot" && (
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setForgotStep("email");
                setMode("forgot");
              }}
              className="font-medium hover:text-zinc-900 cursor-pointer"
            >
              Forgot Password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}