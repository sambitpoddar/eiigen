import { NewClaimForm } from "@/components/claim/new-claim-form";

export const metadata = { title: "New receipt" };

export default function NewClaimPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          New receipt
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Make a public call. The community will resolve it after the date you
          set. This goes on your permanent record.
        </p>
      </header>
      <NewClaimForm />
    </div>
  );
}
