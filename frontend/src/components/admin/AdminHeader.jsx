export default function AdminHeader({ title, description, children, compact = false }) {
  return (
    <header className="relative isolate overflow-hidden rounded-[1.35rem] bg-[#112c20] text-white shadow-card">
      <img
        src={`${import.meta.env.BASE_URL}map-canopy.jpg`}
        alt=""
        className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[65%_42%] sm:w-[72%]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#112c20] from-20% via-[#112c20]/90 via-55% to-[#112c20]/40 sm:to-[#112c20]/15" />
      <div className={`flex flex-col justify-center px-5 py-6 sm:px-9 ${compact ? 'min-h-[9.5rem]' : 'min-h-[14rem] sm:py-9'}`}>
        <div className="max-w-[38rem]">
          <h1 className={`text-balance font-serif font-semibold leading-[1.02] tracking-tight ${compact ? 'text-[clamp(1.9rem,3.8vw,2.85rem)]' : 'text-[clamp(2rem,4.5vw,3.65rem)]'}`}>{title}</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-forest-100 sm:text-base">{description}</p>
        </div>
        {children && <div className="mt-5 flex flex-wrap items-center gap-2.5">{children}</div>}
      </div>
    </header>
  );
}
