import Link from "next/link";
import { ArrowRight, Mail, Github } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark, Wordmark } from "@/components/brand";
import { DEMO_MODE } from "@/lib/env";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md pt-6 md:pt-16">
      <div className="mb-6 flex items-center justify-center gap-2">
        <BrandMark />
        <Wordmark size="md" />
      </div>
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-center font-heading text-2xl font-semibold tracking-tight">
          Start your record
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          No vanity metrics. Just receipts.
        </p>

        {DEMO_MODE ? (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-background p-4 text-sm">
            <div className="font-medium">You&apos;re in demo mode</div>
            <p className="mt-1 text-muted-foreground">
              Auth is disabled on this preview so you can try everything
              instantly. Connect Supabase to enable real sign-in.
            </p>
            <Button asChild className="mt-3 w-full">
              <Link href="/feed">
                Enter demo <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="mt-6 space-y-3">
          <div>
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@school.edu"
                className="pl-9"
              />
            </div>
          </div>
          <Button className="w-full" disabled={DEMO_MODE}>
            Send magic link
          </Button>
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wide">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>
          <Button variant="outline" className="w-full" disabled={DEMO_MODE}>
            <Github className="mr-1 h-4 w-4" />
            Continue with GitHub
          </Button>
          <Button variant="outline" className="w-full" disabled={DEMO_MODE}>
            Continue with Google
          </Button>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          By continuing you agree your calls are public and permanent. That&apos;s the point.
        </p>
      </div>
    </div>
  );
}
