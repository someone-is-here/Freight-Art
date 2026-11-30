export const LOGISTICS_ICONS = [
  { emoji: '📦', label: 'Cardboard Carton' },
  { emoji: '🪵', label: 'Wooden Pallet' },
  { emoji: '🛢️', label: 'Bulk Drum / Tank' },
  { emoji: '🛍️', label: 'Plastic Bag / Pouch' },
  { emoji: '🧺', label: 'Crate / Basket' },
  { emoji: '🧊', label: 'Cold Box' },
];

export const PRODUCT_ICONS = [
  { emoji: '🥛', label: 'Milk / Bottle' },
  { emoji: '🧀', label: 'Dairy / Cheese' },
  { emoji: '🧈', label: 'Butter / Pack' },
  { emoji: '🍦', label: 'Ice Cream / Yogurt' },
  { emoji: '🏷️', label: 'Other Product' },
];

export const getIconLabel = (emoji: string, isContainer: boolean): string => {
  const allIcons = [...LOGISTICS_ICONS, ...PRODUCT_ICONS];
  const found = allIcons.find((ic) => ic.emoji === emoji);
  if (found) return found.label;
  return isContainer ? 'Container' : 'Product';
};