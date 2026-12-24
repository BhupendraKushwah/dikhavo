import { useEffect, useRef, useState } from "react";
import CommonModal from "@/components/common/CommonModal";
import { QRSpinner } from "@/components/common/Loader";

const OTP_LENGTH = 6;
const RESEND_DELAY = 30;

const OtpModal = ({
  isOpen,
  onClose,
  email,
  onVerify,
  onResend,
  loading = false,
  resendLoading = false,
}) => {
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [timer, setTimer] = useState(RESEND_DELAY);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!isOpen) return;

    setOtp(Array(OTP_LENGTH).fill(""));
    setTimer(RESEND_DELAY);

    const timeout = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 100);

    return () => clearTimeout(timeout);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, timer]);

  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);

    setOtp((prev) => {
      const updated = [...prev];
      updated[index] = digit;
      return updated;
    });

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();

    const pastedOTP = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pastedOTP) return;

    const updated = Array(OTP_LENGTH).fill("");

    pastedOTP.split("").forEach((digit, index) => {
      updated[index] = digit;
    });

    setOtp(updated);
    inputRefs.current[Math.min(pastedOTP.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = () => {
    const code = otp.join("");

    if (code.length === OTP_LENGTH) {
      onVerify?.(code);
    }
  };

  const handleResend = async () => {
    if (timer > 0 || resendLoading || loading) return;

    setOtp(Array(OTP_LENGTH).fill(""));
    setTimer(RESEND_DELAY);

    await onResend?.();

    inputRefs.current[0]?.focus();
  };

  const isOtpComplete = otp.every(Boolean);

  return (
    <CommonModal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      centered
      loading={loading}
      title="Verify your email"
      description="Enter the verification code sent to your email address."
      showFooter
      cancelText="Cancel"
      submitText="Verify & Continue"
      onSubmit={handleVerify}
      submitLoading={loading}
      submitDisabled={!isOtpComplete}
    >
      <div className="space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-light text-primary">
            <i className="ph ph-envelope-simple-open text-3xl" />
          </div>

          <div>
            <p className="text-sm text-text-muted">
              We've sent a 6-digit verification code to
            </p>
            <p className="mt-1 font-semibold text-text-primary break-all">
              {email}
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-2 sm:gap-3">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(element) => {
                inputRefs.current[index] = element;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              disabled={loading}
              onChange={(event) => handleChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              aria-label={`OTP digit ${index + 1}`}
              className="h-12 w-10 rounded-lg border border-field bg-background text-center text-xl font-semibold text-text-primary outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/20 disabled:opacity-50 sm:h-14 sm:w-12"
            />
          ))}
        </div>

        <div className="text-center">
          <p className="text-sm text-text-muted">Didn't receive the code?</p>

          <button
            type="button"
            onClick={handleResend}
            disabled={timer > 0 || resendLoading || loading}
            className="mt-2 text-sm font-semibold text-link transition hover:underline disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline"
          >
            {resendLoading ? (
              <span className="inline-flex items-center gap-2">
                <QRSpinner size={20} tone="light" label={"Sending..."} />
              </span>
            ) : timer > 0 ? (
              `Resend code in ${timer}s`
            ) : (
              "Resend OTP"
            )}
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-rose-light/60 p-3">
          <i className="ph ph-shield-check mt-0.5 text-lg text-primary" />
          <p className="text-xs leading-5 text-text-muted">
            Your verification code is valid for 5 minutes. Never share your OTP
            with anyone.
          </p>
        </div>
      </div>
    </CommonModal>
  );
};

export default OtpModal;
