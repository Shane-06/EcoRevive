import { ROLES } from '../../utils/constants';
import { workspaceAppearance } from './appearance';

export default function WorkspaceHeader({ title, description, children, compact = false, role = ROLES.ADMIN }) {
  const { image, ink } = workspaceAppearance[role] ?? workspaceAppearance[ROLES.ADMIN];

  return (
    <header className="relative isolate overflow-hidden rounded-[1.35rem] bg-[var(--workspace-ink)] text-white shadow-card" style={{ '--workspace-ink': ink }}>
      <img
        src={`${import.meta.env.BASE_URL}${image}`}
        alt=""
        className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[65%_42%] sm:w-[72%]"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--workspace-ink)_20%,transparent_115%)] sm:bg-[linear-gradient(90deg,var(--workspace-ink)_20%,color-mix(in_srgb,var(--workspace-ink)_88%,transparent)_53%,transparent_100%)]" />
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
