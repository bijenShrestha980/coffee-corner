import { ButtonLink } from "@/components/ui/button-link";

export default function AdminNotFound() {
  return (
    <>
      <h1 className="text-[2.25rem] leading-tight tracking-[-0.03em]">This page isn’t here</h1>
      <p className="mt-3 mb-8">It may have been removed, or your role may not include it.</p>
      <ButtonLink tone="dark" href="/admin">
        Back to the overview
      </ButtonLink>
    </>
  );
}
