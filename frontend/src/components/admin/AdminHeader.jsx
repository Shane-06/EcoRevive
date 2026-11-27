export default function AdminHeader({ title, description, children }) {
  return (
    <header className="relative isolate overflow-hidden rounded-[1.35rem] bg-[#112c20] text-white shadow-card">
      <img
        src={`${import.meta.env.BASE_URL}map-canopy.jpg`}
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-right"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#112c20] via-[#112c20]/95 to-[#112c20]/55" />
      <div className="flex min-h-[12rem] flex-col justify-between gap-5 px-5 py-7 sm:px-9 sm:py-9 lg:flex-row lg:items-end">
        <div className="max-w-[38rem]">
          <h1 className="font-serif text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.02] tracking-tight">{title}</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-forest-100 sm:text-base">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      </div>
    </header>
  );
}
