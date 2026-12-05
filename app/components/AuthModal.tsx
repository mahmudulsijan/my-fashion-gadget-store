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
    if (mode === "login") return "Customer Login";
    if (mode === "signup") {
      return signupStep === "details"
        ? "Create MAVÉRON Account"
        : "Verify Email OTP";
    }
    if (forgotStep === "email") return "Reset Password";
    if (forgotStep === "otp") return "Verify Reset OTP";
    return "Set New Password";
  };

  const getSubtitleText = () => {
    if (mode === "login") return "Sign in with your registered email & password";
    if (mode === "signup") {
      return signupStep === "details"
        ? "Enter your details to receive a 6-digit Gmail code"
        : `Enter the 6-digit code sent to ${email}`;
    }
    if (forgotStep === "email") {
      return "Send a verification code to your registered Gmail";
    }
    if (forgotStep === "otp") {
      return `Enter the 6-digit reset code sent to ${email}`;
    }
    return "Choose a strong password for your account";
  };

  const getSubmitButtonText = () => {
    if (loading) return "Please wait...";
    if (mode === "login") return "Sign In";
    if (mode === "signup") {
      return signupStep === "details"
        ? "Send Verification Code"
        : "Verify & Create Account";
    }
    if (forgotStep === "email") return "Send Reset Code to Gmail";
    if (forgotStep === "otp") return "Verify OTP";
    return "Save New Password";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-gray-100 text-gray-900">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-5">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-black text-white font-bold text-lg tracking-wider mb-2">
            M
          </div>
          <div className="text-xs font-bold tracking-[0.25em] text-gray-900 uppercase">
            MAVÉRON
          </div>
          <div className="text-[11px] font-medium tracking-widest text-gray-400 uppercase mt-0.5">
            CUSTOMER PORTAL
          </div>
          <h2 className="mt-2 text-xl font-bold text-gray-900">
            {getHeadingText()}
          </h2>
          <p className="mt-1 text-xs text-gray-500">{getSubtitleText()}</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-600">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* SIGNUP: Step 1 */}
          {mode === "signup" && signupStep === "details" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Gmail Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="name@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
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
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                6-Digit Verification Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={signupOtp}
                  onChange={(e) => setSignupOtp(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-center text-base font-semibold tracking-[0.35em] outline-none focus:border-black focus:bg-white transition"
                  placeholder="123456"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setSignupStep("details");
                }}
                className="mt-2 text-xs text-gray-500 underline hover:text-black cursor-pointer"
              >
                Change details / Resend code
              </button>
            </div>
          )}

          {/* FORGOT: Step 1 (Email only) */}
          {mode === "forgot" && forgotStep === "email" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Registered Gmail
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                  placeholder="yourname@gmail.com"
                />
              </div>
            </div>
          )}

          {/* FORGOT: Step 2 (Verify OTP only) */}
          {mode === "forgot" && forgotStep === "otp" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                6-Digit Reset OTP
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-center text-base font-semibold tracking-[0.35em] outline-none focus:border-black focus:bg-white transition"
                  placeholder="123456"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setForgotStep("email");
                }}
                className="mt-2 text-xs text-gray-500 underline hover:text-black cursor-pointer"
              >
                Change email / Resend OTP
              </button>
            </div>
          )}

          {/* FORGOT: Step 3 (New Password after OTP verified) */}
          {mode === "forgot" && forgotStep === "password" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="At least 6 characters"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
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
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/60 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-black focus:bg-white transition"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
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
            className="mt-2 w-full rounded-xl bg-black py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50 transition cursor-pointer"
          >
            {getSubmitButtonText()}
          </button>
        </form>

        {/* Footer Mode Switchers */}
        <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
          {mode !== "login" && (
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setForgotStep("email");
                setSignupStep("details");
                setMode("login");
              }}
              className="font-medium underline hover:text-black cursor-pointer"
            >
              ← Back to Login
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
              className="font-medium underline hover:text-black cursor-pointer"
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
              className="font-medium underline hover:text-black cursor-pointer"
            >
              Forgot Password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}