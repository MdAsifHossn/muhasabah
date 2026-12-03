"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/** A button whose label/target depends on being signed in — decided in the browser so the page can stay cacheable. */
export function AuthCta({ guest, member, ...buttonProps }: { guest: { href: string; label: string }; member: { href: string; label: string } } & Omit<ComponentProps<typeof Button>, "asChild" | "children">) {
  const { data } = authClient.useSession();
  const target = data?.user ? member : guest;
  return (
    <Button asChild {...buttonProps}>
      <Link href={target.href}>
        {target.label}
        <ArrowRight className="size-4" />
      </Link>
    </Button>
  );
}
