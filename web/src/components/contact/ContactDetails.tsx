import {
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Twitter,
} from 'lucide-react';
import type { ComponentType } from 'react';

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

interface ContactItem {
  label: string;
  value: string;
  Icon: IconType;
}

const CONTACT_ITEMS: readonly ContactItem[] = [
  {
    label: 'Email address',
    value: 'hello@feastify.example',
    Icon: Mail,
  },
  {
    label: 'Phone number',
    value: '+00 000 000 0000',
    Icon: Phone,
  },
  {
    label: 'Office address',
    value: 'Business address to be added',
    Icon: MapPin,
  },
  {
    label: 'Business hours',
    value: 'Business hours to be added',
    Icon: Clock,
  },
];

const SOCIALS: ReadonlyArray<{ label: string; Icon: IconType }> = [
  { label: 'Facebook', Icon: Facebook },
  { label: 'Instagram', Icon: Instagram },
  { label: 'LinkedIn', Icon: Linkedin },
  { label: 'X', Icon: Twitter },
];

export function ContactDetails() {
  return (
    <div className="min-w-0 space-y-5">
      <div className="rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm sm:p-7">
        <h2
          id="contact-details-heading"
          className="text-lg font-semibold text-[#493B38]"
        >
          Contact information
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#493B38]/70">
          Reach out with questions about packages, menus, or an upcoming event.
        </p>

        <dl className="mt-6 space-y-5">
          {CONTACT_ITEMS.map(({ label, value, Icon }) => (
            <div key={label} className="flex items-start gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#A65D6A]">
                <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#854653]">
                  {label}
                </dt>
                <dd className="mt-1 break-words text-sm font-medium leading-6 text-[#493B38]">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>

        <p className="mt-6 border-t border-[#E8D8C6] pt-4 text-xs leading-5 text-[#493B38]/60">
          Contact details shown are placeholders until the live Feastify office details are
          configured.
        </p>
      </div>

      <div className="rounded-3xl border border-[#E8D8C6] bg-[#F3E9DC] p-6 sm:p-7">
        <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#854653]">
          Follow Feastify
        </h3>
        <ul className="mt-4 flex flex-wrap gap-2.5">
          {SOCIALS.map(({ label, Icon }) => (
            <li key={label}>
              <span
                role="img"
                aria-label={`${label} — link not configured`}
                title={`${label} — link not configured`}
                className="flex size-10 items-center justify-center rounded-full border border-[#D9B9B0] bg-[#FFFFFF] text-[#854653] transition-colors hover:border-[#A65D6A] hover:bg-[#A65D6A] hover:text-[#FFFFFF]"
              >
                <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-5 text-[#493B38]/60">
          Social profiles are not configured yet.
        </p>
      </div>
    </div>
  );
}
