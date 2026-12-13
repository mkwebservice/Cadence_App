import {
  BookOpen,
  Brain,
  Briefcase,
  Dumbbell,
  Flame,
  HeartPulse,
  Leaf,
  Sparkles,
  Sun,
  Target,
  type LucideProps,
} from 'lucide-react';
import { Category, CategoryIconKey } from '../../types/habit';
import { useI18n } from '../../i18n/I18nContext';
import { getCategoryDisplayName } from '../../i18n/translations';

export const CATEGORY_ICON_MAP: Record<CategoryIconKey, React.ComponentType<LucideProps>> = {
  heart: HeartPulse,
  briefcase: Briefcase,
  book: BookOpen,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  brain: Brain,
  target: Target,
  leaf: Leaf,
  flame: Flame,
  sun: Sun,
};

export function CategoryIcon({
  icon,
  className = 'w-3.5 h-3.5',
  style,
}: {
  icon: CategoryIconKey;
  className?: string;
  style?: React.CSSProperties;
}) {
  const IconComp = CATEGORY_ICON_MAP[icon] || Sparkles;
  return <IconComp className={className} style={style} />;
}

export function CategoryBadge({
  category,
  size = 'sm',
}: {
  category?: Category;
  size?: 'xs' | 'sm';
}) {
  const { lang } = useI18n();
  if (!category) return null;

  const label = getCategoryDisplayName(category, lang);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
      style={{
        backgroundColor: `${category.color}18`,
        color: category.color,
      }}
    >
      <CategoryIcon icon={category.icon} className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{label}</span>
    </span>
  );
}
