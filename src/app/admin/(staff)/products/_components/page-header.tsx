import Link from "next/link";

export function PageHeader({ title, back, backLabel }: { title: string; back: string; backLabel: string }) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href={back} className="inline-flex min-h-tap items-center self-start text-body underline">
          {backLabel}
        </Link>
      </div>
      <h1 className="break-words text-title font-medium">{title}</h1>
    </>
  );
}
