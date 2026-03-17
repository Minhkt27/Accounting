export const removeAccents = (str: string): string => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

export const matchesSearch = (text: string, search: string): boolean => {
  if (!search) return true;
  const normalizedText = removeAccents(text.toLowerCase());
  const normalizedSearch = removeAccents(search.toLowerCase());
  return normalizedText.includes(normalizedSearch);
};
