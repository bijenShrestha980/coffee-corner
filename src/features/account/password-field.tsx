"use client";

import { type ComponentProps, useState } from "react";

import { TextField } from "@/components/ui/field";

export function PasswordField(props: Omit<ComponentProps<typeof TextField>, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      trailing={
        <button
          type="button"
          aria-pressed={visible}
          aria-label="Show password"
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 min-w-12 cursor-pointer px-4 text-[0.9375rem] font-medium underline-offset-4 outline-offset-0 hover:underline"
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
