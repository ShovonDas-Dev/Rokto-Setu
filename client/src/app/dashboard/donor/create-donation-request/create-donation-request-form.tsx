"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  LuDroplet,
  LuHeartHandshake,
  LuLoaderCircle,
  LuSend,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import {
  bloodGroups,
  districts,
  upazilasByDistrict,
} from "@/lib/bangladesh-locations";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

type CreateDonationRequestFormProps = {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
};

type FormValues = {
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

type SubmitStatus = "idle" | "submitting" | "success" | "error";

type CreateDonationRequestResponse = {
  request: { id: string; status: string };
};

const INITIAL_VALUES: FormValues = {
  recipientName: "",
  district: "",
  upazila: "",
  hospitalName: "",
  fullAddress: "",
  bloodGroup: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

const districtOptions = [...districts]
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

const bloodGroupOptions = bloodGroups.map((value) => ({
  value,
  label: value,
}));

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.recipientName.trim()) {
    errors.recipientName = "Recipient name is required.";
  }

  if (!values.district) {
    errors.district = "Please select a district.";
  }

  if (!values.upazila) {
    errors.upazila = values.district
      ? "Please select an upazila."
      : "Select a district first.";
  }

  if (!values.hospitalName.trim()) {
    errors.hospitalName = "Hospital name is required.";
  }

  if (!values.fullAddress.trim()) {
    errors.fullAddress = "Full address is required.";
  }

  if (!values.bloodGroup) {
    errors.bloodGroup = "Please select a blood group.";
  }

  if (!values.donationDate) {
    errors.donationDate = "Donation date is required.";
  }

  if (!values.donationTime) {
    errors.donationTime = "Donation time is required.";
  }

  if (!values.requestMessage.trim()) {
    errors.requestMessage = "Please add a short request message.";
  } else if (values.requestMessage.trim().length < 10) {
    errors.requestMessage = "Message should be at least 10 characters.";
  }

  return errors;
}

export function CreateDonationRequestForm({
  requesterId,
  requesterName,
  requesterEmail,
}: CreateDonationRequestFormProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const submittingRef = useRef(false);

  const upazilaOptions = useMemo(
    () =>
      (upazilasByDistrict[values.district] ?? []).map((value) => ({
        value,
        label: value,
      })),
    [values.district],
  );

  useEffect(() => {
    if (status !== "success") {
      return;
    }

    const redirectTimer = window.setTimeout(() => {
      
    }, 900);

    return () => window.clearTimeout(redirectTimer);
  }, [router, status]);

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === "district") {
        next.upazila = "";
      }
      return next;
    });
    setErrors((current) => {
      if (!current[key] && !(key === "district" && current.upazila)) {
        return current;
      }
      return {
        ...current,
        [key]: undefined,
        ...(key === "district" ? { upazila: undefined } : {}),
      };
    });
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;
    setField(name as keyof FormValues, value);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus("idle");
      return;
    }

    if (!requesterId) {
      toast.error("Your session could not be verified. Please sign in again.");
      setStatus("error");
      return;
    }

    const payload: FormValues = {
      recipientName: values.recipientName.trim(),
      district: values.district,
      upazila: values.upazila,
      hospitalName: values.hospitalName.trim(),
      fullAddress: values.fullAddress.trim(),
      bloodGroup: values.bloodGroup,
      donationDate: values.donationDate,
      donationTime: values.donationTime,
      requestMessage: values.requestMessage.trim(),
    };

    // Requester identity is derived by Express from the authenticated session.
    // Do not send name/email/id in the body: the API validates the body strictly.
    submittingRef.current = true;
    setStatus("submitting");

    try {
      await apiRequest<CreateDonationRequestResponse>("/api/donation-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      toast.success("Donation request created successfully!");
      setStatus("success");
      setValues(INITIAL_VALUES);
      setErrors({});
    } catch (error) {
      toast.error(
        error instanceof ApiRequestError
          ? error.message
          : "Could not create your donation request. Please try again.",
      );
      setStatus("error");
      submittingRef.current = false;
    }
  }

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto w-full max-w-[980px]"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
      transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
    >
      <div className="mb-6">
        <p className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text">
          Create a donation request
        </p>
        <h1 className="m-0 text-[clamp(1.75rem,3.2vw,2.5rem)] text-text-primary">
          Let&apos;s find the right donor, together.
        </h1>
        <p className="m-0 mt-3 max-w-[680px] text-[14px] leading-[1.75] text-text-muted">
          Share clear details so nearby donors can understand the need and respond
          with confidence.
        </p>
      </div>

      <form
        aria-busy={status === "submitting" || status === "success"}
        className="rounded-[22px] border border-border bg-surface p-6 shadow-[0_12px_35px_color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] sm:p-7"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="mb-6 flex items-start gap-3 border-b border-border pb-5">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-[14px] text-primary-text"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--color-primary) 9%, var(--color-surface))",
            }}
          >
            <LuHeartHandshake className="size-5" />
          </span>
          <div>
            <h2 className="m-0 text-[17px] font-semibold text-text-primary">
              Request details
            </h2>
            <p className="m-0 mt-1 text-[13px] leading-[1.7] text-text-muted">
              Your name and email are taken from your account and cannot be edited here.
            </p>
          </div>
        </div>

        <div className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              disabled
              hint="Read-only (from your account)."
              id="requesterName"
              label="Requester name"
              name="requesterName"
              readOnly
              value={requesterName}
            />
            <Input
              disabled
              hint="Read-only (from your account)."
              id="requesterEmail"
              label="Requester email"
              name="requesterEmail"
              readOnly
              type="email"
              value={requesterEmail}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.recipientName}
              id="recipientName"
              label="Recipient name"
              name="recipientName"
              onChange={handleChange}
              placeholder="Who needs the blood?"
              required
              value={values.recipientName}
            />
            <Select
              error={errors.bloodGroup}
              id="bloodGroup"
              label="Blood group"
              name="bloodGroup"
              onChange={handleChange}
              options={bloodGroupOptions}
              placeholder="Select blood group"
              required
              value={values.bloodGroup}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              error={errors.district}
              id="district"
              label="District"
              name="district"
              onChange={handleChange}
              options={districtOptions}
              placeholder="Select district"
              required
              value={values.district}
            />
            <Select
              disabled={!values.district}
              error={errors.upazila}
              hint={!values.district ? "Choose a district first." : undefined}
              id="upazila"
              label="Upazila"
              name="upazila"
              onChange={handleChange}
              options={upazilaOptions}
              placeholder={
                values.district ? "Select upazila" : "Select district first"
              }
              required
              value={values.upazila}
            />
          </div>

          <Input
            error={errors.hospitalName}
            id="hospitalName"
            label="Hospital name"
            name="hospitalName"
            onChange={handleChange}
            placeholder="e.g. Dhaka Medical College Hospital"
            required
            value={values.hospitalName}
          />

          <Input
            error={errors.fullAddress}
            id="fullAddress"
            label="Full address"
            name="fullAddress"
            onChange={handleChange}
            placeholder="Street, area, or landmark near the hospital"
            required
            value={values.fullAddress}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.donationDate}
              id="donationDate"
              label="Donation date"
              name="donationDate"
              onChange={handleChange}
              required
              type="date"
              value={values.donationDate}
            />
            <Input
              error={errors.donationTime}
              id="donationTime"
              label="Donation time"
              name="donationTime"
              onChange={handleChange}
              required
              type="time"
              value={values.donationTime}
            />
          </div>

          <Textarea
            className="min-h-[128px]"
            error={errors.requestMessage}
            id="requestMessage"
            label="Request message"
            name="requestMessage"
            onChange={handleChange}
            placeholder="Share any important details donors should know (patient condition, urgency, contact notes, etc.)."
            required
            rows={5}
            value={values.requestMessage}
          />
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0 flex items-start gap-2 text-[12px] leading-[1.7] text-text-muted">
            <LuDroplet aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
            <span>
              Please double-check the location and timing before submitting.
            </span>
          </p>

          <Button
            className="w-full sm:w-auto"
            disabled={status === "submitting" || status === "success"}
            size="lg"
            type="submit"
          >
            {status === "submitting" || status === "success" ? (
              <LuLoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <LuSend aria-hidden="true" className="size-4" />
            )}
            {status === "submitting"
              ? "Creating request..."
              : status === "success"
                ? "Redirecting..."
                : "Create request"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
