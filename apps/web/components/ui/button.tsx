import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "quiet" };

export function Button({ className = "", variant = "primary", ...props }: Props) {
  const styles = {
    primary: "bg-forest text-white hover:bg-[#082e23] shadow-sm",
    secondary: "border border-forest/15 bg-white text-forest hover:bg-forest/5",
    quiet: "text-forest hover:bg-forest/5",
  };
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
