import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import toasty from "@/utils/toasty.utils";
import axios from "@/services/api/axios";
import { QRSpinner } from "@/components/common/Loader";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30; // seconds

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(3);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [otpValues, setOtpValues] = useState(Array(OTP_LENGTH).fill(""));
  const otpRefs = useRef([]);

  // Timer for resend cooldown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setInterval(() => setResendTimer((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  // ─── Step 1: Email form ───────────────────────────────────
  const emailForm = useForm({
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  const onEmailSubmit = async (values) => {
    setLoading(true);
    try {
      const normalized = values.email.trim().toLowerCase();

      const { data } = await axios.post("/auth/forgot-password", {
        email: normalized,
      });

      if (!data.success) throw new Error(data.message);

      setEmail(normalized);
      setStep(2);
      setResendTimer(RESEND_COOLDOWN);
      setOtpValues(Array(OTP_LENGTH).fill(""));
      toasty.success(
        data.message || "If an account exists, a code has been sent.",
      );
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 2: OTP handling ─────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.slice(-1);
    setOtpValues(newOtp);

    if (value && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpValues[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (pasted.length === 0) return;

    const newOtp = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((char, i) => (newOtp[i] = char));
    setOtpValues(newOtp);

    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIndex]?.focus();
  };

  const onVerifyOTP = async () => {
    const otp = otpValues.join("");
    if (otp.length !== OTP_LENGTH) {
      toasty.error("Please enter the complete 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post("/auth/verify-reset-otp", {
        email,
        otp,
      });

      if (!data.success) throw new Error(data.message);

      setResetToken(data.resetToken);
      setStep(3);
      toasty.success(data.message || "Code verified successfully.");
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Invalid or expired code.",
      );
      // Clear OTP on error for better UX
      setOtpValues(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const onResendOTP = async () => {
    if (resendTimer > 0) return;

    setLoading(true);
    try {
      const { data } = await axios.post("/auth/forgot-password", { email });

      if (!data.success) throw new Error(data.message);

      setResendTimer(RESEND_COOLDOWN);
      setOtpValues(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
      toasty.success("A new code has been sent.");
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to resend code.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 3: New Password form ────────────────────────────
  const passwordForm = useForm({
    mode: "onTouched",
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onResetPassword = async (values) => {
    setLoading(true);
    try {
      const { data } = await axios.post("/auth/reset-password", {
        resetToken,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });

      if (!data.success) throw new Error(data.message);

      toasty.success(
        data.message || "Password updated successfully. Please log in.",
      );
      navigate("/login", { replace: true });
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to reset password.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── Render helpers ───────────────────────────────────────
  const renderStepIndicator = () => (
    <div className="mb-6 flex items-center justify-center gap-2">
      {[1, 2, 3].map((s) => (
        <div
          key={s}
          className={`h-1.5 w-8 rounded-full transition-colors ${
            step >= s ? "bg-accent" : "bg-rose-border"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="w-full min-w-0">
      {renderStepIndicator()}

      {/* ───────────── STEP 1: Email ───────────── */}
      {step === 1 && (
        <form
          onSubmit={emailForm.handleSubmit(onEmailSubmit)}
          noValidate
          className="space-y-5"
        >
          <div className="mb-1 text-center">
            <h2 className="text-lg font-bold text-text-primary">
              Forgot Password?
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Enter your email and we’ll send you a 6-digit code.
            </p>
          </div>

          <CustomInputField
            control={emailForm.control}
            name="email"
            label="Email Address"
            rules={{
              required: "Email is required.",
              pattern: {
                value: emailRegex,
                message: "Enter a valid email address.",
              },
            }}
            placeholder="you@shop.com"
            autoComplete="email"
            autoFocus
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-primary transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <QRSpinner size={20} tone="light" label={"Sending..."} />
            ) : (
              "Send Code"
            )}
          </button>

          <p className="pt-1 text-center text-sm text-text-muted">
            Remember your password?{" "}
            <Link to="/login" className="font-semibold text-link">
              Back to Login
            </Link>
          </p>
        </form>
      )}

      {/* ───────────── STEP 2: OTP ───────────── */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="mb-1 text-center">
            <h2 className="text-lg font-bold text-text-primary">
              Enter Verification Code
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              We sent a 6-digit code to{" "}
              <span className="font-medium text-text-primary">{email}</span>
            </p>
          </div>

          <div className="flex justify-center gap-2.5" onPaste={handleOtpPaste}>
            {otpValues.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (otpRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                className="size-12 rounded-xl border border-field bg-surface text-center text-lg font-bold text-text-primary outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                autoFocus={index === 0}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onVerifyOTP}
            disabled={loading || otpValues.join("").length !== OTP_LENGTH}
            className="w-full rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-primary transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <QRSpinner size={20} tone="light" label={"Verifying..."} />
            ) : (
              "Verify Code"
            )}
          </button>

          <div className="flex flex-col items-center gap-2 text-sm">
            <button
              type="button"
              onClick={onResendOTP}
              disabled={resendTimer > 0 || loading}
              className="font-semibold text-link disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resendTimer > 0
                ? `Resend code in ${resendTimer}s`
                : "Resend code"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtpValues(Array(OTP_LENGTH).fill(""));
              }}
              className="text-text-muted hover:text-text-primary"
            >
              Change email
            </button>
          </div>
        </div>
      )}

      {/* ───────────── STEP 3: New Password ───────────── */}
      {step === 3 && (
        <form
          onSubmit={passwordForm.handleSubmit(onResetPassword)}
          noValidate
          className="space-y-5"
        >
          <div className="mb-1 text-center">
            <h2 className="text-lg font-bold text-text-primary">
              Create New Password
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Your new password must be strong and different from the old one.
            </p>
          </div>

          <CustomInputField
            control={passwordForm.control}
            name="password"
            label="New Password"
            type="password"
            rules={{
              required: "Password is required.",
              minLength: {
                value: 8,
                message: "Password must be at least 8 characters.",
              },
              validate: (value) => {
                if (!/[A-Z]/.test(value))
                  return "Must contain an uppercase letter.";
                if (!/[a-z]/.test(value))
                  return "Must contain a lowercase letter.";
                if (!/[0-9]/.test(value)) return "Must contain a number.";
                if (!/[^A-Za-z0-9]/.test(value))
                  return "Must contain a special character.";
                return true;
              },
            }}
            placeholder="Enter new password"
            autoComplete="new-password"
            autoFocus
          />

          <CustomInputField
            control={passwordForm.control}
            name="confirmPassword"
            label="Confirm Password"
            type="password"
            rules={{
              required: "Please confirm your password.",
              validate: (value) =>
                value === passwordForm.watch("password") ||
                "Passwords do not match.",
            }}
            placeholder="Re-enter new password"
            autoComplete="new-password"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-primary transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <QRSpinner size={20} tone="light" label={"Please wait..."} />
            ) : (
              "Reset Password"
            )}
          </button>

          <p className="pt-1 text-center text-sm text-text-muted">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="font-semibold text-link"
            >
              <i class="ph ph-arrow-left"></i> Back to verification
            </button>
          </p>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
