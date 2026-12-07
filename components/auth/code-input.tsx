"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

/** Six-digit authenticator code, split 3 + 3. `onComplete` fires once all six digits are in. */
export function CodeInput({
  id,
  value,
  onChange,
  onBlur,
  onComplete,
  invalid,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onComplete?: () => void;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <InputOTP
      id={id}
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus={autoFocus}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      onComplete={onComplete}
      aria-invalid={invalid}
      containerClassName="justify-center"
    >
      {[0, 3].map((start, i) => (
        <span key={start} className="contents">
          {i > 0 && <InputOTPSeparator />}
          <InputOTPGroup>
            {[0, 1, 2].map((n) => (
              <InputOTPSlot key={n} index={start + n} aria-invalid={invalid} className="h-11 w-11 text-lg" />
            ))}
          </InputOTPGroup>
        </span>
      ))}
    </InputOTP>
  );
}
