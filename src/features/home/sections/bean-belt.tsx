import { Bean } from "@/components/brand/bean";

const tones = ["fill-white", "fill-caramel-200", "fill-caramel-300", "fill-caramel-700", "fill-espresso-600", "fill-caramel-500"];

/** A row of logo beans that rolls along as the page scrolls. */
export function BeanBelt() {
  return (
    <div aria-hidden="true" className="overflow-clip bg-espresso py-[clamp(1.75rem,3.5vw,3.25rem)]">
      <div className="belt flex w-max gap-[clamp(1.25rem,3vw,3rem)] pl-6">
        {Array.from({ length: 26 }, (_, i) => (
          <Bean key={i} className="h-[clamp(4.5rem,9vw,8.5rem)] w-auto" bodyClassName={tones[(i * 5) % tones.length]} />
        ))}
      </div>
    </div>
  );
}
