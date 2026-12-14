import { useState, lazy, Suspense } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import useAuth from "@/context/auth/useAuth";
import axios from "@/services/api/axios";
import toasty from "@/utils/toasty.utils";

const SetupSteps = lazy(() => import("./SetupSteps"));

const STEPS = ["Categories", "Items", "Publish"];

const SetupPage = () => {
  const { shop, updateAuth } = useAuth();

  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);

  const form = useForm({
    defaultValues: {
      categories: [],
      items: [],
    },
  });

  const handlePublish = async (values) => {
    if (isPublishing) return;

    try {
      setIsPublishing(true);

      const { data } = await axios.post("/shop/onboarding/publish", {
        categories: values.categories,
        items: values.items,
      });

      if (!data.success) {
        throw new Error(data.message);
      }

      updateAuth({
        shop: data.data.shop,
      });

      toasty.success(data.message);

      navigate("/", { replace: true });
    } catch (error) {
      toasty.error(
        error.response?.data?.message ||
          error.message ||
          "Something went wrong.",
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-text-primary">
      <div className="mx-auto max-w-xl">
        <header className="mb-8 text-center">
          <p className="text-sm font-bold tracking-widest text-accent">
            DIKHAVO
          </p>

          <h1 className="mt-2 text-2xl font-bold">Set up your store</h1>

          <p className="mt-1 text-sm text-text-muted">
            Just a few steps to get started.
          </p>
        </header>

        <div className="mb-8 flex gap-2">
          {STEPS.map((label, index) => (
            <div key={label} className="flex flex-1 flex-col gap-2">
              <div
                className={`h-1.5 rounded-full ${
                  index <= step ? "bg-primary" : "bg-rose-border"
                }`}
              />

              <span
                className={`text-xs ${
                  index === step
                    ? "font-semibold text-text-primary"
                    : "text-text-muted"
                }`}
              >
                {label}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-rose-border bg-surface p-5 shadow-sm sm:p-7">
          <Suspense
            fallback={
              <div className="py-12 text-center text-sm text-text-muted">
                Loading setup...
              </div>
            }
          >
            <SetupSteps
              step={step}
              setStep={setStep}
              shopName={shop?.shopName || "Your Store"}
              form={form}
              onPublish={form.handleSubmit(handlePublish)}
              isPublishing={isPublishing}
            />
          </Suspense>
        </div>

        <p className="mt-5 text-center text-xs text-text-muted">
          You can update your store anytime from your dashboard.
        </p>
      </div>
    </main>
  );
};

export default SetupPage;
