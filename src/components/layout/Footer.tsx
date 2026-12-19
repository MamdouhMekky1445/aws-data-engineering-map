import { useT } from '../../i18n';

export function Footer() {
  const t = useT();
  return (
    <footer className="bg-ink px-8 py-5 text-center text-xs text-[#9FB0C8]">{t.disclaimer}</footer>
  );
}
