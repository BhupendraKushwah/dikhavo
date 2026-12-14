import { useState } from "react";
import { useForm } from "react-hook-form";
import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import toasty from "@/utils/toasty.utils";
import { Link, useNavigate } from "react-router-dom";
import axios from "@/services/api/axios";
import useAuth from "@/context/auth/useAuth";
import { QRSpinner } from "@/components/common/Loader";
import { ROLE_HOME } from "@/constants/roles.constant";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileRegex = /^[6-9]\d{9}$/;

const LoginForm = () => {
  const [loading, setLoading] = useState(false);

  const { updateAuth } = useAuth();
  const navigate = useNavigate();

  const { handleSubmit, control, register } = useForm({
    mode: "onTouched",
    defaultValues: {
      rememberMe: false,
      identifier: "",
      password: "",
    },
  });

  const onSubmit = async (values) => {
    setLoading(true);

    try {
      const identifier = values.identifier.trim().replace(/\s/g, "");

      const { data } = await axios.post("/auth/login", {
        emailId: identifier.toLowerCase(),
        password: values.password,
        rememberMe: values.rememberMe,
      });

      if (!data.success) {
        throw new Error(data.message || "Login failed.");
      }

      localStorage.setItem("accessToken", data.token);

      updateAuth({
        user: data.user,
        shop: data.shop,
        loading: false,
      });

      toasty.success(data.message);
      navigate(ROLE_HOME[data.user.role], { replace: true });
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

  return (
    <div className="w-full min-w-0">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <CustomInputField
          control={control}
          name="identifier"
          label="Mobile Number or Email"
          rules={{
            required: "Mobile number or email is required.",
            validate: (value) => {
              const normalized = value.trim().replace(/\s/g, "");

              return (
                emailRegex.test(normalized) ||
                mobileRegex.test(normalized) ||
                "Enter a valid mobile number or email."
              );
            },
          }}
          placeholder="98765 43210 or you@shop.com"
          autoComplete="username"
        />

        <CustomInputField
          control={control}
          name="password"
          label="Password"
          type="password"
          rules={{ required: "Password is required." }}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              {...register("rememberMe")}
              className="size-4 shrink-0 accent-accent"
            />
            <span>Remember me</span>
          </label>

          <button
            type="button"
            className="text-xs font-semibold text-link sm:text-sm"
            onClick={() => navigate("/forgot-password")}
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-accent px-4 py-3.5 text-sm font-bold text-primary transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <QRSpinner size={20} tone="light" label={"Please wait..."} />
          ) : (
            "Login"
          )}
        </button>

        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="h-px flex-1 bg-rose-border" />
          <span>OR</span>
          <span className="h-px flex-1 bg-rose-border" />
        </div>

        <button
          type="button"
          onClick={() => toasty.info("Mobile OTP login is coming soon.")}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-field bg-surface px-4 py-3 text-sm font-semibold text-text-primary transition hover:bg-rose-light"
        >
          <i className="ph ph-phone text-base" />
          Continue with Mobile OTP
        </button>

        <p className="pt-1 text-center text-sm text-text-muted">
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-link">
            Create account
          </Link>
        </p>
      </form>
    </div>
  );
};

export default LoginForm;
